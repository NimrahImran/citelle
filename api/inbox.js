// POST /api/inbox  { password, action: "list" | "delete", id? }
// The owner's view of contact-form messages. The password (INBOX_PASSWORD) is checked here,
// on the server, and wrong attempts are rate limited per IP.
import { send, readJson, rateLimited, onlyMethod } from './_lib/http.js';
import { passwordOk, listMessages, deleteMessage, inboxConfigured } from './_lib/inbox.js';

export default async function handler(req, res) {
  if (!onlyMethod(req, res, 'POST')) return;
  if (!inboxConfigured() || !process.env.INBOX_PASSWORD) return send(res, 503, { error: 'The inbox is not configured.' });
  let body;
  try { body = await readJson(req, 4_000); } catch { return send(res, 400, { error: 'Invalid request.' }); }

  if (!passwordOk(body?.password)) {
    if (rateLimited(req, 'inbox-fail', 8, 10 * 60_000)) return send(res, 429, { error: 'Too many attempts. Try again in a few minutes.' });
    return send(res, 401, { error: 'Wrong password.' });
  }
  if (rateLimited(req, 'inbox', 60)) return send(res, 429, { error: 'Too many requests. Please wait a moment.' });

  try {
    if (body.action === 'delete') {
      const ok = await deleteMessage(body.id);
      return ok ? send(res, 200, { ok: true }) : send(res, 400, { error: 'Unknown message.' });
    }
    return send(res, 200, { messages: await listMessages() });
  } catch {
    return send(res, 502, { error: 'The inbox could not be reached. Please try again.' });
  }
}
