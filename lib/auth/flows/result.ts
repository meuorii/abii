import "server-only";

/** What an auth flow decided. The web and mobile routes turn it into their own response. */
export type FlowResult = { status: number; body: Record<string, unknown> };
export const reply = (status: number, body: Record<string, unknown>): FlowResult => ({ status, body });
export const tooMany = () => reply(429, { message: "Too many attempts. Please wait and try again." });
