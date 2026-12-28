import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, Platform, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ANCHO, C, Enlace, T } from './tema';

/** Ventana de pantalla completa para elegir un dato. */
export function Hoja({ titulo, onCerrar, children }: { titulo: string; onCerrar(): void; children: ReactNode }) {
  const margen = useSafeAreaInsets();
  return (
    <Modal animationType="slide" onRequestClose={onCerrar} accessibilityLabel={titulo}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={[e.fondo, { paddingTop: margen.top, paddingBottom: margen.bottom }]}
      >
        <View style={e.columna}>
          <View style={e.cabeza}>
            <T v="subtitulo" style={{ flex: 1 }}>{titulo}</T>
            <Enlace titulo="Cerrar" onPress={onCerrar} />
          </View>
          {children}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const e = StyleSheet.create({
  fondo: { flex: 1, backgroundColor: C.papel, alignItems: 'center' },
  columna: { flex: 1, width: '100%', maxWidth: ANCHO },
  cabeza: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20, paddingVertical: 8 },
});
