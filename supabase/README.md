# Supabase de pruebas

Esta carpeta guarda el esquema de la base (`schema.sql`) y explica cómo crear un
proyecto de Supabase **solo para pruebas**. Así puedes probar flujos que escriben
(crear sala, subir fotos) sin tocar la base real de producción.

> **Regla:** nunca escribas en el Supabase de producción desde tu máquina.

## Sobre `schema.sql`

El esquema se derivó del código (`src/storage.ts` y los tipos `RoomRow` /
`RoomData` de `src/types.ts`), **no** se exportó de producción. Puede haber
diferencias menores (tipos, valores por defecto, políticas).

Para compararlo con producción (solo lectura):

1. Abre el proyecto de producción en el Dashboard de Supabase.
2. **Table Editor → `rooms`**: revisa las columnas y sus tipos.
3. Revisa las políticas en la sección **Policies** del Dashboard, o corre esta
   consulta de solo lectura en **SQL Editor**:

   ```sql
   select schemaname, tablename, policyname, roles, cmd, qual, with_check
   from pg_policies
   where tablename in ('rooms', 'objects');
   ```
4. Si encuentras diferencias, actualiza `schema.sql` para que coincida.

Las políticas de `schema.sql` son **permisivas a propósito**: copian el
comportamiento actual de la app (clave publicable, sin login). Se reemplazarán
en la tarea T-07.

## Paso a paso

1. **Crea el segundo proyecto.** Entra a [supabase.com/dashboard](https://supabase.com/dashboard)
   y pulsa **New project**. Ponle un nombre claro, por ejemplo `our-space-test`.
   El plan gratuito permite **2 proyectos activos**: producción ocupa uno, así que
   te queda justo un espacio para este.
2. **Crea el esquema.** En el proyecto nuevo, abre **SQL Editor → New query**,
   pega todo el contenido de `supabase/schema.sql` y pulsa **Run**. Debe terminar
   sin errores. Puedes volver a correrlo cuando quieras: no borra datos.
3. **Copia las credenciales.** Las dos están también en el botón **Connect**
   (arriba del dashboard):
   - la **Project URL** (`https://xxxx.supabase.co`), en **Project Settings → Data API**;
   - la **Publishable key** (`sb_publishable_...`), en **Project Settings → API Keys**.
4. **Crea `.env.development.local`** en la raíz del repo, copiando `.env.example`,
   y rellénalo con los valores del proyecto de pruebas:

   ```bash
   cp .env.example .env.development.local
   ```

   ```dotenv
   VITE_SUPABASE_URL=https://xxxx.supabase.co
   VITE_SUPABASE_ANON_KEY=sb_publishable_...
   ```

   Este archivo está ignorado por git: nunca se sube al repo.
5. **Arranca la app** con `npm run dev`.

> **Nunca pongas la secret key (`sb_secret_...`) en una variable `VITE_`.**
> Todo lo que empieza por `VITE_` se incluye en el JavaScript que descarga el
> navegador, así que cualquiera podría leerlo.

## Qué archivo usa cada comando

Vite carga los archivos `.env` según el modo:

| Comando | Modo | Archivos que lee (el de arriba gana) |
| --- | --- | --- |
| `npm run dev` | `development` | `.env.development.local` → `.env.development` → `.env.local` → `.env` |
| `npm run build` | `production` | `.env.production.local` → `.env.production` → `.env.local` → `.env` |

Por eso `.env.development.local` **sobrescribe** a `.env` solo en `npm run dev`.
`npm run build` y Vercel usan el modo `production`, así que no se ven afectados:
Vercel sigue usando las variables de producción que tiene configuradas.

## Cómo comprobar que apuntas al proyecto de pruebas

1. Con `npm run dev` corriendo, abre la app en el navegador.
2. Abre **DevTools → Network** y filtra por `supabase.co`.
3. Crea o abre una sala. Las peticiones deben ir al host del proyecto de
   pruebas (`xxxx.supabase.co`), **distinto** al de producción.
4. Si ves el host de producción, revisa el nombre del archivo
   (`.env.development.local`) y reinicia `npm run dev`.

## Pausa por inactividad

En el plan gratuito, Supabase pausa un proyecto tras ~1 semana sin actividad.
Si el proyecto de pruebas aparece pausado, entra al Dashboard y pulsa
**Resume project**. Tarda un par de minutos en volver.
