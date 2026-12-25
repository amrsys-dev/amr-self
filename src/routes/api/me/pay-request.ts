import { createFileRoute } from "@tanstack/react-router";

/**
 * 25.12.2026 POST /api/me/pay-request - заявка на тариф визитки AMR ID.
 * Бот Market (@amr_bazar_bot) присылает владельцу AMR в личку: ник, тариф, Telegram человека
 * и кнопку «Выдать в пульте». Человеку ничего писать не нужно. Не чаще 3 заявок в сутки.
 */
export const Route = createFileRoute("/api/me/pay-request")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { requireUser } = await import("@/lib/auth/session.ts");
        const { json, readJson } = await import("@/lib/http.ts");
        const user = await requireUser(request);
        if (user instanceof Response) return user;
        const body = await readJson<{ plan?: unknown; period?: unknown }>(request);
        const plan = body?.plan === "business" ? "business" : body?.plan === "pro" ? "pro" : null;
        const period = body?.period === "year" ? "year" : "month";
        if (!plan) return json({ error: "bad_request" }, 400);
        const { getStores } = await import("@/lib/storage/index.ts");
        const { createKvRateLimiter } = await import("@/lib/rate-limit.ts");
        const kv = getStores().kv;
        const rl = await createKvRateLimiter(kv, { windowMs: 86_400_000, max: 3 }, "payreq").take(user.nick.toLowerCase());
        if (!rl.ok) return json({ error: "rate" }, 429);
        const { payRequestPayload } = await import("@/lib/card/tiers.ts");
        const { appCommand } = await import("@/lib/admin-stats.ts");
        const { env } = await import("@/lib/env.server.ts");
        const r = await appCommand("bazar", env("AMR_ID_BAZAR_SECRET"), payRequestPayload(user, plan, period));
        if (r.status !== 200) return json({ error: "not_sent" }, 502);
        return json({ ok: true });
      },
    },
  },
});
