import { Linking, View } from 'react-native';
import { SITIO_AEROLINEA } from '../datos/enlaces';
import { dinero, duracion, type Opcion } from '../lib/comparar';
import { corta } from '../lib/fechas';
import { Boton, C, Panel, T } from './tema';

const hora = (f: string) => f.slice(11, 16);

export function TarjetaOferta({ opcion, titulo }: { opcion: Opcion; titulo?: string }) {
  const { oferta, pedido } = opcion;
  const enlace = SITIO_AEROLINEA[oferta.tramos[0].segmentos[0].vuelo?.slice(0, 2) ?? ''];
  return (
    <Panel destacado={!!titulo}>
      {!!titulo && <T v="fuerte" style={{ color: C.oroOscuro }}>{titulo}</T>}
      <T v="precio">{dinero(oferta.total, oferta.moneda)}</T>
      <T v="nota">{`Total para ${pedido.adultos} ${pedido.adultos === 1 ? 'adulto' : 'adultos'}`}</T>
      <T v="fuerte">{oferta.aerolinea}</T>
      {oferta.tramos.map((t, i) => {
        const s = t.segmentos[0];
        return (
          <View key={i}>
            <T v="fuerte">{`${i ? 'Regreso' : 'Ida'}, ${corta(s.sale.slice(0, 10))}`}</T>
            <T>{`${s.desde} ${hora(s.sale)} a ${s.hasta} ${hora(s.llega)}`}</T>
            <T v="nota">{[s.vuelo && `Vuelo ${s.vuelo}`, 'directo', t.duracion_min && duracion(t.duracion_min)].filter(Boolean).join(', ')}</T>
          </View>
        );
      })}
      {enlace && <Boton claro titulo={`Comprar en ${oferta.aerolinea}`} nota="Abre el sitio oficial de la aerolínea" onPress={() => Linking.openURL(enlace)} />}
    </Panel>
  );
}
