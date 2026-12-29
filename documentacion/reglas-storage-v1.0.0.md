# Reglas de Firebase — Mis instalaciones 1.0.0

Firestore mantiene la regla general de acceso para el correo autorizado y verificado. La colección `manuales` queda protegida por esa misma regla. No hace falta modificar Firestore para esta versión.

## Cloud Storage

Para permitir manuales privados, abrí Firebase Console → Storage → Reglas y reemplazá el contenido por este bloque completo. Conserva las rutas existentes de clientes, equipos e inventario y agrega una ruta privada para manuales.

```javascript
rules_version = '2';

service firebase.storage {
  match /b/{bucket}/o {
    function usuarioAutorizado() {
      return request.auth != null
        && request.auth.token.email == 'mauricio.ariel.buda@gmail.com'
        && request.auth.token.email_verified == true;
    }

    // Adjuntos de gestiones y equipos de clientes.
    match /clientes/{clienteId}/gestiones/{gestionId}/archivos/{archivoId} {
      allow read, delete: if usuarioAutorizado();
      allow create, update: if usuarioAutorizado()
        && request.resource.size <= 100 * 1024 * 1024
        && request.resource.contentType.matches(
          'image/.*|application/pdf|video/(mp4|webm|quicktime)|application/msword|application/vnd.openxmlformats-officedocument.wordprocessingml.document|application/vnd.ms-excel|application/vnd.openxmlformats-officedocument.spreadsheetml.sheet|text/plain'
        );
    }

    // Fotografías de artículos del inventario.
    match /inventario/{articuloId}/fotos/{fotoId} {
      allow read, delete: if usuarioAutorizado();
      allow create, update: if usuarioAutorizado()
        && request.resource.size <= 20 * 1024 * 1024
        && request.resource.contentType.matches('image/(jpeg|png|webp|gif)');
    }

    // Manuales privados: únicamente el usuario autorizado y su propio UID.
    match /manuales/{usuarioId}/{manualId}/{archivoId} {
      allow read, delete: if usuarioAutorizado()
        && request.auth.uid == usuarioId;
      allow create, update: if usuarioAutorizado()
        && request.auth.uid == usuarioId
        && request.resource.size <= 100 * 1024 * 1024;
    }
  }
}
```

### Consideraciones

- Los manuales se guardan en `manuales/{uid}/{manualId}/{archivo}`.
- La lectura y la eliminación requieren la cuenta autorizada y que el UID de la ruta coincida con el usuario autenticado.
- El tamaño máximo por archivo es 100 MiB. Se permite cualquier tipo de archivo; los formatos que el navegador no pueda previsualizar se podrán descargar desde el visor privado.
- Los metadatos se guardan en Firestore, colección `manuales`; la regla general de Firestore ya restringe el acceso a la cuenta autorizada.
- No hay enlaces públicos ni se necesita una nueva configuración CORS: se utiliza el mismo bucket y los orígenes que ya habilitaste para los adjuntos.
