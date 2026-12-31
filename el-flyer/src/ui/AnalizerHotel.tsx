import { Link } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { analisisDelHotel, fechaConsultada, leerEstimacion } from '../lib/analisisHotel';
import { dolares, type Nivel, type Punto } from '../lib/analizer';
import { hoy, larga } from '../lib/fechas';
import type { Ficha } from '../lib/hoteles';
import { C, F, Panel, T } from './tema';

const NIVELES: Record<Nivel, string> = {
  real: 'Publicado por el proveedor, por confirmar',
  estimado: 'Estimación personal, no es una tarifa oficial',
  oficial: 'Fuente oficial para consultar',
  sin_dato: 'Sin dato confirmado',
};

function Dato({ punto }: { punto: Punto }) {
  return (
    <View style={e.dato}>
      <T v="fuerte">{punto.titulo}</T>
      <T v="nota" style={{ color: C.oroOscuro }}>{NIVELES[punto.nivel]}</T>
      <T>{punto.detalle}</T>
      {punto.fuente && (
        <View style={{ gap: 2 }}>
          <Link href={punto.fuente.url} target="_blank" rel="noopener noreferrer" style={e.enlace}>
            {`Fuente: ${punto.fuente.titulo}`}
          </Link>
          <T v="nota" testID={`consultada-${punto.titulo}`}>{fechaConsultada(punto.fuente)}</T>
        </View>
      )}
    </View>
  );
}

function Presupuesto({ id, etiqueta, valor, onCambiar }: {
  id: string; etiqueta: string; valor: string; onCambiar(v: string): void;
}) {
  const error = !!valor.trim() && leerEstimacion(valor) === null;
  return (
    <View style={{ gap: 6 }}>
      <T v="nota" nativeID={id}>{etiqueta}</T>
      <TextInput
        accessibilityLabel={etiqueta}
        accessibilityLabelledBy={id}
        value={valor}
        onChangeText={onCambiar}
        inputMode="decimal"
        placeholder="Sin estimación"
        placeholderTextColor={C.tintaSuave}
        style={[e.entrada, error && { borderColor: C.alerta }]}
      />
      {error && <T v="nota" accessibilityRole="alert" style={{ color: C.alerta }}>Escribe un valor mayor que cero con hasta 2 decimales y sin separadores de miles (1000, no 1.000), o deja el campo vacío. Este valor no se incluye en el subtotal.</T>}
    </View>
  );
}

/** Análisis orientativo, separado de la disponibilidad y del proceso de reserva. */
export function AnalizerHotel({ ficha, noches, adultos, destino }: {
  ficha: Ficha; noches: number; adultos?: string; destino?: string;
}) {
  const [comida, setComida] = useState('');
  const [transporte, setTransporte] = useState('');
  const fecha = hoy();
  const a = analisisDelHotel(ficha, {
    noches, adultos, destino, comidaPorDia: comida, transportePorDia: transporte,
  }, fecha);

  return (
    <View style={e.seccion}>
      <T v="titulo">Analizer del viaje</T>
      <T v="nota">{`Análisis generado el ${larga(fecha)}. La fecha de consulta de cada fuente es la del día del análisis y no acredita una revisión en vivo de su contenido.`}</T>
      <T>{`${a.destino}. ${a.viajeros} ${a.viajeros === 1 ? 'adulto' : 'adultos'}, ${a.noches} ${a.noches === 1 ? 'noche' : 'noches'}.`}</T>
      {!adultos && <T v="nota">Sin datos de búsqueda, el presupuesto se muestra para 1 adulto. Las tarifas para niños se confirman con el proveedor.</T>}
      <T v="nota">Las tarifas publicadas no confirman precio final ni disponibilidad. Los enlaces oficiales son referencias para consultar: no verificamos requisitos sanitarios en vivo.</T>

      <Panel>
        <T v="subtitulo">Tus estimaciones en USD</T>
        <T v="nota">Opcionales, por persona y día. No son precios del hotel ni de una empresa de transporte. Para presupuestar usamos una jornada de gasto por cada noche elegida.</T>
        <Presupuesto id="presupuesto-comida" etiqueta="Alimentación en USD por persona y día" valor={comida} onCambiar={setComida} />
        <Presupuesto id="presupuesto-transporte" etiqueta="Transporte en USD por persona y día" valor={transporte} onCambiar={setTransporte} />
        {!a.noches && <T v="nota">Elige las fechas de entrada y salida para calcular los subtotales.</T>}
      </Panel>

      <Panel>
        <T v="subtitulo">Subtotales orientativos</T>
        <View accessibilityLiveRegion="polite" style={{ gap: 8 }}>
          <T testID="subtotal-publicado">{`Tarifas publicadas: ${a.total.real > 0 ? dolares(a.total.real) : 'sin monto calculable'}`}</T>
          <T testID="subtotal-estimado">{`Estimaciones personales: ${a.total.estimado > 0 ? dolares(a.total.estimado) : 'sin monto calculable'}`}</T>
        </View>
        <T v="nota">No es el precio total del viaje: excluye los datos faltantes, impuestos o cargos no informados. Confirma ocupación y tarifa final con el hotel.</T>
      </Panel>
      {([
        ['Costos del viaje', a.costos],
        ['Transporte', a.transporte],
        ['Salud y requisitos', a.salud],
      ] as const).map(([titulo, puntos]) => (
        <Panel key={titulo}>
          <T v="subtitulo">{titulo}</T>
          {puntos.map((punto) => <Dato key={punto.titulo} punto={punto} />)}
        </Panel>
      ))}
      {a.avisos.map((aviso) => <T key={aviso} v="nota">{aviso}</T>)}
    </View>
  );
}

const e = StyleSheet.create({
  seccion: { gap: 18 },
  dato: { gap: 6, paddingVertical: 12, borderTopWidth: 1, borderColor: C.linea },
  enlace: { minHeight: 44, paddingVertical: 10, fontFamily: F.texto, fontSize: 16, lineHeight: 24, color: C.oroOscuro, textDecorationLine: 'underline' },
  entrada: { minHeight: 48, borderWidth: 1, borderColor: C.linea, borderRadius: 8, padding: 12, fontFamily: F.texto, fontSize: 16, color: C.tinta, backgroundColor: C.blanco },
});
