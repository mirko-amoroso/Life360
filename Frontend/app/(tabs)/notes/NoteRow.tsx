import React from "react";
import { Dimensions, View } from "react-native";
import {
  Card,
  Chip,
  Dialog,
  Portal,
  Button,
  IconButton,
  Text,
  useTheme,
} from "react-native-paper";
import { useRouter } from "expo-router";
import { RectButton } from "react-native-gesture-handler";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Note, softDeleteLocal } from "@/services/notesStore";
import Swipeable from "react-native-gesture-handler/ReanimatedSwipeable";
import { syncOnce } from "@/services/sync";
import confirmDelete from "@/utils/confirmDelete";

export default function NoteRow({
  item,
  onDeleted,
}: {
  item: Note;
  onDeleted: () => void;
}) {
  const router = useRouter();
  const theme = useTheme();

  function formatDate(iso: string) {
    try {
      return new Date(iso).toLocaleString();
    } catch {
      return iso;
    }
  }

  async function confirmDeleteNote() {
    const confirmed = await confirmDelete('Elimina nota', 'Sei sicuro di voler eliminare questa nota?');
    if (!confirmed) return;
    await softDeleteLocal(item.id);
    await syncOnce();
    onDeleted();
  }

  return (
    <Swipeable
      overshootRight={false}
      rightThreshold={88}
      renderRightActions={() => (
        <View
          style={{
            width: 88,
            marginBottom: 12,
            borderTopRightRadius: 14,
            borderBottomRightRadius: 14,
            overflow: "hidden",
          }}
        >
          <RectButton
            style={{
              flex: 1,
              backgroundColor: "#E53935",
              alignItems: "center",
              justifyContent: "center",
            }}
            onPress={() => confirmDeleteNote()}
          >
            <MaterialCommunityIcons
              name="trash-can-outline"
              size={26}
              color="#FFF"
            />
          </RectButton>
        </View>
      )}
    >
      <Card
        mode="elevated"
        style={{
          marginBottom: 12,
          borderRadius: 14,
          backgroundColor: theme.colors.surfaceVariant,
        }}
        onPress={() => {
          router.push({
            pathname: "/(tabs)/notes/[noteId]",
            params: { noteId: String(item.id) },
          });
        }}
      >
        <Card.Title
          title={item.title || "Senza titolo"}
          titleNumberOfLines={1}
          subtitle={formatDate(item.updatedAt)}
          subtitleStyle={{ opacity: 0.6 }}
          left={(props) => <IconButton {...props} icon="note-outline" />}
          right={(props) =>
            item.isDirty ? (
              <Chip
                compact
                icon="cloud-upload"
                style={{ marginRight: 12, backgroundColor: "#E8F2FF" }}
                textStyle={{ color: "#2E8BFD" }}
              >
                Bozza
              </Chip>
            ) : null
          }
        />
        {(item.body || "").trim().length > 0 && (
          <Card.Content>
            <Text style={{ opacity: 0.8 }}>
              {(item.body || "").trim().slice(0, 180)}
              {(item.body || "").trim().length > 180 ? "…" : ""}
            </Text>
          </Card.Content>
        )}
      </Card>
    </Swipeable>
  );
}
