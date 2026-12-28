import { CormorantGaramond_500Medium } from '@expo-google-fonts/cormorant-garamond/500Medium';
import { Manrope_400Regular } from '@expo-google-fonts/manrope/400Regular';
import { Manrope_700Bold } from '@expo-google-fonts/manrope/700Bold';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ProveedorSesion } from '../lib/sesion';
import { C, F } from '../ui/tema';

export default function Raiz() {
  // No se espera a las fuentes: con conexión lenta el texto aparece de inmediato.
  useFonts({ CormorantGaramond_500Medium, Manrope_400Regular, Manrope_700Bold });
  return (
    <SafeAreaProvider>
      <ProveedorSesion>
        <StatusBar style="light" />
        <Stack
          screenOptions={{
            headerStyle: { backgroundColor: C.tinta },
            headerTintColor: C.crema,
            headerTitleStyle: { fontFamily: F.fuerte, fontSize: 17 },
            headerBackTitle: 'Atrás',
            contentStyle: { backgroundColor: C.papel },
          }}
        >
          <Stack.Screen name="index" options={{ headerShown: false, title: 'EL FLYER' }} />
          <Stack.Screen name="resultados" options={{ title: 'Vuelos directos' }} />
          <Stack.Screen name="ingresar" options={{ title: 'Iniciar sesión' }} />
          <Stack.Screen name="hotel/[id]" options={{ title: 'Hotel' }} />
        </Stack>
      </ProveedorSesion>
    </SafeAreaProvider>
  );
}
