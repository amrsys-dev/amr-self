import { test } from "node:test";
import assert from "node:assert/strict";
import { cardForPlan, GIFT_UNTIL, idPaid, idPaidUser, idPlanFor, isShortHandle, payRequestPayload } from "./tiers.ts";

const c = (kind: string) => ({ kind, value: kind, action: "open" }) as never;

test("бесплатная визитка: основные виды, до 5, фон own/business; Pro - всё", () => {
  const all = [c("phone"), c("boosty"), c("telegram"), c("youtube"), c("whatsapp"), c("email"), c("instagram"), c("tiktok")];
  const free = cardForPlan(all, "gamer", false);
  assert.deepEqual(free.contacts.map((x: { kind: string }) => x.kind), ["phone", "telegram", "whatsapp", "email", "instagram"]);
  assert.equal(free.theme, "own");
  assert.equal(free.locked, 3);
  const pro = cardForPlan(all, "gamer", true);
  assert.equal(pro.contacts.length, 8);
  assert.equal(pro.theme, "gamer");
});

test("короткий ник 3-5 знаков, тариф id", () => {
  assert.equal(isShortHandle("amr1.amr"), true);
  assert.equal(isShortHandle("murad.amr"), true);
  assert.equal(isShortHandle("murad1.amr"), false);
  assert.equal(idPaid({ id: { plan: "pro", until: Date.now() + 1000 } }), true);
  assert.equal(idPaid({ id: { plan: "pro", until: Date.now() - 1000 } }), false);
  assert.equal(idPaid(undefined), false);
});

test("подарок Pro на месяц - только старым пользователям и до 20.01.2027", () => {
  const now = Date.parse("2026-12-25T12:00:00+03:00");
  assert.equal(idPaidUser({ createdAt: "2026-11-01T00:00:00Z" }, now), true);
  assert.equal(idPlanFor({ createdAt: "2026-11-01T00:00:00Z" }, now).until, GIFT_UNTIL);
  assert.equal(idPaidUser({ createdAt: "2026-12-21T00:00:00Z" }, now), false);
  assert.equal(idPaidUser({ createdAt: "2026-11-01T00:00:00Z" }, GIFT_UNTIL + 1), false);
  assert.equal(idPlanFor({ createdAt: "2026-11-01T00:00:00Z", plans: { id: { plan: "business" } } }, now).plan, "business");
});

test("заявка на оплату: Telegram и телефон из визитки, цена по тарифу", () => {
  const p = payRequestPayload({ nick: "ali.amr", contacts: [{ kind: "telegram", value: "https://t.me/ali_shop" }, { kind: "phone", value: "+966 50 123 4567" }] }, "pro", "year");
  assert.equal(p.tg, "ali_shop");
  assert.equal(p.phone, "+966501234567");
  assert.equal(p.price, 99);
  assert.equal(payRequestPayload({ nick: "b.amr", otp: { telegram: { username: "bbbbb" } } }, "business", "month").price, 49);
});
