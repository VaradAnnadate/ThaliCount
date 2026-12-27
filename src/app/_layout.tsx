import { useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import {
  Urbanist_500Medium,
  Urbanist_600SemiBold,
  Urbanist_700Bold,
  useFonts,
} from '@expo-google-fonts/urbanist';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { LoadingView } from '@/components/StateViews';
import { Colors } from '@/constants/theme';
import { AuthProvider, useAuth } from '@/context/auth';

void SplashScreen.preventAutoHideAsync();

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
  const [fontsLoaded, fontError] = useFonts({
    Urbanist_500Medium,
    Urbanist_600SemiBold,
    Urbanist_700Bold,
  });

  useEffect(() => {
    if (fontsLoaded || fontError) {
      void SplashScreen.hideAsync();
    }
  }, [fontError, fontsLoaded]);

  if (!fontsLoaded && !fontError) {
    return null;
  }

  return (
    <SafeAreaProvider>
      <AuthProvider>
        <StatusBar style="dark" />
        <RootNavigator />
      </AuthProvider>
    </SafeAreaProvider>
  );
}
