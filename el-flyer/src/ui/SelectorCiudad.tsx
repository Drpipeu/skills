import { useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { buscarCiudad, ciudad, pais } from '../lib/red';
import { Hoja } from './Hoja';
import { C, F, T } from './tema';

export function SelectorCiudad({ titulo, codigos, onElegir, onCerrar }: {
  titulo: string; codigos: string[]; onElegir(codigo: string): void; onCerrar(): void;
}) {
  const [texto, setTexto] = useState('');
  const lista = useMemo(() => buscarCiudad(texto, codigos), [texto, codigos]);
  return (
    <Hoja titulo={titulo} onCerrar={onCerrar}>
      <View style={{ paddingHorizontal: 20, paddingBottom: 12 }}>
        <TextInput
          autoFocus
          autoCorrect={false}
          accessibilityLabel="Ciudad, país o código del aeropuerto"
          placeholder="Ciudad o país, con o sin tildes"
          placeholderTextColor={C.tintaSuave}
          value={texto}
          onChangeText={setTexto}
          onSubmitEditing={() => lista[0] && onElegir(lista[0])}
          style={e.campo}
        />
      </View>
      <FlatList
        data={lista}
        keyExtractor={(c) => c}
        keyboardShouldPersistTaps="handled"
        initialNumToRender={14}
        renderItem={({ item }) => (
          <Pressable
            accessibilityRole="button"
            onPress={() => onElegir(item)}
            style={({ pressed }) => [e.fila, pressed && { backgroundColor: C.crema }]}
          >
            <View style={{ flex: 1 }}>
              <T v="fuerte">{ciudad(item)}</T>
              <T v="nota">{pais(item)}</T>
            </View>
            <T v="nota">{item}</T>
          </Pressable>
        )}
        ListEmptyComponent={<T style={{ padding: 20 }}>No encontramos esa ciudad con vuelo directo.</T>}
      />
    </Hoja>
  );
}

const e = StyleSheet.create({
  campo: { height: 56, borderWidth: 1, borderColor: C.oroOscuro, borderRadius: 8, backgroundColor: C.blanco, paddingHorizontal: 16, fontFamily: F.texto, fontSize: 17, color: C.tinta },
  fila: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 64, paddingHorizontal: 20, paddingVertical: 8, borderBottomWidth: 1, borderColor: C.linea },
});
