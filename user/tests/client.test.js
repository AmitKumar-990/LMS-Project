import test from "node:test";
import assert from "node:assert/strict";
import { session, logout, default as api } from "../src/axiosInstance.js";
test("sign in and logout update request headers without clearing unrelated data", async () => {
  const values = new Map([["theme", "dark"]]);
  globalThis.localStorage = {
    setItem: (k, v) => values.set(k, v),
    getItem: (k) => values.get(k),
    removeItem: (k) => values.delete(k),
  };
  api.defaults.adapter = async (config) => ({
    data: config.headers.Authorization,
  });
  session("example", { role: "student" });
  assert.equal((await api.get("/auth/me")).data, "Bearer example");
  logout();
  assert.equal((await api.get("/auth/me")).data, undefined);
  assert.equal(values.get("theme"), "dark");
});
