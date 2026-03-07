import { config } from "dotenv";
import { fileURLToPath } from "url";
import { dirname, join } from "path";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
config({ path: join(__dirname, "..", ".env") });

const BASE_URL = "https://api.godaddy.com";

function getCredentials() {
  const key = process.env.GODADDY_API_KEY;
  const secret = process.env.GODADDY_API_SECRET;
  if (!key || !secret) {
    console.error(
      "Missing GODADDY_API_KEY or GODADDY_API_SECRET in .env. See .env.example."
    );
    process.exit(1);
  }
  return { key, secret };
}

export function ok(data: unknown) {
  console.log(JSON.stringify({ ok: true, data }));
}

export function fail(error: string, code?: string) {
  console.log(JSON.stringify({ ok: false, error, code: code ?? "ERROR" }));
  process.exit(1);
}

export async function apiFetch(
  path: string,
  options: {
    method?: string;
    body?: unknown;
  } = {}
): Promise<unknown> {
  const { key, secret } = getCredentials();
  const { method = "GET", body } = options;
  const headers: Record<string, string> = {
    Authorization: `sso-key ${key}:${secret}`,
    "Content-Type": "application/json",
    Accept: "application/json",
  };

  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  if (res.status === 204) return null;

  const json = await res.json();

  if (!res.ok) {
    const msg =
      (json as any)?.message || (json as any)?.error || res.statusText;
    const code = (json as any)?.code || `HTTP_${res.status}`;
    fail(msg, code);
  }

  return json;
}
