import { memo, useCallback, useMemo, useState } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { atajos, corta, hoy, larga, MESES, noches, semanasDelMes } from '../lib/fechas';
import { Hoja } from './Hoja';
import { Boton, C, F, T } from './tema';

const MESES_VISIBLES = 11;
const textoNoches = (n: number) => `${n} ${n === 1 ? 'noche' : 'noches'}`;

type Mes = { anio: number; mes: number; llave: string };
function mesesDesde(f: string): Mes[] {
  const inicio = Number(f.slice(0, 4)) * 12 + Number(f.slice(5, 7)) - 1;
  return Array.from({ length: MESES_VISIBLES }, (_, i) => {
    const n = inicio + i;
    return { anio: Math.floor(n / 12), mes: (n % 12) + 1, llave: String(n) };
  });
}

const VistaMes = memo(function VistaMes({ m, ida, regreso, minimo, onDia }: {
  m: Mes; ida: string; regreso: string; minimo: string; onDia(f: string): void;
}) {
  const semanas = useMemo(() => semanasDelMes(m.anio, m.mes), [m]);
  return (
    <View style={{ paddingHorizontal: 12, paddingBottom: 20 }}>
      <T v="subtitulo" style={{ padding: 8 }}>{`${MESES[m.mes - 1]} ${m.anio}`}</T>
      {semanas.map((s, i) => (
        <View key={i} style={{ flexDirection: 'row' }}>
          {s.map((f, j) => {
            if (!f) return <View key={j} style={e.dia} />;
            const punta = f === ida || f === regreso;
            const dentro = !!regreso && f >= ida && f <= regreso;
            const pasado = f < minimo;
            return (
              <Pressable
                key={j}
                accessibilityRole="button"
                accessibilityLabel={larga(f)}
                accessibilityState={{ selected: punta || dentro, disabled: pasado }}
                aria-selected={punta || dentro}
                disabled={pasado}
                onPress={() => onDia(f)}
                style={[e.dia, dentro && { backgroundColor: '#EBDDBE' }, punta && e.punta]}
              >
                <Text style={[e.numero, pasado && { color: '#A9A296' }, punta && { color: C.crema, fontFamily: F.fuerte }]}>
                  {Number(f.slice(8))}
                </Text>
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
});

/** Entrada y salida en una sola vista. Con `unaFecha`, solo el día del vuelo. */
export function Calendario({ ida: idaInicial, regreso: regresoInicial = '', unaFecha, minimo = hoy(), onAplicar, onCerrar }: {
  ida: string; regreso?: string; unaFecha?: boolean; minimo?: string;
  onAplicar(ida: string, regreso: string): void; onCerrar(): void;
}) {
  const [{ ida, regreso }, setRango] = useState({ ida: idaInicial, regreso: unaFecha ? '' : regresoInicial });
  const meses = useMemo(() => mesesDesde(minimo), [minimo]);
  const onDia = useCallback(
    (f: string) => setRango((r) => (unaFecha || !r.ida || r.regreso || f <= r.ida ? { ida: f, regreso: '' } : { ida: r.ida, regreso: f })),
    [unaFecha],
  );
  const lista = !!ida && (unaFecha || !!regreso);
  const total = regreso ? noches(ida, regreso) : 0;

  return (
    <Hoja titulo={unaFecha ? 'Fecha del vuelo' : 'Fechas del viaje'} onCerrar={onCerrar}>
      {!unaFecha && (
        <>
          <View style={e.resumen}>
            {[['Entrada', ida], ['Salida', regreso]].map(([nombre, f]) => (
              <View key={nombre} style={{ flex: 1 }}>
                <T v="nota">{nombre}</T>
                <T v="fuerte">{f ? corta(f) : 'Elige el día'}</T>
              </View>
            ))}
            <T v="fuerte" style={{ color: C.oroOscuro }}>{total ? textoNoches(total) : ''}</T>
          </View>
          <View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={e.atajos}>
              {atajos(minimo).map((a) => (
                <Pressable key={a.titulo} accessibilityRole="button" onPress={() => setRango({ ida: a.ida, regreso: a.regreso })} style={e.atajo}>
                  <Text style={e.atajoTexto}>{a.titulo}</Text>
                </Pressable>
              ))}
            </ScrollView>
          </View>
        </>
      )}
      <View style={e.semana}>
        {['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((d, i) => (
          <Text key={i} style={e.letra}>{d}</Text>
        ))}
      </View>
      <FlatList
        style={{ flex: 1 }}
        data={meses}
        keyExtractor={(m) => m.llave}
        initialNumToRender={idaInicial ? MESES_VISIBLES : 3}
        renderItem={({ item }) => <VistaMes m={item} ida={ida} regreso={regreso} minimo={minimo} onDia={onDia} />}
      />
      <View style={e.pie}>
        <Boton
          titulo={lista ? (unaFecha ? `Usar ${corta(ida)}` : `Usar estas fechas, ${textoNoches(total)}`) : ida ? 'Elige la salida' : unaFecha ? 'Elige el día' : 'Elige la entrada'}
          ocupado={!lista}
          onPress={() => onAplicar(ida, regreso)}
        />
      </View>
    </Hoja>
  );
}

const e = StyleSheet.create({
  resumen: { flexDirection: 'row', alignItems: 'center', gap: 12, marginHorizontal: 20, paddingVertical: 10, borderTopWidth: 1, borderBottomWidth: 1, borderColor: C.linea },
  atajos: { gap: 8, paddingHorizontal: 20, paddingVertical: 12 },
  atajo: { minHeight: 48, justifyContent: 'center', paddingHorizontal: 16, borderWidth: 1, borderColor: C.oroOscuro, borderRadius: 8, backgroundColor: C.blanco },
  atajoTexto: { fontFamily: F.fuerte, fontSize: 15, color: C.oroOscuro },
  semana: { flexDirection: 'row', paddingHorizontal: 12, paddingVertical: 6, borderBottomWidth: 1, borderColor: C.linea },
  letra: { flex: 1, textAlign: 'center', fontFamily: F.fuerte, fontSize: 14, color: C.tintaSuave },
  dia: { flex: 1, height: 50, alignItems: 'center', justifyContent: 'center' },
  punta: { backgroundColor: C.tinta, borderRadius: 8 },
  numero: { fontFamily: F.texto, fontSize: 17, color: C.tinta },
  pie: { padding: 16, borderTopWidth: 1, borderColor: C.linea, backgroundColor: C.blanco },
});
