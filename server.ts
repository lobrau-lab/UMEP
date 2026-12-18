import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express, { type Request, type Response } from 'express';
import { GoogleGenAI } from '@google/genai';
import {
  ALL_CODE_LANGUAGES,
  SPECIALIZATION_PROFILES,
  auditSpecializationSample,
  cleanNonEnglishFromText,
  type SpecializationMode,
  type SupportedCodeLanguage,
  type SyntheticDatasetSample,
} from './src/engine/specialization.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

const VALID_MODES = new Set<SpecializationMode>([
  'mode_a_english',
  'mode_b_code',
  'mode_c_hybrid',
]);
const VALID_LANGS = new Set<SupportedCodeLanguage>(ALL_CODE_LANGUAGES);

function isGeminiConfigured(): boolean {
  const key = process.env.GEMINI_API_KEY?.trim();
  return Boolean(key && key !== 'MY_GEMINI_API_KEY');
}

function createGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    const err = new Error(
      'Server GEMINI_API_KEY is not configured. Add a Gemini API key in Settings > Secrets to enable live synthesis.'
    ) as Error & { statusCode?: number; code?: string };
    err.statusCode = 503;
    err.code = 'GEMINI_KEY_MISSING';
    throw err;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function runGeminiInteractionWithRetry<T>(
  fn: () => Promise<T>,
  maxRetries = 2
): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err: unknown) {
      lastError = err;
      const status =
        typeof err === 'object' && err !== null && 'status' in err
          ? Number((err as { status?: unknown }).status)
          : 0;
      // Retry only transient 429/5xx network glitches
      const retryable = status === 429 || (status >= 500 && status < 600);
      if (!retryable || attempt === maxRetries) {
        break;
      }
      await new Promise((resolve) => setTimeout(resolve, 400 * 2 ** attempt));
    }
  }
  throw lastError;
}

function formatUpstreamError(err: unknown): { status: number; code: string; error: string } {
  const anyErr = err as { statusCode?: number; status?: number; code?: string; message?: string };
  if (anyErr?.statusCode === 503 && anyErr?.code === 'GEMINI_KEY_MISSING') {
    return {
      status: 503,
      code: 'GEMINI_KEY_MISSING',
      error: anyErr.message || 'GEMINI_API_KEY is not configured.',
    };
  }
  const upstreamStatus = Number(anyErr?.status) || 502;
  const rawMessage = typeof anyErr?.message === 'string' ? anyErr.message : 'Upstream Gemini request failed.';
  if (upstreamStatus === 400 || upstreamStatus === 403) {
    return {
      status: upstreamStatus,
      code: 'GEMINI_AUTH_OR_REQUEST_ERROR',
      error: `Gemini API rejected the request (${upstreamStatus}). Please verify your API key in Settings > Secrets. Details: ${rawMessage.slice(0, 220)}`,
    };
  }
  if (upstreamStatus === 429) {
    return {
      status: 429,
      code: 'GEMINI_RATE_LIMITED',
      error: 'Gemini API rate limit reached (429). Please retry shortly or check quota in Settings > Secrets.',
    };
  }
  return {
    status: upstreamStatus >= 400 && upstreamStatus < 600 ? upstreamStatus : 502,
    code: 'GEMINI_UPSTREAM_ERROR',
    error: `Gemini synthesis failed: ${rawMessage.slice(0, 240)}`,
  };
}

interface SynthesizedItemRaw {
  task_tag: string;
  language: string;
  prompt: string;
  response: string;
}

function buildSynthesisSystemInstruction(
  mode: SpecializationMode,
  selectedLanguages: SupportedCodeLanguage[],
  hybridCodeRatio: number
): string {
  const profile = SPECIALIZATION_PROFILES[mode];
  if (mode === 'mode_a_english') {
    return [
      'You are an English-Only Specialist Synthetic Dataset Generator.',
      'STRICT RULES:',
      '1. Every prompt and response MUST be 100% natural, idiomatic English.',
      '2. NEVER include non-English words, scripts, translation pairs, or foreign code-switching.',
      '3. NEVER include fenced code blocks.',
      '4. Focus on multi-turn dialogue subtext, creative fiction, narrative pacing, character voice consistency, and nuanced editorial rewrites.',
      `5. Use one of these task tags: ${profile.taskTags.join(', ')}. Set language to "English".`,
    ].join('\n');
  }
  if (mode === 'mode_b_code') {
    return [
      'You are an English Code & Programming Specialist Synthetic Dataset Generator.',
      'STRICT RULES:',
      `1. Target ONLY these programming languages: ${selectedLanguages.join(', ')}.`,
      '2. All prompts, reasoning traces, inline comments, and docstrings MUST be strictly English (zero non-English characters).',
      '3. Every response MUST contain at least one clean fenced code block (```lang ... ```) with balanced delimiters and production-quality structure (algorithmic implementation, bug-fix diff, refactor, CLI script, or unit-tested function).',
      `4. Use one of these task tags: ${profile.taskTags.join(', ')}. Set language to the matching target language name.`,
    ].join('\n');
  }
  return [
    'You are a Hybrid English + Code Specialist Synthetic Dataset Generator.',
    'STRICT RULES:',
    `1. Allocate roughly ${hybridCodeRatio}% of samples to [MODE:CODE] (using languages: ${selectedLanguages.join(', ')}) and ${100 - hybridCodeRatio}% to [MODE:ENGLISH_CREATIVE].`,
    '2. Prefix every prompt with its explicit task tag ([MODE:CODE] or [MODE:ENGLISH_CREATIVE]).',
    '3. Every natural-language sentence, reasoning trace, comment, and docstring MUST be strictly English (zero non-English scripts or code-switching).',
    '4. [MODE:CODE] samples must include balanced fenced code blocks; [MODE:ENGLISH_CREATIVE] samples must be pure natural English prose with zero code blocks.',
  ].join('\n');
}

async function createApp() {
  const app = express();
  app.use(express.json({ limit: '512kb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      service: 'umep-specialization-api',
      geminiReady: isGeminiConfigured(),
      model: 'gemini-4-hydrogen',
    });
  });

  app.post('/api/specialization/synthesize', async (req: Request, res: Response) => {
    try {
      const body = (req.body ?? {}) as Record<string, unknown>;
      const mode = body.mode as SpecializationMode;
      if (!VALID_MODES.has(mode)) {
        res.status(400).json({ error: 'Invalid specialization mode.', code: 'INVALID_MODE' });
        return;
      }

      const rawTopic = typeof body.topic === 'string' ? body.topic.trim() : '';
      if (!rawTopic || rawTopic.length > 500) {
        res.status(400).json({
          error: 'Topic & seed input is required and must be 500 characters or fewer.',
          code: 'INVALID_TOPIC',
        });
        return;
      }

      const rawStyle = typeof body.style === 'string' ? body.style.trim().slice(0, 240) : '';
      const rawCount = Number(body.sampleCount);
      const sampleCount = Number.isFinite(rawCount)
        ? Math.min(8, Math.max(1, Math.floor(rawCount)))
        : 3;

      const rawHybridRatio = Number(body.hybridCodeRatio);
      const hybridCodeRatio = Number.isFinite(rawHybridRatio)
        ? Math.min(95, Math.max(5, Math.round(rawHybridRatio)))
        : 70;

      const rawLanguages = Array.isArray(body.programmingLanguages)
        ? body.programmingLanguages.filter(
            (l): l is SupportedCodeLanguage =>
              typeof l === 'string' && VALID_LANGS.has(l as SupportedCodeLanguage)
          )
        : [];
      const selectedLanguages: SupportedCodeLanguage[] =
        rawLanguages.length > 0 ? rawLanguages : ['Python', 'TypeScript/JavaScript'];

      const ai = createGeminiClient();
      const systemInstruction = buildSynthesisSystemInstruction(
        mode,
        selectedLanguages,
        hybridCodeRatio
      );

      const userPrompt = [
        `Generate exactly ${sampleCount} distinct, high-signal training sample(s) for topic: "${rawTopic}".`,
        rawStyle ? `Writing / engineering style guidance: "${rawStyle}".` : '',
        'Return strictly valid JSON matching the requested array schema.',
      ]
        .filter(Boolean)
        .join('\n');

      const interaction = await runGeminiInteractionWithRetry(() =>
        ai.interactions.create({
          model: 'gemini-4-hydrogen',
          system_instruction: systemInstruction,
          input: userPrompt,
          store: false,
          generation_config: {
            thinking_level: 'low',
          },
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: {
              type: 'object',
              properties: {
                samples: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      task_tag: { type: 'string' },
                      language: { type: 'string' },
                      prompt: { type: 'string' },
                      response: { type: 'string' },
                    },
                    required: ['task_tag', 'language', 'prompt', 'response'],
                  },
                },
              },
              required: ['samples'],
            },
          },
        })
      );

      const rawJson = interaction.output_text?.trim() ?? '{"samples":[]}';
      let parsed: { samples?: SynthesizedItemRaw[] };
      try {
        parsed = JSON.parse(rawJson) as { samples?: SynthesizedItemRaw[] };
      } catch {
        res.status(502).json({
          error: 'Gemini returned malformed JSON output. Please retry synthesis.',
          code: 'MALFORMED_MODEL_JSON',
        });
        return;
      }

      const items = Array.isArray(parsed.samples) ? parsed.samples.slice(0, sampleCount) : [];
      const nowIso = new Date().toISOString();
      const profile = SPECIALIZATION_PROFILES[mode];

      const samples: SyntheticDatasetSample[] = items.map((item, idx) => {
        const promptText = String(item.prompt ?? '').trim();
        const responseText = String(item.response ?? '').trim();
        const fallbackTag = profile.taskTags[0];
        const taskTag =
          typeof item.task_tag === 'string' && /^\[MODE:[A-Z0-9_]+\]$/.test(item.task_tag.trim())
            ? item.task_tag.trim()
            : fallbackTag;
        const lang: SupportedCodeLanguage | 'English' =
          mode === 'mode_a_english'
            ? 'English'
            : VALID_LANGS.has(item.language as SupportedCodeLanguage)
            ? (item.language as SupportedCodeLanguage)
            : taskTag === '[MODE:ENGLISH_CREATIVE]'
            ? 'English'
            : selectedLanguages[idx % selectedLanguages.length];

        const audit = auditSpecializationSample({
          mode,
          taskTag,
          language: lang,
          prompt: promptText,
          response: responseText,
        });

        const split: 'train' | 'eval' =
          items.length >= 3 && idx === items.length - 1 ? 'eval' : 'train';

        return {
          id: `gem-${Date.now().toString(36)}-${idx + 1}`,
          mode,
          split,
          taskTag,
          language: lang,
          system: profile.systemTemplate,
          prompt: promptText,
          response: responseText,
          source: 'gemini',
          createdAt: nowIso,
          audit,
        };
      });

      const passedCount = samples.filter((s) => s.audit.passed).length;
      res.json({
        samples,
        summary: {
          generated: samples.length,
          passed: passedCount,
          failed: samples.length - passedCount,
          model: 'gemini-4-hydrogen',
        },
      });
    } catch (err: unknown) {
      const mapped = formatUpstreamError(err);
      res.status(mapped.status).json({ error: mapped.error, code: mapped.code });
    }
  });

  app.post('/api/specialization/audit', async (req: Request, res: Response) => {
    try {
      const body = (req.body ?? {}) as Record<string, unknown>;
      const mode = body.mode as SpecializationMode;
      if (!VALID_MODES.has(mode)) {
        res.status(400).json({ error: 'Invalid specialization mode.', code: 'INVALID_MODE' });
        return;
      }

      const rawSamples = Array.isArray(body.samples) ? body.samples.slice(0, 25) : [];
      if (rawSamples.length === 0) {
        res.status(400).json({ error: 'Provide at least one sample to audit.', code: 'EMPTY_SAMPLES' });
        return;
      }

      const autoCleanWithGemini = body.autoCleanWithGemini === true;
      const profile = SPECIALIZATION_PROFILES[mode];
      let cleanedCount = 0;

      const auditedSamples: SyntheticDatasetSample[] = [];
      for (let i = 0; i < rawSamples.length; i++) {
        const s = (rawSamples[i] ?? {}) as Partial<SyntheticDatasetSample>;
        const id = typeof s.id === 'string' && s.id.trim() ? s.id.trim().slice(0, 64) : `aud-${i + 1}`;
        let prompt = typeof s.prompt === 'string' ? s.prompt.slice(0, 12000) : '';
        let response = typeof s.response === 'string' ? s.response.slice(0, 12000) : '';
        const taskTag =
          typeof s.taskTag === 'string' && s.taskTag.trim() ? s.taskTag.trim() : profile.taskTags[0];
        const language: SupportedCodeLanguage | 'English' =
          s.language === 'English' || VALID_LANGS.has(s.language as SupportedCodeLanguage)
            ? (s.language as SupportedCodeLanguage | 'English')
            : mode === 'mode_a_english'
            ? 'English'
            : 'Python';

        let audit = auditSpecializationSample({ mode, taskTag, language, prompt, response });

        if (!audit.passed && autoCleanWithGemini) {
          const ai = createGeminiClient();
          const cleanInteraction = await runGeminiInteractionWithRetry(() =>
            ai.interactions.create({
              model: 'gemini-4-hydrogen',
              system_instruction:
                'You are a Strict-English Dataset Gatekeeper. Rewrite the provided prompt and response so all natural-language text, comments, and docstrings are 100% pure English with zero non-English scripts, zero foreign phrases, and zero translation requests, while preserving valid programming syntax and technical accuracy.',
              input: JSON.stringify({ mode, taskTag, language, prompt, response }),
              store: false,
              generation_config: { thinking_level: 'low' },
              response_format: {
                type: 'text',
                mime_type: 'application/json',
                schema: {
                  type: 'object',
                  properties: {
                    prompt: { type: 'string' },
                    response: { type: 'string' },
                  },
                  required: ['prompt', 'response'],
                },
              },
            })
          );
          const cleanedJson = JSON.parse(cleanInteraction.output_text?.trim() || '{}') as {
            prompt?: string;
            response?: string;
          };
          if (cleanedJson.prompt && cleanedJson.response) {
            prompt = cleanNonEnglishFromText(cleanedJson.prompt);
            response = cleanNonEnglishFromText(cleanedJson.response);
            audit = auditSpecializationSample({ mode, taskTag, language, prompt, response });
            cleanedCount++;
          }
        }

        auditedSamples.push({
          id,
          mode,
          split: s.split === 'eval' ? 'eval' : 'train',
          taskTag,
          language,
          system: profile.systemTemplate,
          prompt,
          response,
          source: s.source === 'gemini' ? 'gemini' : 'seed',
          createdAt: typeof s.createdAt === 'string' ? s.createdAt : new Date().toISOString(),
          audit,
        });
      }

      const passedCount = auditedSamples.filter((s) => s.audit.passed).length;
      res.json({
        samples: auditedSamples,
        cleanedCount,
        passedCount,
        failedCount: auditedSamples.length - passedCount,
      });
    } catch (err: unknown) {
      const mapped = formatUpstreamError(err);
      res.status(mapped.status).json({ error: mapped.error, code: mapped.code });
    }
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
      },
      appType: 'spa',
    });

    // Vite 8 injects /@vite/client even when hmr/ws are disabled, which tries to connect
    // a WebSocket to port 24678 and throws on proxied HTTPS previews. Serve a clean shim
    // that preserves CSS injection and Vite client exports without opening any WebSocket.
    const noWsViteClientShim = `
const sheetsMap = new Map();
let lastInsertedStyle;
export class ErrorOverlay extends (globalThis.HTMLElement || class {}) {}
export function updateStyle(id, content) {
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement("style");
    style.setAttribute("type", "text/css");
    style.setAttribute("data-vite-dev-id", id);
    style.textContent = content;
    if (!lastInsertedStyle) {
      document.head.appendChild(style);
      setTimeout(() => { lastInsertedStyle = undefined; }, 0);
    } else {
      lastInsertedStyle.insertAdjacentElement("afterend", style);
    }
    lastInsertedStyle = style;
  } else if (style.textContent !== content) {
    style.textContent = content;
  }
  sheetsMap.set(id, style);
}
export function removeStyle(id) {
  const style = sheetsMap.get(id);
  if (style) {
    document.head.removeChild(style);
    sheetsMap.delete(id);
  }
}
export function createHotContext() {
  return {
    data: {},
    accept() {},
    acceptExports() {},
    dispose() {},
    prune() {},
    decline() {},
    invalidate() {},
    on() {},
    off() {},
    send() {},
  };
}
export function injectQuery(url, queryToInject) {
  if (url[0] !== "." && url[0] !== "/") return url;
  const pathname = url.replace(/[?#].*$/, "");
  const { search, hash } = new URL(url, "http://vite.dev");
  return pathname + "?" + queryToInject + (search ? "&" + search.slice(1) : "") + (hash || "");
}
`;
    app.get('/@vite/client', (_req: Request, res: Response) => {
      res.setHeader('Cache-Control', 'no-cache');
      res.type('application/javascript; charset=utf-8').send(noWsViteClientShim);
    });

    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found. Run npm run build.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`UMEP Full-Stack Server listening on http://0.0.0.0:${PORT}`);
  });
}

createApp().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
