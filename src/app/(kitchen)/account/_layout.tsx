import { Stack } from 'expo-router';

import { Colors, Fonts } from '@/constants/theme';

export default function AccountStackLayout() {
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: Colors.background },
        headerTintColor: Colors.ink,
        headerTitleStyle: { fontFamily: Fonts.bold, fontSize: 28, color: Colors.ink },
        headerShadowVisible: false,
        contentStyle: { backgroundColor: Colors.background },
      }}>
      <Stack.Screen name="index" options={{ title: 'Account' }} />
    </Stack>
  );
}
