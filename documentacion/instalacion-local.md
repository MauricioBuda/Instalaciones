# Preparar el proyecto en una computadora

## Requisitos

- Node.js 24.12.0 o superior, para ajustarse a los requisitos de motor declarados por las dependencias fijadas en `package-lock.json`. Comprobar la versión con `node -v`.
- npm incluido con Node.js.

1. Descomprimir el ZIP dentro de la carpeta del proyecto existente.
2. Conservar el archivo local `.env.local`; no está incluido en los ZIP por seguridad.
3. Si se prepara una copia nueva, duplicar `.env.example`, cambiarle el nombre a `.env.local` y completar las seis variables con la configuración web del proyecto Firebase.
4. **Conservar la carpeta `public/` existente.** Los ZIP de actualización la excluyen intencionalmente para no reemplazar el logotipo personalizado `public/logo-mis-instalaciones.png`. Al extraer una actualización sobre el proyecto actual, no borres ni reemplaces esa carpeta. El espacio de marca mide 46 × 46 píxeles en la cabecera y 58 × 58 píxeles en la pantalla de acceso; la imagen se adapta sin deformarse.
5. Abrir una terminal en la carpeta donde está `package.json`.
6. Utilizar Node.js 24.12.0 o superior y ejecutar `npm install`.
7. Ejecutar `npm run build` para comprobar la compilación.
8. Ejecutar `npm run dev` para iniciar el entorno local.
9. La navegación se mantiene visible en todos los módulos; en pantallas angostas puede desplazarse horizontalmente. El nombre visible del usuario se configura en `src/componentes/cabecera.js`.

No distribuir `public/`, `node_modules`, `dist` ni `.env.local` al compartir versiones del proyecto. La carpeta `public/` pertenece al usuario y se conserva localmente.
