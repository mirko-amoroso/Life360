import React, { useState } from 'react';
import DrawerNavigator, { ThemeContext } from './DrawerNavigator';
import { useColorScheme } from 'react-native';

export default function TabsWrapper() {
  const colorScheme = useColorScheme();
  const [dark, setDark] = useState(colorScheme === 'dark');

  return (
    <ThemeContext.Provider value={{ dark, setDark }}>
      <DrawerNavigator />
    </ThemeContext.Provider>
  );
}
