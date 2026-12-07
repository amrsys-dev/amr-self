import { test } from "node:test";
import assert from "node:assert/strict";
import { cleanRep, repNick } from "./rep.ts";

test("repNick: без @ и .amr", () => {
  assert.equal(repNick("@Murad.amr"), "murad");
});

test("cleanRep: только ожидаемые поля, лишнее отбрасывается", () => {
  const r = cleanRep([
    { driver: { trips: 12.7, pax: "30", evil: "<b>" } },
    { owner: { hostel: 2, apartment: 0, x: 5 } },
    { seller: { shop: "dates_shop", items: 4, rating: 4.86, reviews: 7 } },
    { seller: { shop: "<script>", items: 1 } },
  ]);
  assert.deepEqual(r, { driver: { trips: 12, pax: 30 }, owner: { hostel: 2 }, seller: { shop: "dates_shop", items: 4, rating: 4.9, reviews: 7 } });
});
