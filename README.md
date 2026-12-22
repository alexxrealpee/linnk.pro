# linnk.pro

Plataforma de enlaces en bio (**link-in-bio**) construida con **Next.js (App Router)**, **TypeScript** y **Tailwind CSS**.

## Funcionalidades

- **URLs personalizadas (`/[username]`):** Cada usuario reclama su enlace único (`linnk.pro/tu-nombre`) con verificación en vivo de disponibilidad.
- **Autenticación integrada:** Registro, inicio y cierre de sesión con contraseñas cifradas (`scrypt`) y cookies firmadas `HttpOnly`. Incluye cuenta demo (`demo@linnk.pro` / `Demo1234!`).
- **Panel de control con vista previa móvil en tiempo real (`/dashboard`):**
  - **Enlaces:** Crear, editar, reordenar, destacar, ocultar/mostrar y eliminar enlaces.
  - **Apariencia:** Foto de perfil (subida desde dispositivo) o degradados, biografía, 8 temas visuales, 5 estilos de botón y accesos rápidos a redes sociales.
  - **Analíticas:** Conteo de visitas al perfil, clics por enlace y tasa de conversión (CTR).
  - **Compartir & QR:** Copia rápida de URL y generador de código QR descargable en PNG.
- **Capa de datos desacoplada (`src/lib/db/`):** Usa **MySQL (`mysql2`)** automáticamente cuando `DATABASE_URL` (`mysql://...`) está configurada (como en Hostinger), creando las tablas (`users` y `links`) y los datos demo al primer arranque. Si no hay `DATABASE_URL` en local, usa `data/store.json` sin configuración extra.

## Desarrollo local

```bash
npm install
npm run dev
```

Abre `http://localhost:3000` en tu navegador.
