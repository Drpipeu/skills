import { Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Image, Linking, ScrollView, StyleSheet, View } from 'react-native';
import { dinero } from '../../lib/comparar';
import { corta, hoy, noches } from '../../lib/fechas';
import { type Ficha, type Foto, fichaHotel, serviciosDelHotel } from '../../lib/hoteles';
import type { Huesped } from '../../lib/huesped';
import { contratoReserva, enlaceReserva, reservaDeUrl } from '../../lib/reserva';
import { AnalizerHotel } from '../../ui/AnalizerHotel';
import { Calendario } from '../../ui/Calendario';
import { DatosHuesped } from '../../ui/DatosHuesped';
import { PieLegal } from '../../ui/PieLegal';
import { ANCHO, Boton, C, Panel, T } from '../../ui/tema';

const textoNoches = (n: number) => `${n} ${n === 1 ? 'noche' : 'noches'}`;
const fechaValida = (f?: string) => (f && /^\d{4}-\d{2}-\d{2}$/.test(f) && f >= hoy() ? f : '');

/** Arranca con las fechas del viaje cuando vienen de la búsqueda. */
function rangoInicial(desde?: string, hasta?: string) {
  const ida = fechaValida(desde);
  const regreso = fechaValida(hasta);
  return { ida, regreso: ida && regreso && regreso > ida ? regreso : '' };
}

function Galeria({ fotos }: { fotos: Foto[] }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={e.tira} contentContainerStyle={e.galeria}>
      {fotos.map((f, i) => (
        <View key={`${f.url}-${i}`} style={{ width: 260, gap: 6 }}>
          <Image
            source={{ uri: f.url }}
            accessibilityLabel={f.caption || `Foto de ${f.area || 'el hotel'}`}
            style={e.foto}
            resizeMode="cover"
          />
          {!!f.caption && <T v="nota">{f.caption}</T>}
        </View>
      ))}
    </ScrollView>
  );
}

export default function FichaHotel() {
  const { id, desde, hasta, adultos, destino, check_in, check_out, pax, client_name, client_email, client_phone } =
    useLocalSearchParams<{
      id: string; desde?: string; hasta?: string; adultos?: string; destino?: string;
      check_in?: string; check_out?: string; pax?: string;
      client_name?: string; client_email?: string; client_phone?: string;
    }>();
  /** La reserva que llega en la dirección: se precarga en vez de pedirla de nuevo. */
  const deLaUrl = reservaDeUrl({ check_in, check_out, pax, client_name, client_email, client_phone });
  const viajeros = adultos ?? pax;
  const [ficha, setFicha] = useState<Ficha | null>(null);
  const [error, setError] = useState('');
  const [intento, setIntento] = useState(0);
  const [rango, setRango] = useState(() => rangoInicial(check_in ?? desde, check_out ?? hasta));
  const [elegir, setElegir] = useState(false);
  const [huesped, setHuesped] = useState<Huesped>(deLaUrl.huesped);
  const [pedirDatos, setPedirDatos] = useState(false);

  useEffect(() => {
    let vigente = true;
    setFicha(null);
    setError('');
    fichaHotel(id)
      .then((f) => vigente && setFicha(f))
      .catch((x) => vigente && setError(x instanceof Error ? x.message : 'No pudimos abrir la ficha.'));
    return () => {
      vigente = false;
    };
  }, [id, intento]);

  if (error)
    return (
      <View style={e.cuerpo}>
        <T v="titulo">No pudimos abrir la ficha</T>
        <T>{error}</T>
        <Boton claro titulo="Intentar de nuevo" onPress={() => setIntento(intento + 1)} />
      </View>
    );
  if (!ficha)
    return (
      <View style={e.cuerpo}>
        <T v="nota">Cargando la ficha del hotel.</T>
      </View>
    );

  const servicios = serviciosDelHotel(ficha);
  const nochesElegidas = rango.regreso ? noches(rango.ida, rango.regreso) : 0;
  const estimado = ficha.precio && nochesElegidas > 0 ? ficha.precio * nochesElegidas : 0;

  return (
    <>
      <Stack.Screen options={{ title: ficha.nombre }} />
      <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
        <View style={e.cuerpo}>
          {ficha.fotos.length > 0 && <Galeria fotos={ficha.fotos} />}

          <Panel>
            <T v="nota" style={{ color: C.oroOscuro }}>Preseleccionado, pendiente de auditoría</T>
            <T v="titulo">{ficha.nombre}</T>
            <T>{ficha.lugar}</T>
            {ficha.rating != null && <T v="nota">{`Calificación del sitio: ${ficha.rating} de 5`}</T>}
            <T v="nota">
              La categoría cinco estrellas es la del sitio de Goldstar Standard. La auditoría completa del hotel está pendiente
              y por eso no lo presentamos como certificado.
            </T>
          </Panel>

          <T v="subtitulo">Servicios que comparte el hotel</T>
          {servicios.length ? (
            <View style={e.chips}>
              {servicios.map((s) => (
                <View key={s} style={e.chip}>
                  <T v="nota" style={{ color: C.tinta }}>{s}</T>
                </View>
              ))}
            </View>
          ) : (
            <T v="nota">Este hotel todavía no comparte su lista de servicios.</T>
          )}
          {servicios.length > 0 && (
            <T v="nota">Tomados de lo que el hotel publica en su ficha del sitio. Confírmalos al reservar.</T>
          )}

          {!!ficha.descripcion && (
            <>
              <T v="subtitulo">Sobre el hotel</T>
              {ficha.descripcion.split(/\n{2,}/).map((p, i) => (
                <T key={i}>{p.trim()}</T>
              ))}
            </>
          )}

          <T v="subtitulo">Tarifa</T>
          {ficha.precio ? (
            <>
              <T v="precio">{`${dinero(ficha.precio, 'USD')} por noche`}</T>
              <T v="nota">
                Es la tarifa que comparte el hotel en el sitio. El huésped reserva y paga directamente al hotel; EL FLYER no
                recibe dinero de tu viaje.
              </T>
            </>
          ) : (
            <T v="nota">El hotel no ha compartido su tarifa. Puedes pedirla al reservar.</T>
          )}

          <T v="subtitulo">Entrada y salida</T>
          <Panel>
            <View style={e.resumen}>
              {[['Entrada', rango.ida], ['Salida', rango.regreso]].map(([nombre, f]) => (
                <View key={nombre} style={{ flex: 1 }}>
                  <T v="nota">{nombre}</T>
                  <T v="fuerte">{f ? corta(f) : 'Elige el día'}</T>
                </View>
              ))}
              <T v="fuerte" style={{ color: C.oroOscuro }}>{nochesElegidas ? textoNoches(nochesElegidas) : ''}</T>
            </View>
            {estimado > 0 && (
              <T v="precio" style={{ fontSize: 22, lineHeight: 28 }}>{`${dinero(estimado, 'USD')} estimado por ${textoNoches(nochesElegidas)}`}</T>
            )}
            <T v="nota">
              El hotel no comparte cupo por día en el sitio, así que el calendario sirve para elegir las fechas: la
              disponibilidad se confirma al reservar.
            </T>
            <Boton
              claro
              titulo={rango.regreso ? 'Cambiar las fechas' : 'Elegir entrada y salida'}
              onPress={() => setElegir(true)}
            />
          </Panel>

          <AnalizerHotel key={ficha.id} ficha={ficha} noches={nochesElegidas} adultos={viajeros} destino={destino} />

          <Boton
            titulo="Reservar en el sitio de Goldstar"
            nota="Primero completas los datos del huésped y abrimos la ficha oficial del hotel para reservar y pagar"
            onPress={() => setPedirDatos(true)}
          />
        </View>
        <PieLegal />
      </ScrollView>
      {elegir && (
        <Calendario
          ida={rango.ida}
          regreso={rango.regreso}
          onAplicar={(ida, regreso) => {
            setRango({ ida, regreso });
            setElegir(false);
          }}
          onCerrar={() => setElegir(false)}
        />
      )}
      {pedirDatos && (
        <DatosHuesped
          inicial={huesped}
          onCerrar={() => setPedirDatos(false)}
          onConfirmar={(h) => {
            setHuesped(h);
            setPedirDatos(false);
            Linking.openURL(enlaceReserva(ficha.enlace, contratoReserva(ficha, rango, h, viajeros)));
          }}
        />
      )}
    </>
  );
}

const e = StyleSheet.create({
  cuerpo: { padding: 20, gap: 18, width: '100%', maxWidth: ANCHO, alignSelf: 'center', flexGrow: 1 },
  tira: { marginHorizontal: -20 },
  galeria: { gap: 12, paddingHorizontal: 20, paddingVertical: 4 },
  foto: { width: 260, height: 175, borderRadius: 8, backgroundColor: C.crema },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, borderWidth: 1, borderColor: C.linea, backgroundColor: C.blanco },
  resumen: { flexDirection: 'row', alignItems: 'center', gap: 12 },
});
