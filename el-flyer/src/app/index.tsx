import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { type Consulta, CONSULTA_VACIA, falta, MAX_DESTINOS, MAX_TRAMOS, type Tramo } from '../lib/consulta';
import { corta, hoy, noches } from '../lib/fechas';
import { ciudad, CODIGOS, destinosDesde, rutaDirecta } from '../lib/red';
import { useSesion } from '../lib/sesion';
import { Calendario } from '../ui/Calendario';
import { PieLegal } from '../ui/PieLegal';
import { SelectorCiudad } from '../ui/SelectorCiudad';
import { ANCHO, Boton, C, Enlace, Opciones, T } from '../ui/tema';

/** Qué ventana está abierta. `i` es el vuelo o el destino que se edita. */
type Abierto = { que: 'origen' | 'destino' | 'fechas' | 'tramoOrigen' | 'tramoDestino' | 'tramoFecha'; i: number } | null;

function Campo({ nombre, valor, vacio, onPress }: { nombre: string; valor: string; vacio: string; onPress(): void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${nombre}: ${valor || vacio}`}
      onPress={onPress}
      style={({ pressed }) => [e.campo, pressed && { backgroundColor: C.crema }]}
    >
      <T v="nota">{nombre}</T>
      <T v="fuerte" style={[{ fontSize: 18 }, !valor && { color: C.tintaSuave }]}>{valor || vacio}</T>
    </Pressable>
  );
}

const lugar = (c: string) => (c ? `${ciudad(c)} (${c})` : '');

export default function Inicio() {
  const router = useRouter();
  const margen = useSafeAreaInsets();
  const { token, salir } = useSesion();
  const [c, setC] = useState<Consulta>(CONSULTA_VACIA);
  const [abierto, setAbierto] = useState<Abierto>(null);
  const [encendido, setEncendido] = useState(false);
  const [aviso, setAviso] = useState('');

  const cambiar = (parte: Partial<Consulta>) => {
    setC((v) => ({ ...v, ...parte }));
    setAviso('');
  };
  const cambiarTramo = (i: number, parte: Partial<Tramo>) =>
    cambiar({ tramos: c.tramos.map((t, j) => (j === i ? { ...t, ...parte } : t)) });
  const cerrar = () => setAbierto(null);

  const buscar = () => {
    const pendiente = falta(c, hoy());
    setAviso(pendiente ?? '');
    if (!pendiente) router.push({ pathname: '/resultados', params: { q: JSON.stringify(c) } });
  };

  const elegirCiudad = (codigo: string) => {
    if (!abierto) return;
    const { que, i } = abierto;
    if (que === 'origen') cambiar({ origen: codigo, destinos: c.destinos.filter((d) => rutaDirecta(codigo, d)) });
    if (que === 'destino') cambiar({ destinos: Object.assign([...c.destinos], { [i]: codigo }) });
    if (que === 'tramoOrigen') cambiarTramo(i, { origen: codigo, destino: rutaDirecta(codigo, c.tramos[i].destino) ? c.tramos[i].destino : '' });
    if (que === 'tramoDestino') {
      // El siguiente vuelo sale, salvo que se cambie, de la ciudad a la que se llega.
      const siguiente = c.tramos[i + 1];
      const seguir = siguiente && (!siguiente.origen || siguiente.origen === c.tramos[i].destino);
      cambiar({
        tramos: c.tramos.map((t, j) => {
          if (j === i) return { ...t, destino: codigo };
          if (j === i + 1 && seguir) return { ...t, origen: codigo, destino: rutaDirecta(codigo, t.destino) ? t.destino : '' };
          return t;
        }),
      });
    }
    cerrar();
  };

  const opcionesCiudad = () => {
    if (!abierto) return [];
    const { que, i } = abierto;
    if (que === 'destino') return destinosDesde(c.origen).filter((d) => !c.destinos.includes(d) || c.destinos[i] === d);
    if (que === 'tramoDestino') return destinosDesde(c.tramos[i].origen);
    return CODIGOS;
  };

  const abrirDestino = (i: number) => (c.origen ? setAbierto({ que: 'destino', i }) : setAviso('Elige primero la ciudad de origen.'));
  const fechas = !c.ida
    ? ''
    : c.modo === 'ida'
      ? corta(c.ida)
      : c.regreso
        ? `${corta(c.ida)} a ${corta(c.regreso)}, ${noches(c.ida, c.regreso)} ${noches(c.ida, c.regreso) === 1 ? 'noche' : 'noches'}`
        : '';
  const pidiendoFecha = abierto?.que === 'fechas' || abierto?.que === 'tramoFecha';

  return (
    <ScrollView style={{ backgroundColor: C.tinta }} contentContainerStyle={{ flexGrow: 1 }}>
      <View style={[e.centro, { paddingTop: margen.top + 16 }]}>
        <View style={e.marca}>
          <T v="nota" style={{ color: C.oroClaro, flex: 1 }}>Goldstar Standard</T>
          <Enlace color={C.oroClaro} titulo={token ? 'Cerrar sesión' : 'Iniciar sesión'} onPress={() => (token ? salir() : router.push('/ingresar'))} />
        </View>
        <View style={e.portada}>
          <View style={{ flex: 1 }}>
            <T v="titulo" style={e.nombre}>EL FLYER</T>
            <T style={{ color: C.crema }}>Vuelos directos y hoteles cinco estrellas, al mejor precio.</T>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Encender la estrella y buscar"
            onPress={() => {
              setEncendido(true);
              buscar();
            }}
            style={({ pressed }) => pressed && { transform: [{ scale: 0.95 }] }}
          >
            {/* Las dos imágenes quedan montadas para que el encendido no parpadee. */}
            <Image source={require('../../assets/alas-apagado.webp')} style={e.alas} />
            <Image source={require('../../assets/alas-encendido.webp')} style={[e.alas, e.encima, { opacity: encendido ? 1 : 0 }]} />
          </Pressable>
        </View>
      </View>

      <View style={e.hoja}>
        <View style={[e.centro, { gap: 14 }]}>
          <Opciones
            etiqueta="Tipo de viaje"
            valor={c.modo}
            onCambiar={(modo) => cambiar({ modo })}
            opciones={[
              { valor: 'regreso', titulo: 'Ida y regreso' },
              { valor: 'ida', titulo: 'Solo ida' },
              { valor: 'ciudades', titulo: 'Varias ciudades' },
            ]}
          />

          {c.modo !== 'ciudades' ? (
            <>
              <Campo nombre="Origen" valor={lugar(c.origen)} vacio="¿Desde dónde viajas?" onPress={() => setAbierto({ que: 'origen', i: 0 })} />
              {(c.destinos.length ? c.destinos : ['']).map((d, i) => (
                <View key={i}>
                  <Campo nombre={i ? `Destino ${i + 1}` : 'Destino'} valor={lugar(d)} vacio="¿A dónde vas?" onPress={() => abrirDestino(i)} />
                  {i > 0 && <Enlace titulo={`Quitar ${ciudad(d)}`} onPress={() => cambiar({ destinos: c.destinos.filter((x) => x !== d) })} />}
                </View>
              ))}
              {c.destinos.length > 0 && c.destinos.length < MAX_DESTINOS && (
                <Enlace titulo="Comparar con otro destino" onPress={() => abrirDestino(c.destinos.length)} />
              )}
              <Campo nombre={c.modo === 'ida' ? 'Fecha' : 'Fechas'} valor={fechas} vacio="¿Cuándo viajas?" onPress={() => setAbierto({ que: 'fechas', i: 0 })} />
              <T v="nota">Comparar fechas cercanas</T>
              <Opciones
                etiqueta="Comparar fechas cercanas"
                valor={c.margen}
                onCambiar={(margenDias) => cambiar({ margen: margenDias })}
                opciones={[
                  { valor: 0, titulo: 'Exactas' },
                  { valor: 1, titulo: '± 1 día' },
                  { valor: 2, titulo: '± 2 días' },
                  { valor: 3, titulo: '± 3 días' },
                ]}
              />
            </>
          ) : (
            <>
              {c.tramos.map((t, i) => (
                <View key={i} style={{ gap: 8 }}>
                  <T v="subtitulo">{`Vuelo ${i + 1}`}</T>
                  <Campo nombre="Origen" valor={lugar(t.origen)} vacio="¿Desde dónde?" onPress={() => setAbierto({ que: 'tramoOrigen', i })} />
                  <Campo
                    nombre="Destino"
                    valor={lugar(t.destino)}
                    vacio="¿A dónde?"
                    onPress={() => (t.origen ? setAbierto({ que: 'tramoDestino', i }) : setAviso(`Elige primero el origen del vuelo ${i + 1}.`))}
                  />
                  <Campo nombre="Fecha" valor={t.fecha ? corta(t.fecha) : ''} vacio="¿Qué día?" onPress={() => setAbierto({ que: 'tramoFecha', i })} />
                  {c.tramos.length > 2 && <Enlace titulo={`Quitar el vuelo ${i + 1}`} onPress={() => cambiar({ tramos: c.tramos.filter((_, j) => j !== i) })} />}
                </View>
              ))}
              {c.tramos.length < MAX_TRAMOS && (
                <Enlace
                  titulo="Agregar otro vuelo"
                  onPress={() => cambiar({ tramos: [...c.tramos, { origen: c.tramos[c.tramos.length - 1].destino, destino: '', fecha: '' }] })}
                />
              )}
            </>
          )}

          <View style={[e.campo, e.viajeros]}>
            <View style={{ flex: 1 }}>
              <T v="nota">Viajeros</T>
              <T v="fuerte" style={{ fontSize: 18 }}>{`${c.adultos} ${c.adultos === 1 ? 'adulto' : 'adultos'}`}</T>
            </View>
            {([['Quitar un adulto', '−', -1], ['Agregar un adulto', '+', 1]] as const).map(([etiqueta, signo, paso]) => {
              const n = c.adultos + paso;
              const tope = n < 1 || n > 6;
              return (
                <Pressable key={signo} accessibilityRole="button" accessibilityLabel={etiqueta} disabled={tope} onPress={() => cambiar({ adultos: n })} style={[e.paso, tope && { opacity: 0.35 }]}>
                  <T v="fuerte" style={{ fontSize: 24, lineHeight: 28 }}>{signo}</T>
                </Pressable>
              );
            })}
          </View>
          <T v="nota">Los precios en vivo son para adultos. Si viajan niños o bebés, confirma su tarifa con la aerolínea.</T>

          {!!aviso && <T v="fuerte" accessibilityRole="alert" style={{ color: C.alerta }}>{aviso}</T>}
          <Boton titulo="Buscar vuelos directos" onPress={buscar} />
        </View>
      </View>
      <View style={e.centro}><PieLegal /></View>

      {abierto && !pidiendoFecha && (
        <SelectorCiudad
          titulo={abierto.que === 'origen' || abierto.que === 'tramoOrigen' ? 'Ciudad de origen' : `Vuelos directos desde ${ciudad(abierto.que === 'destino' ? c.origen : c.tramos[abierto.i].origen)}`}
          codigos={opcionesCiudad()}
          onElegir={elegirCiudad}
          onCerrar={cerrar}
        />
      )}
      {abierto?.que === 'fechas' && (
        <Calendario
          ida={c.ida}
          regreso={c.regreso}
          unaFecha={c.modo === 'ida'}
          onCerrar={cerrar}
          onAplicar={(ida, regreso) => {
            cambiar(c.modo === 'ida' ? { ida, regreso: c.regreso > ida ? c.regreso : '' } : { ida, regreso });
            cerrar();
          }}
        />
      )}
      {abierto?.que === 'tramoFecha' && (
        <Calendario
          unaFecha
          ida={c.tramos[abierto.i].fecha}
          minimo={c.tramos[abierto.i - 1]?.fecha || hoy()}
          onCerrar={cerrar}
          onAplicar={(fecha) => {
            cambiarTramo(abierto.i, { fecha });
            cerrar();
          }}
        />
      )}
    </ScrollView>
  );
}

const e = StyleSheet.create({
  centro: { width: '100%', maxWidth: ANCHO, alignSelf: 'center' },
  marca: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20 },
  portada: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20, paddingBottom: 24 },
  nombre: { fontSize: 44, lineHeight: 50, color: C.oroClaro },
  alas: { width: 116, height: 116 },
  encima: { position: 'absolute', top: 0, left: 0 },
  hoja: { backgroundColor: C.papel, padding: 20, flexGrow: 1 },
  campo: { minHeight: 68, justifyContent: 'center', paddingHorizontal: 16, paddingVertical: 8, borderWidth: 1, borderColor: C.linea, borderRadius: 8, backgroundColor: C.blanco },
  viajeros: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  paso: { width: 48, height: 48, borderWidth: 1, borderColor: C.oroOscuro, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
});
