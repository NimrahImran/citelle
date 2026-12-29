import { describe, it, expect, beforeEach } from 'vitest';
import { passwordOk, saveMessage, listMessages, deleteMessage } from '../api/_lib/inbox.js';
import { validateContact } from '../api/contact.js';

describe('inbox', () => {
  beforeEach(() => { process.env.INBOX_PASSWORD = '1234567890'; process.env.LOCAL_INBOX = '1'; delete process.env.BLOB_READ_WRITE_TOKEN; });

  it('accepts only the configured password', () => {
    expect(passwordOk('1234567890')).toBe(true);
    expect(passwordOk('123456789')).toBe(false);
    expect(passwordOk('')).toBe(false);
    expect(passwordOk(undefined)).toBe(false);
    expect(passwordOk(' 1234567890 ')).toBe(true);
    expect(passwordOk('۱۲۳۴۵۶۷۸۹۰')).toBe(true);
    expect(passwordOk('١٢٣٤٥٦٧٨٩٠')).toBe(true);
    process.env.INBOX_PASSWORD = '1234567890\n';
    expect(passwordOk('1234567890')).toBe(true);
    delete process.env.INBOX_PASSWORD;
    expect(passwordOk('1234567890')).toBe(false);
  });

  it('saves, lists newest first and deletes messages', async () => {
    const a = await saveMessage({ name: 'Ayesha', email: 'a@example.com', service: '', message: 'First message here' });
    const b = await saveMessage({ name: 'Bilal', email: 'b@example.com', service: '', message: 'Second message here' });
    const list = await listMessages();
    expect(list[0].id).toBe(b.id);
    expect(list.map((m) => m.name)).toContain('Ayesha');
    expect(await deleteMessage(a.id)).toBe(true);
    expect((await listMessages()).find((m) => m.id === a.id)).toBeUndefined();
    expect(await deleteMessage('../../etc/passwd')).toBe(false);
  });

  it('validates contact messages before saving', () => {
    expect(validateContact({ name: 'A', email: 'x@y.com', message: 'hello there friend' }).error).toBeTruthy();
    expect(validateContact({ name: 'Ayesha', email: 'not-an-email', message: 'hello there friend' }).error).toBeTruthy();
    expect(validateContact({ name: 'Ayesha', email: 'a@b.co', message: 'short' }).error).toBeTruthy();
    expect(validateContact({ name: 'Ayesha', email: 'a@b.co', message: 'A proper message.' }).error).toBeUndefined();
  });
});
