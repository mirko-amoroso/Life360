import { Alert } from "react-native";

export default function confirmDelete(
  title: string,
  message: string,
): Promise<boolean> {
  return new Promise((resolve) => {
    Alert.alert(title, message, [
      { text: 'Annulla', style: 'cancel', onPress: () => resolve(false) },
      { text: 'Elimina', style: 'destructive', onPress: () => resolve(true) },
    ]);
  });
}