import * as Network from 'expo-network';
import { createNoteRemote, getChangesRemote, updateNoteRemote } from './api';
import { listDirtyNotes, markSynced, replaceIdLocal, upsertLocal } from './notesStore';

const LAST_SYNC_KEY = 'notes:lastSyncTime';

// Persist last sync timestamp in memory for simplicity; could use AsyncStorage if needed
let lastSyncTime: string | undefined;

export function setLastSyncTime(value: string) { lastSyncTime = value; }
export function getLastSyncTime() { return lastSyncTime; }

export async function canSync(): Promise<boolean> {
  try {
    const state = await Network.getNetworkStateAsync();
    return !!state.isConnected && !!state.isInternetReachable;
  } catch {
    return false;
  }
}

// Push local changes, then pull server changes
export async function syncOnce() {
  if (!(await canSync())) return { ok: false, reason: 'offline' as const };

  // Push local dirty
  const dirty = await listDirtyNotes();
  for (const n of dirty) {
    if (n.isDeleted) {
      // For brevity: skip delete implementation for now (backend supports soft delete via separate route)
      continue;
    }
    if (n.isLocalOnly) {
      // Create on server
      try {
        const created = await createNoteRemote({ title: n.title, body: n.body });
        // Replace local id with server id and store rowVersion
        await replaceIdLocal(n.id, created.id);
        await upsertLocal({ id: created.id, rowVersion: created.rowVersion, updatedAt: created.updatedAt, isDirty: 0, isLocalOnly: 0 });
      } catch (e) {
        // keep dirty, continue
        // console.warn('Create sync failed', e);
      }
    } else {
      if (!n.rowVersion) {
        // Missing server version; treat like create (shouldn't happen if isLocalOnly = 0)
        try {
          const created = await createNoteRemote({ title: n.title, body: n.body });
          await upsertLocal({ id: n.id, rowVersion: created.rowVersion, updatedAt: created.updatedAt, isDirty: 0 });
        } catch {}
        continue;
      }
      try {
        const updated = await updateNoteRemote(n.id, { title: n.title, body: n.body, rowVersionBase64: n.rowVersion });
        await upsertLocal({ id: n.id, rowVersion: updated.rowVersion, updatedAt: updated.updatedAt, isDirty: 0 });
      } catch (e) {
        // On 409 conflict, the api() throws with text; a more robust strategy could merge
        // For now: leave as dirty for manual retry/resolve
      }
    }
  }

  // Pull changes
  try {
    const feed = await getChangesRemote(getLastSyncTime());
    for (const item of feed.items) {
      await upsertLocal({
        id: item.id,
        title: item.title,
        body: item.body,
        createdAt: item.createdAt,
        updatedAt: item.updatedAt,
        rowVersion: item.rowVersion,
        isLocalOnly: 0,
        isDirty: 0,
        isDeleted: 0,
      });
      await markSynced(item.id, item.rowVersion, item.updatedAt);
    }
    // tombstones could be applied as local soft deletes or hard removes; we soft delete here
    // Skipping tombstones handling for brevity in first pass.
    setLastSyncTime(feed.nextSince);
  } catch {}

  return { ok: true as const };
}

