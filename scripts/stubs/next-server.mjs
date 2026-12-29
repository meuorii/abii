export { NextResponse, NextRequest } from "next/server.js";
export function after(task) { globalThis.__abiiRequest.after.push(task); }
