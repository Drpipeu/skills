import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Linking, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SITIO } from '../datos/enlaces';
import { useSesion } from '../lib/sesion';
import { ANCHO, Boton, C, Enlace, F, T } from '../ui/tema';

export default function Ingresar() {
  const router = useRouter();
  const { iniciar } = useSesion();
  const [correo, setCorreo] = useState('');
  const [clave, setClave] = useState('');
  const [error, setError] = useState('');
  const [ocupado, setOcupado] = useState(false);

  const enviar = async () => {
    if (!correo.trim() || !clave) return setError('Escribe tu correo y tu contraseña.');
    setOcupado(true);
    setError('');
    try {
      await iniciar(correo.trim(), clave);
      if (router.canGoBack()) router.back();
      else router.replace('/');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No pudimos iniciar tu sesión.');
    } finally {
      setOcupado(false);
    }
  };

  return (
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={e.pagina}>
      <T v="titulo">Entra con tu cuenta de Goldstar Standard</T>
      <T>Es la misma cuenta del sitio web. Las aerolíneas muestran sus precios en vivo solo con la sesión iniciada.</T>
      <View>
        <T v="nota">Correo</T>
        <TextInput
          accessibilityLabel="Correo"
          autoCapitalize="none"
          autoComplete="email"
          keyboardType="email-address"
          value={correo}
          onChangeText={setCorreo}
          style={e.campo}
        />
      </View>
      <View>
        <T v="nota">Contraseña</T>
        <TextInput
          accessibilityLabel="Contraseña"
          autoComplete="current-password"
          secureTextEntry
          value={clave}
          onChangeText={setClave}
          onSubmitEditing={enviar}
          style={e.campo}
        />
      </View>
      {!!error && <T v="fuerte" accessibilityRole="alert" style={{ color: C.alerta }}>{error}</T>}
      <Boton titulo={ocupado ? 'Entrando' : 'Entrar'} ocupado={ocupado} onPress={enviar} />
      <View>
        <Enlace rol="link" titulo="Crear una cuenta en el sitio" onPress={() => Linking.openURL(`${SITIO}/register`)} />
        <Enlace rol="link" titulo="Olvidé mi contraseña" onPress={() => Linking.openURL(`${SITIO}/forgot-password`)} />
      </View>
    </ScrollView>
  );
}

const e = StyleSheet.create({
  pagina: { padding: 20, gap: 16, width: '100%', maxWidth: ANCHO, alignSelf: 'center' },
  campo: { height: 56, borderWidth: 1, borderColor: C.oroOscuro, borderRadius: 8, backgroundColor: C.blanco, paddingHorizontal: 16, fontFamily: F.texto, fontSize: 17, color: C.tinta },
});
