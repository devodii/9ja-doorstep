import { type NextRequest, NextResponse } from "next/server";

import { SESSION_COOKIE } from "@/lib/session-cookie";

const HOST_PREFIX: Record<string, string> = { app: "/staff", rider: "/rider", merchant: "/merchant" };
const SHARED = /^\/(login|api|t|find|go|docs|uploads)(\/|$)/;

export function proxy(req: NextRequest) {
  const url = req.nextUrl.clone();
  const root = process.env.ROOT_DOMAIN;
  const host = req.headers.get("host") ?? "";
  const prefix = root && host.endsWith(`.${root}`) ? HOST_PREFIX[host.split(".")[0]] : undefined;
  const rewrite = prefix && !SHARED.test(url.pathname) && !url.pathname.startsWith(prefix);
  const path = rewrite ? `${prefix}${url.pathname === "/" ? "" : url.pathname}` : url.pathname;

  if (/^\/(staff|rider|merchant)(\/|$)/.test(path) && !req.cookies.has(SESSION_COOKIE)) {
    const login = new URL("/login", req.url);
    login.searchParams.set("next", `${url.pathname}${url.search}`);
    return NextResponse.redirect(login);
  }

  if (!rewrite) return NextResponse.next();
  url.pathname = path;

  return NextResponse.rewrite(url);
}

export const config = { matcher: ["/((?!_next/|[\\w-]+\\.\\w+).*)"] };
