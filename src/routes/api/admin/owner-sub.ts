import { createFileRoute } from "@tanstack/react-router";

/** 05.12.2026 (Мурад): одна админка AMR ID для всех - подписка хозяина жилья AMR Rooms и продавца AMR Market по нику AMR ID и сроку. */
export const Route = createFileRoute("/api/admin/owner-sub")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { requireUser } = await import("@/lib/auth/session.ts");
        const { json, readJson } = await import("@/lib/http.ts");
        const { adminNicks } = await import("@/lib/plans.ts");
        const { env } = await import("@/lib/env.server.ts");
        const me = await requireUser(request);
        if (me instanceof Response) return me;
        if (!adminNicks(env("AMR_ADMINS")).includes(me.nick.toLowerCase())) return json({ error: "forbidden" }, 403);
        const body = await readJson<{ who?: unknown; days?: unknown; app?: unknown }>(request);
        const app = body?.app === "bazar" ? "bazar" : body?.app === "service" ? "service" : "hostel";
        const who = String(body?.who ?? "").trim().toLowerCase().replace(/^@/, "").replace(/\.amr$/, "").slice(0, 64);
        const days = Number(body?.days);
        if (!/^[a-z0-9_.-]{2,64}$/.test(who) || !Number.isInteger(days) || days < 0 || days > 400) return json({ error: "bad_request" }, 400);
        const { appCommand } = await import("@/lib/admin-stats.ts");
        const r = await appCommand(app, env(app === "bazar" ? "AMR_ID_BAZAR_SECRET" : app === "service" ? "AMR_ID_SERVICE_SECRET" : "AMR_ID_HOSTEL_SECRET"), { action: "sub", who, days });
        return json(r.data ?? { error: "server_error" }, r.status);
      },
    },
  },
});
