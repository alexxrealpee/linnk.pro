# Rediseño con IA en Linnk.Pro

Base revisada en main, 65e09cf6f8476be59df71987c2971104b3418df3.
En una rama de prueba, ejecutar desde la raíz del repositorio

    git apply --check LinnkPro-IA.patch
    git apply LinnkPro-IA.patch
    npm ci
    npm run typecheck
    node --test tests/redesign.cjs
    npm run build

Si el proyecto no incluye package-lock.json, usar npm install en lugar de npm ci.
La prueba usa dobles de MySQL, sesión y proveedor. Validar en un entorno de pruebas antes de publicar.

## Configuración del servidor

Usar el MySQL de Linnk.Pro con tablas InnoDB y permisos para crear redesign_wallet y redesign_payment. Se crean al primer uso. El modo local JSON queda sin rediseños. Configurar OPENAI_API_KEY en el servidor y opcionalmente REDESIGN_MODEL (por defecto gpt-4o-mini, requiere Chat Completions con JSON). Reiniciar el servicio. Sin clave el botón queda oculto. Confirmar primero que el modelo responde y el número Nequi 3219730865 corresponde al destino deseado. No incluir claves en Git ni en NEXT_PUBLIC.

Se envían al modelo hasta 400 caracteres de biografía, 12 títulos de enlaces activos y un indicador de fondo personalizado. No se incluyen archivos, comprobantes ni campos URL. Los títulos y la biografía pueden contener datos de contacto. Revisar el aviso de privacidad. El resultado se limita a temas y botones de la aplicación. El HTML propio y la vista showcase quedan fuera. La edición manual sigue disponible.

## Verificación

1. Con una cuenta de prueba y diseño estándar, terminar el chat. Si se crea la cuenta al publicar, probar después de publicar. Comprobar la vista previa y también Dashboard > Enlaces. En un perfil publicado, la acción cambia el estilo público inmediatamente.
2. Generar dos estilos. Comprobar que foto, fondo, enlaces y texto permanecen. Actualizar la página y verificar saldo cero. La tercera pulsación debe abrir el pago. Probar dos pestañas en paralelo y una respuesta inválida de IA.
3. Enviar un JPG o PNG de hasta 2 MB. Verificar que queda pendiente. En /admin usar Revisar pagos de rediseños. Comparar el ingreso real de $3.000 en Nequi con el comprobante y registrar la referencia bancaria única al confirmar. Rechazar si no coincide. El archivo se elimina al resolver la revisión. Revisar periódicamente los pendientes y definir una política de conservación. El administrador no puede enviarse pagos a sí mismo.
4. Confirmar que en unos 15 segundos aparecen dos usos más. Repetir una referencia aprobada y comprobar que falla sin aumentar saldo. Agotar el paquete y volver a probar la ventana de compra.
