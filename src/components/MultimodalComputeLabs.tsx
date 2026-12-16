import React, { useState } from 'react';
import { Eye, Server, Shield, Cpu, CheckCircle2, AlertTriangle, Layers } from 'lucide-react';
import { HARDWARE_NODES } from '../engine/contracts';

export const MultimodalInferenceLab: React.FC = () => {
  const [selectedModality, setSelectedModality] = useState<'vlm' | 'audio_speech' | 'video'>('vlm');
  const [evrdChecked, setEvrdChecked] = useState(false);

  const manifests = {
    vlm: {
      name: 'Qwen2.5-VL-7B-MLX-4bit (Vision-Language)',
      encoders: 'SigLIP-So400M Vision Tower (FP16) + 2-Layer MLP Spatial Projector',
      backbone: 'Qwen2.5-7B GQA Transformer (Affine 4-bit g=64)',
      tokenBudget: 'Dynamic resolution tiling (256–1,280 image tokens/frame)',
      m5Note: 'Fits within 24 GB M5 Metal ceiling at 4K context (~7.4 GB peak).',
    },
    audio_speech: {
      name: 'Whisper-Large-v3-Turbo + Speech Adapter',
      encoders: '128-Mel Spectrogram Conformer Encoder (FP16) + Temporal Downsampler',
      backbone: 'Text Decoder + Neural Audio Codec Projector',
      tokenBudget: '50 audio frames/sec -> 12.5 aligned tokens/sec',
      m5Note: 'Audio encoder can offload to Core ML inference while backbone trains via MLX.',
    },
    video: {
      name: 'Unified Omni-Video Temporal Prototype',
      encoders: 'Keyframe ViT + 3D Spatio-Temporal RoPE Projector',
      backbone: 'Hybrid Transformer + Sliding-Window KV Compression',
      tokenBudget: '1 fps keyframe sampling, 196 tokens/frame (max 32 frames local)',
      m5Note: 'Requires --grad-checkpoint and batch=1 on 32 GB M5; multi-minute clips route to cloud.',
    },
  };

  const activeManifest = manifests[selectedModality];

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-200 dark:border-slate-800 pb-5">
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
          09. Multimodal &amp; Inference · Sub-Engines 11 (Multimodal) &amp; 14 (Inference Verification)
        </p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-50">
          Multimodal Architecture Manifests &amp; EVR-Universe Serving Handoff
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400 max-w-3xl">
          Inspect multi-encoder and projector alignment manifests, and verify continuous-batching,
          KV-cache quantization, and speculative decoding contracts before handing serving control to
          EVR-universe (<span className="font-mono">evrd</span>).
        </p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <section className="xl:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <Eye className="w-4 h-4 text-blue-700 dark:text-blue-400" />
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
                Multi-Encoder &amp; Projector Manifest
              </h2>
            </div>
            <div className="flex gap-1.5">
              {(['vlm', 'audio_speech', 'video'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setSelectedModality(m)}
                  className={`px-2.5 py-1 text-xs rounded transition-colors ${
                    selectedModality === m
                      ? 'bg-blue-700 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  {m === 'vlm' ? 'Vision' : m === 'audio_speech' ? 'Audio' : 'Video'}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3 text-xs">
            <div>
              <div className="text-slate-500 dark:text-slate-400">Composite Subject</div>
              <div className="font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                {activeManifest.name}
              </div>
            </div>
            <div>
              <div className="text-slate-500 dark:text-slate-400">Modality Encoders &amp; Projector</div>
              <div className="text-slate-800 dark:text-slate-200 mt-0.5">{activeManifest.encoders}</div>
            </div>
            <div>
              <div className="text-slate-500 dark:text-slate-400">Language Backbone</div>
              <div className="text-slate-800 dark:text-slate-200 mt-0.5">{activeManifest.backbone}</div>
            </div>
            <div>
              <div className="text-slate-500 dark:text-slate-400">Alignment Token Budget</div>
              <div className="font-mono text-slate-800 dark:text-slate-200 mt-0.5">
                {activeManifest.tokenBudget}
              </div>
            </div>
            <div className="p-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded text-slate-700 dark:text-slate-300">
              {activeManifest.m5Note}
            </div>
          </div>
        </section>

        <section className="xl:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <Server className="w-4 h-4 text-blue-700 dark:text-blue-400" />
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
                Inference Verification Harness → EVR-Universe (evrd)
              </h2>
            </div>
            <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
              Strict Boundary
            </span>
          </div>

          <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
            UMEP validates decoding stability, KV-cache quantization drift (BF16 vs Q8_0), structured
            JSON grammar adherence, and TOK-001 speculative draft acceptance, then exports immutable
            ModelWeightArtifact + OperatorCapabilityBundle references to{' '}
            <span className="font-mono text-slate-800 dark:text-slate-200">evrd</span> for production
            serving without duplicating a production inference daemon inside UMEP Core.
          </p>

          <div className="grid grid-cols-2 gap-3 text-xs font-mono tabular-nums">
            <div className="p-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded">
              <div className="text-slate-500 dark:text-slate-400 font-sans">Continuous Batching</div>
              <div className="mt-1 text-slate-900 dark:text-slate-100">PagedAttention / MLX KV</div>
            </div>
            <div className="p-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded">
              <div className="text-slate-500 dark:text-slate-400 font-sans">Speculative Acceptance</div>
              <div className="mt-1 text-slate-900 dark:text-slate-100">78.4% (γ=4 · TOK-001 OK)</div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setEvrdChecked(true)}
            className="w-full px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 rounded-lg transition-colors"
          >
            Run evrd Handoff Contract Dry-Run
          </button>

          {evrdChecked && (
            <div className="p-3 text-xs bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded text-emerald-900 dark:text-emerald-200 flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                evrd handoff manifest validated: SHA-256 weight lock, TOK-001 canonical hash, and
                COMP-001 active operational evidence confirmed.
              </span>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};

const M5_COMPUTE_BLOCKS = [
  {
    block: 'CPU (10-Core: 4 Super + 6 Efficiency)',
    specs: '153 GB/s shared LPDDR5X',
    role: 'Tokenization, JSONL parsing, scalar fallbacks',
    limitation: 'Impractical throughput for multi-billion-parameter backprop',
  },
  {
    block: 'Apple Neural Engine (ANE · 16-Core NPU)',
    specs: '~32 MB on-chip SRAM · F16 only',
    role: 'Inference-only via Core ML; ignored by MLX',
    limitation: 'No public backprop API; private _ANEClient hacks hit ~5–9% util, <=110M ceiling',
  },
  {
    block: 'M5 GPU + Neural Accelerators (NAX)',
    specs: '8- or 10-core GPU · Tensor unit per core',
    role: 'Primary local training engine via MLX + Metal 4 TensorOps',
    limitation: 'Requires macOS 26.2+; ~24 GB default wired cap (26 GB sysctl); Air ~32% thermal throttle',
  },
];

const CLOUD_BREAKEVEN_ROWS = [
  {
    target: 'Local Apple M5 (32 GB Unified)',
    vramBw: '32 GB (~24 GB cap) · 153 GB/s',
    rate: '$0.00 / hr (owned)',
    speed: '~55–194 tok/s (model dependent)',
    bestFor: 'Private data, rapid <15K-sample QLoRA/DoRA, interactive prototyping',
  },
  {
    target: 'RTX 4090 / 5090 (Cloud Spot)',
    vramBw: '24–32 GB · 1,008–1,792 GB/s',
    rate: '$0.35 – $0.85 / hr',
    speed: '6–12x faster than M5',
    bestFor: '50K+ sample SFT, DPO, GRPO, or multi-epoch sweeps (>6 hr on M5)',
  },
  {
    target: 'NVIDIA A100 (80 GB SXM)',
    vramBw: '80 GB HBM2e · 2,039 GB/s',
    rate: '$1.10 – $1.75 / hr',
    speed: '12–18x faster than M5',
    bestFor: 'Full-weight BF16 fine-tuning (13 GB checkpoint needs ~107–114 GB across 2x or ZeRO)',
  },
  {
    target: 'NVIDIA H100 / H200 (80–141 GB)',
    vramBw: '80–141 GB HBM3e · 3.35–4.8 TB/s',
    rate: '$2.20 – $3.80 / hr',
    speed: '22–35x faster than M5',
    bestFor: 'Single-GPU full-weight 13 GB checkpoint retraining, FP8 pretraining, long-context RL',
  },
];

export const ComputeIsolationLab: React.FC = () => {
  const [selectedSandbox, setSelectedSandbox] = useState<'macos_seatbelt' | 'linux_bwrap'>(
    'macos_seatbelt'
  );
  const [pthAuditRun, setPthAuditRun] = useState(false);

  const sbplSnippet = `(version 1)
(deny default)
(import "bsd.sb")
;; Parameterized macOS Tahoe (26.2) Seatbelt Profile (ISO-001)
;; Research Lab: zero outbound IP egress; lease-scoped Metal UDS only
(allow mach-lookup
  (global-name "com.apple.MTLCompilerService")
  (global-name "com.apple.windowserver.active"))
(allow iokit-open
  (iokit-user-client-class "AGXAccelerator")
  (iokit-user-client-class "IOSurfaceRootUserClient"))
(allow file-read* (subpath (param "RO_BASE_ENV")))
(allow file-read* (subpath (param "RO_CAS_INPUT")))
(allow file-read* file-write* (subpath (param "RW_JOB_STAGING")))
(deny network-outbound (remote ip))`;

  const bwrapSnippet = `# Arch Linux RTX 5070 12 GB Sandbox (ISO-001: bwrap + Landlock + seccomp)
# Device scoping via mount namespace + Landlock; seccomp blocks high-risk syscalls only
bwrap \\
  --unshare-net --unshare-pid --die-with-parent \\
  --ro-bind /opt/umep/envs/base-cuda128-sha256_4d19 /env \\
  --ro-bind /var/umep/cas/objects /cas \\
  --bind /var/umep/cas/.staging/lease-069 /staging \\
  --dev-bind /dev/nvidia0 /dev/nvidia0 \\
  --dev-bind /dev/nvidiactl /dev/nvidiactl \\
  --dev-bind /dev/nvidia-uvm /dev/nvidia-uvm \\
  --dev-bind /dev/nvidia-uvm-tools /dev/nvidia-uvm-tools \\
  -- /env/bin/python -I -m umep_worker --lease lease-069`;

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-200 dark:border-slate-800 pb-5">
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
          10. Compute &amp; Isolation · ISO-001 OS Sandboxing, ENV-001 Immutable COW Layers &amp; M5 Hardware Envelope
        </p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-50">
          Hardware Nodes, M5 vs Cloud Math &amp; OS Isolation Policies
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400 max-w-3xl">
          Single-host task-level routing across local accelerators without cross-LAN tensor sharding.
          Multi-node execution delegates cleanly to SovereignGrid.
        </p>
      </div>

      {/* Hardware Node Inventory */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {HARDWARE_NODES.map((node) => (
          <div
            key={node.id}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-5 space-y-3"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-sm font-semibold text-slate-900 dark:text-slate-50">
                  {node.name}
                </div>
                <div className="text-xs font-mono text-slate-500 dark:text-slate-400 mt-0.5">
                  {node.osVersion}
                </div>
              </div>
              <span className="text-xs font-mono text-blue-700 dark:text-blue-400 shrink-0">
                {node.backend}
              </span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400">{node.role}</p>
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 text-xs space-y-1 font-mono tabular-nums text-slate-600 dark:text-slate-300">
              <div>Mem: {node.memoryLabel}</div>
              <div>Bandwidth: {node.bandwidthGbPerSec} GB/s · COW: {node.filesystemCloneMode}</div>
              <div>
                Leases: {node.activeLeases}/{node.maxConcurrentLeases} · Driver: {node.sandboxDriver}
              </div>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
              {node.notes}
            </p>
          </div>
        ))}
      </div>

      {/* M5 Compute Blocks + Local vs Cloud Break-Even */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center gap-2">
            <Cpu className="w-4 h-4 text-blue-700 dark:text-blue-400" />
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
              Apple M5 Die Architecture: GPU Neural Accelerators vs ANE vs CPU
            </h2>
          </div>
          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {M5_COMPUTE_BLOCKS.map((row) => (
              <div key={row.block} className="px-5 py-3.5 space-y-1 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-slate-900 dark:text-slate-100">{row.block}</span>
                  <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">{row.specs}</span>
                </div>
                <div className="text-slate-700 dark:text-slate-300">{row.role}</div>
                <div className="text-slate-500 dark:text-slate-400">Bottleneck: {row.limitation}</div>
              </div>
            ))}
          </div>
        </section>

        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center gap-2">
            <Layers className="w-4 h-4 text-blue-700 dark:text-blue-400" />
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
              Local M5 (32 GB) vs Cloud GPU Break-Even Guide
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-950 text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="px-4 py-2.5 font-medium">Hardware</th>
                  <th className="px-3 py-2.5 font-medium">Rate</th>
                  <th className="px-4 py-2.5 font-medium">Recommended Threshold</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {CLOUD_BREAKEVEN_ROWS.map((r) => (
                  <tr key={r.target}>
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-900 dark:text-slate-100">{r.target}</div>
                      <div className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                        {r.vramBw}
                      </div>
                    </td>
                    <td className="px-3 py-3 font-mono tabular-nums text-slate-700 dark:text-slate-300 whitespace-nowrap">
                      {r.rate}
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{r.bestFor}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {/* ISO-001 Sandbox Profiles + ENV-001 3-Layer COW & .pth Auditor */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <section className="xl:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Shield className="w-4 h-4 text-blue-700 dark:text-blue-400" />
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
                ISO-001 OS-Native GPU-Aware Sandbox Profile
              </h2>
            </div>
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => setSelectedSandbox('macos_seatbelt')}
                className={`px-2.5 py-1 text-xs rounded transition-colors ${
                  selectedSandbox === 'macos_seatbelt'
                    ? 'bg-blue-700 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                }`}
              >
                macOS Tahoe SBPL
              </button>
              <button
                type="button"
                onClick={() => setSelectedSandbox('linux_bwrap')}
                className={`px-2.5 py-1 text-xs rounded transition-colors ${
                  selectedSandbox === 'linux_bwrap'
                    ? 'bg-blue-700 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                }`}
              >
                Arch bwrap + Landlock
              </button>
            </div>
          </div>
          <pre className="p-4 text-[11px] font-mono leading-relaxed text-slate-800 dark:text-slate-200 bg-slate-50 dark:bg-slate-950 overflow-x-auto">
            {selectedSandbox === 'macos_seatbelt' ? sbplSnippet : bwrapSnippet}
          </pre>
        </section>

        <section className="xl:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-5 space-y-4">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-50 border-b border-slate-200 dark:border-slate-800 pb-3">
            ENV-001 Immutable 3-Layer uv COW &amp; .pth Hook Auditor
          </h2>
          <div className="space-y-2.5 text-xs">
            <div className="p-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded">
              <div className="font-semibold text-slate-900 dark:text-slate-100">
                Layer 1: Immutable Base Runtime (Read-Only)
              </div>
              <div className="text-slate-600 dark:text-slate-400 mt-0.5">
                Pinned Python 3.12 + MLX 0.24.2 / PyTorch 2.6 + CUDA 12.8. Mounted read-only into
                every worker; hash-verified at launch.
              </div>
            </div>
            <div className="p-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded">
              <div className="font-semibold text-slate-900 dark:text-slate-100">
                Layer 2: Capability Delta Layer (APFS clone / Btrfs reflink)
              </div>
              <div className="text-slate-600 dark:text-slate-400 mt-0.5">
                Content-addressed per OperatorCapabilityBundle; zero duplication of 4+ GB framework
                binaries.
              </div>
            </div>
            <div className="p-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded">
              <div className="font-semibold text-slate-900 dark:text-slate-100">
                Layer 3: Disposable Per-Job Workspace (RW Staging)
              </div>
              <div className="text-slate-600 dark:text-slate-400 mt-0.5">
                Scrubbed via <span className="font-mono">env_clear</span> + <span className="font-mono">python -I</span>{' '}
                (isolated mode). Destroyed after CAS-001 commit or lease expiry.
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setPthAuditRun(true)}
            className="w-full px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 rounded-lg transition-colors"
          >
            Audit site-packages for Unauthorized .pth / sitecustomize Hooks
          </button>

          {pthAuditRun ? (
            <div className="p-3 text-xs bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded text-emerald-900 dark:text-emerald-200 flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                Audit clean across all 3 nodes: 0 unauthorized <span className="font-mono">.pth</span>{' '}
                executable hooks, 0 <span className="font-mono">sitecustomize.py</span> injections,
                isolated interpreter flag <span className="font-mono">-I</span> enforced.
              </span>
            </div>
          ) : (
            <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>Run startup-hook audit before promoting Research Lab Python bundles.</span>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
