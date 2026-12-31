import { type ComponentProps, useState } from 'react';
import { ScrollView, StyleSheet, TextInput, View } from 'react-native';
import {
  type ErroresHuesped, type Huesped, huespedLimpio, validarHuesped,
} from '../lib/huesped';
import { Hoja } from './Hoja';
import { Boton, C, F, T } from './tema';

function Campo({ id, etiqueta, error, ...p }: {
  id: string; etiqueta: string; error?: string;
} & ComponentProps<typeof TextInput>) {
  return (
    <View style={{ gap: 6 }}>
      <T v="nota" nativeID={id}>{etiqueta}</T>
      <TextInput
        accessibilityLabel={etiqueta}
        accessibilityLabelledBy={id}
        placeholderTextColor={C.tintaSuave}
        style={[e.campo, !!error && { borderColor: C.alerta }]}
        {...p}
      />
      {!!error && <T v="nota" accessibilityRole="alert" style={{ color: C.alerta }}>{error}</T>}
    </View>
  );
}

/** Datos del huésped: se validan aquí, antes de abrir la ficha del hotel. */
export function DatosHuesped({ inicial, onConfirmar, onCerrar }: {
  inicial: Huesped; onConfirmar(h: Huesped): void; onCerrar(): void;
}) {
  const [datos, setDatos] = useState(inicial);
  const [errores, setErrores] = useState<ErroresHuesped>({});
  const [intentado, setIntentado] = useState(false);

  const cambiar = (clave: keyof Huesped) => (valor: string) => {
    const siguientes = { ...datos, [clave]: valor };
    setDatos(siguientes);
    if (intentado) setErrores(validarHuesped(siguientes));
  };

  const enviar = () => {
    const fallos = validarHuesped(datos);
    setErrores(fallos);
    setIntentado(true);
    if (Object.keys(fallos).length) return;
    onConfirmar(huespedLimpio(datos));
  };

  const cuantos = Object.keys(errores).length;

  return (
    <Hoja titulo="Datos del huésped" onCerrar={onCerrar}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={e.pagina}>
        <T>El hotel pide estos datos para confirmar la reserva. Revisamos que estén completos antes de abrir su sitio.</T>
        {intentado && cuantos > 0 && (
          <T v="fuerte" accessibilityRole="alert" style={{ color: C.alerta }}>
            {cuantos === 1 ? 'Revisa el dato marcado antes de continuar.' : `Revisa los ${cuantos} datos marcados antes de continuar.`}
          </T>
        )}

        <Campo
          id="huesped-nombre"
          etiqueta="Nombre completo del huésped"
          error={errores.nombre}
          autoComplete="name"
          autoCapitalize="words"
          placeholder="Nombre y apellido"
          value={datos.nombre}
          onChangeText={cambiar('nombre')}
        />
        <Campo
          id="huesped-correo"
          etiqueta="Correo"
          error={errores.correo}
          autoComplete="email"
          autoCapitalize="none"
          keyboardType="email-address"
          placeholder="para la confirmación"
          value={datos.correo}
          onChangeText={cambiar('correo')}
        />
        <Campo
          id="huesped-telefono"
          etiqueta="Teléfono"
          error={errores.telefono}
          autoComplete="tel"
          keyboardType="phone-pad"
          placeholder="con indicativo si es del exterior"
          value={datos.telefono}
          onChangeText={cambiar('telefono')}
        />
        <Campo
          id="huesped-documento"
          etiqueta="Documento (opcional)"
          error={errores.documento}
          autoCapitalize="characters"
          placeholder="Para el check-in"
          value={datos.documento}
          onChangeText={cambiar('documento')}
        />

        <Boton titulo="Continuar a la reserva" nota="Abre la ficha oficial del hotel para reservar y pagar" onPress={enviar} />
        <T v="nota">
          Estos datos viajan en el enlace a la ficha del hotel para que su formulario los reciba. EL FLYER no los guarda: el
          hotel confirma la reserva y recibe el pago.
        </T>
      </ScrollView>
    </Hoja>
  );
}

const e = StyleSheet.create({
  pagina: { padding: 20, gap: 16, width: '100%' },
  campo: {
    minHeight: 56, borderWidth: 1, borderColor: C.oroOscuro, borderRadius: 8, backgroundColor: C.blanco,
    paddingHorizontal: 16, paddingVertical: 12, fontFamily: F.texto, fontSize: 17, color: C.tinta,
  },
});
