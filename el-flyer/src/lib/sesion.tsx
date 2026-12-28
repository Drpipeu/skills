import * as SecureStore from 'expo-secure-store';
import { createContext, type ReactNode, useContext, useEffect, useState } from 'react';
import { Platform } from 'react-native';
import { entrar, olvidarPrecios } from './api';

type Sesion = { lista: boolean; token: string | null; iniciar(correo: string, clave: string): Promise<void>; salir(): void };
const Contexto = createContext<Sesion | null>(null);

const LLAVE = 'elflyer.sesion';
// En la vista web la sesión vive solo en memoria; en el teléfono va al almacén cifrado del sistema.
const segura = Platform.OS !== 'web';

export function ProveedorSesion({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(null);
  const [lista, setLista] = useState(!segura);

  useEffect(() => {
    if (!segura) return;
    SecureStore.getItemAsync(LLAVE).then(setToken).catch(() => {}).finally(() => setLista(true));
  }, []);

  const iniciar = async (correo: string, clave: string) => {
    const nuevo = await entrar(correo, clave);
    if (segura) await SecureStore.setItemAsync(LLAVE, nuevo);
    setToken(nuevo);
  };
  const salir = () => {
    setToken(null);
    olvidarPrecios();
    if (segura) SecureStore.deleteItemAsync(LLAVE).catch(() => {});
  };
  return <Contexto.Provider value={{ lista, token, iniciar, salir }}>{children}</Contexto.Provider>;
}

export function useSesion() {
  const s = useContext(Contexto);
  if (!s) throw new Error('Falta ProveedorSesion');
  return s;
}
