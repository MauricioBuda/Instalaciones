# Configuración de archivos privados

## Tamaño y formatos

El módulo Clientes permite adjuntos de hasta 100 MiB por archivo:

- Imágenes: tipos MIME `image/*` admitidos por la lista del servicio.
- PDF.
- Videos MP4, WebM y QuickTime.
- Documentos Word.
- Planillas Excel.
- Archivos de texto plano.

El límite se comprueba en la interfaz y también en las reglas de Cloud Storage.

## Apertura privada de adjuntos

Los archivos se recuperan con `getBlob()` del SDK web de Firebase. Esto permite aplicar Firebase Security Rules a cada lectura; no se guardan enlaces públicos de descarga en Firestore. Las imágenes y videos se muestran dentro de un visor de la aplicación; los PDF se muestran en un marco integrado y los formatos de oficina se ofrecen para descarga.

Para que el navegador pueda recuperar el archivo, es obligatorio configurar CORS en el bucket. CORS y Firebase Security Rules son controles distintos: CORS autoriza al origen web a realizar la solicitud desde el navegador; las reglas de Firebase siguen decidiendo si la cuenta autenticada puede leer el objeto.

### Orígenes autorizados de esta aplicación

- `http://localhost:5173` (desarrollo local).
- `https://instalaciones-fef33.web.app` (Firebase Hosting).
- `https://instalaciones-fef33.firebaseapp.com` (dominio alternativo de Firebase Hosting).

Si Vite cambia de puerto, agregá el origen exacto al archivo `documentacion/cors-storage.json` y volvé a aplicar la configuración.

### Aplicar CORS mediante Google Cloud Shell

1. Abrí Google Cloud Console con el proyecto `instalaciones-fef33` seleccionado.
2. Activá Cloud Shell desde el ícono de terminal de la barra superior.
3. Copiá y ejecutá este bloque completo en Cloud Shell:

```bash
cat > cors-storage.json <<'JSON'
[
  {
    "origin": [
      "http://localhost:5173",
      "https://instalaciones-fef33.web.app",
      "https://instalaciones-fef33.firebaseapp.com"
    ],
    "method": ["GET"],
    "responseHeader": ["Content-Type"],
    "maxAgeSeconds": 3600
  }
]
JSON

gcloud storage buckets update gs://instalaciones-fef33.firebasestorage.app --cors-file=cors-storage.json
```

4. Esperá a que el comando termine sin errores.
5. Volvé a la aplicación, recargala y probá abrir una imagen.

El archivo JSON también está incluido en `documentacion/cors-storage.json` para futuras modificaciones.

## Manejo del visor

El visor abre el adjunto dentro de la aplicación, presenta un indicador de carga y muestra un mensaje de error en pantalla si Firebase rechaza la lectura o el navegador bloquea la solicitud por CORS. Al cerrar el visor, se libera la URL temporal creada en memoria.
