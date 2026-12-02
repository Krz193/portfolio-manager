import { NextResponse } from "next/server";
import {
  MfaRequiredError,
  requireAdminWithMfa,
  UnauthorizedError,
} from "@/lib/auth";

export function vaultJson(body: unknown, init?: ResponseInit): NextResponse {
  const response = NextResponse.json(body, init);
  response.headers.set("Cache-Control", "no-store, max-age=0");
  response.headers.set("Pragma", "no-cache");
  response.headers.set("X-Content-Type-Options", "nosniff");
  return response;
}

export async function guardVaultRequest(
  action: string,
  limit: number,
  windowSeconds: number
) {
  try {
    const context = await requireAdminWithMfa();
    const { data, error } = await context.supabase.rpc(
      "check_vault_rate_limit",
      {
        p_action: action,
        p_limit: limit,
        p_window_seconds: windowSeconds,
      }
    );

    if (error) {
      return {
        ok: false as const,
        response: vaultJson(
          { error: "Rate limit check failed." },
          { status: 500 }
        ),
      };
    }

    const row = Array.isArray(data) ? data[0] : data;
    if (!row || !row.allowed) {
      const retryAfter = Math.max(1, Number(row?.retry_after_seconds ?? 60));
      const res = vaultJson(
        {
          error: "Too many vault requests. Please wait and try again.",
          retryAfterSeconds: retryAfter,
        },
        { status: 429 }
      );
      res.headers.set("Retry-After", String(retryAfter));
      return { ok: false as const, response: res };
    }

    return { ok: true as const, ...context };
  } catch (err) {
    if (err instanceof UnauthorizedError) {
      return {
        ok: false as const,
        response: vaultJson({ error: "Unauthorized" }, { status: 401 }),
      };
    }
    if (err instanceof MfaRequiredError) {
      return {
        ok: false as const,
        response: vaultJson(
          { error: err.message, code: err.code },
          { status: 403 }
        ),
      };
    }
    return {
      ok: false as const,
      response: vaultJson(
        { error: "Failed to authorize vault request." },
        { status: 500 }
      ),
    };
  }
}

export async function parseJsonBody(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    return null;
  }
}
