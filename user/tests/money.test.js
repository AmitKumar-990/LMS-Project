import test from "node:test";
import assert from "node:assert/strict";
import { inr, netSales } from "../src/money.js";
test("INR reports total net paise before formatting", () => {
  const rows = [49900, 58900, 58900, 15200, 58900, 15200, 58900, 58900].map(
    (netPaise) => ({ netPaise }),
  );
  assert.equal(inr(netSales(rows)), "₹3,748.00");
  assert.equal(inr(netSales(rows.slice(0, 1))), "₹499.00");
});
