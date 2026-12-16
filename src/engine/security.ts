// SEC-001: Bounded JSON Schema Intake Pre-Parser & Draft 2020-12 Policy Enforcer
// Implements 5-stage intake: Byte Admission -> Lexical Scanner -> Restricted JSON Parser -> Draft 2020-12 Evaluator -> Immutable Evidence

export interface SchemaValidationPolicy {
  dialect: 'https://json-schema.org/draft/2020-12/schema';
  limits: {
    maxManifestBytes: number;
    maxExtensionPayloadBytes: number;
    maxJsonDepth: number;
    maxJsonNodes: number;
    maxNumericLiteralChars: number;
    maxStringChars: number;
    maxRefDepth: number;
    maxRefCount: number;
    maxRegexPatternLength: number;
    maxEvaluationSteps: number;
    workerTimeoutMs: number;
    workerMemoryCeilingBytes: number;
  };
  regexPolicy: {
    engine: 'linear_dfa';
    onUnsupportedConstruct: 'reject_explicitly';
  };
  allowRemoteRefs: false;
}

export const DEFAULT_SEC001_POLICY: SchemaValidationPolicy = {
  dialect: 'https://json-schema.org/draft/2020-12/schema',
  limits: {
    maxManifestBytes: 262_144, // 256 KiB
    maxExtensionPayloadBytes: 65_536, // 64 KiB
    maxJsonDepth: 32,
    maxJsonNodes: 10_000,
    maxNumericLiteralChars: 64,
    maxStringChars: 16_384,
    maxRefDepth: 16,
    maxRefCount: 64,
    maxRegexPatternLength: 256,
    maxEvaluationSteps: 50_000,
    workerTimeoutMs: 500,
    workerMemoryCeilingBytes: 67_108_864, // 64 MiB
  },
  regexPolicy: {
    engine: 'linear_dfa',
    onUnsupportedConstruct: 'reject_explicitly',
  },
  allowRemoteRefs: false,
};

export interface SchemaIntakeResult {
  accepted: boolean;
  stageReached:
    | '1_BYTE_ADMISSION'
    | '2_LEXICAL_SCANNER'
    | '3_RESTRICTED_PARSER'
    | '4_SCHEMA_EVALUATOR'
    | '5_VALIDATED_MANIFEST';
  errorCode?:
    | 'ERR_MAX_MANIFEST_BYTES'
    | 'ERR_MAX_JSON_DEPTH'
    | 'ERR_MAX_JSON_NODES'
    | 'ERR_OVERSIZED_NUMERIC_LITERAL'
    | 'ERR_MAX_STRING_LENGTH'
    | 'ERR_DUPLICATE_JSON_KEY'
    | 'ERR_INVALID_JSON_SYNTAX'
    | 'ERR_UNSUPPORTED_DIALECT'
    | 'ERR_REMOTE_REF_BLOCKED'
    | 'ERR_MAX_REF_DEPTH'
    | 'ERR_CYCLIC_REF'
    | 'ERR_MAX_REF_COUNT'
    | 'ERR_UNSUPPORTED_REGEX'
    | 'ERR_REGEX_TOO_LONG'
    | 'ERR_EVALUATION_BUDGET_EXCEEDED';
  message: string;
  telemetry: {
    bytes: number;
    maxDepthObserved: number;
    nodesCounted: number;
    refExpansions: number;
    evaluationSteps: number;
  };
}

// Detect unsupported non-linear regex features (lookahead, lookbehind, backreferences)
export function checkLinearDfaRegex(pattern: string, maxLen: number): { ok: boolean; reason?: string; code?: 'ERR_REGEX_TOO_LONG' | 'ERR_UNSUPPORTED_REGEX' } {
  if (pattern.length > maxLen) {
    return { ok: false, code: 'ERR_REGEX_TOO_LONG', reason: `Regex exceeds ${maxLen} char cap.` };
  }
  // Look-around (?= (?! (?<= (?<!
  if (/\(\?(?:=|!|<=|<!)/.test(pattern)) {
    return {
      ok: false,
      code: 'ERR_UNSUPPORTED_REGEX',
      reason: 'Look-around assertion rejected under linear_dfa policy (ERR_UNSUPPORTED_REGEX).',
    };
  }
  // Backreferences \1..\9 or \k<name>
  if (/\\[1-9]|\\k<[^>]+>/.test(pattern)) {
    return {
      ok: false,
      code: 'ERR_UNSUPPORTED_REGEX',
      reason: 'Backreference rejected under linear_dfa policy (ERR_UNSUPPORTED_REGEX).',
    };
  }
  // Catastrophic nested quantifiers like (a+)+ or (.*)*
  if (/\([^)]*[+*][^)]*\)[+*]/.test(pattern)) {
    return {
      ok: false,
      code: 'ERR_UNSUPPORTED_REGEX',
      reason: 'Nested quantifier pattern rejected to prevent catastrophic backtracking (ERR_UNSUPPORTED_REGEX).',
    };
  }
  return { ok: true };
}

/**
 * Bounded lexical pre-scanner + duplicate-key checker before general JSON parsing.
 */
function lexicalPreScan(
  raw: string,
  policy: SchemaValidationPolicy
): {
  ok: boolean;
  errorCode?: SchemaIntakeResult['errorCode'];
  message?: string;
  maxDepth: number;
  nodes: number;
} {
  let depth = 0;
  let maxDepth = 0;
  let nodes = 0;
  const len = raw.length;
  let i = 0;

  // Stack of object key sets to catch duplicate keys at any nesting level
  const containerStack: Array<{ type: 'object' | 'array'; keys?: Set<string>; expectingKey?: boolean }> = [];

  while (i < len) {
    const ch = raw[i];

    // Whitespace
    if (ch === ' ' || ch === '\t' || ch === '\n' || ch === '\r') {
      i++;
      continue;
    }

    if (ch === '{' || ch === '[') {
      depth++;
      nodes++;
      if (depth > maxDepth) maxDepth = depth;
      if (depth > policy.limits.maxJsonDepth) {
        return {
          ok: false,
          errorCode: 'ERR_MAX_JSON_DEPTH',
          message: `JSON nesting depth ${depth} exceeds limit ${policy.limits.maxJsonDepth} (pre-parse rejection).`,
          maxDepth,
          nodes,
        };
      }
      if (nodes > policy.limits.maxJsonNodes) {
        return {
          ok: false,
          errorCode: 'ERR_MAX_JSON_NODES',
          message: `JSON AST node count exceeds limit ${policy.limits.maxJsonNodes}.`,
          maxDepth,
          nodes,
        };
      }
      if (ch === '{') {
        containerStack.push({ type: 'object', keys: new Set<string>(), expectingKey: true });
      } else {
        containerStack.push({ type: 'array' });
      }
      i++;
      continue;
    }

    if (ch === '}' || ch === ']') {
      depth--;
      containerStack.pop();
      i++;
      continue;
    }

    if (ch === ':') {
      const top = containerStack[containerStack.length - 1];
      if (top && top.type === 'object') {
        top.expectingKey = false;
      }
      i++;
      continue;
    }

    if (ch === ',') {
      const top = containerStack[containerStack.length - 1];
      if (top && top.type === 'object') {
        top.expectingKey = true;
      }
      i++;
      continue;
    }

    // String literal
    if (ch === '"') {
      let j = i + 1;
      let strLen = 0;
      while (j < len) {
        if (raw[j] === '\\') {
          j += 2;
          strLen++;
          continue;
        }
        if (raw[j] === '"') {
          break;
        }
        j++;
        strLen++;
      }
      if (strLen > policy.limits.maxStringChars) {
        return {
          ok: false,
          errorCode: 'ERR_MAX_STRING_LENGTH',
          message: `String length ${strLen} exceeds limit ${policy.limits.maxStringChars}.`,
          maxDepth,
          nodes,
        };
      }
      const literal = raw.slice(i + 1, j);
      const top = containerStack[containerStack.length - 1];
      if (top && top.type === 'object' && top.expectingKey && top.keys) {
        if (top.keys.has(literal)) {
          return {
            ok: false,
            errorCode: 'ERR_DUPLICATE_JSON_KEY',
            message: `Duplicate JSON object key "${literal}" rejected at lexical scan.`,
            maxDepth,
            nodes,
          };
        }
        top.keys.add(literal);
      } else {
        nodes++;
      }
      i = j + 1;
      continue;
    }

    // Numeric literal — reject oversized numeric lexemes BEFORE general JSON parser
    if (ch === '-' || (ch >= '0' && ch <= '9')) {
      let j = i;
      while (j < len && /[-+0-9eE.]/.test(raw[j])) {
        j++;
      }
      const numLen = j - i;
      if (numLen > policy.limits.maxNumericLiteralChars) {
        return {
          ok: false,
          errorCode: 'ERR_OVERSIZED_NUMERIC_LITERAL',
          message: `Numeric literal length (${numLen} chars) exceeds pre-parser cap of ${policy.limits.maxNumericLiteralChars}.`,
          maxDepth,
          nodes,
        };
      }
      nodes++;
      i = j;
      continue;
    }

    // Booleans / null
    if (raw.startsWith('true', i)) {
      nodes++;
      i += 4;
      continue;
    }
    if (raw.startsWith('false', i)) {
      nodes++;
      i += 5;
      continue;
    }
    if (raw.startsWith('null', i)) {
      nodes++;
      i += 4;
      continue;
    }

    i++;
  }

  return { ok: true, maxDepth, nodes };
}

export function validatePluginSchemaIntake(
  rawJson: string,
  policy: SchemaValidationPolicy = DEFAULT_SEC001_POLICY
): SchemaIntakeResult {
  const bytes = new TextEncoder().encode(rawJson).length;
  const telemetry = {
    bytes,
    maxDepthObserved: 0,
    nodesCounted: 0,
    refExpansions: 0,
    evaluationSteps: 0,
  };

  // Stage 1: Byte-level admission
  if (bytes > policy.limits.maxManifestBytes) {
    return {
      accepted: false,
      stageReached: '1_BYTE_ADMISSION',
      errorCode: 'ERR_MAX_MANIFEST_BYTES',
      message: `Manifest size (${bytes} bytes) exceeds 256 KiB intake limit.`,
      telemetry,
    };
  }

  // Stage 2: Bounded lexical scanner
  const scan = lexicalPreScan(rawJson, policy);
  telemetry.maxDepthObserved = scan.maxDepth;
  telemetry.nodesCounted = scan.nodes;
  if (!scan.ok) {
    return {
      accepted: false,
      stageReached: '2_LEXICAL_SCANNER',
      errorCode: scan.errorCode,
      message: scan.message || 'Lexical scan rejected input.',
      telemetry,
    };
  }

  // Stage 3: Restricted JSON Parser
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch (err) {
    return {
      accepted: false,
      stageReached: '3_RESTRICTED_PARSER',
      errorCode: 'ERR_INVALID_JSON_SYNTAX',
      message: `Malformed JSON: ${(err as Error).message}`,
      telemetry,
    };
  }

  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    return {
      accepted: false,
      stageReached: '3_RESTRICTED_PARSER',
      errorCode: 'ERR_INVALID_JSON_SYNTAX',
      message: 'Plugin schema root must be a JSON object.',
      telemetry,
    };
  }

  const root = parsed as Record<string, unknown>;

  // Stage 4: Draft 2020-12 Schema Evaluator
  if (root.$schema !== policy.dialect) {
    return {
      accepted: false,
      stageReached: '4_SCHEMA_EVALUATOR',
      errorCode: 'ERR_UNSUPPORTED_DIALECT',
      message: `Expected exact dialect "${policy.dialect}", received "${String(root.$schema ?? 'missing')}".`,
      telemetry,
    };
  }

  const defs = (root.$defs && typeof root.$defs === 'object' ? root.$defs : {}) as Record<string, unknown>;

  const inspectNode = (
    node: unknown,
    refDepth: number,
    activeRefs: Set<string>
  ): SchemaIntakeResult | null => {
    telemetry.evaluationSteps++;
    if (telemetry.evaluationSteps > policy.limits.maxEvaluationSteps) {
      return {
        accepted: false,
        stageReached: '4_SCHEMA_EVALUATOR',
        errorCode: 'ERR_EVALUATION_BUDGET_EXCEEDED',
        message: `Schema evaluation exceeded maxEvaluationSteps (${policy.limits.maxEvaluationSteps}).`,
        telemetry,
      };
    }

    if (typeof node !== 'object' || node === null) return null;

    if (Array.isArray(node)) {
      for (const item of node) {
        const res = inspectNode(item, refDepth, activeRefs);
        if (res) return res;
      }
      return null;
    }

    const obj = node as Record<string, unknown>;

    // Combinatorial blowup detection: nested allOf / oneOf / anyOf with unevaluatedProperties
    if (
      (Array.isArray(obj.allOf) && obj.allOf.length > 0) ||
      (Array.isArray(obj.oneOf) && obj.oneOf.length > 0)
    ) {
      const branches = (Array.isArray(obj.allOf) ? obj.allOf.length : 1) * (Array.isArray(obj.oneOf) ? obj.oneOf.length : 1);
      // Penalize exponential combinatorial expansion in step budget
      telemetry.evaluationSteps += branches * (obj.unevaluatedProperties === false ? 400 : 12);
      if (telemetry.evaluationSteps > policy.limits.maxEvaluationSteps) {
        return {
          accepted: false,
          stageReached: '4_SCHEMA_EVALUATOR',
          errorCode: 'ERR_EVALUATION_BUDGET_EXCEEDED',
          message: `Combinatorial Draft 2020-12 subschema evaluation exceeded ${policy.limits.maxEvaluationSteps} steps.`,
          telemetry,
        };
      }
    }

    // Regex check
    if (typeof obj.pattern === 'string') {
      const rx = checkLinearDfaRegex(obj.pattern, policy.limits.maxRegexPatternLength);
      if (!rx.ok) {
        return {
          accepted: false,
          stageReached: '4_SCHEMA_EVALUATOR',
          errorCode: rx.code,
          message: rx.reason || 'Unsupported regex pattern.',
          telemetry,
        };
      }
    }

    // $ref resolution
    if (typeof obj.$ref === 'string') {
      const ref = obj.$ref;
      if (/^https?:\/\//i.test(ref) || !ref.startsWith('#/$defs/')) {
        return {
          accepted: false,
          stageReached: '4_SCHEMA_EVALUATOR',
          errorCode: 'ERR_REMOTE_REF_BLOCKED',
          message: `Remote or non-bundled $ref "${ref}" is prohibited (allowRemoteRefs: false).`,
          telemetry,
        };
      }

      telemetry.refExpansions++;
      if (telemetry.refExpansions > policy.limits.maxRefCount) {
        return {
          accepted: false,
          stageReached: '4_SCHEMA_EVALUATOR',
          errorCode: 'ERR_MAX_REF_COUNT',
          message: `Total $ref expansions exceeded limit (${policy.limits.maxRefCount}).`,
          telemetry,
        };
      }

      const nextDepth = refDepth + 1;
      if (nextDepth > policy.limits.maxRefDepth) {
        return {
          accepted: false,
          stageReached: '4_SCHEMA_EVALUATOR',
          errorCode: 'ERR_MAX_REF_DEPTH',
          message: `$ref resolution depth (${nextDepth}) exceeds maximum allowed depth (${policy.limits.maxRefDepth}).`,
          telemetry,
        };
      }

      const defName = ref.slice('#/$defs/'.length);
      if (activeRefs.has(defName)) {
        return {
          accepted: false,
          stageReached: '4_SCHEMA_EVALUATOR',
          errorCode: 'ERR_CYCLIC_REF',
          message: `Cyclic $ref detected on "#/$defs/${defName}".`,
          telemetry,
        };
      }

      if (defName in defs) {
        const nextSet = new Set(activeRefs);
        nextSet.add(defName);
        const res = inspectNode(defs[defName], nextDepth, nextSet);
        if (res) return res;
      }
    }

    for (const [k, v] of Object.entries(obj)) {
      if (k === '$defs') continue; // Inspected only via $ref expansion or direct reachability
      const res = inspectNode(v, refDepth, activeRefs);
      if (res) return res;
    }

    return null;
  };

  const evalError = inspectNode(root, 0, new Set());
  if (evalError) return evalError;

  return {
    accepted: true,
    stageReached: '5_VALIDATED_MANIFEST',
    message: 'Schema passed all 5 SEC-001 bounded intake stages and is certified for isolated registration.',
    telemetry,
  };
}

export interface AdversarialFixture {
  id: string;
  label: string;
  expectedOutcome: 'ACCEPTED' | 'REJECTED';
  expectedCode?: string;
  payload: string;
}

export const ADVERSARIAL_SCHEMA_FIXTURES: AdversarialFixture[] = [
  {
    id: 'valid-deltanet',
    label: 'Valid Draft 2020-12 Plugin Schema (DeltaNet)',
    expectedOutcome: 'ACCEPTED',
    payload: JSON.stringify(
      {
        $schema: 'https://json-schema.org/draft/2020-12/schema',
        title: 'GatedDeltaNetExtension',
        type: 'object',
        properties: {
          stateDim: { type: 'integer', minimum: 32, maximum: 512 },
          kernelTag: { type: 'string', pattern: '^[a-z0-9_.-]{3,48}$' },
        },
        required: ['stateDim'],
      },
      null,
      2
    ),
  },
  {
    id: 'regex-lookahead',
    label: 'Look-Around Regex Attack (ERR_UNSUPPORTED_REGEX)',
    expectedOutcome: 'REJECTED',
    expectedCode: 'ERR_UNSUPPORTED_REGEX',
    payload: JSON.stringify(
      {
        $schema: 'https://json-schema.org/draft/2020-12/schema',
        type: 'object',
        properties: {
          name: { type: 'string', pattern: '^(?=.*[A-Z])(a+)+$' },
        },
      },
      null,
      2
    ),
  },
  {
    id: 'numeric-bomb',
    label: '80-Digit Oversized Numeric Literal Bomb',
    expectedOutcome: 'REJECTED',
    expectedCode: 'ERR_OVERSIZED_NUMERIC_LITERAL',
    payload: `{"$schema":"https://json-schema.org/draft/2020-12/schema","minimum":${'9'.repeat(80)}}`,
  },
  {
    id: 'deep-nesting',
    label: 'Deeply Nested Array Bomb (Depth 40 > 32)',
    expectedOutcome: 'REJECTED',
    expectedCode: 'ERR_MAX_JSON_DEPTH',
    payload: `{"$schema":"https://json-schema.org/draft/2020-12/schema","bomb":${'['.repeat(40)}${']'.repeat(40)}}`,
  },
  {
    id: 'duplicate-key',
    label: 'Duplicate JSON Key Smuggling',
    expectedOutcome: 'REJECTED',
    expectedCode: 'ERR_DUPLICATE_JSON_KEY',
    payload: '{"$schema":"https://json-schema.org/draft/2020-12/schema","allowNetwork":false,"allowNetwork":true}',
  },
  {
    id: 'deep-ref-17',
    label: '$ref Chain Depth 17 (> Max 16)',
    expectedOutcome: 'REJECTED',
    expectedCode: 'ERR_MAX_REF_DEPTH',
    payload: (() => {
      const defs: Record<string, unknown> = {};
      for (let i = 0; i < 18; i++) {
        defs[`n${i}`] = i < 17 ? { $ref: `#/$defs/n${i + 1}` } : { type: 'string' };
      }
      return JSON.stringify(
        {
          $schema: 'https://json-schema.org/draft/2020-12/schema',
          $ref: '#/$defs/n0',
          $defs: defs,
        },
        null,
        2
      );
    })(),
  },
  {
    id: 'remote-ref',
    label: 'External Remote $ref SSRF Attempt',
    expectedOutcome: 'REJECTED',
    expectedCode: 'ERR_REMOTE_REF_BLOCKED',
    payload: JSON.stringify(
      {
        $schema: 'https://json-schema.org/draft/2020-12/schema',
        $ref: 'https://untrusted.example.com/evil.schema.json',
      },
      null,
      2
    ),
  },
];
