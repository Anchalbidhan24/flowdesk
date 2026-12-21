export class ApiClientError extends Error {
  status: number;
  code?: string;

  constructor(status: number, message: string, code?: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export async function safeReadJson<T>(res: Response): Promise<T | null> {
  const contentType = res.headers.get("content-type") || "";
  const text = await res.text();
  if (!text) return null;
  if (!contentType.includes("application/json") && !text.trim().startsWith("{")) {
    return null;
  }
  try {
    return JSON.parse(text) as T;
  } catch {
    return null;
  }
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const url = path.startsWith("/api/v1") ? path : `/api/v1${path}`;
  const isFormData =
    typeof FormData !== "undefined" && options.body instanceof FormData;
  const headers = new Headers(options.headers);
  if (!isFormData && options.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const res = await fetch(url, {
    ...options,
    headers,
    credentials: "include",
    cache: options.cache ?? "no-store",
  });

  if (!res.ok) {
    const body = await safeReadJson<{ error?: string; code?: string }>(res);
    const message =
      body?.error ||
      `Backend API returned HTTP ${res.status}. Confirm the Express server is running and BACKEND_INTERNAL_URL is set.`;
    throw new ApiClientError(res.status, message, body?.code);
  }

  const data = await safeReadJson<T>(res);
  if (data === null) {
    throw new ApiClientError(
      502,
      "Received non-JSON response from /api/v1. Confirm BACKEND_INTERNAL_URL points to the Express API."
    );
  }
  return data;
}
