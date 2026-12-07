/**
 * 07.12.2026 (визитка как статус): значки из приложений AMR - «Водитель Safar · 12 поездок», «Хозяин в Rooms», «Продавец Market ★4.8».
 * Берём только публичные числа из самих приложений (их /api/rep), подделать нельзя: всё из настоящих сделок.
 * Кэш в KV на 1 час, каждое приложение - не дольше 2.5 сек; не ответило - значка просто нет.
 */
import { getStores } from "../storage/index.ts";

export type Rep = {
  driver?: { trips: number; pax: number };
  owner?: Record<string, number>;
  seller?: { shop: string; items: number; rating: number | null; reviews: number };
};

const APPS: [keyof Rep, string][] = [
  ["driver", "https://safar.amrsys.net/api/rep"],
  ["owner", "https://rooms.amrsys.net/api/rep"],
  ["seller", "https://market.amrsys.net/api/rep"],
];

export function repNick(nick: string): string {
  return nick.toLowerCase().replace(/^@/, "").replace(/\.amr$/, "");
}

async function one(url: string, nick: string): Promise<Record<string, unknown>> {
  try {
    const r = await fetch(`${url}?nick=${encodeURIComponent(nick)}`, { signal: AbortSignal.timeout(2500) });
    return r.ok ? ((await r.json()) as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

/** Чистим ответ приложения: только ожидаемые поля и числа. */
export function cleanRep(raw: Record<string, unknown>[]): Rep {
  const out: Rep = {};
  for (const x of raw) {
    const d = x.driver as Rep["driver"] | undefined;
    if (d && Number.isFinite(Number(d.trips))) out.driver = { trips: Math.max(0, Math.floor(Number(d.trips))), pax: Math.max(0, Math.floor(Number(d.pax) || 0)) };
    const o = x.owner as Record<string, unknown> | undefined;
    if (o && typeof o === "object") {
      const kinds: Record<string, number> = {};
      for (const k of ["hostel", "apartment", "hotel"]) if (Number(o[k]) > 0) kinds[k] = Math.floor(Number(o[k]));
      if (Object.keys(kinds).length) out.owner = kinds;
    }
    const s = x.seller as Record<string, unknown> | undefined;
    if (s && typeof s.shop === "string" && /^[a-z0-9_.-]{2,40}$/i.test(s.shop)) {
      const rating = Number(s.rating);
      out.seller = { shop: s.shop, items: Math.max(0, Math.floor(Number(s.items) || 0)), rating: rating > 0 && rating <= 5 ? Math.round(rating * 10) / 10 : null, reviews: Math.max(0, Math.floor(Number(s.reviews) || 0)) };
    }
  }
  return out;
}

export async function loadRep(nick: string): Promise<Rep> {
  const n = repNick(nick);
  if (!/^[a-z0-9_.-]{2,64}$/.test(n)) return {};
  const kv = getStores().kv;
  const key = `rep:${n}`;
  const hit = await kv.get(key).catch(() => null);
  if (hit) {
    try {
      return JSON.parse(hit) as Rep;
    } catch {
      /* пересчитаем */
    }
  }
  const rep = cleanRep(await Promise.all(APPS.map(([, url]) => one(url, n))));
  await kv.put(key, JSON.stringify(rep), { expirationTtl: 3600 }).catch(() => undefined);
  return rep;
}
