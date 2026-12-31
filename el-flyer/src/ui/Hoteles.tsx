import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Image, Linking, View } from 'react-native';
import { SITIO } from '../datos/enlaces';
import { dinero } from '../lib/comparar';
import { enCiudad, type Hotel, hotelesCinco } from '../lib/hoteles';
import { Boton, C, Enlace, Panel, T } from './tema';

const VISIBLES = 6;

type ContextoFicha = { desde: string; hasta: string; adultos?: number; destino?: string };

function TarjetaHotel({ hotel, noches, contexto }: { hotel: Hotel; noches: number; contexto: ContextoFicha }) {
  const router = useRouter();
  const total = hotel.precio && noches > 0 ? hotel.precio * noches : 0;
  return (
    <Panel>
      {hotel.foto && (
        <Image
          source={{ uri: hotel.foto }}
          accessibilityLabel={`Foto de ${hotel.nombre}`}
          style={{ width: '100%', height: 160, borderRadius: 6, backgroundColor: C.crema }}
          resizeMode="cover"
        />
      )}
      <T v="nota" style={{ color: C.oroOscuro }}>Cinco estrellas Goldstar</T>
      <T v="fuerte" style={{ fontSize: 18 }}>{hotel.nombre}</T>
      <T v="nota">{hotel.lugar}</T>
      {hotel.rating != null && <T v="nota">{`Calificación del sitio: ${hotel.rating}`}</T>}
      {hotel.precio ? (
        <>
          <T v="precio" style={{ fontSize: 22, lineHeight: 28 }}>{`${dinero(hotel.precio, 'USD')} por noche`}</T>
          {total > 0 && <T v="nota">{`${dinero(total, 'USD')} por ${noches} ${noches === 1 ? 'noche' : 'noches'}`}</T>}
        </>
      ) : (
        <T v="nota">El hotel no ha compartido su tarifa.</T>
      )}
      <Boton claro titulo="Ver la ficha del hotel" nota="Fotos, servicios y calendario de entrada y salida" onPress={() => router.push({ pathname: '/hotel/[id]', params: { id: hotel.id, ...contexto } })} />
    </Panel>
  );
}

/** Hoteles cinco estrellas del sitio para una ciudad de la búsqueda. */
export function Hoteles({ nombreCiudad, noches, desde = '', hasta = '', adultos, destino }: {
  nombreCiudad: string; noches: number; desde?: string; hasta?: string; adultos?: number; destino?: string;
}) {
  const contexto = { desde, hasta, adultos, destino };
  const [estado, setEstado] = useState<'cargando' | 'listo' | 'error'>('cargando');
  const [lista, setLista] = useState<Hotel[]>([]);
  const [intento, setIntento] = useState(0);

  useEffect(() => {
    let vigente = true;
    setEstado('cargando');
    hotelesCinco()
      .then((todos) => {
        if (!vigente) return;
        setLista(enCiudad(todos, nombreCiudad));
        setEstado('listo');
      })
      .catch(() => vigente && setEstado('error'));
    return () => {
      vigente = false;
    };
  }, [nombreCiudad, intento]);

  if (estado === 'cargando') return <T v="nota">Buscando hoteles cinco estrellas en {nombreCiudad}.</T>;
  if (estado === 'error')
    return (
      <Panel>
        <T>No pudimos cargar los hoteles de {nombreCiudad}.</T>
        <Boton claro titulo="Intentar de nuevo" onPress={() => setIntento(intento + 1)} />
      </Panel>
    );
  if (!lista.length)
    return (
      <Panel>
        <T>Todavía no tenemos hoteles cinco estrellas registrados en {nombreCiudad}.</T>
        <T v="nota">El registro de hoteles crece cada semana. Mientras tanto puedes buscar otros destinos.</T>
      </Panel>
    );

  return (
    <View style={{ gap: 12 }}>
      {lista.slice(0, VISIBLES).map((h) => <TarjetaHotel key={h.id} hotel={h} noches={noches} contexto={contexto} />)}
      {lista.length > VISIBLES && (
        <>
          <T v="nota">{`Hay ${lista.length} hoteles cinco estrellas en ${nombreCiudad}. Aquí van los ${VISIBLES} más económicos.`}</T>
          <Enlace titulo={`Ver los ${lista.length} en el sitio`} onPress={() => Linking.openURL(`${SITIO}/directorio`)} />
        </>
      )}
      <T v="nota">El huésped reserva y paga directamente al hotel. La categoría es la del sitio de Goldstar Standard y está pendiente de auditoría.</T>
    </View>
  );
}
