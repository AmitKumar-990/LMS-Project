import mongoose from "mongoose";
import { randomUUID } from "node:crypto";
import { check } from "../middleware/auth.js";
const Lock = mongoose.model(
  "CheckoutLock",
  new mongoose.Schema({
    _id: String,
    key: String,
    until: { type: Date, expires: 0 },
  }),
);
export async function reserve(student, ids) {
  const key = randomUUID(),
    now = new Date(),
    until = new Date(+now + 32 * 60000);
  try {
    for (const id of [...ids].sort()) {
      const _id = student + ":" + id;
      await Lock.deleteOne({ _id, until: { $lte: now } });
      await Lock.create({ _id, key, until });
    }
  } catch (e) {
    await Lock.deleteMany({ key });
    check(
      e.code !== 11000,
      409,
      "Checkout already open. Complete it or wait up to 32 minutes for it to expire.",
    );
    throw e;
  }
  return key;
}
export const release = (key) => Lock.deleteMany({ key });
