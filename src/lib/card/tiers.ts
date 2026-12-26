/**
 * 19.12.2026: тарифы визитки AMR ID (приложение «id» в PLAN_APPS).
 * Бесплатно: ник от 6 знаков, до 5 контактов основных видов, фон «своё фото» или «Бизнес», внизу «Сделать свою визитку».
 * Pro / Бизнес: короткий ник (3-5 знаков), все виды (Boosty, YouTube, сайт, ссылки…), без ограничения числа, все фоны, без надписи AMR.
 * Оплата пока лично через Telegram, подписку выдаёт администратор в пульте AMR ID.
 */
import type { PlanRecord } from "../plans.ts";

// 26.12.2026: этот файл попадает и в телефон - не импортировать plans.ts целиком
// (там серверный код с Buffer, из-за него приложение падало в чёрный экран).
function planOf(plans: Record<string, PlanRecord> | undefined, app: "id", nowMs: number): { plan: string; until?: number; trial?: boolean } {
  const p = plans?.[app];
  if (!p || !["pro", "business"].includes(p.plan)) return { plan: "free" };
  if (p.until && p.until <= nowMs) return { plan: "free" };
  return { plan: p.plan, ...(p.until ? { until: p.until } : {}), ...(p.trial ? { trial: true } : {}) };
}
import type { CardTheme, ContactKind, PublicContact } from "./visibility.ts";

export const FREE_KINDS: ReadonlySet<ContactKind> = new Set(["phone", "telegram", "whatsapp", "email", "instagram", "tiktok", "facebook"]);
export const FREE_MAX_CONTACTS = 5;
export const FREE_THEMES: ReadonlySet<CardTheme> = new Set(["own", "business"]);
export const SHORT_NICK_MAX = 5; // 3-5 знаков - только Pro / Бизнес
export const PRICES = { pro: { month: 15, year: 99 }, business: { month: 49, year: 399 } } as const;

export function idPaid(plans: Record<string, PlanRecord> | undefined, nowMs = Date.now()): boolean {
  return planOf(plans, "id", nowMs).plan !== "free";
}

/**
 * Подарок при запуске тарифов: всем, кто зарегистрировался до 20.12.2026,
 * Pro на месяц (до 20.01.2027 по Эр-Рияду), чтобы никто сразу не потерял контакты.
 * Выданный в пульте тариф важнее подарка.
 */
export const GIFT_BEFORE = Date.parse("2026-12-20T00:00:00+03:00");
export const GIFT_UNTIL = Date.parse("2027-01-20T00:00:00+03:00");

export function idPlanFor(user: { plans?: Record<string, PlanRecord>; createdAt?: string }, nowMs = Date.now()): { plan: string; until?: number; trial?: boolean } {
  const p = planOf(user.plans, "id", nowMs);
  if (p.plan !== "free") return p;
  const born = Date.parse(user.createdAt ?? "");
  if (Number.isFinite(born) && born < GIFT_BEFORE && nowMs < GIFT_UNTIL) return { plan: "pro", until: GIFT_UNTIL, trial: true };
  return p;
}

export function idPaidUser(user: { plans?: Record<string, PlanRecord>; createdAt?: string }, nowMs = Date.now()): boolean {
  return idPlanFor(user, nowMs).plan !== "free";
}

/** Короткий ник (без «.amr»): 3-5 знаков. */
export function isShortHandle(nick: string): boolean {
  const h = nick.replace(/^@/, "").replace(/(?:\.amr|@amr)$/i, "");
  return h.length > 0 && h.length <= SHORT_NICK_MAX && !/^AMR-\d/i.test(h);
}

/** Что видно на открытой визитке по тарифу. */
export function cardForPlan(contacts: PublicContact[], theme: CardTheme, paid: boolean): { contacts: PublicContact[]; theme: CardTheme; locked: number } {
  if (paid) return { contacts, theme, locked: 0 };
  const allowed = contacts.filter((c) => FREE_KINDS.has(c.kind)).slice(0, FREE_MAX_CONTACTS);
  return { contacts: allowed, theme: FREE_THEMES.has(theme) ? theme : "own", locked: contacts.length - allowed.length };
}

/** Заявка на оплату для бота: только то, что нужно владельцу AMR, чтобы связаться и выдать тариф. */
export function payRequestPayload(
  user: { nick: string; displayName?: string; otp?: { telegram?: { username?: string } }; contacts?: { kind: string; value: string }[] },
  plan: "pro" | "business",
  period: "month" | "year",
): { action: "id_pay"; nick: string; name: string; plan: string; period: string; price: number; tg: string; phone: string } {
  const card = (k: string) => user.contacts?.find((c) => c.kind === k)?.value?.trim() ?? "";
  const tgRaw = user.otp?.telegram?.username || card("telegram");
  const tg = (tgRaw.match(/(?:t\.me\/|@)?([A-Za-z0-9_]{5,32})\/?$/)?.[1] ?? "").slice(0, 32);
  const phone = (card("whatsapp") || card("phone")).replace(/[^\d+]/g, "").slice(0, 16);
  return { action: "id_pay", nick: user.nick, name: (user.displayName ?? "").slice(0, 60), plan, period, price: PRICES[plan][period], tg, phone };
}
