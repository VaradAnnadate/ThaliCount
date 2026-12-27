import { StatusBar } from 'expo-status-bar';
import { Stack } from 'expo-router';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { LoadingView } from '@/components/StateViews';
import { Colors } from '@/constants/theme';
import { AuthProvider, useAuth } from '@/context/auth';

function RootNavigator() {
  const { session, profile, role, isLoading } = useAuth();

  if (isLoading) {
    return <LoadingView label="Loading ThaliCount..." />;
  }

  const isSignedIn = Boolean(session && profile);
  const isEmployee = isSignedIn && role === 'employee';
  const isKitchen = isSignedIn && role === 'kitchen';

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: Colors.background },
      }}>
      <Stack.Screen name="index" />

      <Stack.Protected
        guard={!isSignedIn}
        redirectTo={isKitchen ? '(kitchen)' : '(employee)'}>
        <Stack.Screen name="login" />
      </Stack.Protected>

      <Stack.Protected
        guard={isEmployee}
        redirectTo={isKitchen ? '(kitchen)' : 'login'}>
        <Stack.Screen name="(employee)" />
      </Stack.Protected>

      <Stack.Protected
        guard={isKitchen}
        redirectTo={isEmployee ? '(employee)' : 'login'}>
        <Stack.Screen name="(kitchen)" />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <StatusBar style="dark" />
        <RootNavigator />
      </AuthProvider>
    </SafeAreaProvider>
  );
}
