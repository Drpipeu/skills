import { useEffect, useState } from 'react';
import { ErrorApi, precios } from './api';
import type { Opcion } from './comparar';
import type { Pedido } from './consulta';

type Estado = { hechas: number; opciones: Opcion[]; fallidas: number; error: string; vencida: boolean };
const INICIO: Estado = { hechas: 0, opciones: [], fallidas: 0, error: '', vencida: false };

/** Consulta los pedidos de dos en dos y entrega los precios a medida que llegan. */
export function usePrecios(lista: Pedido[], token: string | null) {
  const [estado, setEstado] = useState(INICIO);
  const [intento, setIntento] = useState(0);
  const llave = JSON.stringify(lista);

  useEffect(() => {
    setEstado(INICIO);
    if (!token) return;
    let vigente = true;
    const cola: Pedido[] = JSON.parse(llave);
    const trabajar = async () => {
      for (let p = cola.shift(); p && vigente; p = cola.shift()) {
        const pedido = p;
        try {
          const ofertas = await precios(pedido, token);
          if (vigente)
            setEstado((e) => ({ ...e, hechas: e.hechas + 1, opciones: [...e.opciones, ...ofertas.map((oferta) => ({ pedido, oferta }))] }));
        } catch (e) {
          if (!vigente) return;
          const codigo = e instanceof ErrorApi ? e.estado : 0;
          const vencida = codigo === 401;
          // Sin sesión o sin cupo, las demás consultas fallarían igual.
          const saltadas = vencida || codigo === 429 ? cola.splice(0).length : 0;
          setEstado((s) => ({
            ...s,
            hechas: s.hechas + 1 + saltadas,
            fallidas: s.fallidas + 1 + saltadas,
            error: e instanceof Error ? e.message : '',
            vencida: s.vencida || vencida,
          }));
        }
      }
    };
    trabajar();
    trabajar();
    return () => {
      vigente = false;
    };
  }, [llave, token, intento]);

  return { ...estado, total: lista.length, cargando: !!token && estado.hechas < lista.length, reintentar: () => setIntento((n) => n + 1) };
}
