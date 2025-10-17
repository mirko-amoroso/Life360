import { API_BASE_URL, USER_ID } from '@/constants/config';

const DEFAULT_TIMEOUT_MS = Number(process.env.EXPO_PUBLIC_API_TIMEOUT_MS || 15000);

export type NoteDto = {
  id: string;
  ownerId: string;
  title: string;
  body: string;
  createdAt: string; // ISO
  updatedAt: string; // ISO
  rowVersion: string; // base64
  lockOwnerId?: string | null;
  lockExpiresAt?: string | null;
};

export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const url = `${API_BASE_URL}${path}`;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), DEFAULT_TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        'X-User-Id': USER_ID,
        ...(init?.headers || {}),
      },
      signal: controller.signal,
    });
    if (!res.ok) {
      const text = await res.text().catch(() => '');
      console.warn('API non-OK response', { url, status: res.status, statusText: res.statusText, text });
      throw new Error(`API ${res.status} ${res.statusText}: ${text}`);
    }
    if (res.status === 204) return undefined as unknown as T;
    return (await res.json()) as T;
  } catch (e: any) {
    console.warn('API request failed', { url, method: init?.method || 'GET', error: String(e) });
    throw e;
  } finally {
    clearTimeout(timeout);
  }
}

export async function listNotesRemote(): Promise<NoteDto[]> {
  return api<NoteDto[]>(`/api/notes`);
}

export async function createNoteRemote(data: { title: string; body: string }): Promise<NoteDto> {
  return api<NoteDto>(`/api/notes`, { method: 'POST', body: JSON.stringify(data) });
}

export async function updateNoteRemote(id: string, data: { title: string; body: string; rowVersionBase64: string }): Promise<NoteDto> {
  return api<NoteDto>(`/api/notes/${id}`, { method: 'PUT', body: JSON.stringify(data) });
}

export async function getChangesRemote(since?: string): Promise<{ items: NoteDto[]; tombstones: string[]; nextSince: string }>
{
  const q = since ? `?since=${encodeURIComponent(since)}` : '';
  return api<{ items: NoteDto[]; tombstones: string[]; nextSince: string }>(`/api/notes/changes${q}`);
}

