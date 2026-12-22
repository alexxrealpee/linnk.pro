# linnk.pro Migrator (Plugin de WordPress)

Migra automáticamente las páginas de perfiles creadas en WordPress con **Elementor / UAE** hacia la nueva aplicación **linnk.pro** (Next.js + MySQL).

## Qué migra de cada página
- **URL / Username:** Conserva el slug exacto de WordPress (ej. `linnk.pro/alexrealpe`).
- **Foto de perfil:** Extrae la imagen de Elementor o Imagen Destacada, la recorta a `256x256` JPEG y la embebe en Base64 para que **siga funcionando aunque apagues WordPress**.
- **Nombre y Biografía:** Extrae encabezados y texto descriptivo de Elementor.
- **Enlaces y Redes sociales:** Extrae botones de Elementor, `uael-buttons` (Ultimate Addons), listas de iconos, cajas de imagen/icono y enlaces HTML, asignando emojis automáticamente.
- **Reporte CSV de accesos:** Al finalizar, descarga un CSV con el correo y contraseña temporal generada para cada usuario migrado.

## Instalación y uso
1. En **Hostinger** (variables de entorno de tu app Node.js `linnk.pro`), agrega:
   ```
   MIGRATION_SECRET=tu-clave-secreta-larga
   ```
   y espera a que se redespliegue la app.
2. En **WordPress** ve a **Plugins → Añadir nuevo → Subir plugin**, sube `linnk-pro-migrator.zip` y actívalo.
3. Ve a **Herramientas → Migrar a linnk.pro**.
4. Ingresa la URL de tu nueva app (`https://savvy-darkorchid-hamster-65.hostingersite.com`) y tu `MIGRATION_SECRET`, luego pulsa **Probar conexión**.
5. Pulsa **Escanear páginas**, revisa la lista (puedes hacer clic en **Ver datos** en cualquier fila para verificar qué se extrajo) y pulsa **Migrar seleccionados**.
6. Al terminar, pulsa **Descargar reporte CSV con accesos**.
