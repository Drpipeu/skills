import { useState } from 'react';
import { Linking, StyleSheet, View } from 'react-native';
import { RENTADORAS } from '../datos/carros';
import { diasDeAlquiler, HORAS, resumenSolicitud, type Solicitud, TIPOS, TRANSMISIONES } from '../lib/carros';
import { corta } from '../lib/fechas';
import { Calendario } from './Calendario';
import { Boton, C, Enlace, Opciones, Panel, T } from './tema';

const horas = HORAS.map((h) => ({ valor: h, titulo: h }));

/** Búsqueda de carro para el viaje. La empresa confirma precio y cupo en su sitio. */
export function Carros({ nombreCiudad, desde, hasta }: { nombreCiudad: string; desde: string; hasta: string }) {
  const [s, setS] = useState<Solicitud>({
    ciudad: nombreCiudad,
    entrega: desde,
    devolucion: hasta || desde,
    horaEntrega: '10:00',
    horaDevolucion: '10:00',
    tipo: 'compacto',
    transmision: 'automatico',
  });
  const [calendario, setCalendario] = useState(false);

  function set<K extends keyof Solicitud>(clave: K, valor: Solicitud[K]) {
    setS((x) => ({ ...x, [clave]: valor }));
  }

  const dias = diasDeAlquiler(s);
  return (
    <>
      <Panel>
        <T v="fuerte">Tu búsqueda de carro</T>
        <View style={e.resumen}>
          <View style={{ flex: 1 }}>
            <T v="nota">Entrega</T>
            <T v="fuerte">{corta(s.entrega)}</T>
          </View>
          <View style={{ flex: 1 }}>
            <T v="nota">Devolución</T>
            <T v="fuerte">{corta(s.devolucion)}</T>
          </View>
        </View>
        <Enlace titulo="Cambiar fechas" onPress={() => setCalendario(true)} />

        <T v="nota">Hora de entrega</T>
        <Opciones etiqueta="Hora de entrega" valor={s.horaEntrega} opciones={horas} onCambiar={(v) => set('horaEntrega', v)} />
        <T v="nota">Hora de devolución</T>
        <Opciones etiqueta="Hora de devolución" valor={s.horaDevolucion} opciones={horas} onCambiar={(v) => set('horaDevolucion', v)} />

        <T v="nota">Tipo de vehículo</T>
        <Opciones etiqueta="Tipo de vehículo" valor={s.tipo} opciones={TIPOS} onCambiar={(v) => set('tipo', v)} />
        <T v="nota">Transmisión</T>
        <Opciones etiqueta="Transmisión" valor={s.transmision} opciones={TRANSMISIONES} onCambiar={(v) => set('transmision', v)} />

        {dias ? (
          <T selectable accessibilityLiveRegion="polite">{resumenSolicitud(s)}</T>
        ) : (
          <T style={{ color: C.alerta }}>La devolución tiene que ser después de la entrega.</T>
        )}
      </Panel>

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
      <T v="nota">Escribe la solicitud de arriba en el sitio de la empresa: allí confirman precio, cupo, seguro y política de combustible. Piden licencia de conducir vigente y tarjeta de crédito a nombre del conductor. Pagas directamente a la empresa de alquiler: EL FLYER no recibe ese dinero.</T>

      {calendario && (
        <Calendario
          ida={s.entrega}
          regreso={s.devolucion}
          onAplicar={(ida, regreso) => {
            setS((x) => ({ ...x, entrega: ida, devolucion: regreso || ida }));
            setCalendario(false);
          }}
          onCerrar={() => setCalendario(false)}
        />
      )}
    </>
  );
}

const e = StyleSheet.create({
  resumen: { flexDirection: 'row', gap: 12, paddingVertical: 4, borderBottomWidth: 1, borderColor: C.linea },
});
