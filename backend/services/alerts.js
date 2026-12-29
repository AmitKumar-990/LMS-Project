let last = 0;
export function report(details) {
  console.error(JSON.stringify(details));
  const url = process.env.ERROR_WEBHOOK_URL;
  if (
    !url?.startsWith("https://") ||
    details.status < 500 ||
    Date.now() - last < 60000
  )
    return;
  last = Date.now();
  fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(details),
    signal: AbortSignal.timeout(4000),
  })
    .then((r) => {
      if (!r.ok) console.error("Error alert rejected");
    })
    .catch(() => console.error("Error alert unavailable"));
}
