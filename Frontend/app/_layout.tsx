// app/_layout.tsx
import * as React from 'react';
import { useColorScheme, View } from 'react-native';
import { Drawer } from 'expo-router/drawer';
import { Slot } from 'expo-router';
import {
  Provider as PaperProvider,
  MD3DarkTheme, MD3LightTheme,
  Avatar, Text, Divider, Switch, Drawer as PaperDrawer, IconButton, useTheme
} from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';

const ThemeCtx = React.createContext<{dark:boolean; setDark:(v:boolean)=>void}>({dark:false,setDark:()=>{}});

export default function RootLayout() {
  const scheme = useColorScheme();
  const [dark, setDark] = React.useState(scheme === 'dark');

  const paperTheme = dark ? MD3DarkTheme : MD3LightTheme;

  return (
    <ThemeCtx.Provider value={{ dark, setDark }}>
      <PaperProvider theme={paperTheme}>
        {/* Drawer “globale” che avvolge l’app. */}
        <Drawer
          screenOptions={{
            headerShown: false,
            drawerType: 'slide',
            drawerStyle: { width: 300 },
            drawerActiveTintColor: paperTheme.colors.primary,
          }}
          drawerContent={(props) => <CustomDrawerContent {...props} />}
        >
          {/* Il gruppo tabs vive nella cartella app/(tabs)/ */}
          <Drawer.Screen
            name="(tabs)"
            options={{
              title: 'Cockpit',
              drawerIcon: ({color,size}) => (
                <MaterialCommunityIcons name="view-dashboard" size={size} color={color} />
              ),
            }}
          />
          {/* Esempio: schermate extra fuori dai tabs (opzionali)
          <Drawer.Screen
            name="settings"
            options={{
              title: 'Impostazioni',
              drawerIcon: ({color,size}) => <MaterialCommunityIcons name="cog-outline" size={size} color={color} />
            }}
          />
          */}
        </Drawer>
      </PaperProvider>
    </ThemeCtx.Provider>
  );
}

/** Drawer personalizzato con componenti Paper */
function CustomDrawerContent(props: any) {
  const theme = useTheme();
  const { dark, setDark } = React.useContext(ThemeCtx);

  return (
    <DrawerContentContainer style={{ paddingTop: 0 }}>
      {/* HEADER */}
      <View style={{ padding: 16, paddingTop: 42, backgroundColor: theme.colors.surfaceVariant, gap: 12 }}>
        <View style={{ flexDirection:'row', alignItems:'center', gap:12 }}>
          <Avatar.Icon size={56} icon="account" />
          <View style={{ flex:1 }}>
            <Text variant="titleMedium">Ciao, Davide</Text>
            <Text variant="bodySmall" style={{ opacity: 0.7 }}>Pronto a organizzare la giornata?</Text>
          </View>
          <IconButton icon="account-edit" onPress={()=>{}} />
        </View>
      </View>

      {/* Le voci generate automaticamente dai Drawer.Screen */}
      {props.children}

      <Divider style={{ marginVertical: 8 }} />

      {/* Sezione extra */}
      <PaperDrawer.Section title="Preferiti">
        <PaperDrawer.Item
          icon="star-outline"
          label="Oggi"
          onPress={() => props.navigation.navigate('(tabs)')}
        />
        <PaperDrawer.Item
          icon="bell-outline"
          label="Promemoria"
          onPress={() => {}}
        />
      </PaperDrawer.Section>

      <Divider style={{ marginVertical: 8 }} />

      <PaperDrawer.Section title="Aspetto">
        <View style={{ flexDirection:'row', alignItems:'center', justifyContent:'space-between', paddingHorizontal:16 }}>
          <Text>Dark Mode</Text>
          <Switch value={dark} onValueChange={setDark} />
        </View>
      </PaperDrawer.Section>

      <View style={{ paddingHorizontal: 16, paddingTop: 8, paddingBottom: 24, opacity: 0.7 }}>
        <Text variant="labelSmall">v0.1 • Life OS</Text>
      </View>
    </DrawerContentContainer>
  );
}

/** Semplice contenitore per permettere stile libero nel drawer */
function DrawerContentContainer({ children, style }: any) {
  return <View style={[{ flex: 1 }, style]}>{children}</View>;}