// Error helpers + the final Express error handler.
// Every error reaches the client as { "message": "human readable text" }.

export const badRequest = (message) => Object.assign(new Error(message), { status: 400 })
export const notFound = (message) => Object.assign(new Error(message), { status: 404 })
export const conflict = (message) => Object.assign(new Error(message), { status: 409 })
export const unprocessable = (message) => Object.assign(new Error(message), { status: 422 })

export function notFoundHandler(req, res) {
  res.status(404).json({ message: `Not found: ${req.method} ${req.originalUrl}` });
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  if (res.headersSent) return res.end();

  let status = Number(err.status) || 500;
  let message = err.message || "Internal server error";

  // body-parser: malformed JSON body
  if (err.type === "entity.parse.failed") {
    status = 400;
    message = "Request body must be valid JSON.";
  }
  // postgres: unique violation
  if (err.code === "23505") {
    status = 409;
    message = "That code already exists.";
  }

  if (status >= 500) {
    console.error("Unhandled API error: ", err);
    message = "Internal server error";
  }

  res.status(status).json({ message });
}
