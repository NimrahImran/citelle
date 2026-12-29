// Contact-form messages, kept in a private Vercel Blob store (one small JSON file per message).
// BLOB_READ_WRITE_TOKEN is added by Vercel when the store is connected to the project.
// For local development without a token, LOCAL_INBOX=1 keeps messages in memory instead.
import { put, list, get, del } from '@vercel/blob';
import { randomUUID, timingSafeEqual, createHash } from 'node:crypto';

const PREFIX = 'inbox/';
const memory = [];
const useMemory = () => !process.env.BLOB_READ_WRITE_TOKEN && process.env.LOCAL_INBOX === '1';

export const inboxConfigured = () => !!process.env.BLOB_READ_WRITE_TOKEN || process.env.LOCAL_INBOX === '1';

// Compares the given password with INBOX_PASSWORD in constant time (hashing first evens the lengths).
// Phones may type Urdu/Arabic digits (۱۲۳ / ١٢٣) or add spaces; both count as the same password.
export function normalizePassword(v) {
  return String(v ?? '')
    .replace(/[\u06F0-\u06F9]/g, (d) => String(d.charCodeAt(0) - 0x06F0))
    .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/\s+/g, '')
    .normalize('NFKC');
}

export function passwordOk(given) {
  const real = normalizePassword(process.env.INBOX_PASSWORD);
  if (!real || typeof given !== 'string') return false;
  const typed = normalizePassword(given);
  if (!typed) return false;
  const a = createHash('sha256').update(typed).digest();
  const b = createHash('sha256').update(real).digest();
  return timingSafeEqual(a, b);
}

export async function saveMessage(msg) {
  const id = `${Date.now()}-${randomUUID().slice(0, 8)}`;
  const record = { id, at: new Date().toISOString(), ...msg };
  if (useMemory()) { memory.unshift(record); return record; }
  await put(`${PREFIX}${id}.json`, JSON.stringify(record), {
    access: 'private', contentType: 'application/json', addRandomSuffix: false, allowOverwrite: false,
  });
  return record;
}

async function readJson(pathname) {
  const res = await get(pathname, { access: 'private', useCache: false });
  if (!res?.stream) return null;
  const text = await new Response(res.stream).text();
  return JSON.parse(text);
}

export async function listMessages(limit = 200) {
  if (useMemory()) return memory.slice(0, limit);
  const blobs = [];
  let cursor;
  do {
    const page = await list({ prefix: PREFIX, cursor, limit: 1000 });
    blobs.push(...page.blobs);
    cursor = page.hasMore ? page.cursor : undefined;
  } while (cursor && blobs.length < 2000);
  blobs.sort((x, y) => (x.pathname < y.pathname ? 1 : -1)); // ids start with a timestamp: newest first
  const picked = blobs.slice(0, limit);
  const out = await Promise.all(picked.map((b) => readJson(b.pathname).catch(() => null)));
  return out.filter(Boolean);
}

export async function deleteMessage(id) {
  if (!/^\d{10,16}-[a-f0-9]{8}$/.test(String(id))) return false;
  if (useMemory()) { const i = memory.findIndex((m) => m.id === id); if (i >= 0) memory.splice(i, 1); return true; }
  await del(`${PREFIX}${id}.json`);
  return true;
}
