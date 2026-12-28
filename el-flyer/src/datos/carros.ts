/** Empresas de alquiler de carros con sitio oficial. La tarifa se cotiza y se paga con cada una. */
export type Rentadora = { nombre: string; sitio: string };

export const RENTADORAS: Rentadora[] = [
  { nombre: 'Localiza', sitio: 'https://www.localiza.com/' },
  { nombre: 'Hertz', sitio: 'https://www.hertz.com/' },
  { nombre: 'Avis', sitio: 'https://www.avis.com/' },
  { nombre: 'Enterprise', sitio: 'https://www.enterprise.com/' },
  { nombre: 'Sixt', sitio: 'https://www.sixt.com/' },
];
