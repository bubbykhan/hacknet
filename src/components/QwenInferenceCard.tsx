import {
  Activity,
  Calculator,
  Check,
  ChevronDown,
  ChevronUp,
  Code2,
  Copy,
  Play,
  Square,
} from 'lucide-react';
import { FormEvent, useEffect, useRef, useState } from 'react';
import {
  DEFAULT_QWEN_ENDPOINT,
  probeQwenServer,
  QWEN_MODELS,
  QwenCompletionResult,
  QwenFamily,
  QwenProbeResult,
  QwenSize,
  resolveModelName,
  runQwenPrompt,
} from '../services/qwenClient';
import { LogTone } from '../types/hacknet';
import { copyToClipboard, safeGet, safeSet } from '../utils/storage';

interface QwenInferenceCardProps {
  onLogEvent?: (message: string, tone: LogTone) => void;
}

const ENDPOINT_STORAGE_KEY = 'hacknet_qwen_endpoint';
const MODEL_STORAGE_KEY = 'hacknet_qwen_model';

export function QwenInferenceCard({ onLogEvent }: QwenInferenceCardProps) {
  const [endpoint, setEndpoint] = useState(() =>
    safeGet(ENDPOINT_STORAGE_KEY, DEFAULT_QWEN_ENDPOINT)
  );
  const [selectedId, setSelectedId] = useState(() => {
    const saved = safeGet(MODEL_STORAGE_KEY, QWEN_MODELS[0].id);
    return QWEN_MODELS.some((m) => m.id === saved) ? saved : QWEN_MODELS[0].id;
  });

  const [probe, setProbe] = useState<QwenProbeResult>({
    online: false,
    apiStyle: 'unknown',
    models: [],
    latencyMs: null,
    detail: 'Not checked yet',
  });
  const [probing, setProbing] = useState(false);

  const [prompt, setPrompt] = useState('');
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<QwenCompletionResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copiedReply, setCopiedReply] = useState(false);
  const [copiedCmd, setCopiedCmd] = useState<string | null>(null);
  const [showSetup, setShowSetup] = useState(true);

  const abortRef = useRef<AbortController | null>(null);

  const selectedModel =
    QWEN_MODELS.find((m) => m.id === selectedId) ?? QWEN_MODELS[0];
  const resolvedName = resolveModelName(
    selectedModel,
    probe.apiStyle,
    probe.models
  );

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const selectFamilySize = (family: QwenFamily, size: QwenSize) => {
    const next = QWEN_MODELS.find((m) => m.family === family && m.size === size);
    if (!next) return;
    setSelectedId(next.id);
    safeSet(MODEL_STORAGE_KEY, next.id);
  };

  const handleCheck = async () => {
    const cleaned = endpoint.trim();
    safeSet(ENDPOINT_STORAGE_KEY, cleaned);
    setProbing(true);
    setError(null);
    const nextProbe = await probeQwenServer(cleaned);
    setProbe(nextProbe);
    setProbing(false);
    onLogEvent?.(
      nextProbe.online
        ? `Qwen endpoint online (${nextProbe.models.length} models)`
        : `Qwen endpoint offline`,
      nextProbe.online ? 'success' : 'secondary'
    );
  };

  const handleRun = async (e: FormEvent) => {
    e.preventDefault();
    if (!prompt.trim() || running) return;

    const cleaned = endpoint.trim();
    safeSet(ENDPOINT_STORAGE_KEY, cleaned);

    if (abortRef.current) abortRef.current.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setRunning(true);
    setError(null);

    try {
      const completion = await runQwenPrompt({
        endpoint: cleaned,
        apiStyle: probe.apiStyle,
        modelName: resolvedName,
        family: selectedModel.family,
        prompt,
        signal: controller.signal,
      });
      setResult(completion);
      onLogEvent?.(
        `Qwen reply (${completion.modelUsed}, ${completion.latencyMs}ms)`,
        'success'
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Inference request failed.';
      setError(msg);
      onLogEvent?.(`Qwen error: ${msg.slice(0, 80)}`, 'error');
    } finally {
      setRunning(false);
      abortRef.current = null;
    }
  };

  const handleStop = () => {
    abortRef.current?.abort();
    setRunning(false);
    setError('Request cancelled.');
  };

  const handleCopyReply = async () => {
    if (!result?.text) return;
    if (await copyToClipboard(result.text)) {
      setCopiedReply(true);
      window.setTimeout(() => setCopiedReply(false), 1800);
    }
  };

  const ollamaCmd = `OLLAMA_HOST=0.0.0.0:11434 OLLAMA_ORIGINS="*" ollama serve\nollama pull ${selectedModel.ollamaTag}`;
  const vllmCmd = `python -m vllm.entrypoints.openai.api_server \\\n  --model ${selectedModel.hfId} \\\n  --host 0.0.0.0 --port 8001`;
  const lmStudioHint = `1. Download ${selectedModel.label} in LM Studio\n2. Developer -> Local Server -> Start (port 1234)\n3. Enable CORS and set endpoint to http://<LAN-IP>:1234`;

  const handleCopySnippet = async (key: string, text: string) => {
    if (await copyToClipboard(text)) {
      setCopiedCmd(key);
      window.setTimeout(() => setCopiedCmd(null), 1800);
    }
  };

  const placeholderText =
    selectedModel.family === 'math'
      ? 'e.g. Calculate entropy bits and search space size for a 12-char alphanumeric WPA3 passphrase...'
      : 'e.g. Review this WPA3 hostapd.conf snippet for insecure fallback settings...';

  return (
    <section
      className="bg-dark-surface-container-lowest border border-dark-outline-variant rounded-[10px] p-gutter-md flex flex-col gap-gutter-sm"
      aria-label="Qwen2.5 Math and Coder Engine"
    >
      <header className="flex items-start justify-between gap-gutter-sm">
        <div className="flex flex-col gap-gutter-xs min-w-0">
          <h1 className="font-headline text-headline-md text-dark-on-surface">
            Qwen2.5 Engine
          </h1>
          <p className="font-body text-body-sm text-dark-on-surface-variant">
            Self-hosted Coder &amp; Math models (7B / 72B)
          </p>
        </div>
        <span
          role="status"
          className={`inline-flex items-center px-gutter-sm py-0.5 border rounded-sm font-mono text-mono-sm uppercase shrink-0 ${
            probe.online
              ? 'border-success/50 text-success bg-dark-surface-container-low'
              : 'border-dark-outline-variant text-dark-on-surface-variant bg-dark-surface-variant'
          }`}
        >
          {probing ? 'Checking' : probe.online ? 'Online' : 'Offline'}
        </span>
      </header>

      {/* Family selector: Coder vs Math */}
      <div className="grid grid-cols-2 gap-gutter-xs" role="group" aria-label="Model family">
        <button
          type="button"
          onClick={() => selectFamilySize('coder', selectedModel.size)}
          className={`inline-flex items-center justify-center gap-gutter-xs py-gutter-xs px-gutter-sm rounded border font-label text-label-sm cursor-pointer transition-colors duration-100 ${
            selectedModel.family === 'coder'
              ? 'bg-dark-primary text-dark-on-primary border-dark-primary'
              : 'bg-dark-surface-container-low text-dark-on-surface-variant border-dark-outline-variant hover:text-dark-on-surface'
          }`}
        >
          <Code2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>Qwen2.5-Coder</span>
        </button>
        <button
          type="button"
          onClick={() => selectFamilySize('math', selectedModel.size)}
          className={`inline-flex items-center justify-center gap-gutter-xs py-gutter-xs px-gutter-sm rounded border font-label text-label-sm cursor-pointer transition-colors duration-100 ${
            selectedModel.family === 'math'
              ? 'bg-dark-primary text-dark-on-primary border-dark-primary'
              : 'bg-dark-surface-container-low text-dark-on-surface-variant border-dark-outline-variant hover:text-dark-on-surface'
          }`}
        >
          <Calculator className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>Qwen2.5-Math</span>
        </button>
      </div>

      {/* Size selector: 7B vs 72B */}
      <div className="grid grid-cols-2 gap-gutter-xs" role="group" aria-label="Model parameter size">
        {(['7b', '72b'] as QwenSize[]).map((size) => {
          const active = selectedModel.size === size;
          return (
            <button
              key={size}
              type="button"
              onClick={() => selectFamilySize(selectedModel.family, size)}
              className={`py-1 px-gutter-sm rounded border font-mono text-mono-sm uppercase cursor-pointer transition-colors duration-100 ${
                active
                  ? 'border-dark-primary text-dark-primary bg-dark-surface-container-low'
                  : 'border-dark-outline-variant text-dark-on-surface-variant bg-dark-surface-container-lowest hover:bg-dark-surface-container-low'
              }`}
            >
              {size} Instruct
            </button>
          );
        })}
      </div>

      <p className="font-body text-body-sm text-dark-outline leading-snug">
        {selectedModel.description} · target tag:{' '}
        <span className="font-mono text-dark-on-surface">{resolvedName}</span>
      </p>

      {/* Self-hosted endpoint row (no API key field) */}
      <div className="flex flex-col gap-gutter-xs">
        <label
          htmlFor="qwen-endpoint"
          className="font-label text-label-sm text-dark-on-surface-variant"
        >
          Inference Endpoint (Ollama / vLLM / LM Studio)
        </label>
        <div className="flex items-center gap-gutter-xs">
          <input
            id="qwen-endpoint"
            type="url"
            maxLength={240}
            value={endpoint}
            onChange={(e) => setEndpoint(e.target.value)}
            placeholder="http://localhost:11434"
            className="flex-1 min-w-0 px-gutter-sm py-gutter-xs bg-dark-surface-container-low border border-dark-outline-variant rounded font-mono text-mono-sm text-dark-on-surface placeholder:text-dark-outline focus:border-dark-primary focus:outline-none"
          />
          <button
            type="button"
            onClick={() => void handleCheck()}
            disabled={probing}
            className="inline-flex items-center justify-center gap-1 px-gutter-sm py-gutter-xs rounded border border-dark-outline-variant bg-dark-surface-container-low text-dark-primary font-label text-label-sm hover:bg-dark-surface-container cursor-pointer shrink-0 disabled:opacity-60"
          >
            <Activity className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{probing ? '...' : 'Check'}</span>
          </button>
        </div>
        <span className="font-mono text-mono-sm text-dark-outline break-words">
          {probe.detail}
          {probe.latencyMs !== null ? ` · ${probe.latencyMs}ms` : ''}
        </span>
      </div>

      {/* Real loaded models returned by server */}
      {probe.models.length > 0 && (
        <div className="bg-dark-surface-container-low border border-dark-outline-variant rounded p-gutter-xs flex flex-col gap-1">
          <span className="font-label text-label-sm text-dark-on-surface-variant">
            Loaded on server
          </span>
          <div className="flex flex-wrap gap-1">
            {probe.models.slice(0, 8).map((m) => (
              <span
                key={m}
                className="font-mono text-[10px] px-1.5 py-0.5 rounded border border-dark-outline-variant bg-dark-surface-container-lowest text-dark-on-surface"
              >
                {m}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Prompt Form */}
      <form onSubmit={(e) => void handleRun(e)} className="flex flex-col gap-gutter-xs">
        <label
          htmlFor="qwen-prompt"
          className="font-label text-label-sm text-dark-on-surface-variant"
        >
          Defensive Analysis Prompt
        </label>
        <textarea
          id="qwen-prompt"
          rows={3}
          maxLength={4000}
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder={placeholderText}
          className="w-full px-gutter-sm py-gutter-xs bg-dark-surface-container-low border border-dark-outline-variant rounded text-body-sm text-dark-on-surface placeholder:text-dark-outline focus:border-dark-primary focus:outline-none resize-y"
        />

        <div className="flex items-center gap-gutter-xs">
          <button
            type="submit"
            disabled={running || !prompt.trim()}
            className="flex-1 inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-sm bg-dark-primary text-dark-on-primary rounded font-label text-label-lg hover:bg-dark-primary-container hover:text-dark-on-primary-container transition-colors duration-100 ease-out cursor-pointer disabled:opacity-60"
          >
            <Play className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{running ? 'Generating...' : `Run ${selectedModel.label}`}</span>
          </button>

          {running && (
            <button
              type="button"
              onClick={handleStop}
              aria-label="Cancel inference"
              className="inline-flex items-center justify-center gap-1 px-gutter-sm py-gutter-sm rounded border border-dark-error text-dark-error font-label text-label-sm hover:bg-dark-surface-container-low cursor-pointer shrink-0"
            >
              <Square className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Stop</span>
            </button>
          )}
        </div>
      </form>

      {/* Real error state */}
      {error && (
        <div
          role="alert"
          className="bg-dark-surface-container-low border border-dark-error/60 rounded p-gutter-sm font-mono text-mono-sm text-dark-error break-words"
        >
          {error}
        </div>
      )}

      {/* Real completion output */}
      {result && (
        <div className="bg-dark-surface-container-low border border-dark-outline-variant rounded p-gutter-sm flex flex-col gap-gutter-xs">
          <div className="flex items-center justify-between gap-gutter-sm">
            <span className="font-mono text-[10px] text-dark-outline truncate tabular-nums">
              {result.modelUsed} · {result.latencyMs}ms
              {result.tokens !== null ? ` · ${result.tokens} tok` : ''}
            </span>
            <button
              type="button"
              onClick={() => void handleCopyReply()}
              className="inline-flex items-center gap-1 font-label text-label-sm text-dark-primary hover:underline cursor-pointer shrink-0"
            >
              {copiedReply ? (
                <>
                  <Check className="w-3 h-3 shrink-0" aria-hidden="true" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3 h-3 shrink-0" aria-hidden="true" />
                  <span>Copy</span>
                </>
              )}
            </button>
          </div>
          <div className="max-h-60 overflow-y-auto font-mono text-mono-sm text-dark-on-surface whitespace-pre-wrap break-words leading-relaxed">
            {result.text}
          </div>
        </div>
      )}

      {/* Expandable self-hosted Ollama setup guide */}
      <div className="bg-dark-surface-container-low border border-dark-outline-variant rounded p-gutter-xs flex flex-col gap-gutter-xs">
        <button
          type="button"
          onClick={() => setShowSetup((prev) => !prev)}
          className="w-full flex items-center justify-between gap-gutter-xs text-left font-label text-label-sm text-dark-on-surface-variant hover:text-dark-on-surface cursor-pointer"
        >
          <span>Self-host setup ({selectedModel.ollamaTag})</span>
          {showSetup ? (
            <ChevronUp className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          ) : (
            <ChevronDown className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          )}
        </button>

        {showSetup && (
          <div className="flex flex-col gap-gutter-sm pt-1 border-t border-dark-outline-variant/60">
            <p className="font-body text-body-sm text-dark-on-surface-variant leading-snug">
              7B and 72B models run on your own GPU machine (no API key required in this UI). Choose any OpenAI-compatible runtime below:
            </p>

            {/* Ollama */}
            <div className="flex flex-col gap-1">
              <div className="flex items-center justify-between gap-2">
                <span className="font-label text-label-sm text-dark-on-surface">
                  Ollama (port 11434)
                </span>
                <button
                  type="button"
                  onClick={() => void handleCopySnippet('ollama', ollamaCmd)}
                  className="inline-flex items-center gap-1 font-label text-label-sm text-dark-primary hover:underline cursor-pointer"
                >
                  {copiedCmd === 'ollama' ? (
                    <>
                      <Check className="w-3 h-3 shrink-0" aria-hidden="true" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3 shrink-0" aria-hidden="true" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>
              <pre className="w-full overflow-x-auto bg-dark-surface-container-lowest border border-dark-outline-variant rounded p-2 font-mono text-[10px] leading-relaxed text-dark-on-surface">
                {ollamaCmd}
              </pre>
            </div>

            {/* vLLM */}
            <div className="flex flex-col gap-1">
              <div className="flex items-center justify-between gap-2">
                <span className="font-label text-label-sm text-dark-on-surface">
                  vLLM OpenAI Server (port 8001)
                </span>
                <button
                  type="button"
                  onClick={() => void handleCopySnippet('vllm', vllmCmd)}
                  className="inline-flex items-center gap-1 font-label text-label-sm text-dark-primary hover:underline cursor-pointer"
                >
                  {copiedCmd === 'vllm' ? (
                    <>
                      <Check className="w-3 h-3 shrink-0" aria-hidden="true" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3 shrink-0" aria-hidden="true" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>
              <pre className="w-full overflow-x-auto bg-dark-surface-container-lowest border border-dark-outline-variant rounded p-2 font-mono text-[10px] leading-relaxed text-dark-on-surface">
                {vllmCmd}
              </pre>
            </div>

            {/* LM Studio */}
            <div className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-dark-on-surface">
                LM Studio (port 1234)
              </span>
              <pre className="w-full overflow-x-auto bg-dark-surface-container-lowest border border-dark-outline-variant rounded p-2 font-mono text-[10px] leading-relaxed text-dark-on-surface">
                {lmStudioHint}
              </pre>
            </div>

            <p className="font-body text-body-sm text-dark-outline leading-snug">
              Android tip: use your PC&apos;s Wi-Fi LAN IP (e.g. <span className="font-mono text-dark-on-surface">http://192.168.1.50:11434</span>) or an HTTPS tunnel (Cloudflare Tunnel / Tailscale) when accessing from your phone.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
