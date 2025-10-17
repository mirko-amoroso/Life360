import AsyncStorage from '@react-native-async-storage/async-storage';

type SQLParam = string | number | null;

let mode: 'next' | 'legacy' | 'async' = 'async';
let nextDb: any | null = null; 
let legacyDb: any | null = null; 
let initialized = false;

async function loadSQLite() {
  if (mode !== 'async') return; 
  try {
    // Try modern JSI API (ExpoSQLiteNext)
    const mod: any = await import('expo-sqlite');
    if (mod?.openDatabaseAsync) {
      mode = 'next';
      nextDb = await mod.openDatabaseAsync('life360.db');
      return;
    }
  } catch {}
  mode = 'async';
}

async function ensureTables() {
  if (initialized) return;
  await loadSQLite();
  try {
    if (mode === 'next') {
      await nextDb.execAsync(`
        PRAGMA foreign_keys = ON;
        CREATE TABLE IF NOT EXISTS notes (
          id TEXT PRIMARY KEY,
          title TEXT NOT NULL DEFAULT '',
          body TEXT NOT NULL DEFAULT '',
          createdAt TEXT NOT NULL,
          updatedAt TEXT NOT NULL,
          rowVersion TEXT,
          isLocalOnly INTEGER NOT NULL DEFAULT 1,
          isDirty INTEGER NOT NULL DEFAULT 0,
          isDeleted INTEGER NOT NULL DEFAULT 0
        );
        CREATE INDEX IF NOT EXISTS idx_notes_dirty ON notes(isDirty);
        CREATE INDEX IF NOT EXISTS idx_notes_updatedAt ON notes(updatedAt);
      `);
    } else if (mode === 'legacy') {
      await new Promise<void>((resolve, reject) => {
        legacyDb.transaction((tx: any) => {
          tx.executeSql('PRAGMA foreign_keys = ON;');
          tx.executeSql(`CREATE TABLE IF NOT EXISTS notes (
            id TEXT PRIMARY KEY,
            title TEXT NOT NULL DEFAULT '',
            body TEXT NOT NULL DEFAULT '',
            createdAt TEXT NOT NULL,
            updatedAt TEXT NOT NULL,
            rowVersion TEXT,
            isLocalOnly INTEGER NOT NULL DEFAULT 1,
            isDirty INTEGER NOT NULL DEFAULT 0,
            isDeleted INTEGER NOT NULL DEFAULT 0
          );`);
          tx.executeSql('CREATE INDEX IF NOT EXISTS idx_notes_dirty ON notes(isDirty);');
          tx.executeSql('CREATE INDEX IF NOT EXISTS idx_notes_updatedAt ON notes(updatedAt);');
        }, reject, resolve);
      });
    } else {
      // AsyncStorage fallback: ensure key exists
      const data = await AsyncStorage.getItem('notes');
      if (!data) await AsyncStorage.setItem('notes', JSON.stringify([]));
    }
    initialized = true;
  } catch (_e) {
    // If any native call fails (e.g., ExpoSQLite.exec undefined), fallback to AsyncStorage
    mode = 'async';
    const data = await AsyncStorage.getItem('notes');
    if (!data) await AsyncStorage.setItem('notes', JSON.stringify([]));
    initialized = true;
  }
}

export async function run(sql: string, params: SQLParam[] = []) {
  await ensureTables();
  try {
    if (mode === 'next') {
      await nextDb.runAsync(sql, params);
      return;
    }
    if (mode === 'legacy') {
      await new Promise<void>((resolve, reject) => {
        legacyDb.transaction((tx: any) => {
          tx.executeSql(sql, params as any, () => resolve(), (_t: any, err: any) => { reject(err); return true; });
        });
      });
      return;
    }
  } catch (_e) {
    // demote to async
    mode = 'async';
  }
  // AsyncStorage fallback for our limited SQL set
  await emulateRun(sql, params);
}

export async function queryAll<T = any>(sql: string, params: SQLParam[] = []): Promise<T[]> {
  await ensureTables();
  try {
    if (mode === 'next') {
      return await nextDb.getAllAsync(sql, params);
    }
    if (mode === 'legacy') {
      return await new Promise<T[]>((resolve, reject) => {
        legacyDb.readTransaction((tx: any) => {
          tx.executeSql(
            sql,
            params as any,
            (_t: any, res: any) => {
              const out: T[] = res.rows?.raw ? res.rows.raw() : [];
              resolve(out);
            },
            (_t: any, err: any) => { reject(err); return true; }
          );
        });
      });
    }
  } catch (_e) {
    mode = 'async';
  }
  return (await emulateQueryAll(sql, params)) as unknown as T[];
}

export async function queryFirst<T = any>(sql: string, params: SQLParam[] = []): Promise<T | null> {
  const all = await queryAll<T>(sql, params);
  return all.length ? all[0] : null;
}

// --- AsyncStorage emulation ---
type NoteRow = {
  id: string;
  title: string;
  body: string;
  createdAt: string;
  updatedAt: string;
  rowVersion?: string | null;
  isLocalOnly: 0 | 1;
  isDirty: 0 | 1;
  isDeleted: 0 | 1;
};

async function getStore(): Promise<NoteRow[]> {
  const raw = await AsyncStorage.getItem('notes');
  return raw ? JSON.parse(raw) : [];
}

async function setStore(arr: NoteRow[]) {
  await AsyncStorage.setItem('notes', JSON.stringify(arr));
}

function sortDescUpdated(a: NoteRow, b: NoteRow) { return a.updatedAt > b.updatedAt ? -1 : a.updatedAt < b.updatedAt ? 1 : 0; }
function sortAscUpdated(a: NoteRow, b: NoteRow) { return a.updatedAt < b.updatedAt ? -1 : a.updatedAt > b.updatedAt ? 1 : 0; }

async function emulateRun(sql: string, params: SQLParam[]) {
  const store = await getStore();
  if (sql.startsWith('INSERT INTO notes')) {
    const [id, title, body, createdAt, updatedAt, rowVersion, isLocalOnly, isDirty, isDeleted] = params as any[];
    const row: NoteRow = { id, title, body, createdAt, updatedAt, rowVersion, isLocalOnly, isDirty, isDeleted } as NoteRow;
    const idx = store.findIndex(x => x.id === id);
    if (idx >= 0) store[idx] = row; else store.push(row);
    await setStore(store);
    return;
  }
  if (sql.includes('SET title = COALESCE')) {
    const [title, body, updatedAt, rowVersion, isLocalOnly, isDirty, isDeleted, id] = params as any[];
    const idx = store.findIndex(x => x.id === id);
    if (idx >= 0) {
      const cur = store[idx];
      store[idx] = {
        ...cur,
        title: title ?? cur.title,
        body: body ?? cur.body,
        updatedAt: updatedAt,
        rowVersion: rowVersion ?? cur.rowVersion ?? null,
        isLocalOnly: (isLocalOnly ?? cur.isLocalOnly) as 0 | 1,
        isDirty: (isDirty ?? cur.isDirty) as 0 | 1,
        isDeleted: (isDeleted ?? cur.isDeleted) as 0 | 1,
      };
      await setStore(store);
    }
    return;
  }
  if (sql.includes('SET isDeleted = 1, isDirty = 1 WHERE id = ?')) {
    const [id] = params as any[];
    const idx = store.findIndex(x => x.id === id);
    if (idx >= 0) { store[idx].isDeleted = 1; store[idx].isDirty = 1; await setStore(store); }
    return;
  }
  if (sql.includes('SET id = ?, isLocalOnly = 0 WHERE id = ?')) {
    const [newId, oldId] = params as any[];
    const idx = store.findIndex(x => x.id === oldId);
    if (idx >= 0) { store[idx].id = newId; store[idx].isLocalOnly = 0; await setStore(store); }
    return;
  }
  if (sql.includes('SET isDirty = 0, isLocalOnly = 0, rowVersion = ?, updatedAt = COALESCE(?, updatedAt) WHERE id = ?')) {
    const [rowVersion, updatedAt, id] = params as any[];
    const idx = store.findIndex(x => x.id === id);
    if (idx >= 0) {
      store[idx].rowVersion = rowVersion;
      store[idx].isDirty = 0;
      store[idx].isLocalOnly = 0;
      store[idx].updatedAt = updatedAt ?? store[idx].updatedAt;
      await setStore(store);
    }
    return;
  }
  // No-op for other SQLs
}

async function emulateQueryAll(sql: string, params: SQLParam[]): Promise<any[]> {
  const store = await getStore();
  if (sql.startsWith('SELECT * FROM notes WHERE isDeleted = 0')) {
    return store.filter(n => n.isDeleted === 0).sort(sortDescUpdated);
  }
  if (sql.startsWith('SELECT * FROM notes WHERE isDirty = 1')) {
    return store.filter(n => n.isDirty === 1).sort(sortAscUpdated);
  }
  if (sql.startsWith('SELECT * FROM notes WHERE id = ?')) {
    const [id] = params as any[];
    const row = store.find(n => n.id === id);
    return row ? [row] : [];
  }
  return [];
}
