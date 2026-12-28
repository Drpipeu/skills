# EL FLYER

App móvil de Goldstar Standard para Android y iPhone, hecha con Expo (React Native).

No tiene servidor ni base de datos propios. Usa el sitio existente, `goldstarstandardstay.online`:

- Inicio de sesión con los usuarios del sitio.
- Precios de vuelos con su función `duffel-precios`. La clave `DUFFEL_ACCESS_TOKEN` vive en los secretos de ese sitio y nunca llega a la app.

`src/datos/red.json` es una copia de la red de rutas directas que publica el sitio (tomada el 27 de diciembre de 2026). Cuando el sitio la actualice, hay que renovar la copia.

## Comandos

```sh
npm ci
npm start          # abre el proyecto en Expo para probarlo en un teléfono
npm run web        # vista web en el puerto 3000
npm test
npm run typecheck
```
