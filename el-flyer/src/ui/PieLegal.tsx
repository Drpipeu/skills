import { Linking, StyleSheet, View } from 'react-native';
import { SITIO } from '../datos/enlaces';
import { C, Enlace, T } from './tema';

export function PieLegal() {
  return (
    <View style={e.pie}>
      <T v="subtitulo" style={{ color: C.oroClaro }}>Goldstar Standard</T>
      <T v="nota" style={{ color: C.crema }}>
        Agencia de viajes. RNT 18350. Matrícula mercantil 21-860659-01, Cámara de Comercio de Medellín.
      </T>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 24 }}>
        <Enlace rol="link" color={C.oroClaro} titulo="Privacidad" onPress={() => Linking.openURL(`${SITIO}/privacidad`)} />
        <Enlace rol="link" color={C.oroClaro} titulo="Términos" onPress={() => Linking.openURL(`${SITIO}/terminos`)} />
      </View>
    </View>
  );
}
const e = StyleSheet.create({ pie: { backgroundColor: C.tinta, padding: 24, gap: 8 } });
