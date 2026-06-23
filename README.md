# Atracciones Mobile

Aplicacion movil para explorar, reservar y administrar experiencias turisticas.

## Requisitos

- Node.js instalado.
- App Expo Go instalada en el telefono.
- Servicios de Atracciones publicados y disponibles.

## Configuracion de ejecucion

Por defecto usa:

```txt
https://api-gateway-tbt8.onrender.com
```

Si necesitas apuntar la app a otro servidor:

```powershell
$env:EXPO_PUBLIC_API_URL="https://tu-servidor.onrender.com"
cmd /c npm start
```

## Instalacion

```powershell
cd atracciones-mobile
cmd /c npm install
cmd /c npm start
```

Escanea el QR con Expo Go.

En iPhone:

1. Instala Expo Go desde App Store.
2. Ejecuta `cmd /c npm start`.
3. Escanea el QR con la camara del iPhone o desde Expo Go.
4. Si el telefono no abre el proyecto, verifica que la PC y el iPhone esten en la misma red Wi-Fi.

## Funcionalidades

La app incluye:

- Catalogo cliente.
- Detalle de atraccion.
- Creacion de reserva.
- Confirmacion de pago y emision de factura.
- Panel de administracion con modulos: atracciones, destinos, tickets, horarios, reservas, clientes, usuarios, roles, usuario-rol, categorias, incluye, idiomas, imagenes, resenas, facturas y datos de facturacion.
- Publicacion de un producto completo con atraccion, ticket y horario en un solo flujo.

## Validacion de disponibilidad

1. Entra al panel administrativo.
2. Publica un producto con el nombre solicitado para la prueba.
3. Revisa que el producto aparezca en el catalogo.
4. Intenta reservar desde dos canales distintos usando el mismo horario y todos los cupos.
5. La primera reserva confirmada conserva los cupos.
6. La segunda solicitud debe ser rechazada si ya no quedan cupos.

El control de cupos se valida al confirmar la reserva, por eso la app siempre muestra el resultado real de disponibilidad.
