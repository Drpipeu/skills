import { Linking, View } from 'react-native';
import { RENTADORAS } from '../datos/carros';
import { corta } from '../lib/fechas';
import { Boton, Panel, T } from './tema';

/** Alquiler de carros: no hay tarifas del sitio, así que se cotiza en cada empresa. */
export function Carros({ nombreCiudad, desde, hasta }: { nombreCiudad: string; desde: string; hasta: string }) {
  const cuando = desde ? (hasta && hasta > desde ? `, del ${corta(desde)} al ${corta(hasta)}` : `, el ${corta(desde)}`) : '';
  return (
    <Panel>
      <T>{`Cotiza el carro en ${nombreCiudad}${cuando}.`}</T>
      <T v="nota">Elige la misma fecha y hora de entrega y devolución en el sitio de la empresa.</T>
      <View style={{ gap: 8 }}>
        {RENTADORAS.map((r) => (
          <Boton
            key={r.nombre}
            claro
            titulo={`Cotizar en ${r.nombre}`}
            nota="Abre el sitio oficial de la empresa de alquiler"
            onPress={() => Linking.openURL(r.sitio)}
          />
        ))}
      </View>
      <T v="nota">Piden licencia de conducir vigente y tarjeta de crédito a nombre del conductor. Confirma la edad mínima, el seguro y la política de combustible antes de reservar. Pagas directamente a la empresa de alquiler: EL FLYER no recibe ese dinero.</T>
    </Panel>
  );
}
