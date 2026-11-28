import { ensureDatabase, getSession, json } from '../../../db/runtime';
import { staffRoles } from '../../../lib/staff-roles';
import { canArchiveBan, canDeleteBan, changeBanArchive } from '../../../lib/ban-archive';
import type { BanRecord, DoorRole } from '../../../lib/door-preview';
import { normalizeProfileLinks } from '../../../lib/ban-links';

export async function POST(request: Request) {
  const session = await getSession(request);
  if (!session) return json({ error: 'Please sign in again.' }, 401);
  if (!session.permissions.includes('check')) return json({ error: 'Your role is view only.' }, 403);
  const origin = request.headers.get('origin');
  if (origin && origin !== new URL(request.url).origin) return json({ error: 'Not allowed' }, 403);
  const raw = await request.text();
  if (raw.length > 3_000_000) return json({ error: 'Photos are too large. Please choose smaller copies.' }, 413);
  let body;
  try { body = JSON.parse(raw); if (!body || typeof body !== 'object') throw new Error(); } catch { return json({ error: 'Invalid record' }, 400); }
  if (body.action === 'archive' || body.action === 'restore' || body.action === 'delete') {
    if (!canArchiveBan(session.role)) return json({ error: 'Only Admin and Stage Manager can manage archived records.' }, 403);
    if (typeof body.id !== 'string' || !/^[a-f0-9-]{36}$/i.test(body.id) || !Number.isSafeInteger(body.version) || body.version < 0) return json({ error: 'Invalid record' }, 400);
    const db = await ensureDatabase();
    const existing = await db.prepare('SELECT record, version FROM door_bans WHERE id = ?').bind(body.id).first<{ record: BanRecord; version: number }>();
    if (!existing) return json({ error: 'Record no longer exists.' }, 404);
    if (body.version !== existing.version) return json({ error: 'Someone updated this record. Close it and reopen before continuing.' }, 409);
    if (body.action === 'delete') {
      if (!canDeleteBan(session.role, existing.record)) return json({ error: 'Archive this record before deleting it permanently.' }, 409);
      const removed = await db.prepare('DELETE FROM door_bans WHERE id = ? AND version = ? RETURNING id').bind(body.id, existing.version).first();
      if (!removed) return json({ error: 'This record changed. Close it and reopen before continuing.' }, 409);
      return json({ ok: true });
    }
    const record = changeBanArchive(existing.record, body.action, { staff: session.staff, role: staffRoles[session.role].label as DoorRole, at: new Date().toISOString() });
    if (record === existing.record) return json({ ok: true });
    const saved = await db.prepare(`UPDATE door_bans SET record = ?::jsonb, version = version + 1 WHERE id = ? AND version = ? RETURNING id`).bind(JSON.stringify(record), body.id, existing.version).first();
    if (!saved) return json({ error: 'This record changed. Close it and reopen before continuing.' }, 409);
    return json({ ok: true });
  }
  if (body.action === 'edit-note' || body.action === 'delete-note') {
    // Only Admin and Stage Manager may change or remove notes; every change is recorded on the note.
    if (!canArchiveBan(session.role)) return json({ error: 'Only Admin and Stage Manager can edit or delete notes.' }, 403);
    if (typeof body.id !== 'string' || !/^[a-f0-9-]{36}$/i.test(body.id) || !Number.isSafeInteger(body.version) || body.version < 0 || !Number.isSafeInteger(body.noteIndex) || body.noteIndex < 0) return json({ error: 'Invalid note' }, 400);
    const text = typeof body.text === 'string' ? body.text.trim() : '';
    if (body.action === 'edit-note' && (!text || text.length > 2000)) return json({ error: 'Enter a note of up to 2,000 characters.' }, 400);
    const db = await ensureDatabase();
    const existing = await db.prepare('SELECT record, version FROM door_bans WHERE id = ?').bind(body.id).first<{ record: BanRecord; version: number }>();
    if (!existing) return json({ error: 'Record no longer exists.' }, 404);
    if (existing.record.archived) return json({ error: 'This record is archived. Restore it before changing notes.' }, 409);
    if (body.version !== existing.version) return json({ error: 'Someone updated this record. Close it and reopen before continuing.' }, 409);
    const note = existing.record.notes[body.noteIndex];
    if (!note || note.deleted) return json({ error: 'This note no longer exists.' }, 404);
    const actor = { staff: session.staff, role: staffRoles[session.role].label as DoorRole, at: new Date().toISOString() };
    const notes = existing.record.notes.map((item, index) => index !== body.noteIndex ? item : body.action === 'edit-note' ? { ...item, text, edited: actor } : { text: '', staff: item.staff, role: item.role, at: item.at, deleted: actor });
    const saved = await db.prepare('UPDATE door_bans SET record = ?::jsonb, version = version + 1 WHERE id = ? AND version = ? RETURNING id').bind(JSON.stringify({ ...existing.record, notes }), body.id, existing.version).first();
    if (!saved) return json({ error: 'This record changed. Close it and reopen before continuing.' }, 409);
    return json({ ok: true });
  }
  if (body.action !== undefined) return json({ error: 'Invalid action' }, 400);
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const note = typeof body.note === 'string' ? body.note.trim() : '';
  const id = body.id || body.requestId;
  const links = body.links === undefined ? undefined : normalizeProfileLinks(body.links);
  if (links === null) return json({ error: 'Check the links: up to 3 web addresses or @instagram handles.' }, 400);
  if (!name || name.length > 150 || note.length > 2000 || typeof id !== 'string' || !/^[a-f0-9-]{36}$/i.test(id) || !Array.isArray(body.photos) || body.photos.length > 4) return json({ error: 'Check the name, note and photos.' }, 400);
  const db = await ensureDatabase();
  const existing = await db.prepare('SELECT record, version FROM door_bans WHERE id = ?').bind(id).first<{ record: BanRecord; version: number }>();
  if (body.id && !existing) return json({ error: 'Record no longer exists.' }, 404);
  if (existing && !body.id) return json({ ok: true });
  if (existing?.record.archived) return json({ error: 'This record is archived. An Admin or Stage Manager must restore it before editing.' }, 409);
  if (existing && body.version !== existing.version) return json({ error: 'Someone updated this record. Close it and reopen before saving.' }, 409);
  const additions: { id: string; jpeg: string }[] = [];
  const photos: string[] = [];
  for (const photo of body.photos) {
    if (typeof photo !== 'string') return json({ error: 'Invalid photo' }, 400);
    if (existing?.record.photos.includes(photo)) { photos.push(photo); continue; }
    if (!/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(photo) || photo.length > 700_000) return json({ error: 'Use a smaller JPEG photo, or choose the original again.' }, 400);
    const jpeg = photo.split(',')[1];
    const bytes = Buffer.from(jpeg, 'base64');
    if (bytes[0] !== 255 || bytes[1] !== 216 || bytes[2] !== 255) return json({ error: 'Invalid JPEG photo' }, 400);
    const photoId = crypto.randomUUID();
    additions.push({ id: photoId, jpeg });
    photos.push(`/api/banned/photo?id=${photoId}`);
  }
  const at = new Date().toISOString(), role = staffRoles[session.role].label as DoorRole;
  const record: BanRecord = { ...(existing?.record || { id, staff: session.staff, role, at, notes: [] }), name, photos, links: links ?? existing?.record.links ?? [], notes: [...(existing?.record.notes || []), ...(note ? [{ text: note, staff: session.staff, role, at }] : [])] };
  const saved = await db.prepare(`WITH saved AS (
    INSERT INTO door_bans(id, record, version) VALUES (?, ?::jsonb, 0)
    ON CONFLICT (id) DO UPDATE SET record = EXCLUDED.record, version = door_bans.version + 1
    WHERE door_bans.version = ? RETURNING id
  ), images AS (
    INSERT INTO door_photos(id, ban_id, jpeg)
    SELECT image.id, saved.id, image.jpeg FROM saved CROSS JOIN jsonb_to_recordset(?::jsonb) AS image(id TEXT, jpeg TEXT)
  ) SELECT id FROM saved`).bind(id, JSON.stringify(record), existing?.version ?? -1, JSON.stringify(additions)).first();
  if (!saved) return json({ error: 'This record changed. Close it and reopen before saving.' }, 409);
  return json({ ok: true });
}
