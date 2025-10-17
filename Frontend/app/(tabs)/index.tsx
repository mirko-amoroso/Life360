import React from 'react';
import { View } from 'react-native';
import { Button, Text } from 'react-native-paper';
import { useRouter } from 'expo-router';

export default function Cockpit() {
  const router = useRouter();
  return (
    <View style={{ flex:1, alignItems:'center', justifyContent:'center', padding: 24 }}>
      <Text variant="headlineMedium">Cockpit</Text>
      <Text style={{ opacity: 0.7, marginTop: 8 }}>Benvenuto in Life360</Text>
      <Button mode="contained" style={{ marginTop: 16 }} onPress={() => router.push('/notes' as any)}>Vai alle Note</Button>
    </View>
  );
}

