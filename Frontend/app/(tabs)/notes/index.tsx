import React from "react";
import { FlatList, RefreshControl, View } from "react-native";
import { FAB, Text, Searchbar, useTheme, IconButton } from "react-native-paper";
import { useFocusEffect, useRouter } from "expo-router";
import { useNavigation } from "@react-navigation/native";
import { listNotes, Note, upsertLocal } from "@/services/notesStore";
import { syncOnce } from "@/services/sync";
import NoteRow from "./NoteRow";

export default function NotesList() {
  const [notes, setNotes] = React.useState<Note[]>([]);
  const [refreshing, setRefreshing] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const [searchOpen, setSearchOpen] = React.useState(false);
  const router = useRouter();
  const navigation = useNavigation();
  const theme = useTheme();

  const load = React.useCallback(async () => {
    const data = await listNotes();
    setNotes(data);
  }, []);

  useFocusEffect(
    React.useCallback(() => {
      (async () => {
        await load();
        await onRefresh();
      })();
    }, [])
  );

  React.useLayoutEffect(() => {
    navigation.setOptions({
      title: "Note",
      headerRight: () => (
        <View style={{ flexDirection: "row" }}>
          <IconButton
            icon={searchOpen ? "close" : "magnify"}
            onPress={() => setSearchOpen((v) => !v)}
            accessibilityLabel="Cerca"
          />
          <IconButton
            icon="sync"
            onPress={onRefresh}
            accessibilityLabel="Sincronizza"
          />
        </View>
      ),
    });
  }, [navigation, searchOpen, onRefresh]);

  async function onRefresh() {
    setRefreshing(true);
    try {
      await syncOnce();
      await load();
    } finally {
      setRefreshing(false);
    }
  }

  function uuidv4() {
    return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
      const r = (Math.random() * 16) | 0;
      const v = c === "x" ? r : (r & 0x3) | 0x8;
      return v.toString(16);
    });
  }

  async function createNote() {
    const id = uuidv4();
    const now = new Date().toISOString();
    await upsertLocal({
      id,
      title: "",
      body: "",
      createdAt: now,
      updatedAt: now,
      isLocalOnly: 1,
      isDirty: 1,
    });
    await load();
    router.push(`/(tabs)/notes/${id}` as any);
  }

  function filtered(list: Note[]) {
    const q = query.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (n) =>
        (n.title || "").toLowerCase().includes(q) ||
        (n.body || "").toLowerCase().includes(q)
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: "#FFFFFF" }}>
      {searchOpen && (
        <View style={{ paddingHorizontal: 16, paddingTop: 12 }}>
          <Searchbar
            placeholder="Cerca nelle note"
            value={query}
            onChangeText={setQuery}
            autoFocus
            style={{ height: 44, borderRadius: 12 }}
            icon={"magnify"}
          />
        </View>
      )}

      {filtered(notes).length === 0 ? (
        <View
          style={{
            flex: 1,
            alignItems: "center",
            justifyContent: "center",
            paddingHorizontal: 24,
          }}
        >
          <Text variant="titleMedium" style={{ opacity: 0.9, marginBottom: 8 }}>
            Nessuna nota
          </Text>
          <Text style={{ opacity: 0.6, marginBottom: 16, textAlign: "center" }}>
            Premi + per creare una nuova nota o usa la ricerca.
          </Text>
        </View>
      ) : (
        <FlatList
          data={filtered(notes)}
          keyExtractor={(item) => item.id}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
          contentContainerStyle={{ padding: 16, paddingBottom: 96 }}
          renderItem={({ item }) => <NoteRow item={item} onDeleted={load} />}
        />
      )}

      <FAB
        icon="plus"
        style={{
          position: "absolute",
          right: 16,
          bottom: 24,
          backgroundColor: "#2E8BFD",
        }}
        color="#FFFFFF"
        onPress={createNote}
        accessibilityLabel="Nuova nota"
      />
    </View>
  );
}
