import * as React from 'react';
import { View, Image } from 'react-native';
import { useColorScheme } from 'react-native';
import {
  DrawerContentScrollView,
  DrawerItemList,
  createDrawerNavigator,
} from  '@react-navigation/drawer';
import {
  Avatar,
  Text,
  Divider,
  Switch,
  useTheme,
  Drawer as PaperDrawer,
  IconButton,
} from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';

// Schermate placeholder
function CockpitScreen() { return <View style={{flex:1,alignItems:'center',justifyContent:'center'}}><Text variant="titleLarge">Cockpit</Text></View> }
function EmailScreen()   { return <View style={{flex:1,alignItems:'center',justifyContent:'center'}}><Text variant="titleLarge">Email</Text></View> }
function NotesScreen()   { return <View style={{flex:1,alignItems:'center',justifyContent:'center'}}><Text variant="titleLarge">Note</Text></View> }
function CalendarScreen(){ return <View style={{flex:1,alignItems:'center',justifyContent:'center'}}><Text variant="titleLarge">Calendario</Text></View> }
function FinanceScreen() { return <View style={{flex:1,alignItems:'center',justifyContent:'center'}}><Text variant="titleLarge">Finanza</Text></View> }
function GoalsScreen()   { return <View style={{flex:1,alignItems:'center',justifyContent:'center'}}><Text variant="titleLarge">Obiettivi</Text></View> }

type ThemeContextType = { dark: boolean; setDark: (v: boolean) => void };
export const ThemeContext = React.createContext<ThemeContextType>({ dark:false, setDark: ()=>{} });

const Drawer = createDrawerNavigator();

export default function DrawerNavigator() {
  return (
    <Drawer.Navigator
      initialRouteName="Cockpit"
      screenOptions={{
        headerShown: true,
        drawerType: 'slide',
        drawerStyle: { width: 300 },
        drawerActiveTintColor: '#2E8BFD',
        drawerLabelStyle: { fontSize: 15 },
      }}
      drawerContent={(props) => <CustomDrawerContent {...props} />}
    >
      <Drawer.Screen
        name="Cockpit"
        component={CockpitScreen}
        options={{ drawerIcon: ({color,size}) => <MaterialCommunityIcons name="view-dashboard" color={color} size={size} /> }}
      />
      <Drawer.Screen
        name="Email"
        component={EmailScreen}
        options={{ drawerIcon: ({color,size}) => <MaterialCommunityIcons name="email-outline" color={color} size={size} /> }}
      />
      <Drawer.Screen
        name="Note"
        component={NotesScreen}
        options={{ drawerIcon: ({color,size}) => <MaterialCommunityIcons name="note-outline" color={color} size={size} /> }}
      />
      <Drawer.Screen
        name="Calendario"
        component={CalendarScreen}
        options={{ drawerIcon: ({color,size}) => <MaterialCommunityIcons name="calendar-month" color={color} size={size} /> }}
      />
      <Drawer.Screen
        name="Finanza"
        component={FinanceScreen}
        options={{ drawerIcon: ({color,size}) => <MaterialCommunityIcons name="cash-multiple" color={color} size={size} /> }}
      />
      <Drawer.Screen
        name="Obiettivi"
        component={GoalsScreen}
        options={{ drawerIcon: ({color,size}) => <MaterialCommunityIcons name="flag-checkered" color={color} size={size} /> }}
      />
    </Drawer.Navigator>
  );
}

function CustomDrawerContent(props: any) {
  const theme = useTheme();
  const { dark, setDark } = React.useContext(ThemeContext);

  return (
    <DrawerContentScrollView {...props} contentContainerStyle={{ paddingTop: 0 }}>
      {/* HEADER */}
      <View style={{ padding: 16, paddingTop: 42, backgroundColor: theme.colors.surfaceVariant }}>
        <View style={{ flexDirection:'row', alignItems:'center', gap:12 }}>
          <Avatar.Image size={56} source={{ uri: 'https://avatars.githubusercontent.com/u/9919?s=200&v=4' }} />
          <View style={{ flex:1 }}>
            <Text variant="titleMedium">Ciao, Davide</Text>
            <Text variant="bodySmall" style={{ opacity: 0.7 }}>Pronto a organizzare la giornata?</Text>
          </View>
          <IconButton
            icon="account-edit"
            onPress={()=>{}}
            accessibilityLabel="Modifica profilo"
          />
        </View>

        {/* Quick stats */}
        <View style={{ flexDirection:'row', gap:12, marginTop:12 }}>
          <ChipStat label="Task" value="7" />
          <ChipStat label="Eventi" value="3" />
          <ChipStat label="€ mese" value="-180" />
        </View>
      </View>

      {/* Voci generate automaticamente da React Navigation */}
      <View style={{ paddingTop: 8 }}>
        <DrawerItemList {...props} />
      </View>

      <Divider style={{ marginVertical: 8 }} />

      {/* Sezione personalizzata con Paper Drawer */}
      <PaperDrawer.Section title="Preferiti" style={{ marginTop: 0 }}>
        <PaperDrawer.Item
          icon="star-outline"
          label="Oggi"
          onPress={() => props.navigation.navigate('Cockpit')}
        />
        <PaperDrawer.Item
          icon="bell-outline"
          label="Promemoria"
          onPress={() => {}}
        />
        <PaperDrawer.Item
          icon="account-group-outline"
          label="Debiti/crediti amici"
          onPress={() => props.navigation.navigate('Finanza')}
        />
      </PaperDrawer.Section>

      <Divider style={{ marginVertical: 8 }} />

      {/* Toggle tema */}
      <PaperDrawer.Section title="Aspetto">
        <View style={{ flexDirection:'row', alignItems:'center', justifyContent:'space-between', paddingHorizontal: 16 }}>
          <Text>Dark Mode</Text>
          <Switch value={dark} onValueChange={setDark} />
        </View>
      </PaperDrawer.Section>

      {/* FOOTER */}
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