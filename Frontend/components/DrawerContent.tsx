import * as React from 'react';
import { View } from 'react-native';
import { DrawerContentScrollView, DrawerItemList } from '@react-navigation/drawer';
import { Avatar, Text, Divider, Drawer as PaperDrawer, IconButton, useTheme } from 'react-native-paper';

export function CustomDrawerContent(props: any) {
  const theme = useTheme();
  return (
    <DrawerContentScrollView {...props} contentContainerStyle={{ paddingTop: 0 }}>
      <View style={{ padding: 16, paddingTop: 42, backgroundColor: theme.colors.surfaceVariant }}>
        <View style={{ flexDirection:'row', alignItems:'center', gap:12 }}>
          <Avatar.Image size={56} source={{ uri: 'https://avatars.githubusercontent.com/u/9919?s=200&v=4' }} />
          <View style={{ flex:1 }}>
            <Text variant="titleMedium">Ciao, Davide</Text>
            <Text variant="bodySmall" style={{ opacity: 0.7 }}>Pronto a organizzare la giornata?</Text>
          </View>
          <IconButton icon="account-edit" onPress={()=>{}} accessibilityLabel="Modifica profilo" />
        </View>

        <View style={{ flexDirection:'row', gap:12, marginTop:12 }}>
          <ChipStat label="Task" value="7" />
          <ChipStat label="Eventi" value="3" />
          <ChipStat label="Questo mese" value="-180" />
        </View>
      </View>

      <View style={{ paddingTop: 8 }}>
        {(() => {
          const allowed = new Set([
            'index',
            'notes/index',
            'email/index',
            'calendar/index',
            'finance/index',
            'goals/index',
          ]);
          const routes = (props.state.routes as any[]).filter(r => allowed.has(r.name));
          const currentName = (props.state.routes as any[])[props.state.index]?.name;
          const newIndex = Math.max(0, routes.findIndex(r => r.name === currentName));
          const filteredState = { ...props.state, routes, index: newIndex === -1 ? 0 : newIndex } as typeof props.state;
          return <DrawerItemList {...props} state={filteredState} />;
        })()}
      </View>

      <Divider style={{ marginVertical: 8 }} />

      <PaperDrawer.Section title="Preferiti" style={{ marginTop: 0 }}>
        <PaperDrawer.Item icon="star-outline" label="Oggi" onPress={() => props.navigation.navigate('index')} />
        <PaperDrawer.Item icon="note-outline" label="Note" onPress={() => props.navigation.navigate('notes')} />
      </PaperDrawer.Section>

      <Divider style={{ marginVertical: 8 }} />

      <View style={{ paddingHorizontal: 16, paddingTop: 8, paddingBottom: 24, opacity: 0.7 }}>
        <Text variant="labelSmall">v0.1 • Life OS</Text>
      </View>
    </DrawerContentScrollView>
  );
}

function ChipStat({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ paddingVertical: 6, paddingHorizontal: 10, borderRadius: 999, backgroundColor: 'rgba(0,0,0,0.05)' }}>
      <Text variant="labelSmall">{label}</Text>
      <Text variant="titleSmall">{value}</Text>
    </View>
  );
}
