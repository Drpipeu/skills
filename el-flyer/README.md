# EL FLYER

App móvil de Goldstar Standard para Android y iPhone, hecha con Expo (React Native).

No tiene servidor ni base de datos propios. Usa el sitio existente, `goldstarstandardstay.online`:

- Inicio de sesión con los usuarios del sitio.
- Precios de vuelos con su función `duffel-precios`. La clave `DUFFEL_ACCESS_TOKEN` vive en los secretos de ese sitio y nunca llega a la app.

`src/datos/red.json` es una copia de la red de rutas directas que publica el sitio (tomada el 27 de diciembre de 2026). Cuando el sitio la actualice, hay que renovar la copia.

## Contrato de reserva

`src/lib/reserva.ts` arma la reserva con los mismos campos que la ficha del hotel del sitio envía a su función `crear-reserva-hotel`: `hotel_id`, `hotel_name`, `client_name`, `client_email`, `client_phone`, `check_in`, `check_out` y `pax`.

Respeta las reglas del sitio: la salida va después de la entrada, la estadía no pasa de 60 noches y la reserva es para una persona o más. Sin fechas que el sitio acepte no se arma el contrato y la ficha se abre como antes.

`enlaceReserva` agrega esos campos como parámetros a la dirección de la ficha del hotel. Hoy la ficha del sitio no los lee, así que el huésped todavía llena su formulario a mano; cuando los lea, los encontrará puestos. El documento del huésped no viaja porque el sitio no lo pide.

Esos datos personales quedan visibles en la dirección que se abre en el navegador. Si el sitio confirma otro formato, se cambia solo en `src/lib/reserva.ts`.

Al revés, cuando la ficha se abre con esos parámetros en la dirección, `reservaDeUrl` los lee: la ficha arranca con las fechas puestas y el formulario del huésped lleno. Las fechas que el sitio no aceptaría se descartan y los datos se validan al confirmar, como si se hubieran escrito a mano.

## Comandos

```sh
npm ci
npm start          # abre el proyecto en Expo para probarlo en un teléfono
npm run web        # vista web en el puerto 3000
npm test
npm run typecheck
```
