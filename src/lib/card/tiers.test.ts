import { test } from "node:test";
import assert from "node:assert/strict";
import { cardForPlan, idPaid, isShortHandle } from "./tiers.ts";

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
