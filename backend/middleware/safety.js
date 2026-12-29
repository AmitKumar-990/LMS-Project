import { randomUUID } from "node:crypto";
const windows = new Map();
setInterval(() => {
  for (const [key, b] of windows) if (b.end < Date.now()) windows.delete(key);
}, 60000).unref();
export function limit(max, period = 60000) {
  return (req, res, next) => {
    const key = max + ":" + (req.user?.id || req.ip);
    let bucket = windows.get(key);
    if (!bucket || bucket.end <= Date.now())
      windows.set(key, (bucket = { count: 0, end: Date.now() + period }));
    if (++bucket.count > max)
      return res
        .status(429)
        .set("Retry-After", String(Math.ceil((bucket.end - Date.now()) / 1000)))
        .json({ message: "Too many requests. Try again later." });
    next();
  };
}
export function safety(req, res, next) {
  res.set({
    "X-Request-ID": randomUUID(),
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "no-referrer",
    "Cache-Control": "no-store",
  });
  next();
}
