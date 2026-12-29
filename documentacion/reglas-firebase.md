# Reglas de seguridad de Firebase — v0.8.0

El acceso permanece restringido al correo autorizado y verificado:

`mauricio.ariel.buda@gmail.com`

## Cloud Firestore

La regla general del proyecto permite únicamente operaciones autenticadas para la cuenta autorizada:

```javascript
rules_version = '2';

service cloud.firestore {
  match /databases/{database}/documents {
    function usuarioAutorizado() {
      return request.auth != null
        && request.auth.token.email == 'mauricio.ariel.buda@gmail.com'
        && request.auth.token.email_verified == true;
    }

    match /{documento=**} {
      allow read, write: if usuarioAutorizado();
    }
  }
}
```

La colección `inventario` y sus subcolecciones `fotos` quedan protegidas por esta misma regla general.

## Cloud Storage

Para mantener los adjuntos de clientes/equipos y permitir las fotografías privadas del inventario, reemplazar las reglas de Storage por esta versión completa:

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
  }
}
```

La ruta de fotos de inventario es `inventario/{articuloId}/fotos/{fotoId}`. Solamente acepta JPEG, PNG, WEBP o GIF de hasta 20 MiB por imagen.

No se agrega una regla pública ni una regla general para el resto del bucket. Las rutas no incluidas continúan denegadas.

## Pasos necesarios al actualizar a v0.8.0

1. Abrir Firebase Console → Storage → Reglas.
2. Reemplazar el contenido por el bloque completo de Cloud Storage de este documento.
3. Publicar las reglas.
4. Probar la carga, apertura y eliminación de fotografías desde Inventario.

La validación del formulario mejora la experiencia, pero las reglas de Storage son las que imponen los límites de tamaño, tipo y autorización en el servidor.
