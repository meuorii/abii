// Lets route handlers run in plain Node tests: a fake request context for next/headers and after().
import { registerHooks } from "node:module";

const stubs = {
  "next/headers": new URL("./next-headers.mjs", import.meta.url).href,
  "next/server": new URL("./next-server.mjs", import.meta.url).href,
  "next/cache": new URL("./next-cache.mjs", import.meta.url).href,
};
registerHooks({ resolve: (specifier, context, nextResolve) => stubs[specifier] ? { url: stubs[specifier], shortCircuit: true } : nextResolve(specifier, context) });

const jar = new Map();
export const context = {
  jar,
  headers: new Headers(),
  after: [],
  reset() { jar.clear(); this.headers = new Headers(); this.after.length = 0; },
};
globalThis.__abiiRequest = context;
