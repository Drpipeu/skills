import { Linking } from 'react-native';
import { SITIO_AEROLINEA } from '../datos/enlaces';
import { duracion } from '../lib/comparar';
import { ciudad, nombreAerolinea, rutaDirecta } from '../lib/red';
import { Enlace, Panel, T } from './tema';

/** Quién vuela la ruta, para cuando no hay un precio real que mostrar. */
export function Aerolineas({ origen, destino }: { origen: string; destino: string }) {
  const ruta = rutaDirecta(origen, destino);
  if (!ruta) return null;
  const conEnlace = ruta.aerolineas.filter((a) => SITIO_AEROLINEA[a]);
  const sinEnlace = ruta.aerolineas.filter((a) => !SITIO_AEROLINEA[a]);
  return (
    <Panel>
      <T v="subtitulo">{`${ciudad(origen)} a ${ciudad(destino)}`}</T>
      <T v="nota">{`Aerolíneas con ruta directa. Duración aproximada: ${duracion(ruta.minutos)}. Confirma en su sitio que vuelen en tu fecha.`}</T>
      {conEnlace.map((a) => (
        <Enlace key={a} rol="link" titulo={nombreAerolinea(a)} onPress={() => Linking.openURL(SITIO_AEROLINEA[a])} />
      ))}
      {sinEnlace.length > 0 && <T>{`También: ${sinEnlace.map(nombreAerolinea).join(', ')}.`}</T>}
    </Panel>
  );
}
