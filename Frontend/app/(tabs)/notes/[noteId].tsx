import React from 'react';
import { View } from 'react-native';
import { Appbar, TextInput, HelperText, Button } from 'react-native-paper';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { getNote, upsertLocal, softDeleteLocal, Note } from '@/services/notesStore';
import { syncOnce } from '@/services/sync';
import confirmDelete from '@/utils/confirmDelete';

export const href = null;

export default function NoteEditor() {
  const { noteId: id } = useLocalSearchParams<{ noteId: string }>();
  const router = useRouter();
  const [note, setNote] = React.useState<Note | null>(null);
  const [title, setTitle] = React.useState('');
  const [body, setBody] = React.useState('');
  const [saving, setSaving] = React.useState(false);
  const [autosaveMsg, setAutosaveMsg] = React.useState<string | null>(null);

  React.useEffect(() => {
    (async () => {
      if (!id) return;
      const n = await getNote(id);
      if (n) {
        setNote(n);
        setTitle(n.title);
        setBody(n.body);
      }
    })();
  }, [id]);

  React.useEffect(() => {
    if (!id) return;
    const handler = setTimeout(async () => {
      const now = new Date().toISOString();
      await upsertLocal({ id, title, body, updatedAt: now, isDirty: 1 });
      setAutosaveMsg('Bozza salvata localmente');
      setTimeout(() => setAutosaveMsg(null), 1200);
    }, 500);
    return () => clearTimeout(handler);
  }, [id, title, body]);

  async function saveAndSync() {
    if (!id) return;
    setSaving(true);
    try {
      const now = new Date().toISOString();
      await upsertLocal({ id, title, body, updatedAt: now, isDirty: 1 });
      await syncOnce();
      router.replace('/(tabs)/notes' as any);
    } finally {
      setSaving(false);
    }
  }

  async function confirmDeleteNote() {
    if (!id) return;
    const confirmed = await confirmDelete('Elimina nota', 'Sei sicuro di voler eliminare questa nota?');
    if (!confirmed) return;
    await softDeleteLocal(id);
    await syncOnce();
    router.replace('/(tabs)/notes' as any);
  }


  return (
    <View style={{ flex:1 }}>
      <Appbar.Header>
        <Appbar.BackAction onPress={() => router.replace('/(tabs)/notes')} />
        <Appbar.Content title={note?.title?.trim() ? note.title : 'Modifica nota'} />
        <Appbar.Action icon="delete-outline" onPress={()=>{confirmDeleteNote()}} accessibilityLabel="Elimina" />
        <Button onPress={saveAndSync} loading={saving} disabled={saving} style={{ marginRight: 8 }}>Salva</Button>
      </Appbar.Header>

      <View style={{ padding: 16, gap: 12 }}>
        <TextInput
          label="Titolo"
          value={title}
          onChangeText={setTitle}
          mode="outlined"
        />
        <TextInput
          label="Contenuto"
          value={body}
          onChangeText={setBody}
          mode="outlined"
          multiline
          numberOfLines={12}
          style={{ minHeight: 240 }}
        />
        <HelperText type="info" visible={!!autosaveMsg}>
          {autosaveMsg}
        </HelperText>
      </View>
    </View>
  );
}
