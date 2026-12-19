// Server-Sent Events hub.
// GET /api/events keeps a text/event-stream open per browser tab.
// Whenever data changes we push:  data: {"type":"inventory"}  /  {"type":"transaction"}
// The frontend re-fetches the matching list. "ping" events keep proxies from closing the stream.

const clients = new Set();
const HEARTBEAT_MS = 25000;

export function eventsHandler(req, res) {
  res.status(200);
  res.set({
    "Content-Type": "text/event-stream; charset=utf-8",
    "Cache-Control": "no-cache, no-transform",
    Connection: "keep-alive",
    "X-Accel-Buffering": "no",
  });
  if (typeof res.flushHeaders === "function") res.flushHeaders();
  res.write(": connected\n\n");

  clients.add(res);

  const heartbeat = setInterval(() => {
    try {
      res.write(`data: ${JSON.stringify({ type: "ping" })}\n\n`);
    } catch {
      // the close handler below cleans up
    }
  }, HEARTBEAT_MS);

  const cleanup = () => {
    clearInterval(heartbeat);
    clients.delete(res);
  };
  req.on("close", cleanup);
  res.on("error", cleanup);
}

<<<<<<< HEAD
/** Push an event to every connected browser. type: "inventory" | "transaction" | "all" */
=======
/** Push an event to every connected browser. type: "inventory" | "transaction" | "profile" | "all" */
>>>>>>> 07ad388837b4651274dc28f4312c0f3337d17f00
export function broadcast(type) {
  const payload = `data: ${JSON.stringify({ type })}\n\n`;
  for (const res of clients) {
    try {
      res.write(payload);
    } catch {
      clients.delete(res);
    }
  }
}
