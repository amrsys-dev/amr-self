/**
 * 19.12.2026: тарифы визитки AMR ID (приложение «id» в PLAN_APPS).
 * Бесплатно: ник от 6 знаков, до 5 контактов основных видов, фон «своё фото» или «Бизнес», внизу «Сделать свою визитку».
 * Pro / Бизнес: короткий ник (3-5 знаков), все виды (Boosty, YouTube, сайт, ссылки…), без ограничения числа, все фоны, без надписи AMR.
 * Оплата пока лично через Telegram, подписку выдаёт администратор в пульте AMR ID.
 */
import { planOf, type PlanRecord } from "../plans.ts";
import type { CardTheme, ContactKind, PublicContact } from "./visibility.ts";

export const FREE_KINDS: ReadonlySet<ContactKind> = new Set(["phone", "telegram", "whatsapp", "email", "instagram", "tiktok", "facebook"]);
export const FREE_MAX_CONTACTS = 5;
export const FREE_THEMES: ReadonlySet<CardTheme> = new Set(["own", "business"]);
export const SHORT_NICK_MAX = 5; // 3-5 знаков - только Pro / Бизнес
export const PRICES = { pro: { month: 15, year: 99 }, business: { month: 49, year: 399 } } as const;

export function idPaid(plans: Record<string, PlanRecord> | undefined, nowMs = Date.now()): boolean {
  return planOf(plans, "id", nowMs).plan !== "free";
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
