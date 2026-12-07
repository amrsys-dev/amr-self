import { createFileRoute } from "@tanstack/react-router";

/** 07.12.2026 визитка как статус: «В AMR с …» и значки из приложений (Safar, Rooms, Market). Публичные данные, кэш. */
export const Route = createFileRoute("/api/rep/$nick")({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const { getStores } = await import("@/lib/storage/index.ts");
        const { nickKey } = await import("@/lib/user.ts");
        const { normalizeNick, parseNickFormat } = await import("@/lib/nick.ts");
        const { loadRep } = await import("@/lib/card/rep.ts");
        const headers = { "content-type": "application/json", "cache-control": "public, max-age=300, s-maxage=600" };
        const nick = normalizeNick(params.nick, parseNickFormat());
        const raw = nick ? await getStores().kv.get(nickKey(nick)).catch(() => null) : null;
        if (!nick || !raw) return new Response(JSON.stringify({ error: "not_found" }), { status: 404, headers });
        const user = JSON.parse(raw) as { nick: string; createdAt?: string; showRep?: boolean };
        // 07.12.2026: основатель AMR (AMR_ADMINS) - значок «Основатель AMR Ecosystem» вместо значков приложений (там его тестовые данные)
        const { adminNicks } = await import("@/lib/plans.ts");
        const { env } = await import("@/lib/env.server.ts");
        const founder = adminNicks(env("AMR_ADMINS")).includes(user.nick.toLowerCase().replace(/^@/, ""));
        const rep = founder || user.showRep === false ? {} : await loadRep(user.nick);
        return new Response(JSON.stringify({ since: (user.createdAt ?? "").slice(0, 7) || null, founder, rep }), { headers });
      },
    },
  },
});
