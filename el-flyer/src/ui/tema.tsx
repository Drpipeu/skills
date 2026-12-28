import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, type TextProps, View } from 'react-native';

export const C = {
  tinta: '#1C1A17',
  tintaSuave: '#55504A',
  crema: '#F3EEE2',
  papel: '#FBFAF7',
  blanco: '#FFFFFF',
  oro: '#C5A059',
  oroClaro: '#D9BC7F',
  oroOscuro: '#735A2C',
  linea: '#DDD5C3',
  alerta: '#8A2E1B',
};
export const F = {
  titulo: 'CormorantGaramond_500Medium',
  texto: 'Manrope_400Regular',
  fuerte: 'Manrope_700Bold',
};
/** En pantallas anchas el contenido conserva la medida de un teléfono grande. */
export const ANCHO = 640;

type Variante = 'precio' | 'titulo' | 'subtitulo' | 'texto' | 'fuerte' | 'nota';
export function T({ v = 'texto', style, ...p }: TextProps & { v?: Variante }) {
  const encabezado = v === 'titulo' || v === 'subtitulo';
  return <Text accessibilityRole={encabezado ? 'header' : undefined} {...p} style={[e[v], style]} />;
}

export function Boton({ titulo, onPress, claro, ocupado, nota }: {
  titulo: string; onPress(): void; claro?: boolean; ocupado?: boolean; nota?: string;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={titulo}
      accessibilityHint={nota}
      disabled={ocupado}
      onPress={onPress}
      style={({ pressed }) => [e.boton, claro && e.botonClaro, (pressed || ocupado) && { opacity: 0.7 }]}
    >
      <Text style={[e.botonTexto, claro && { color: C.tinta }]}>{titulo}</Text>
    </Pressable>
  );
}

/** Botón de texto con área táctil completa. */
export function Enlace({ titulo, onPress, color = C.oroOscuro, rol = 'button' }: {
  titulo: string; onPress(): void; color?: string; rol?: 'button' | 'link';
}) {
  return (
    <Pressable accessibilityRole={rol} onPress={onPress} style={({ pressed }) => [e.enlace, pressed && { opacity: 0.6 }]}>
      <Text style={[e.enlaceTexto, { color }]}>{titulo}</Text>
    </Pressable>
  );
}

/** Grupo de opciones excluyentes. */
export function Opciones<V extends string | number>({ etiqueta, valor, opciones, onCambiar }: {
  etiqueta: string; valor: V; opciones: { valor: V; titulo: string }[]; onCambiar(v: V): void;
}) {
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={etiqueta} style={e.opciones}>
      {opciones.map((o) => {
        const activa = o.valor === valor;
        return (
          <Pressable
            key={o.valor}
            accessibilityRole="radio"
            accessibilityState={{ checked: activa }}
            aria-checked={activa}
            onPress={() => onCambiar(o.valor)}
            style={[e.opcion, activa && { backgroundColor: C.tinta }]}
          >
            <Text style={[e.opcionTexto, activa && { color: C.crema }]}>{o.titulo}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Panel({ children, destacado }: { children: ReactNode; destacado?: boolean }) {
  return <View style={[e.panel, destacado && { borderColor: C.oro, borderWidth: 2 }]}>{children}</View>;
}

const e = StyleSheet.create({
  titulo: { fontFamily: F.titulo, fontSize: 34, lineHeight: 38, color: C.tinta },
  subtitulo: { fontFamily: F.titulo, fontSize: 26, lineHeight: 31, color: C.tinta },
  precio: { fontFamily: F.fuerte, fontSize: 28, lineHeight: 36, color: C.tinta },
  texto: { fontFamily: F.texto, fontSize: 16, lineHeight: 24, color: C.tinta },
  fuerte: { fontFamily: F.fuerte, fontSize: 16, lineHeight: 24, color: C.tinta },
  nota: { fontFamily: F.texto, fontSize: 14, lineHeight: 21, color: C.tintaSuave },
  boton: { minHeight: 56, paddingHorizontal: 20, paddingVertical: 14, borderRadius: 8, backgroundColor: C.tinta, borderWidth: 1, borderColor: C.tinta, alignItems: 'center', justifyContent: 'center' },
  botonClaro: { backgroundColor: C.blanco },
  botonTexto: { fontFamily: F.fuerte, fontSize: 17, color: C.crema, textAlign: 'center' },
  enlace: { minHeight: 48, justifyContent: 'center', alignSelf: 'flex-start' },
  enlaceTexto: { fontFamily: F.fuerte, fontSize: 16, textDecorationLine: 'underline' },
  opciones: { flexDirection: 'row', borderWidth: 1, borderColor: C.linea, borderRadius: 8, overflow: 'hidden', backgroundColor: C.blanco },
  opcion: { flex: 1, minHeight: 48, paddingHorizontal: 4, alignItems: 'center', justifyContent: 'center' },
  opcionTexto: { fontFamily: F.fuerte, fontSize: 14, color: C.tinta, textAlign: 'center' },
  panel: { backgroundColor: C.blanco, borderWidth: 1, borderColor: C.linea, borderRadius: 8, padding: 18, gap: 8 },
});
