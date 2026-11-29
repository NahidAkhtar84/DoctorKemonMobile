import { useEffect, useRef } from 'react';
import { useColorScheme } from 'react-native';
import { Stack, SplashScreen, router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import { QueryClientProvider } from '@tanstack/react-query';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Outfit_700Bold } from '@expo-google-fonts/outfit/700Bold';
import { Outfit_800ExtraBold } from '@expo-google-fonts/outfit/800ExtraBold';
import { Geist_400Regular } from '@expo-google-fonts/geist/400Regular';
import { Geist_500Medium } from '@expo-google-fonts/geist/500Medium';
import { Geist_600SemiBold } from '@expo-google-fonts/geist/600SemiBold';
import { Geist_700Bold } from '@expo-google-fonts/geist/700Bold';
import { NotoSansBengali_400Regular } from '@expo-google-fonts/noto-sans-bengali/400Regular';
import { NotoSansBengali_500Medium } from '@expo-google-fonts/noto-sans-bengali/500Medium';
import { NotoSansBengali_600SemiBold } from '@expo-google-fonts/noto-sans-bengali/600SemiBold';
import { NotoSansBengali_700Bold } from '@expo-google-fonts/noto-sans-bengali/700Bold';
import { NotoSansBengali_800ExtraBold } from '@expo-google-fonts/noto-sans-bengali/800ExtraBold';

import { registerForPush, routeOf, useLastNotificationResponse } from '@/native/push';
import { queryClient } from '@/state/queryClient';
import { useSession } from '@/state/session';
import { dark, light } from '@/theme/tokens';

SplashScreen.preventAutoHideAsync().catch(() => {});


export default function RootLayout() {
  const scheme = useColorScheme();
  const ready = useSession((s) => s.ready);
  const kind = useSession((s) => s.user?.kind);
  const hydrate = useSession((s) => s.hydrate);
  const [fontsLoaded] = useFonts({
    Outfit_700Bold,
    Outfit_800ExtraBold,
    Geist_400Regular,
    Geist_500Medium,
    Geist_600SemiBold,
    Geist_700Bold,
    NotoSansBengali_400Regular,
    NotoSansBengali_500Medium,
    NotoSansBengali_600SemiBold,
    NotoSansBengali_700Bold,
    NotoSansBengali_800ExtraBold,
  });

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  // Register this phone for push whenever an account is signed in.
  const userId = useSession((s) => s.user?.id);
  useEffect(() => {
    if (userId) registerForPush();
  }, [userId]);

  // A tapped notification opens the screen it is about — also when the tap
  // cold-started the app (lastResponse), once the session is known.
  const lastResponse = useLastNotificationResponse();
  const handled = useRef<string | null>(null);
  useEffect(() => {
    if (!ready || !kind || !lastResponse) return;
    const id = lastResponse.notification.request.identifier;
    if (handled.current === id) return;
    handled.current = id;
    const url = routeOf(lastResponse);
    if (url) router.push(url as never);
  }, [lastResponse, ready, kind]);

  const loaded = ready && fontsLoaded;
  useEffect(() => {
    if (loaded) SplashScreen.hideAsync().catch(() => {});
  }, [loaded]);

  if (!loaded) return null;

  const bg = (scheme === 'dark' ? dark : light).bg;
  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: bg } }}>
          <Stack.Protected guard={!kind}>
            <Stack.Screen name="login" />
          </Stack.Protected>
          <Stack.Protected guard={kind === 'doctor'}>
            <Stack.Screen name="doctor/index" />
            <Stack.Screen name="doctor/patient" />
          </Stack.Protected>
          <Stack.Protected guard={kind === 'assistant'}>
            <Stack.Screen name="assistant/index" />
          </Stack.Protected>
          <Stack.Protected guard={kind === 'patient'}>
            <Stack.Screen name="patient/index" />
            <Stack.Screen name="patient/ticket/[id]" />
            <Stack.Screen name="patient/doctor/[id]" />
            <Stack.Screen name="patient/visits" />
          </Stack.Protected>
          <Stack.Protected guard={!!kind}>
            <Stack.Screen name="account" />
          </Stack.Protected>
        </Stack>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}
