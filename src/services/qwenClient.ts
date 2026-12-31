export type QwenFamily = 'coder' | 'math';
export type QwenSize = '7b' | '72b';
export type QwenApiStyle = 'openai' | 'ollama' | 'unknown';

export interface QwenModelOption {
  id: string;
  ollamaTag: string;
  hfId: string;
  label: string;
  family: QwenFamily;
  size: QwenSize;
  description: string;
}

export const DEFAULT_QWEN_ENDPOINT = 'http://localhost:11434';

export const QWEN_MODELS: QwenModelOption[] = [
  {
    id: 'qwen2.5-coder-7b',
    ollamaTag: 'qwen2.5-coder:7b',
    hfId: 'Qwen/Qwen2.5-Coder-7B-Instruct',
    label: 'Qwen2.5-Coder 7B',
    family: 'coder',
    size: '7b',
    description: 'Fast code review, parser analysis & defensive scripts',
  },
  {
    id: 'qwen2.5-coder-72b',
    ollamaTag: 'qwen2.5-coder:72b',
    hfId: 'Qwen/Qwen2.5-Coder-72B-Instruct',
    label: 'Qwen2.5-Coder 72B',
    family: 'coder',
    size: '72b',
    description: 'Deep architecture review, protocol auditing & code synthesis',
  },
  {
    id: 'qwen2.5-math-7b',
    ollamaTag: 'qwen2.5-math:7b',
    hfId: 'Qwen/Qwen2.5-Math-7B-Instruct',
    label: 'Qwen2.5-Math 7B',
    family: 'math',
    size: '7b',
    description: 'Entropy calculations, keyspace math & RF signal formulas',
  },
  {
    id: 'qwen2.5-math-72b',
    ollamaTag: 'qwen2.5-math:72b',
    hfId: 'Qwen/Qwen2.5-Math-72B-Instruct',
    label: 'Qwen2.5-Math 72B',
    family: 'math',
    size: '72b',
    description: 'Advanced cryptographic math, probability & statistical proofs',
  },
];

export interface QwenProbeResult {
  online: boolean;
  apiStyle: QwenApiStyle;
  models: string[];
  latencyMs: number | null;
  detail: string;
}

export interface QwenCompletionResult {
  text: string;
  modelUsed: string;
  latencyMs: number;
  tokens: number | null;
}

export function validateEndpointUrl(raw: string): string | null {
  const trimmed = raw.trim().replace(/\/+$/, '');
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null;
    }
    return parsed.origin + parsed.pathname.replace(/\/+$/, '');
  } catch {
    return null;
  }
}

function formatFetchError(err: unknown, base: string): string {
  if (err instanceof DOMException && err.name === 'AbortError') {
    return 'Request timed out or was cancelled.';
  }
  const isHttpsPage =
    typeof window !== 'undefined' && window.location.protocol === 'https:';
  if (isHttpsPage && base.startsWith('http://')) {
    return 'Blocked or unreachable. HTTPS pages may block http:// endpoints (use HTTPS tunnel or enable CORS).';
  }
  return 'Server unreachable (check endpoint URL, server status, and CORS headers).';
}

export async function probeQwenServer(
  rawEndpoint: string,
  externalSignal?: AbortSignal
): Promise<QwenProbeResult> {
  const base = validateEndpointUrl(rawEndpoint);
  if (!base) {
    return {
      online: false,
      apiStyle: 'unknown',
      models: [],
      latencyMs: null,
      detail: 'Enter a valid http:// or https:// server URL.',
    };
  }

  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 4000);
  const onExternalAbort = () => controller.abort();
  externalSignal?.addEventListener('abort', onExternalAbort);

  const startedAt = performance.now();
  try {
    // 1. Try OpenAI-compatible /v1/models (vLLM, LM Studio, Ollama >= 0.1.24)
    const openaiRes = await fetch(`${base}/v1/models`, {
      method: 'GET',
      signal: controller.signal,
    });

    if (openaiRes.ok) {
      const json: unknown = await openaiRes.json();
      const rawList =
        json && typeof json === 'object' && Array.isArray((json as { data?: unknown[] }).data)
          ? (json as { data: Array<{ id?: unknown }> }).data
          : [];
      const models = rawList
        .map((m) => (m && typeof m.id === 'string' ? m.id : ''))
        .filter((id) => id.length > 0);

      return {
        online: true,
        apiStyle: 'openai',
        models,
        latencyMs: Math.round(performance.now() - startedAt),
        detail: `HTTP ${openaiRes.status} · OpenAI API · ${models.length} model(s)`,
      };
    }

    // 2. Fallback to native Ollama /api/tags
    const ollamaRes = await fetch(`${base}/api/tags`, {
      method: 'GET',
      signal: controller.signal,
    });

    if (ollamaRes.ok) {
      const json: unknown = await ollamaRes.json();
      const rawList =
        json &&
        typeof json === 'object' &&
        Array.isArray((json as { models?: unknown[] }).models)
          ? (json as { models: Array<{ name?: unknown }> }).models
          : [];
      const models = rawList
        .map((m) => (m && typeof m.name === 'string' ? m.name : ''))
        .filter((n) => n.length > 0);

      return {
        online: true,
        apiStyle: 'ollama',
        models,
        latencyMs: Math.round(performance.now() - startedAt),
        detail: `HTTP ${ollamaRes.status} · Ollama API · ${models.length} model(s)`,
      };
    }

    return {
      online: false,
      apiStyle: 'unknown',
      models: [],
      latencyMs: Math.round(performance.now() - startedAt),
      detail: `HTTP ${openaiRes.status} from /v1/models and HTTP ${ollamaRes.status} from /api/tags`,
    };
  } catch (err) {
    return {
      online: false,
      apiStyle: 'unknown',
      models: [],
      latencyMs: null,
      detail: formatFetchError(err, base),
    };
  } finally {
    window.clearTimeout(timeout);
    externalSignal?.removeEventListener('abort', onExternalAbort);
  }
}

export function resolveModelName(
  selected: QwenModelOption,
  apiStyle: QwenApiStyle,
  loadedModels: string[]
): string {
  // Match a loaded model directly if the server advertises one
  const lowerOllama = selected.ollamaTag.toLowerCase();
  const lowerHf = selected.hfId.toLowerCase();
  const match = loadedModels.find((m) => {
    const lm = m.toLowerCase();
    return (
      lm === lowerOllama ||
      lm === lowerHf ||
      (lm.includes(`qwen2.5-${selected.family}`) && lm.includes(selected.size))
    );
  });
  if (match) return match;
  return apiStyle === 'openai' ? selected.hfId : selected.ollamaTag;
}

export async function runQwenPrompt(params: {
  endpoint: string;
  apiStyle: QwenApiStyle;
  modelName: string;
  family: QwenFamily;
  prompt: string;
  signal?: AbortSignal;
}): Promise<QwenCompletionResult> {
  const base = validateEndpointUrl(params.endpoint);
  if (!base) {
    throw new Error('Enter a valid http:// or https:// endpoint URL.');
  }

  const trimmedPrompt = params.prompt.trim();
  if (!trimmedPrompt) {
    throw new Error('Enter a prompt first.');
  }

  const systemPrompt =
    params.family === 'math'
      ? 'You are Qwen2.5-Math assisting inside a defensive wireless security tool. Provide rigorous mathematical explanations (e.g., entropy, keyspace bounds, signal-to-noise calculations, probability). Show concise step-by-step reasoning.'
      : 'You are Qwen2.5-Coder assisting inside a defensive wireless security tool. Review code, explain WPA2/WPA3 protocol configurations, and provide defensive hardening scripts and fixes.';

  const startedAt = performance.now();

  const tryOpenAI = params.apiStyle !== 'ollama';
  const url = tryOpenAI ? `${base}/v1/chat/completions` : `${base}/api/chat`;
  const body = tryOpenAI
    ? {
        model: params.modelName,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: trimmedPrompt },
        ],
        temperature: 0.2,
        max_tokens: 1024,
        stream: false,
      }
    : {
        model: params.modelName,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: trimmedPrompt },
        ],
        stream: false,
        options: { temperature: 0.2 },
      };

  let res: Response;
  try {
    res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: params.signal,
    });
  } catch (err) {
    throw new Error(formatFetchError(err, base));
  }

  if (!res.ok) {
    let serverMsg = '';
    try {
      const errJson: unknown = await res.json();
      if (errJson && typeof errJson === 'object') {
        const obj = errJson as { error?: { message?: unknown } | string };
        if (typeof obj.error === 'string') serverMsg = obj.error;
        else if (obj.error && typeof obj.error.message === 'string') {
          serverMsg = obj.error.message;
        }
      }
    } catch {
      // Ignore parse failure
    }
    throw new Error(
      serverMsg
        ? `HTTP ${res.status}: ${serverMsg.slice(0, 180)}`
        : `Server returned HTTP ${res.status} for model "${params.modelName}".`
    );
  }

  const data: unknown = await res.json();
  const latencyMs = Math.round(performance.now() - startedAt);

  if (tryOpenAI) {
    const obj = data as {
      model?: unknown;
      choices?: Array<{ message?: { content?: unknown } }>;
      usage?: { total_tokens?: unknown };
    };
    const text = obj.choices?.[0]?.message?.content;
    if (typeof text !== 'string' || !text.trim()) {
      throw new Error('Server returned an empty completion.');
    }
    return {
      text: text.trim(),
      modelUsed: typeof obj.model === 'string' ? obj.model : params.modelName,
      latencyMs,
      tokens: typeof obj.usage?.total_tokens === 'number' ? obj.usage.total_tokens : null,
    };
  }

  const obj = data as {
    model?: unknown;
    message?: { content?: unknown };
    eval_count?: unknown;
    prompt_eval_count?: unknown;
  };
  const text = obj.message?.content;
  if (typeof text !== 'string' || !text.trim()) {
    throw new Error('Ollama returned an empty response.');
  }
  const totalTokens =
    typeof obj.eval_count === 'number' && typeof obj.prompt_eval_count === 'number'
      ? obj.eval_count + obj.prompt_eval_count
      : typeof obj.eval_count === 'number'
      ? obj.eval_count
      : null;

  return {
    text: text.trim(),
    modelUsed: typeof obj.model === 'string' ? obj.model : params.modelName,
    latencyMs,
    tokens: totalTokens,
  };
}
