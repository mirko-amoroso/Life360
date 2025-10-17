import { queryAll, queryFirst, run } from './sqlite';

export type Note = {
  id: string;
  title: string;
  body: string;
  createdAt: string; // ISO string
  updatedAt: string; // ISO string
  rowVersion?: string | null; // base64
  isLocalOnly: 0 | 1;
  isDirty: 0 | 1;
  isDeleted: 0 | 1;
};

export async function listNotes(): Promise<Note[]> {
  return queryAll<Note>('SELECT * FROM notes WHERE isDeleted = 0 ORDER BY datetime(updatedAt) DESC');
}

export async function getNote(id: string): Promise<Note | null> {
  return queryFirst<Note>('SELECT * FROM notes WHERE id = ?', [id]);
}

export async function upsertLocal(note: Partial<Note> & { id: string }) {
  // Update or insert with flags
  const now = new Date().toISOString();

  // Read existing
  const existing = await getNote(note.id);
  if (existing) {
    const updatedAt = note.updatedAt ?? now;
    await run(
      `UPDATE notes SET title = COALESCE(?, title), body = COALESCE(?, body),
        updatedAt = ?, rowVersion = COALESCE(?, rowVersion),
        isLocalOnly = COALESCE(?, isLocalOnly), isDirty = COALESCE(?, isDirty), isDeleted = COALESCE(?, isDeleted)
       WHERE id = ?`,
      [note.title ?? null, note.body ?? null, updatedAt, note.rowVersion ?? null,
       note.isLocalOnly ?? null, note.isDirty ?? null, note.isDeleted ?? null, note.id]
    );
    return { ...(existing as Note), ...note, updatedAt } as Note;
  } else {
    const createdAt = note.createdAt ?? now;
    const updatedAt = note.updatedAt ?? now;
    await run(
      `INSERT INTO notes (id, title, body, createdAt, updatedAt, rowVersion, isLocalOnly, isDirty, isDeleted)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        note.id,
        note.title ?? '',
        note.body ?? '',
        createdAt,
        updatedAt,
        note.rowVersion ?? null,
        note.isLocalOnly ?? 1,
        note.isDirty ?? 1,
        note.isDeleted ?? 0,
      ]
    );
    return {
      id: note.id,
      title: note.title ?? '',
      body: note.body ?? '',
      createdAt,
      updatedAt,
      rowVersion: note.rowVersion ?? null,
      isLocalOnly: (note.isLocalOnly ?? 1) as 0 | 1,
      isDirty: (note.isDirty ?? 1) as 0 | 1,
      isDeleted: (note.isDeleted ?? 0) as 0 | 1,
    } satisfies Note;
  }
}

export async function softDeleteLocal(id: string) {
  await run('UPDATE notes SET isDeleted = 1, isDirty = 1 WHERE id = ?', [id]);
}

export async function replaceIdLocal(oldId: string, newId: string) {
  await run('UPDATE notes SET id = ?, isLocalOnly = 0 WHERE id = ?', [newId, oldId]);
}

export async function markSynced(id: string, rowVersion: string, updatedAtIso?: string) {
  await run(
    'UPDATE notes SET isDirty = 0, isLocalOnly = 0, rowVersion = ?, updatedAt = COALESCE(?, updatedAt) WHERE id = ?',
    [rowVersion, updatedAtIso ?? null, id]
  );
}

export async function listDirtyNotes(): Promise<Note[]> {
  return queryAll<Note>('SELECT * FROM notes WHERE isDirty = 1 ORDER BY datetime(updatedAt) ASC');
}
