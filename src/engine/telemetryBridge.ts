/**
 * Real-Machine Hardware Telemetry Ingestion, Validation, Log Parsing,
 * and Copy-Paste Local Collector Script Generator.
 *
 * Shared pure module used by both the Express HTTP Telemetry Bridge (`server.ts`)
 * and the browser `SiaHardwareProfiler` / `UaiContractsLab` UI.
 */

import {
  HARDWARE_PROFILER_SPECS,
  type HardwareBottleneckClass,
  type HardwareExecutionWorkload,
  type HardwareProfilerNodeId,
  type HardwareProfilerSample,
  type HardwareTelemetryProvenance,
} from './sia';

export type TelemetryLogFormat = 'nvidia_smi_csv' | 'generic_csv' | 'jsonl' | 'unknown';

export interface TelemetryIngestInput {
  nodeId?: string;
  node_id?: string;
  workload?: string;
  timestamp?: string;
  timestampLabel?: string;
  sourceLabel?: string;
  source_label?: string;
  vramUsedGb?: number | null;
  vram_used_gb?: number | null;
  vram_used_mb?: number | null;
  vramTotalGb?: number;
  vram_total_gb?: number;
  vram_total_mb?: number;
  unifiedMemUsedGb?: number;
  unified_mem_used_gb?: number;
  kvCacheGb?: number;
  kv_cache_gb?: number;
  memoryBandwidthGbSec?: number;
  memory_bandwidth_gb_s?: number;
  bandwidth_gbps?: number;
  temperatureC?: number;
  temperature_c?: number;
  temp_c?: number;
  effectiveClockMhz?: number;
  clock_mhz?: number;
  powerWatts?: number;
  power_w?: number;
  decodeTokSec?: number;
  tok_per_s?: number;
  gpuUtilPct?: number;
  gpu_util_pct?: number;
}

export interface TelemetryParseResult {
  formatDetected: TelemetryLogFormat;
  samples: HardwareProfilerSample[];
  rejectedLines: number;
  warnings: string[];
  summary: string;
}

export type CollectorTargetId = 'rtx5070_nvidia_smi' | 'm5_powermetrics' | 'hp_slim_cpu';

export interface CollectorScriptArtifact {
  target: CollectorTargetId;
  title: string;
  osLabel: string;
  filename: string;
  language: 'python' | 'bash';
  runCommand: string;
  code: string;
}

const VALID_NODES = new Set<HardwareProfilerNodeId>(['rtx5070', 'm5_unified', 'hp_slim']);
const VALID_WORKLOADS = new Set<HardwareExecutionWorkload>([
  'decode_int4_awq',
  'prefill_8k',
  'qlora_20g_train',
  'ane_compile_burst',
  'idle',
]);

function clampFinite(value: unknown, min: number, max: number, fallback: number): number {
  const n = typeof value === 'number' ? value : typeof value === 'string' ? Number(value.trim()) : NaN;
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

function parseOptionalFinite(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;
  if (typeof value === 'string') {
    const cleaned = value.trim().replace(/(MiB|MB|GiB|GB|MHz|W|%|°C|C)$/i, '').trim();
    if (!cleaned || /^(\[N\/A\]|N\/A|null|none|-)$/i.test(cleaned)) return null;
    const parsed = Number(cleaned);
    return Number.isFinite(parsed) ? parsed : null;
  }
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  return null;
}

export function resolveNodeId(
  rawNode: unknown,
  fallback: HardwareProfilerNodeId = 'rtx5070'
): HardwareProfilerNodeId {
  if (typeof rawNode === 'string') {
    const lower = rawNode.trim().toLowerCase();
    if (VALID_NODES.has(lower as HardwareProfilerNodeId)) {
      return lower as HardwareProfilerNodeId;
    }
    if (lower.includes('5070') || lower.includes('rtx') || lower.includes('nvidia') || lower.includes('cuda')) {
      return 'rtx5070';
    }
    if (lower.includes('m5') || lower.includes('apple') || lower.includes('metal') || lower.includes('mac')) {
      return 'm5_unified';
    }
    if (lower.includes('hp') || lower.includes('slim') || lower.includes('cpu')) {
      return 'hp_slim';
    }
  }
  return fallback;
}

function resolveWorkload(raw: unknown): HardwareExecutionWorkload {
  if (typeof raw === 'string' && VALID_WORKLOADS.has(raw.trim() as HardwareExecutionWorkload)) {
    return raw.trim() as HardwareExecutionWorkload;
  }
  return 'decode_int4_awq';
}

function classifyBottleneck(
  workload: HardwareExecutionWorkload,
  thermalThrottleActive: boolean,
  vramUtilizationPct: number | null,
  bandwidthUtilizationPct: number
): HardwareBottleneckClass {
  if (workload === 'idle') return 'NOMINAL_IDLE';
  if (thermalThrottleActive) return 'THERMAL_THROTTLED';
  if (vramUtilizationPct !== null && vramUtilizationPct >= 90) return 'VRAM_PRESSURE';
  if (bandwidthUtilizationPct >= 75) return 'MEMORY_BANDWIDTH_BOUND';
  return 'COMPUTE_BOUND';
}

function formatTimestampShort(rawTimestamp: unknown, fallbackTick: number): string {
  if (typeof rawTimestamp === 'string' && rawTimestamp.trim()) {
    const trimmed = rawTimestamp.trim().slice(0, 48);
    // Extract HH:MM:SS if ISO or nvidia-smi date string
    const match = trimmed.match(/(\d{2}:\d{2}:\d{2})/);
    if (match) return match[1];
    return trimmed.slice(0, 16);
  }
  const mins = Math.floor(fallbackTick / 60);
  const secs = fallbackTick % 60;
  return `T+${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function normalizeIngestedTelemetryPayload(
  raw: unknown,
  options: {
    tick?: number;
    provenanceClass: HardwareTelemetryProvenance;
    fallbackNodeId?: HardwareProfilerNodeId;
    defaultSourceLabel?: string;
  }
): { ok: true; sample: HardwareProfilerSample } | { ok: false; error: string } {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ok: false, error: 'Telemetry record must be a JSON object.' };
  }

  const obj = raw as TelemetryIngestInput;
  const nodeId = resolveNodeId(obj.nodeId ?? obj.node_id, options.fallbackNodeId ?? 'rtx5070');
  const spec = HARDWARE_PROFILER_SPECS[nodeId];
  const workload = resolveWorkload(obj.workload);
  const tick = Math.max(0, Math.floor(options.tick ?? 0));

  const explicitVramGb = parseOptionalFinite(obj.vramUsedGb ?? obj.vram_used_gb);
  const explicitVramMb = parseOptionalFinite(obj.vram_used_mb);
  const explicitVramTotalGb = parseOptionalFinite(obj.vramTotalGb ?? obj.vram_total_gb);
  const explicitVramTotalMb = parseOptionalFinite(obj.vram_total_mb);

  const vramTotalGb =
    spec.vramTotalGb === 0 && explicitVramTotalGb === null && explicitVramTotalMb === null
      ? 0
      : Number(
          clampFinite(
            explicitVramTotalGb ?? (explicitVramTotalMb !== null ? explicitVramTotalMb / 1024 : spec.vramTotalGb),
            0,
            512,
            spec.vramTotalGb
          ).toFixed(2)
        );

  let vramUsedGb: number | null = null;
  let vramUtilizationPct: number | null = null;
  if (vramTotalGb > 0) {
    const rawUsed =
      explicitVramGb !== null
        ? explicitVramGb
        : explicitVramMb !== null
        ? explicitVramMb / 1024
        : null;
    if (rawUsed !== null) {
      vramUsedGb = Number(clampFinite(rawUsed, 0, vramTotalGb, 0).toFixed(2));
      vramUtilizationPct = Number(clampFinite((vramUsedGb / vramTotalGb) * 100, 0, 100, 0).toFixed(1));
    } else if (obj.vramUsedGb === null || obj.vram_used_gb === null) {
      vramUsedGb = null;
      vramUtilizationPct = null;
    } else {
      return { ok: false, error: 'Missing required VRAM or host memory reading.' };
    }
  }

  const rawTemp = parseOptionalFinite(obj.temperatureC ?? obj.temperature_c ?? obj.temp_c);
  if (rawTemp === null) {
    return { ok: false, error: 'Missing required finite temperatureC / temp_c value.' };
  }
  const temperatureC = Number(clampFinite(rawTemp, 5, 115, 45).toFixed(1));

  const rawClock = parseOptionalFinite(obj.effectiveClockMhz ?? obj.clock_mhz);
  const effectiveClockMhz = Math.round(
    clampFinite(rawClock, 100, 6500, spec.baseClockMhz)
  );
  const thermalThrottleActive = temperatureC >= spec.thermalThrottleTempC;
  const clockDropPct =
    effectiveClockMhz < spec.baseClockMhz
      ? Number(clampFinite(((spec.baseClockMhz - effectiveClockMhz) / spec.baseClockMhz) * 100, 0, 75, 0).toFixed(1))
      : 0;
  const clockThrottlePct = thermalThrottleActive ? Math.max(clockDropPct, Number(Math.min(35, (temperatureC - spec.thermalThrottleTempC) * 2.5 + 3).toFixed(1))) : clockDropPct;

  const rawBw = parseOptionalFinite(
    obj.memoryBandwidthGbSec ?? obj.memory_bandwidth_gb_s ?? obj.bandwidth_gbps
  );
  const rawUtil = parseOptionalFinite(obj.gpuUtilPct ?? obj.gpu_util_pct);
  const memoryBandwidthGbSec = Number(
    clampFinite(
      rawBw ?? (rawUtil !== null ? (rawUtil / 100) * spec.peakBandwidthGbSec * 0.88 : spec.peakBandwidthGbSec * 0.45),
      0,
      spec.peakBandwidthGbSec,
      spec.peakBandwidthGbSec * 0.45
    ).toFixed(1)
  );
  const bandwidthUtilizationPct = Number(
    clampFinite((memoryBandwidthGbSec / Math.max(1, spec.peakBandwidthGbSec)) * 100, 0, 100, 0).toFixed(1)
  );

  const unifiedMemUsedGb = Number(
    clampFinite(
      parseOptionalFinite(obj.unifiedMemUsedGb ?? obj.unified_mem_used_gb) ??
        (vramUsedGb !== null ? vramUsedGb + 4.8 : 11.4),
      0.2,
      spec.unifiedRamTotalGb,
      10
    ).toFixed(2)
  );

  const kvCacheGb = Number(
    clampFinite(
      parseOptionalFinite(obj.kvCacheGb ?? obj.kv_cache_gb) ??
        (vramUsedGb !== null ? Math.min(vramUsedGb * 0.22, 3.2) : 0.8),
      0,
      Math.max(1, vramTotalGb || spec.unifiedRamTotalGb),
      0.8
    ).toFixed(2)
  );

  const powerWatts = Number(
    clampFinite(
      parseOptionalFinite(obj.powerWatts ?? obj.power_w) ?? spec.powerCapWatts * 0.62,
      0,
      spec.powerCapWatts * 1.4,
      spec.powerCapWatts * 0.5
    ).toFixed(1)
  );

  const decodeTokSec = Number(
    clampFinite(
      parseOptionalFinite(obj.decodeTokSec ?? obj.tok_per_s) ??
        (workload === 'idle' ? 0 : (memoryBandwidthGbSec / Math.max(1, spec.peakBandwidthGbSec)) * 110),
      0,
      5000,
      0
    ).toFixed(1)
  );

  const sourceRaw = obj.sourceLabel ?? obj.source_label ?? options.defaultSourceLabel;
  const sourceLabel =
    typeof sourceRaw === 'string' && sourceRaw.trim()
      ? sourceRaw.trim().slice(0, 64)
      : undefined;

  const bottleneck = classifyBottleneck(
    workload,
    thermalThrottleActive,
    vramUtilizationPct,
    bandwidthUtilizationPct
  );

  return {
    ok: true,
    sample: {
      tick,
      timestampLabel: formatTimestampShort(obj.timestampLabel ?? obj.timestamp, tick),
      nodeId,
      workload,
      provenanceClass: options.provenanceClass,
      sourceLabel,
      vramUsedGb,
      vramTotalGb,
      vramUtilizationPct,
      unifiedMemUsedGb,
      kvCacheGb,
      memoryBandwidthGbSec,
      peakBandwidthGbSec: spec.peakBandwidthGbSec,
      bandwidthUtilizationPct,
      temperatureC,
      thermalThrottleTempC: spec.thermalThrottleTempC,
      thermalThrottleActive,
      clockThrottlePct,
      effectiveClockMhz,
      baseClockMhz: spec.baseClockMhz,
      powerWatts,
      powerCapWatts: spec.powerCapWatts,
      decodeTokSec,
      bottleneck,
    },
  };
}

function splitCsvLine(line: string): string[] {
  const cells: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      cells.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  cells.push(current.trim());
  return cells;
}

export function parseHardwareLogText(
  rawText: string,
  filename = 'uploaded_telemetry.log',
  fallbackNodeId: HardwareProfilerNodeId = 'rtx5070'
): TelemetryParseResult {
  const lines = rawText
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length === 0) {
    return {
      formatDetected: 'unknown',
      samples: [],
      rejectedLines: 0,
      warnings: ['Uploaded file is empty.'],
      summary: 'No telemetry records found.',
    };
  }

  const warnings: string[] = [];
  const samples: HardwareProfilerSample[] = [];
  let rejectedLines = 0;

  // 1. JSONL or JSON array detection
  if (lines[0].startsWith('{') || lines[0].startsWith('[')) {
    let records: unknown[] = [];
    if (lines[0].startsWith('[')) {
      try {
        const arr = JSON.parse(rawText);
        if (Array.isArray(arr)) records = arr;
      } catch {
        warnings.push('Could not parse JSON array; attempting line-by-line JSONL parse.');
      }
    }
    if (records.length === 0) {
      for (const line of lines) {
        try {
          records.push(JSON.parse(line));
        } catch {
          rejectedLines++;
        }
      }
    }

    records.slice(0, 240).forEach((rec, idx) => {
      const normalized = normalizeIngestedTelemetryPayload(rec, {
        tick: idx,
        provenanceClass: 'IMPORTED_LOG_FILE',
        fallbackNodeId,
        defaultSourceLabel: filename,
      });
      if (normalized.ok) {
        samples.push(normalized.sample);
      } else {
        rejectedLines++;
      }
    });

    return {
      formatDetected: 'jsonl',
      samples,
      rejectedLines,
      warnings,
      summary: `Parsed ${samples.length} JSONL hardware telemetry frames from ${filename}${rejectedLines > 0 ? ` (${rejectedLines} skipped)` : ''}.`,
    };
  }

  // 2. CSV detection (nvidia-smi CSV or generic telemetry CSV)
  const headers = splitCsvLine(lines[0]).map((h) => h.toLowerCase().replace(/[^a-z0-9._-]+/g, '_'));
  const isNvidiaSmi =
    headers.some((h) => h.includes('memory.used') || h.includes('temperature.gpu') || h.includes('clocks.gr'));
  const formatDetected: TelemetryLogFormat = isNvidiaSmi ? 'nvidia_smi_csv' : 'generic_csv';

  const findCol = (patterns: string[]): number =>
    headers.findIndex((h) => patterns.some((p) => h === p || h.includes(p)));

  const colTs = findCol(['timestamp', 'time', 'ts']);
  const colNode = findCol(['node_id', 'nodeid', 'gpu_name', 'name', 'device']);
  const colVramUsedMb = findCol(['memory.used', 'vram_used_mb', 'mem_used_mib']);
  const colVramTotalMb = findCol(['memory.total', 'vram_total_mb', 'mem_total_mib']);
  const colVramUsedGb = findCol(['vram_used_gb', 'vramusedgb']);
  const colVramTotalGb = findCol(['vram_total_gb', 'vramtotalgb']);
  const colUnifiedGb = findCol(['unified_mem_used_gb', 'host_ram_gb', 'ram_used_gb']);
  const colTemp = findCol(['temperature.gpu', 'temperature_c', 'temp_c', 'temperature']);
  const colClock = findCol(['clocks.current.graphics', 'clocks.gr', 'clock_mhz', 'effective_clock_mhz']);
  const colPower = findCol(['power.draw', 'power_w', 'power_watts']);
  const colBw = findCol(['bandwidth_gbps', 'memory_bandwidth_gb_s', 'bw_gbs']);
  const colUtil = findCol(['utilization.gpu', 'gpu_util_pct', 'utilization.memory']);
  const colTok = findCol(['tok_per_s', 'decode_tok_sec', 'tokens_per_sec']);
  const colWorkload = findCol(['workload']);

  for (let i = 1; i < Math.min(lines.length, 241); i++) {
    const cells = splitCsvLine(lines[i]);
    const cell = (idx: number) => (idx >= 0 && idx < cells.length ? cells[idx] : undefined);

    const payload: TelemetryIngestInput = {
      timestamp: cell(colTs),
      node_id: cell(colNode) ?? (isNvidiaSmi ? 'rtx5070' : fallbackNodeId),
      workload: cell(colWorkload),
      vram_used_mb: parseOptionalFinite(cell(colVramUsedMb)),
      vram_total_mb: parseOptionalFinite(cell(colVramTotalMb)) ?? undefined,
      vram_used_gb: parseOptionalFinite(cell(colVramUsedGb)),
      vram_total_gb: parseOptionalFinite(cell(colVramTotalGb)) ?? undefined,
      unified_mem_used_gb: parseOptionalFinite(cell(colUnifiedGb)) ?? undefined,
      temperature_c: parseOptionalFinite(cell(colTemp)) ?? undefined,
      clock_mhz: parseOptionalFinite(cell(colClock)) ?? undefined,
      power_w: parseOptionalFinite(cell(colPower)) ?? undefined,
      bandwidth_gbps: parseOptionalFinite(cell(colBw)) ?? undefined,
      gpu_util_pct: parseOptionalFinite(cell(colUtil)) ?? undefined,
      tok_per_s: parseOptionalFinite(cell(colTok)) ?? undefined,
      source_label: filename,
    };

    const normalized = normalizeIngestedTelemetryPayload(payload, {
      tick: i - 1,
      provenanceClass: 'IMPORTED_LOG_FILE',
      fallbackNodeId: isNvidiaSmi ? 'rtx5070' : fallbackNodeId,
      defaultSourceLabel: filename,
    });
    if (normalized.ok) {
      samples.push(normalized.sample);
    } else {
      rejectedLines++;
    }
  }

  if (samples.length === 0) {
    warnings.push('No valid rows matched expected hardware telemetry columns (e.g. temperature.gpu, memory.used, temp_c).');
  }

  return {
    formatDetected,
    samples,
    rejectedLines,
    warnings,
    summary: `Parsed ${samples.length} ${isNvidiaSmi ? 'nvidia-smi CSV' : 'CSV'} telemetry frames from ${filename}${rejectedLines > 0 ? ` (${rejectedLines} skipped)` : ''}.`,
  };
}

export const SAMPLE_NVIDIA_SMI_CSV = [
  'timestamp, name, memory.used [MiB], memory.total [MiB], utilization.gpu [%], temperature.gpu, clocks.current.graphics [MHz], power.draw [W], tok_per_s',
  '2026/12/18 09:40:01, NVIDIA GeForce RTX 5070, 7420 MiB, 12288 MiB, 82 %, 64, 2512 MHz, 176.4 W, 119.2',
  '2026/12/18 09:40:02, NVIDIA GeForce RTX 5070, 7890 MiB, 12288 MiB, 86 %, 68, 2512 MHz, 189.1 W, 121.4',
  '2026/12/18 09:40:03, NVIDIA GeForce RTX 5070, 8640 MiB, 12288 MiB, 91 %, 73, 2490 MHz, 208.5 W, 117.8',
  '2026/12/18 09:40:04, NVIDIA GeForce RTX 5070, 9620 MiB, 12288 MiB, 94 %, 79, 2460 MHz, 226.0 W, 114.6',
  '2026/12/18 09:40:05, NVIDIA GeForce RTX 5070, 10840 MiB, 12288 MiB, 96 %, 84, 2345 MHz, 244.8 W, 106.3',
  '2026/12/18 09:40:06, NVIDIA GeForce RTX 5070, 11180 MiB, 12288 MiB, 95 %, 86, 2260 MHz, 248.2 W, 101.9',
  '2026/12/18 09:40:07, NVIDIA GeForce RTX 5070, 10410 MiB, 12288 MiB, 89 %, 81, 2475 MHz, 214.0 W, 115.2',
  '2026/12/18 09:40:08, NVIDIA GeForce RTX 5070, 9240 MiB, 12288 MiB, 85 %, 76, 2512 MHz, 195.6 W, 118.5',
].join('\n');

export const SAMPLE_M5_POWERMETRICS_JSONL = [
  JSON.stringify({ timestamp: '2026-12-18T09:42:01Z', node_id: 'm5_unified', workload: 'qlora_20g_train', vram_used_gb: 15.8, vram_total_gb: 24.0, unified_mem_used_gb: 19.2, bandwidth_gbps: 129.4, temp_c: 74.2, clock_mhz: 1450, power_w: 20.1, tok_per_s: 41.2 }),
  JSON.stringify({ timestamp: '2026-12-18T09:42:05Z', node_id: 'm5_unified', workload: 'qlora_20g_train', vram_used_gb: 17.4, vram_total_gb: 24.0, unified_mem_used_gb: 20.9, bandwidth_gbps: 134.8, temp_c: 82.6, clock_mhz: 1450, power_w: 22.8, tok_per_s: 40.5 }),
  JSON.stringify({ timestamp: '2026-12-18T09:42:09Z', node_id: 'm5_unified', workload: 'qlora_20g_train', vram_used_gb: 18.6, vram_total_gb: 24.0, unified_mem_used_gb: 22.1, bandwidth_gbps: 121.0, temp_c: 89.4, clock_mhz: 1240, power_w: 23.6, tok_per_s: 34.8 }),
  JSON.stringify({ timestamp: '2026-12-18T09:42:13Z', node_id: 'm5_unified', workload: 'qlora_20g_train', vram_used_gb: 18.9, vram_total_gb: 24.0, unified_mem_used_gb: 22.5, bandwidth_gbps: 108.5, temp_c: 93.8, clock_mhz: 1085, power_w: 21.4, tok_per_s: 29.6 }),
  JSON.stringify({ timestamp: '2026-12-18T09:42:17Z', node_id: 'm5_unified', workload: 'qlora_20g_train', vram_used_gb: 18.7, vram_total_gb: 24.0, unified_mem_used_gb: 22.3, bandwidth_gbps: 104.2, temp_c: 95.1, clock_mhz: 1012, power_w: 19.9, tok_per_s: 27.9 }),
].join('\n');

export function generateCollectorScript(
  target: CollectorTargetId,
  bridgeBaseUrl = 'http://localhost:3000'
): CollectorScriptArtifact {
  const safeBase = bridgeBaseUrl.replace(/\/+$/, '');
  const endpoint = `${safeBase}/api/telemetry/ingest`;

  if (target === 'rtx5070_nvidia_smi') {
    return {
      target,
      title: 'RTX 5070 / CUDA Collector (nvidia-smi)',
      osLabel: 'Linux / Windows (Python 3.10+)',
      filename: 'collect_rtx5070_telemetry.py',
      language: 'python',
      runCommand: 'python3 collect_rtx5070_telemetry.py --bridge',
      code: `#!/usr/bin/env python3
"""Stream real nvidia-smi VRAM, clocks, power & thermals to UMEP HTTP Bridge or JSONL."""
import argparse, json, subprocess, time, urllib.request
from datetime import datetime, timezone

ENDPOINT = "${endpoint}"
QUERY = "memory.used,memory.total,utilization.gpu,temperature.gpu,clocks.current.graphics,power.draw"

def sample_nvidia_smi():
    out = subprocess.check_output(
        ["nvidia-smi", f"--query-gpu={QUERY}", "--format=csv,noheader,nounits"],
        text=True,
    ).strip().splitlines()[0]
    mem_used, mem_total, util, temp, clk, pwr = [float(x.strip()) for x in out.split(",")]
    return {
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "node_id": "rtx5070",
        "workload": "decode_int4_awq",
        "vram_used_mb": mem_used,
        "vram_total_mb": mem_total,
        "gpu_util_pct": util,
        "temperature_c": temp,
        "clock_mhz": clk,
        "power_w": pwr,
        "source_label": "nvidia-smi-live",
    }

def main():
    p = argparse.ArgumentParser()
    p.add_argument("--bridge", action="store_true", help="POST samples to UMEP HTTP Bridge")
    p.add_argument("--out", default="rtx5070_telemetry.jsonl", help="Local JSONL log path")
    p.add_argument("--interval", type=float, default=1.0)
    args = p.parse_args()
    with open(args.out, "a", encoding="utf-8") as f:
        while True:
            rec = sample_nvidia_smi()
            f.write(json.dumps(rec) + "\\n")
            f.flush()
            if args.bridge:
                req = urllib.request.Request(
                    ENDPOINT,
                    data=json.dumps(rec).encode("utf-8"),
                    headers={"Content-Type": "application/json"},
                    method="POST",
                )
                with urllib.request.urlopen(req, timeout=3) as resp:
                    print(f"[{rec['timestamp']}] HTTP {resp.status} · {rec['vram_used_mb']:.0f} MiB · {rec['temperature_c']:.1f}C")
            time.sleep(args.interval)

if __name__ == "__main__":
    main()
`,
    };
  }

  if (target === 'm5_powermetrics') {
    return {
      target,
      title: 'Apple Silicon M5 Collector (powermetrics + vm_stat)',
      osLabel: 'macOS (Zsh / Python 3)',
      filename: 'collect_m5_telemetry.py',
      language: 'python',
      runCommand: 'sudo python3 collect_m5_telemetry.py --bridge',
      code: `#!/usr/bin/env python3
"""Collect real macOS Apple Silicon unified memory, GPU freq & thermal pressure."""
import argparse, json, re, subprocess, time, urllib.request
from datetime import datetime, timezone

ENDPOINT = "${endpoint}"

def read_unified_mem_gb():
    out = subprocess.check_output(["vm_stat"], text=True)
    page_match = re.search(r"page size of (\\d+) bytes", out)
    page_size = int(page_match.group(1)) if page_match else 16384
    active = sum(
        int(m.group(1))
        for key in ("Pages active", "Pages wired down", "Pages occupied by compressor")
        for m in [re.search(rf"{key}:\\s+(\\d+)", out)]
        if m
    )
    return round((active * page_size) / (1024 ** 3), 2)

def sample_powermetrics():
    out = subprocess.check_output(
        ["powermetrics", "-n", "1", "-i", "500", "--samplers", "gpu_power,thermal"],
        text=True,
    )
    freq = re.search(r"GPU HW active frequency:\\s+(\\d+)\\s+MHz", out)
    pwr = re.search(r"GPU Power:\\s+(\\d+)\\s+mW", out)
    pressure = re.search(r"Current pressure level:\\s+(\\w+)", out)
    temp_map = {"Nominal": 66.0, "Fair": 82.0, "Serious": 91.0, "Critical": 97.0}
    unified_gb = read_unified_mem_gb()
    return {
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "node_id": "m5_unified",
        "workload": "qlora_20g_train",
        "vram_used_gb": round(min(24.0, unified_gb * 0.78), 2),
        "vram_total_gb": 24.0,
        "unified_mem_used_gb": unified_gb,
        "clock_mhz": int(freq.group(1)) if freq else 1380,
        "power_w": round(int(pwr.group(1)) / 1000.0, 1) if pwr else 18.5,
        "temperature_c": temp_map.get(pressure.group(1) if pressure else "Nominal", 68.0),
        "source_label": "powermetrics-live",
    }

def main():
    p = argparse.ArgumentParser()
    p.add_argument("--bridge", action="store_true")
    p.add_argument("--out", default="m5_telemetry.jsonl")
    args = p.parse_args()
    with open(args.out, "a", encoding="utf-8") as f:
        while True:
            rec = sample_powermetrics()
            f.write(json.dumps(rec) + "\\n")
            f.flush()
            if args.bridge:
                req = urllib.request.Request(
                    ENDPOINT,
                    data=json.dumps(rec).encode("utf-8"),
                    headers={"Content-Type": "application/json"},
                    method="POST",
                )
                with urllib.request.urlopen(req, timeout=3) as resp:
                    print(f"[{rec['timestamp']}] HTTP {resp.status} · Unified {rec['unified_mem_used_gb']} GB · {rec['temperature_c']}C")
            time.sleep(1.0)

if __name__ == "__main__":
    main()
`,
    };
  }

  return {
    target,
    title: 'HP Slim 32G CPU Worker Collector (/proc/meminfo)',
    osLabel: 'Linux / WSL2 (Bash + curl)',
    filename: 'collect_hp_slim_cpu.sh',
    language: 'bash',
    runCommand: 'bash collect_hp_slim_cpu.sh',
    code: `#!/usr/bin/env bash
# Stream host RAM, CPU clock & thermal zone to UMEP HTTP Bridge (vram_used_gb=null)
set -euo pipefail
ENDPOINT="${endpoint}"
OUT_FILE="hp_slim_telemetry.jsonl"

while true; do
  TS="$(date -u +"%Y-%m-%dT%H:%M:%SZ")"
  MEM_TOTAL_KB=$(awk '/MemTotal/ {print $2}' /proc/meminfo)
  MEM_AVAIL_KB=$(awk '/MemAvailable/ {print $2}' /proc/meminfo)
  MEM_USED_GB=$(awk -v t="$MEM_TOTAL_KB" -v a="$MEM_AVAIL_KB" 'BEGIN {printf "%.2f", (t-a)/1048576}')
  TEMP_C=$(awk '{printf "%.1f", $1/1000}' /sys/class/thermal/thermal_zone0/temp 2>/dev/null || echo "58.0")
  CLK_MHZ=$(awk -F: '/cpu MHz/ {sum+=$2; n++} END {if(n>0) printf "%.0f", sum/n; else print 3400}' /proc/cpuinfo)

  PAYLOAD=$(printf '{"timestamp":"%s","node_id":"hp_slim","workload":"decode_int4_awq","vram_used_gb":null,"unified_mem_used_gb":%s,"temperature_c":%s,"clock_mhz":%s,"source_label":"proc-cpu-live"}' \\
    "$TS" "$MEM_USED_GB" "$TEMP_C" "$CLK_MHZ")

  echo "$PAYLOAD" >> "$OUT_FILE"
  curl -fsS -X POST "$ENDPOINT" -H "Content-Type: application/json" -d "$PAYLOAD" >/dev/null || true
  sleep 1
done
`,
  };
}
