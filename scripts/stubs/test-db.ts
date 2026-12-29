// Shared setup for route tests: in-memory MongoDB and a fake email provider. Never reads .env files.
import mongoose from "mongoose";
import { MongoMemoryReplSet } from "mongodb-memory-server";

export const sentCodes: { to: string; code: string }[] = [];

export async function startTestEnvironment(name: string) {
  const mongo = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  process.env.MONGODB_URI = mongo.getUri(name);
  process.env.AUTH_SECRET = "isolated-route-test-secret-at-least-32-characters";
  process.env.AUTH_OTP_SECRET = "isolated-route-otp-test-secret-at-least-32-characters";
  process.env.APP_BASE_URL = "https://abii.example.invalid";
  process.env.BREVO_API_KEY = "test-key-not-real";
  process.env.BREVO_SENDER_EMAIL = "no-reply@example.invalid";
  delete process.env.EMAIL_ASSET_BASE_URL;
  delete process.env.TRUSTED_PROXY_IP_HEADER;
  const realFetch = globalThis.fetch;
  globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
    if (!String(input).startsWith("https://api.brevo.com/")) throw new Error(`Unexpected network call in test: ${String(input)}`);
    const message = JSON.parse(String(init?.body));
    const code = /aria-label="[^"]*: (\d{6})"/.exec(String(message.htmlContent))?.[1];
    if (!code) throw new Error("No code found in the test email.");
    sentCodes.push({ to: message.to[0].email, code });
    return new Response(JSON.stringify({ messageId: "test" }), { status: 201 });
  }) as typeof fetch;
  return async () => { globalThis.fetch = realFetch; await mongoose.disconnect(); await mongo.stop(); };
}

export function jsonRequest(path: string, body?: unknown, options: { method?: string; token?: string; headers?: Record<string, string> } = {}) {
  return new Request(`https://abii.example.invalid${path}`, {
    method: options.method ?? (body === undefined ? "GET" : "POST"),
    headers: { "Content-Type": "application/json", ...(options.token ? { Authorization: `Bearer ${options.token}` } : {}), ...options.headers },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
}
