import React from 'react';
import { View } from 'react-native';
import { Text } from 'react-native-paper';

export default function CalendarScreen() {
  return (
    <View style={{ flex:1, alignItems:'center', justifyContent:'center' }}>
      <Text variant="titleLarge">Calendario</Text>
      <Text style={{ opacity: 0.7 }}>Sezione in arrivo</Text>
    </View>
  );
}

