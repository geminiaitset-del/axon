export type IdentifyResult = {
  name: string;
  description: string;
  confidence: number;
  model?: string;
  spoken_text: string;
  audio_url: string;
  timestamp: number;
  usage?: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
    estimated_cost_usd: number;
  };
};

export type UsageTotals = {
  requests: number;
  prompt_tokens: number;
  completion_tokens: number;
  total_tokens: number;
  estimated_cost_usd: number;
  updated_at: number;
};

export type ChatTurn = {
  role: "user" | "assistant";
  content: string;
};

export type ChatResult = {
  reply: string;
  spoken_text: string;
  audio_url: string;
  model?: string;
  usage?: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
    estimated_cost_usd: number;
  };
  session_id?: string | null;
  timestamp: number;
};

export type SpeakResult = {
  spoken_text: string;
  audio_url: string;
  tts_error?: string | null;
  timestamp: number;
};

type ApiError = Error & {
  status?: number;
  body?: string;
};

function apiBase(apiUrl: string): string {
  return apiUrl.replace(/\/+$/, "");
}

async function throwHttpError(res: Response): Promise<never> {
  const body = await res.text().catch(() => "");
  const err = new Error(body || `HTTP ${res.status}`) as ApiError;
  err.status = res.status;
  err.body = body;
  throw err;
}

export function isTransientApiError(error: unknown): boolean {
  const e = error as ApiError | undefined;
  const status = e?.status;
  if (status && [429, 502, 503, 504].includes(status)) return true;

  const msg = String((e && (e.body || e.message)) || "").toLowerCase();
  return (
    /http\s*(429|502|503|504)/.test(msg) ||
    /error\s*(429|502|503|504)/.test(msg) ||
    msg.includes("timeout") ||
    msg.includes("aborted") ||
    msg.includes("unavailable") ||
    msg.includes("مشغولة")
  );
}

export async function identifyFromServer(apiUrl: string): Promise<IdentifyResult> {
  const res = await fetch(`${apiBase(apiUrl)}/identify`, {
    method: "POST",
  });
  if (!res.ok) await throwHttpError(res);
  return res.json();
}

export async function identifyFromBlob(apiUrl: string, blob: Blob): Promise<IdentifyResult> {
  const form = new FormData();
  form.append("image", blob, "frame.jpg");
  const res = await fetch(`${apiBase(apiUrl)}/identify-image`, {
    method: "POST",
    body: form,
  });
  if (!res.ok) await throwHttpError(res);
  return res.json();
}

export async function checkHealth(apiUrl: string): Promise<{
  ok: boolean;
  camera: boolean;
  openrouter_key: boolean;
  model: string;
  voice: string;
}> {
  const res = await fetch(`${apiBase(apiUrl)}/health`, {
    cache: "no-store",
  });
  if (!res.ok) await throwHttpError(res);
  return res.json();
}

export async function getUsage(apiUrl: string): Promise<UsageTotals> {
  const res = await fetch(`${apiBase(apiUrl)}/usage`, {
    cache: "no-store",
  });
  if (!res.ok) await throwHttpError(res);
  return res.json();
}

export async function sendChat(
  apiUrl: string,
  message: string,
  history: ChatTurn[] = [],
  sessionId?: string
): Promise<ChatResult> {
  const res = await fetch(`${apiBase(apiUrl)}/chat`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      message,
      history,
      session_id: sessionId,
    }),
  });
  if (!res.ok) await throwHttpError(res);
  return res.json();
}

export async function speakText(apiUrl: string, text: string): Promise<SpeakResult> {
  const res = await fetch(`${apiBase(apiUrl)}/speak`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ text }),
  });
  if (!res.ok) await throwHttpError(res);
  return res.json();
}

export function audioUrl(apiUrl: string, path: string): string {
  if (!path) return "";
  if (path.startsWith("http")) return path;
  return `${apiBase(apiUrl)}${path}`;
}

export function streamUrl(apiUrl: string): string {
  return `${apiBase(apiUrl)}/stream`;
}
