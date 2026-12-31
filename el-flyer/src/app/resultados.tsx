import { useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { clasificar, dinero, type Opcion } from '../lib/comparar';
import { type Consulta, leerConsulta, type Pedido, pedidos } from '../lib/consulta';
import { corta, hoy, noches } from '../lib/fechas';
import { ciudad } from '../lib/red';
import { useSesion } from '../lib/sesion';
import { usePrecios } from '../lib/usePrecios';
import { Aerolineas } from '../ui/Aerolineas';
import { Carros } from '../ui/Carros';
import { Hoteles } from '../ui/Hoteles';
import { PieLegal } from '../ui/PieLegal';
import { TarjetaOferta } from '../ui/TarjetaOferta';
import { ANCHO, Boton, C, Enlace, Panel, T } from '../ui/tema';

const deRuta = (o: Opcion, p: Pick<Pedido, 'origen' | 'destino'>) => o.pedido.origen === p.origen && o.pedido.destino === p.destino;

/** Fila para comparar destinos o fechas; al tocarla filtra la lista. */
function FilaPrecio({ titulo, mejor, cargando, activa, onPress }: {
  titulo: string; mejor?: Opcion; cargando: boolean; activa: boolean; onPress(): void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: activa }}
      aria-pressed={activa}
      onPress={onPress}
      style={[e.fila, activa && { borderColor: C.tinta, borderWidth: 2 }]}
    >
      <T v="fuerte" style={{ flex: 1 }}>{titulo}</T>
      <T>{mejor ? dinero(mejor.oferta.total, mejor.oferta.moneda) : cargando ? 'Consultando' : 'Sin precio'}</T>
    </Pressable>
  );
}

function Ofertas({ opciones, cargando }: { opciones: Opcion[]; cargando: boolean }) {
  const [todas, setTodas] = useState(false);
  const [verApartadas, setVerApartadas] = useState(false);
  const { buenas, sospechosas } = useMemo(() => clasificar(opciones), [opciones]);
  if (!buenas.length && !sospechosas.length)
    return cargando ? null : <T>No recibimos precios de vuelos directos para esta ruta y fecha.</T>;
  return (
    <>
      {buenas.slice(0, todas ? undefined : 5).map((o, i) => (
        <TarjetaOferta key={i} opcion={o} titulo={i === 0 ? (cargando ? 'Mejor precio hasta ahora' : 'Mejor precio') : undefined} />
      ))}
      {buenas.length > 5 && <Enlace titulo={todas ? 'Ver menos' : `Ver los ${buenas.length} vuelos`} onPress={() => setTodas(!todas)} />}
      {sospechosas.length > 0 && (
        <Panel>
          <T v="fuerte">{`Precios sospechosos apartados: ${sospechosas.length}`}</T>
          <T v="nota">Cuestan menos del 40 % de lo habitual en esta búsqueda. Puede ser un error de tarifa: verifica con la aerolínea antes de pagar.</T>
          <Enlace titulo={verApartadas ? 'Ocultar' : 'Ver precios apartados'} onPress={() => setVerApartadas(!verApartadas)} />
          {verApartadas && sospechosas.map((o, i) => <TarjetaOferta key={i} opcion={o} />)}
        </Panel>
      )}
    </>
  );
}

function Contenido({ c }: { c: Consulta }) {
  const router = useRouter();
  const { token, lista: sesionLista, salir } = useSesion();
  const consultas = useMemo(() => pedidos(c, hoy()), [c]);
  const r = usePrecios(consultas, token);
  const [destino, setDestino] = useState(c.destinos[0]);
  const [fecha, setFecha] = useState('');
  const varias = c.modo === 'ciudades';
  const enSesion = !!token && !r.vencida;

  const mejorDe = (opciones: Opcion[]): Opcion | undefined => clasificar(opciones).buenas[0];
  const delDestino = r.opciones.filter((o) => o.pedido.destino === destino);
  const fechas = [...new Set(consultas.map((p) => p.ida))].sort();
  const mejoresTramos = varias ? c.tramos.map((t) => mejorDe(r.opciones.filter((o) => deRuta(o, t) && o.pedido.ida === t.fecha))) : [];
  const moneda = mejoresTramos[0]?.oferta.moneda;
  const suma = mejoresTramos.length && mejoresTramos.every((m) => m && m.oferta.moneda === moneda)
    ? mejoresTramos.reduce((s, m) => s + m!.oferta.total, 0)
    : 0;
  const ciudadHotel = varias ? c.tramos[c.tramos.length - 1].destino : destino;
  const estadia = !varias && c.modo === 'regreso' && c.regreso ? noches(c.ida, c.regreso) : 0;

  return (
    <View style={e.cuerpo}>
      <View>
        <T v="titulo">{varias ? 'Viaje por varias ciudades' : `Desde ${ciudad(c.origen)}`}</T>
        <T>
          {varias
            ? c.tramos.map((t) => `${ciudad(t.origen)} a ${ciudad(t.destino)}, ${corta(t.fecha)}`).join('. ')
            : `A ${c.destinos.map(ciudad).join(', ')}, ${c.modo === 'regreso' ? `del ${corta(c.ida)} al ${corta(c.regreso)}` : `el ${corta(c.ida)}`}.`}
        </T>
      </View>

      {sesionLista && !enSesion && (
        <Panel destacado>
          <T v="subtitulo">{r.vencida ? 'Tu sesión terminó' : 'Precios en vivo con tu cuenta'}</T>
          <T>Inicia sesión para consultar a las aerolíneas. Mientras tanto, aquí tienes quién vuela directo.</T>
          <Boton
            titulo="Iniciar sesión"
            onPress={() => {
              if (r.vencida) salir();
              router.push('/ingresar');
            }}
          />
        </Panel>
      )}

      {enSesion && (
        <>
          <T v="nota" accessibilityLiveRegion="polite">
            {r.cargando ? `Consultando a las aerolíneas: ${r.hechas} de ${r.total}` : 'Precios consultados en vivo. Pueden cambiar hasta que compres con la aerolínea.'}
          </T>
          {!r.cargando && r.fallidas > 0 && (
            <Panel>
              <T>{`${r.error} Consultas sin respuesta: ${r.fallidas} de ${r.total}.`}</T>
              <Enlace titulo="Intentar de nuevo" onPress={r.reintentar} />
            </Panel>
          )}

          {varias ? (
            <>
              {suma > 0 && (
                <Panel destacado>
                  <T v="nota">Suma del mejor precio de cada vuelo</T>
                  <T v="precio">{dinero(suma, moneda!)}</T>
                  <T v="nota">Son tiquetes separados. Se compran uno por uno con cada aerolínea.</T>
                </Panel>
              )}
              {c.tramos.map((t, i) => (
                <View key={i} style={{ gap: 12 }}>
                  <T v="subtitulo">{`Vuelo ${i + 1}: ${ciudad(t.origen)} a ${ciudad(t.destino)}`}</T>
                  <Ofertas opciones={r.opciones.filter((o) => deRuta(o, t) && o.pedido.ida === t.fecha)} cargando={r.cargando} />
                </View>
              ))}
            </>
          ) : (
            <>
              {c.destinos.length > 1 && (
                <View style={{ gap: 8 }}>
                  <T v="subtitulo">Compara destinos</T>
                  {c.destinos.map((d) => (
                    <FilaPrecio key={d} titulo={ciudad(d)} cargando={r.cargando} activa={d === destino} mejor={mejorDe(r.opciones.filter((o) => o.pedido.destino === d))} onPress={() => setDestino(d)} />
                  ))}
                </View>
              )}
              {fechas.length > 1 && (
                <View style={{ gap: 8 }}>
                  <T v="subtitulo">Compara fechas</T>
                  <FilaPrecio titulo="Todas las fechas" cargando={r.cargando} activa={!fecha} mejor={mejorDe(delDestino)} onPress={() => setFecha('')} />
                  {fechas.map((f) => {
                    const p = consultas.find((x) => x.ida === f)!;
                    return (
                      <FilaPrecio
                        key={f}
                        titulo={p.regreso ? `${corta(f)} a ${corta(p.regreso)}` : corta(f)}
                        cargando={r.cargando}
                        activa={f === fecha}
                        mejor={mejorDe(delDestino.filter((o) => o.pedido.ida === f))}
                        onPress={() => setFecha(f)}
                      />
                    );
                  })}
                </View>
              )}
              <T v="subtitulo">{`Vuelos a ${ciudad(destino)}`}</T>
              <Ofertas key={destino + fecha} cargando={r.cargando} opciones={delDestino.filter((o) => !fecha || o.pedido.ida === fecha)} />
            </>
          )}
        </>
      )}

      <T v="subtitulo">{`Hoteles cinco estrellas en ${ciudad(ciudadHotel)}`}</T>
      <Hoteles
        nombreCiudad={ciudad(ciudadHotel)}
        adultos={c.adultos}
        destino={ciudadHotel}
        noches={estadia}
        desde={varias ? c.tramos[c.tramos.length - 1].fecha : c.ida}
        hasta={!varias && c.modo === 'regreso' ? c.regreso : ''}
      />

      <T v="subtitulo">{`Alquiler de carros en ${ciudad(ciudadHotel)}`}</T>
      <Carros
        nombreCiudad={ciudad(ciudadHotel)}
        desde={varias ? c.tramos[c.tramos.length - 1].fecha : c.ida}
        hasta={!varias && c.modo === 'regreso' ? c.regreso : ''}
      />

      <T v="subtitulo">Aerolíneas de la ruta</T>
      {varias
        ? c.tramos.map((t, i) => <Aerolineas key={i} origen={t.origen} destino={t.destino} />)
        : c.destinos.map((d) => <Aerolineas key={d} origen={c.origen} destino={d} />)}
      <T v="nota">El tiquete se compra y se paga con la aerolínea. EL FLYER no recibe dinero de tu viaje.</T>
    </View>
  );
}

export default function Resultados() {
  const { q } = useLocalSearchParams<{ q: string }>();
  const router = useRouter();
  const c = useMemo(() => leerConsulta(q, hoy()), [q]);
  return (
    <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
      {c ? (
        <Contenido c={c} />
      ) : (
        <View style={e.cuerpo}>
          <T v="titulo">Esta búsqueda ya no sirve</T>
          <T>Las fechas pasaron o faltan datos.</T>
          <Boton titulo="Hacer otra búsqueda" onPress={() => router.replace('/')} />
        </View>
      )}
      <PieLegal />
    </ScrollView>
  );
}

const e = StyleSheet.create({
  cuerpo: { padding: 20, gap: 18, width: '100%', maxWidth: ANCHO, alignSelf: 'center', flexGrow: 1 },
  fila: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 8, borderWidth: 1, borderColor: C.linea, borderRadius: 8, backgroundColor: C.blanco },
});
