import { Stack } from 'expo-router';

import { Colors } from '@/constants/theme';

export default function RecordsStackLayout() {
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: Colors.background },
        headerTintColor: Colors.text,
        headerTitleStyle: { fontSize: 24, fontWeight: '700', color: Colors.text },
        headerShadowVisible: false,
        contentStyle: { backgroundColor: Colors.background },
      }}>
      <Stack.Screen name="index" options={{ title: 'Records' }} />
    </Stack>
  );
}
