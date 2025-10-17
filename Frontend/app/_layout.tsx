// import { StatusBar } from 'expo-status-bar';
// import { useColorScheme } from '@/hooks/use-color-scheme';
// import { Provider as PaperProvider, MD3DarkTheme, MD3LightTheme } from 'react-native-paper';
// import { Drawer } from 'expo-router/drawer';
// import DrawerNavigator, { CustomDrawerContent } from './(tabs)/DrawerNavigator'; 
// const MyLightTheme = {
//   ...MD3LightTheme,
//   colors: { ...MD3LightTheme.colors, primary: '#6200ee', secondary: '#03dac6' },
// };

// const MyDarkTheme = {
//   ...MD3DarkTheme,
//   colors: { ...MD3DarkTheme.colors, primary: '#bb86fc', secondary: '#03dac6' },
// };

// export default function RootLayout() {
//   const colorScheme = useColorScheme();
//   const theme = colorScheme === 'dark' ? MyDarkTheme : MyLightTheme;

//   return (
//     <PaperProvider theme={theme}>
//       <Drawer
//         screenOptions={{
//           headerShown: false,
//           drawerStyle: { width: 300 },
//           drawerActiveTintColor: theme.colors.primary,
//         }}
//         drawerContent={(props) => <CustomDrawerContent {...props} />}
//       >
//         {/* Il tuo gruppo di tabs */}
//         <Drawer.Screen name="(tabs)" />
//         {/* Eventuali altre schermate fuori dai tabs */}
//         <Drawer.Screen name="modal" options={{ title: 'Modal' }} />
//       </Drawer>
//       <StatusBar style="auto" />
//     </PaperProvider>
//   );
// }

import { StatusBar } from 'expo-status-bar';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { Provider as PaperProvider, MD3DarkTheme, MD3LightTheme } from 'react-native-paper';
import { Slot } from 'expo-router';

const MyLightTheme = {
  ...MD3LightTheme,
  colors: {
    ...MD3LightTheme.colors,
    primary: '#2E8BFD',
    background: '#FFFFFF',
    surfaceVariant: '#F3F4F6',
  },
};
const MyDarkTheme = {
  ...MD3DarkTheme,
  colors: {
    ...MD3DarkTheme.colors,
    primary: '#4BA3FF',
  },
};

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const theme = colorScheme === 'dark' ? MyDarkTheme : MyLightTheme;

  return (
    <PaperProvider theme={theme}>
      <Slot />
      <StatusBar style="auto" />
    </PaperProvider>
  );
}
