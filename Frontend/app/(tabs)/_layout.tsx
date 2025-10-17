import React from 'react';
import { Drawer } from 'expo-router/drawer';
import { CustomDrawerContent } from '../../components/DrawerContent';
import { MaterialCommunityIcons } from '@expo/vector-icons';

export default function TabsLayout() {
  return (
    <Drawer
      screenOptions={{ headerShown: true, drawerType: 'slide', drawerStyle: { width: 300 } }}
      drawerContent={(props) => <CustomDrawerContent {...props} />}
    >
      <Drawer.Screen
        name="index"
        options={{
          title: 'Cockpit',
          drawerIcon: ({ color, size }) => (
            <MaterialCommunityIcons name="view-dashboard" color={color} size={size} />
          ),
        }}
      />
      <Drawer.Screen
        name="notes/index"
        options={{
          title: 'Note',
          drawerIcon: ({ color, size }) => (
            <MaterialCommunityIcons name="note-outline" color={color} size={size} />
          ),
        }}
      />
            <Drawer.Screen
        name="notes/[noteId]"
        options={{
          title: 'Note Detail',
          headerShown: false,
          drawerIcon: ({ color, size }) => (
            <MaterialCommunityIcons name="email-outline" color={color} size={size} />
          ),
        }}
      />
      <Drawer.Screen
        name="email/index"
        options={{
          title: 'Email',
          drawerIcon: ({ color, size }) => (
            <MaterialCommunityIcons name="email-outline" color={color} size={size} />
          ),
        }}
      />
      <Drawer.Screen
        name="calendar/index"
        options={{
          title: 'Calendario',
          drawerIcon: ({ color, size }) => (
            <MaterialCommunityIcons name="calendar-month" color={color} size={size} />
          ),
        }}
      />
      <Drawer.Screen
        name="finance/index"
        options={{
          title: 'Finanza',
          drawerIcon: ({ color, size }) => (
            <MaterialCommunityIcons name="cash-multiple" color={color} size={size} />
          ),
        }}
      />
      <Drawer.Screen
        name="goals/index"
        options={{
          title: 'Obiettivi',
          drawerIcon: ({ color, size }) => (
            <MaterialCommunityIcons name="flag-checkered" color={color} size={size} />
          ),
        }}
      />
    </Drawer>
  );
}
