# RastreaPisos — Referencia de base de datos fija

Este archivo guarda las referencias públicas (sin secretos ni claves privadas) de la base de datos fija de Cloud Firestore para poder recuperarla fácilmente al sincronizar con GitHub o abrir una sesión nueva.

## Coordenadas actuales

- **Firebase Project ID:** `gen-lang-client-0574102799`
- **Firestore Database ID:** `ai-studio-rastreapisos2-cd6e1c9a-e324-44c5-86ff-6d1d2d0ab658`
- **Base de datos anterior (sin acceso desde esta app):** `mystic-setting-x3zd3` / `ai-studio-4371719c-be5d-422a-8920-175dcb0db433`
- **Archivos de sincronización clave:**
  - `firebase-applet-config.json` (configuración cliente del proyecto actual)
  - `firestore.rules` (reglas de seguridad desplegadas)
  - `firebase-blueprint.json` (esquema de colecciones y campos)

## Checklist al guardar en GitHub

1. Subir el código actualizado junto con `firestore.rules`, `firebase-blueprint.json`, `firebase-applet-config.json` y este archivo `BASE_DE_DATOS_FIJA.md`.
2. Verificar que `firebase-applet-config.json` sigue apuntando a `gen-lang-client-0574102799` y `ai-studio-rastreapisos2-cd6e1c9a-e324-44c5-86ff-6d1d2d0ab658`.
3. Al abrir un proyecto nuevo y pegar la URL de GitHub, pedir primero comprobar si es posible reutilizar esta base de datos antigua antes de crear una nueva.
4. Tras desplegar cambios en filtros o verificaciones, validar las reglas (`npx eslint firestore.rules`) y desplegarlas en Firestore.
5. Hacer una prueba rápida de guardado (datos, imágenes, filtros, observaciones y créditos) y recargar para confirmar la persistencia.
