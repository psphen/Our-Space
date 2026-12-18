# Backlog de tareas — Nuestro Espacio

> Contexto y decisiones: [README.md](README.md). Se ejecutan con la skill `our-space-task`, una por vez.
> Estados: `pendiente` · `en progreso` · `en QA` · `lista` · `bloqueada`.
> Reglas globales para todas las tareas:
> - Textos de la UI en español con **tú** (nunca voseo).
> - Mobile-first: QA en 375×812 y 360×640.
> - Botones de al menos 44×44px; inputs con letra de al menos 16px.
> - JS inicial ≤ 130 kB gzip.
> - Nunca se escribe en el Supabase de producción.
> - No se lee `.env`.

| Fase | Tareas |
|---|---|
| 0 · Cimientos | T-01 a T-04 |
| 1 · Seguridad | T-05 a T-11 |
| 2 · Bugs de datos | T-12 a T-15 |
| 3 · Celular UX/UI | T-16 a T-22 |
| 4 · Rendimiento | T-23 a T-24 |
| 5 · Navidad | T-25 a T-26 |
| 6 · Funciones nuevas | se crean cuando elijas ideas del README |

---

## Fase 0 · Cimientos

### T-01 — Proyecto Supabase de pruebas y esquema en el repo
- **Estado:** lista
- **Fase:** 0
- **Depende de:** —
- **Objetivo:** Poder probar flujos que escriben (crear sala, subir fotos) sin tocar la base real, y tener el esquema de la base versionado.
- **Alcance:** `supabase/schema.sql`, `supabase/README.md`, `.env.example`, `.gitignore`
- **Fuera de alcance:** código de `src/`; políticas RLS nuevas (eso es T-07).
- **Criterios de aceptación:**
  - [x] CA1 `supabase/schema.sql` crea la tabla `rooms` (`code`, `data` jsonb, `linked`, `created_at`) y el bucket `photos`, y se puede correr en un proyecto vacío sin errores.
  - [x] CA2 `.env.example` lista `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` sin valores reales.
  - [x] CA3 `supabase/README.md` explica en español, paso a paso, cómo crear el proyecto de pruebas y apuntar `.env.development.local` a él.
  - [x] CA4 `.env.development.local` y `.env.test` están ignorados por git.
  - [x] CA5 (acción del usuario) El proyecto de pruebas existe y `npm run dev` usa un host `*.supabase.co` distinto al de producción.
- **Verificación QA:** correr `git check-ignore` sobre los archivos env; revisar el SQL; comparar el host Supabase del bundle de dev con el de producción.
- **Notas:** Requiere que el usuario cree el 2.º proyecto gratis en Supabase. Usa el lugar libre que queda. QA: PASS en la ronda 1 (18/12). El contenido de CA2 y CA5 lo confirmó el usuario. Las políticas de `schema.sql` reproducen a propósito el acceso abierto actual; se reemplazan en T-07.

### T-02 — Vitest + Testing Library y tests de lo existente
- **Estado:** lista
- **Fase:** 0
- **Depende de:** —
- **Objetivo:** Tener un test runner para trabajar con TDD estricto de aquí en adelante.
- **Alcance:** `package.json`, `vite.config.ts` o `vitest.config.ts`, `src/lib/dates.ts` (extraer `daysSince`, `timeUntil`), `src/lib/room.ts` (extraer `normalizeData`), `src/**/*.test.ts(x)`, `src/App.tsx` (solo para importar los helpers extraídos)
- **Fuera de alcance:** cambiar comportamiento (el bug de zona horaria se corrige en T-13, no aquí).
- **Criterios de aceptación:**
  - [x] CA1 `npm test` corre Vitest en modo no-watch y sale con código 0.
  - [x] CA2 Hay tests de `daysSince`, `timeUntil` y `normalizeData` que documentan el comportamiento ACTUAL, incluido un test `it.todo` o `it.fails` del bug de zona horaria.
  - [x] CA3 Hay un test de humo que renderiza `<App/>` con Supabase mockeado y muestra "Generar mi código".
  - [x] CA4 `npm run build` y `npm run lint` siguen en verde y la app se ve igual.
- **Verificación QA:** `npm test`, `npm run build`, `npm run lint`; comparar visualmente la pantalla inicial antes y después.
- **Notas:** QA: PASS en la ronda 1 (18/12). Resultado: 21 tests en verde y 1 `todo` (zona horaria, pendiente para T-13). Se agregó `src/test/setup.ts` (configuración de Vitest, solo para tests). Se usa jsdom 29 porque las versiones 30 y 31 necesitan Node ≥ 22.22. `npm audit` marca 7 vulnerabilidades, todas en dependencias de desarrollo (en producción hay 0); se tratan en T-10.

### T-03 — CI: build, lint y tests en cada PR
- **Estado:** lista
- **Fase:** 0
- **Depende de:** T-02
- **Objetivo:** Que GitHub frene un PR que rompe algo antes de que llegue a Vercel.
- **Alcance:** `.github/workflows/ci.yml`
- **Fuera de alcance:** el workflow de keep-alive.
- **Criterios de aceptación:**
  - [x] CA1 El workflow corre en `pull_request` y en `push` a `main`, con `permissions: contents: read`.
  - [x] CA2 Ejecuta `npm ci`, `npm run lint`, `npm test` y `npm run build` con Node LTS y caché de npm.
  - [x] CA3 No necesita secrets (el build funciona con variables vacías o falsas) y no se conecta a Supabase.
- **Verificación QA:** validar la sintaxis del YAML; correr los mismos comandos en local con las variables vacías.
- **Notas:** depende de que T-15 no rompa el build sin env; si T-15 aún no está, usar valores falsos en el workflow. QA: PASS en la ronda 1 (18/12). Usa Node 24 LTS, `actions/checkout@v7` y `setup-node@v7`, y los valores falsos `ci-placeholder`. El build también funciona con las variables vacías. La prueba definitiva es la primera corrida en GitHub.

### T-04 — Dividir App.tsx en componentes y hooks (sin cambiar comportamiento)
- **Estado:** lista
- **Fase:** 0
- **Depende de:** T-02
- **Objetivo:** Que cada pantalla y sección viva en su archivo, para que las tareas siguientes sean chicas y no choquen entre sí.
- **Alcance:** `src/App.tsx`, `src/components/**`, `src/hooks/**`, `src/lib/**`, tests
- **Fuera de alcance:** cualquier cambio visual o de lógica.
- **Criterios de aceptación:**
  - [x] CA1 `App.tsx` queda en menos de 120 líneas y solo decide qué pantalla mostrar.
  - [x] CA2 Existen componentes separados para: Vincular, Esperando, Inicio/contadores, Canciones, Fechas, Galería, Lightbox.
  - [x] CA3 La lógica de sala y polling vive en un hook `useRoom` con su test.
  - [x] CA4 La pantalla inicial queda igual (misma estructura y textos) en 375px; tests, build y lint en verde.
- **Verificación QA:** `npm test`, build y lint; recorrer el DOM de la pantalla inicial y comparar textos y botones contra `main`.
- **Notas:** Refactor puro. Si aparece un bug, se anota aquí y NO se arregla en esta tarea.
  - QA: PASS en la ronda 1 (18/12).
    - `App.tsx` bajó de 548 a 18 líneas y hay 61 tests.
    - Los snapshots de caracterización también pasan contra el código original (4c1aa7e).
    - El DOM de la pantalla inicial es idéntico al de producción en 375 y 360px.
    - Peso: 118,45 kB gzip.
  - Bugs encontrados y NO arreglados (todos tienen tarea asignada):
    1. `updateData` usa datos viejos y sobrescribe todo el JSON, así que se pierden cambios (T-12).
    2. `joinRoom` ignora `linked` y guarda `room.data` sin normalizar (T-08).
    3. El polling nunca se detiene (T-12).
    4. Al crear la sala no se verifica si el código ya existe y se ignoran los errores (T-06).
    5. Si la sala no existe, el `localStorage` no se limpia (T-15).
    6. Las fechas se interpretan en UTC y `toLocaleString` no fija el idioma (T-13).
    7. Los IDs con `Date.now()` pueden repetirse (T-14).
    8. Se usa `alert()` (T-15).
    9. El mensaje de error de subida se sobrescribe (T-14).
    10. Si falla el borrado en Storage, la foto igual se quita de los datos (T-14).
    11. El botón de cerrar del lightbox también dispara el cierre del fondo, así que se cierra dos veces; es inofensivo (T-19).
    12. Los labels de las fechas no tienen `htmlFor` (T-16).
    13. Hay textos con voseo (T-17).
    14. `updateData` usa `roomCode!` (T-12).

## Fase 1 · Seguridad

### T-05 — Ocultar de Google y headers de seguridad
- **Estado:** lista
- **Fase:** 1
- **Depende de:** —
- **Objetivo:** Que la página no aparezca en buscadores y que el navegador aplique protecciones básicas.
- **Alcance:** `vercel.json`, `public/robots.txt`, `index.html`
- **Fuera de alcance:** meta de WhatsApp (va en T-21).
- **Criterios de aceptación:**
  - [x] CA1 `index.html` tiene `<meta name="robots" content="noindex, nofollow">` y `public/robots.txt` tiene `Disallow: /`.
  - [x] CA2 `vercel.json` envía `X-Robots-Tag: noindex`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin` y una `Permissions-Policy` que niega cámara, micrófono y geolocalización.
  - [x] CA3 La CSP permite solo `'self'` más el dominio Supabase del proyecto (https y wss) en `connect-src` e `img-src`, e incluye `frame-ancestors 'none'`.
  - [x] CA4 Con `vite preview`, la app carga sin errores de CSP en la consola.
- **Verificación QA:** validar el JSON de `vercel.json`; revisar la consola en `vite preview` (que no aparezca "Refused to…"); revisar `robots.txt` servido.
- **Notas:** La CSP de `vercel.json` solo se puede verificar del todo en un deploy de preview de Vercel: el usuario confirma con `curl -I` en ese deploy.
  - QA: PASS en la ronda 1 (18/12).
    - La CSP se probó con un servidor local que aplica los headers de `vercel.json`. La app cargó sin errores, y la CSP bloqueó un `fetch` externo, un script inline y un estilo inline.
    - La CSP no va en una etiqueta `meta`, porque rompería `npm run dev`.
    - También se agregó `X-Frame-Options: DENY`.
    - El test `src/test/securityHeaders.test.ts` tiene escrito el ID del proyecto de Supabase de producción. Hay que actualizarlo si cambia el proyecto.
  - Pendiente del usuario en el preview de Vercel:
    - Correr `curl -I` y confirmar que llegan los 6 headers.
    - Revisar que la consola no muestre "Refused to…".
    - Confirmar que las fotos cargan.
    - Si un preview usa otro proyecto de Supabase, la CSP lo va a bloquear.

### T-06 — Códigos de sala seguros y sin repetidos
- **Estado:** en QA
- **Fase:** 1
- **Depende de:** T-02
- **Objetivo:** Que no se pueda adivinar un código y que dos parejas nunca compartan uno.
- **Alcance:** `src/lib/code.ts`, la creación de sala en `storage`/`useRoom`, tests
- **Fuera de alcance:** RLS (T-07).
- **Criterios de aceptación:**
  - [ ] CA1 El código se genera con `crypto.getRandomValues`: 8 caracteres de un alfabeto sin ambiguos (sin 0/O, 1/I/L).
  - [ ] CA2 Si el insert falla por código duplicado, se reintenta hasta 3 veces; si falla por otra razón, se muestra un error y NO se pasa a "Esperando".
  - [ ] CA3 El input de unirse acepta el formato nuevo (mayúsculas automáticas, sin espacios) y sigue aceptando códigos viejos de 6 dígitos.
  - [ ] CA4 Tests de la generación (formato y alfabeto) y del reintento con Supabase mockeado.
- **Verificación QA:** `npm test`; en el proyecto de pruebas, crear una sala y unirse desde otra ventana en 375px.
- **Notas:**
  - Ronda 1 (FAIL): al pegar un código con espacios, el `maxLength` nativo lo cortaba, y el `.code-display` se partía en dos líneas a 360px. Las dos cosas se corrigieron.
  - Ronda 2: CA1 a CA4 pasan y no hay defectos de código. La prueba de punta a punta (crear sala y unirse) quedó **pendiente**, porque `.env.development.local` apunta a producción. Falta que el usuario corrija la URL para hacer esa prueba.

### T-07 — Sesión anónima + reglas RLS: la sala es solo de sus 2 miembros
- **Estado:** pendiente
- **Fase:** 1
- **Depende de:** T-01, T-04, T-06
- **Objetivo:** Que la base de datos (no la app) impida que un tercero lea, escriba o se una a una sala.
- **Alcance:** `supabase/migrations/**`, `src/lib/supabase*`, `useRoom`, tests
- **Fuera de alcance:** el bucket de fotos (T-09).
- **Criterios de aceptación:**
  - [ ] CA1 Cada dispositivo inicia una sesión anónima de Supabase Auth al abrir la app.
  - [ ] CA2 Existe una tabla `room_members (room_code, user_id, role)` y RLS activado en `rooms` y en `room_members`.
  - [ ] CA3 Una función `join_room(code)` agrega al usuario solo si la sala tiene menos de 2 miembros; un tercero recibe el error "Esta sala ya está completa".
  - [ ] CA4 Un usuario que no es miembro no puede hacer `select` ni `update` de una sala ajena (probado con el cliente de Supabase en el proyecto de pruebas).
  - [ ] CA5 Existe un flujo para recuperar la sala en un celular nuevo, decidido con el usuario antes de implementar (ej.: código de recuperación).
- **Verificación QA:** pruebas contra el proyecto de pruebas con 3 sesiones distintas; tests de la función SQL.
- **Notas:** Tarea grande (L). Antes de empezar, confirmar con el usuario el flujo de recuperación (CA5). Requiere activar "Anonymous sign-ins" en Supabase.

### T-08 — Unirse solo si la sala está libre y elegir rol al reingresar
- **Estado:** pendiente
- **Fase:** 1
- **Depende de:** T-07
- **Objetivo:** Cerrar el bug del tercero que se queda con la sala y el del rol que se invierte.
- **Alcance:** pantalla Vincular, `useRoom`, tests
- **Fuera de alcance:** —
- **Criterios de aceptación:**
  - [ ] CA1 Unirse a una sala con 2 miembros muestra un mensaje claro y no cambia nada.
  - [ ] CA2 Un miembro que vuelve a entrar desde otro celular conserva su rol (sus canciones siguen siendo "Mis canciones").
  - [ ] CA3 Tests de ambos casos.
- **Verificación QA:** proyecto de pruebas, 3 ventanas en 375px; recorrer los dos casos.
- **Notas:** —

### T-09 — Fotos privadas, límites del bucket y sin metadatos
- **Estado:** pendiente
- **Fase:** 1
- **Depende de:** T-07
- **Objetivo:** Que solo la pareja pueda ver sus fotos y que no se filtren datos (GPS, nombre de archivo, código de sala).
- **Alcance:** `supabase/migrations/**` (políticas de storage), `storage`, Galería, tests
- **Fuera de alcance:** compresión y miniaturas (T-23).
- **Criterios de aceptación:**
  - [ ] CA1 El bucket `photos` es privado y las imágenes se muestran con URLs firmadas (`createSignedUrl`) que se renuevan antes de vencer.
  - [ ] CA2 Las políticas de storage permiten leer, subir y borrar solo a los miembros de la sala.
  - [ ] CA3 El bucket limita a `image/jpeg`, `image/png` e `image/webp` y a un máximo de 5 MB, configurado en el servidor.
  - [ ] CA4 La ruta del archivo es `<room_id>/<uuid>.webp`: sin nombre original y sin el código de la sala.
  - [ ] CA5 Hay un plan para migrar las fotos existentes, documentado y probado en el proyecto de pruebas.
- **Verificación QA:** en el proyecto de pruebas, abrir la URL de una foto sin sesión debe dar error; subir un `.txt` renombrado a `.jpg` debe ser rechazado por el servidor.
- **Notas:** Coordinar con T-23 (el re-encode a WebP elimina el EXIF).

### T-10 — Protección de secretos y dependencias en GitHub
- **Estado:** pendiente
- **Fase:** 1
- **Depende de:** —
- **Objetivo:** Que GitHub frene commits con keys y avise de dependencias vulnerables.
- **Alcance:** `.github/dependabot.yml`, instrucciones para el usuario
- **Fuera de alcance:** —
- **Criterios de aceptación:**
  - [ ] CA1 `dependabot.yml` revisa npm y github-actions semanalmente, agrupando las actualizaciones menores.
  - [ ] CA2 (acción del usuario) *Secret scanning* y *Push protection* activados en Settings → Code security.
- **Verificación QA:** validar el YAML; el usuario confirma CA2 con una captura.
- **Notas:** —

### T-11 — Guardia de variables de entorno
- **Estado:** pendiente
- **Fase:** 1
- **Depende de:** T-02
- **Objetivo:** Que si faltan las variables de Supabase se vea un mensaje claro y no una página en blanco.
- **Alcance:** `src/lib/supabase*`, `src/main.tsx`, tests
- **Fuera de alcance:** —
- **Criterios de aceptación:**
  - [ ] CA1 Sin `VITE_SUPABASE_URL` o sin la key, la app muestra "Falta configurar la conexión" en lugar de quedar en blanco.
  - [ ] CA2 `npm run build` funciona sin variables (útil para el CI).
  - [ ] CA3 Test que cubre ese caso.
- **Verificación QA:** `npm test`; build sin variables; abrir el preview y ver el mensaje.
- **Notas:** —

## Fase 2 · Bugs de datos

### T-12 — Guardado sin pérdidas y en tiempo real
- **Estado:** pendiente
- **Fase:** 2
- **Depende de:** T-07
- **Objetivo:** Que nunca desaparezca algo que agregó alguno de los dos.
- **Alcance:** `supabase/migrations/**`, `useRoom`, `storage`, tests
- **Fuera de alcance:** cambios de UI.
- **Criterios de aceptación:**
  - [ ] CA1 Canciones, fechas y fotos pasan a tablas propias (o a operaciones atómicas en la base), y se dejan de sobrescribir con el JSON entero.
  - [ ] CA2 Los datos existentes se migran sin pérdida (migración probada en el proyecto de pruebas).
  - [ ] CA3 El polling cada 4 segundos se reemplaza por Supabase Realtime, con reconexión al volver a la pestaña.
  - [ ] CA4 Test de concurrencia: dos clientes agregan una canción cada uno al mismo tiempo y quedan las dos.
- **Verificación QA:** dos ventanas en 375px con el proyecto de pruebas: agregar elementos a la vez en ambas y verificar que aparecen en las dos en menos de 2 segundos.
- **Notas:** Tarea grande (L).

### T-13 — Fechas correctas
- **Estado:** pendiente
- **Fase:** 2
- **Depende de:** T-02
- **Objetivo:** Contadores exactos y citas ordenadas.
- **Alcance:** `src/lib/dates.ts`, sección Fechas, contadores, tests
- **Fuera de alcance:** —
- **Criterios de aceptación:**
  - [ ] CA1 Las fechas `YYYY-MM-DD` se interpretan como fecha local; el contador cambia a medianoche local (test con zona horaria UTC−5).
  - [ ] CA2 Las citas pasadas se separan en "Recuerdos" (o se ocultan después de 1 día) y las próximas quedan ordenadas.
  - [ ] CA3 Se puede borrar una fecha guardada (dejarla vacía) y aparece la confirmación "Guardado".
  - [ ] CA4 Las horas se muestran en español, sin segundos.
- **Verificación QA:** `npm test` con `TZ=America/Bogota`; recorrido en 375px.
- **Notas:** —

### T-14 — Acciones seguras: doble toque, borrar y subir
- **Estado:** pendiente
- **Fase:** 2
- **Depende de:** T-04
- **Objetivo:** Que tocar dos veces no duplique nada, que borrar no sea un accidente y que los errores de subida digan la verdad.
- **Alcance:** componentes con acciones, `storage`, tests
- **Fuera de alcance:** el diseño de los avisos (usa el componente de T-15).
- **Criterios de aceptación:**
  - [ ] CA1 Todos los botones que guardan se desactivan mientras se guarda (crear, unirse, guardar, agregar canción o fecha, borrar).
  - [ ] CA2 Los IDs nuevos usan `crypto.randomUUID()`.
  - [ ] CA3 Borrar una canción, fecha o foto muestra un aviso con "Deshacer" durante 5 segundos.
  - [ ] CA4 Si falla el borrado en Storage, la foto NO desaparece de la galería y se muestra un error.
  - [ ] CA5 Al subir varias fotos, cada archivo rechazado dice su motivo real ("no es una imagen", "pesa más de 5 MB").
  - [ ] CA6 Enter durante la composición de texto (IME) no envía.
- **Verificación QA:** tests; en 375px, doble toque rápido en "Agregar" no duplica; probar borrar y deshacer.
- **Notas:** —

### T-15 — Errores visibles y arranque sin conexión
- **Estado:** pendiente
- **Fase:** 2
- **Depende de:** T-04
- **Objetivo:** Que la usuaria vea qué pasó cuando algo falla y que nunca pierda la sala por falta de internet.
- **Alcance:** `src/components/Toast*`, `storage`, `useRoom`, tests
- **Fuera de alcance:** —
- **Criterios de aceptación:**
  - [ ] CA1 Las funciones de `storage` devuelven un resultado `{ ok, error }` en vez de solo hacer `console.error`.
  - [ ] CA2 Existe un componente de aviso (toast) accesible (`role="status"`), y se elimina `alert()`.
  - [ ] CA3 Al abrir la app sin internet aparece "Sin conexión · Reintentar"; la sala guardada NO se borra y NO se muestra la pantalla de vincular.
  - [ ] CA4 "Sala no encontrada" se distingue de "error de red".
- **Verificación QA:** tests; en el navegador, simular offline (mock o javascript_tool) y verificar CA3.
- **Notas:** —

## Fase 3 · Celular UX/UI

### T-16 — Formularios e inputs para celular
- **Estado:** pendiente
- **Fase:** 3
- **Depende de:** T-04
- **Objetivo:** Escribir en el celular sin zoom, sin textos cortados y con el botón "Ir" del teclado funcionando.
- **Alcance:** `src/**/*.css`, componentes con inputs
- **Fuera de alcance:** —
- **Criterios de aceptación:**
  - [ ] CA1 Todos los inputs tienen letra de al menos 16px calculada en 375px.
  - [ ] CA2 El placeholder del código se ve completo en 360px.
  - [ ] CA3 Los formularios usan `<form onSubmit>` con `enterKeyHint`; el código tiene `inputMode`, `pattern` y `autoComplete` adecuados.
  - [ ] CA4 Un link largo pegado como canción no genera scroll horizontal (`scrollWidth <= innerWidth`).
  - [ ] CA5 Todos los elementos tocables miden al menos 44×44px.
  - [ ] CA6 Los estilos `:hover` están dentro de `@media (hover: hover)`.
- **Verificación QA:** medir con `getComputedStyle` y `getBoundingClientRect` en 375 y 360px.
- **Notas:** —

### T-17 — Textos unificados en "tú" y contraste legible
- **Estado:** pendiente
- **Fase:** 3
- **Depende de:** T-04
- **Objetivo:** Un mismo tono en toda la app y texto legible al sol.
- **Alcance:** textos de los componentes, variables de color en CSS
- **Fuera de alcance:** cambios de layout.
- **Criterios de aceptación:**
  - [ ] CA1 No queda ninguna forma de voseo ("Subí", "Revisá", "vos"…) y la pareja se nombra en primera persona plural ("Nos conocimos").
  - [ ] CA2 Todo el texto tiene contraste AA (≥ 4.5:1 en texto chico).
- **Verificación QA:** buscar con `rg` patrones de voseo; calcular el contraste de los colores usados.
- **Notas:** —

### T-18 — Navegación inferior, safe areas y movimiento reducido
- **Estado:** pendiente
- **Fase:** 3
- **Depende de:** T-04
- **Objetivo:** Que se sienta como una app del celular.
- **Alcance:** layout principal, CSS global, `index.html` (viewport)
- **Fuera de alcance:** —
- **Criterios de aceptación:**
  - [ ] CA1 Barra inferior fija con 4 secciones (Inicio, Fotos, Música, Fechas) que respeta `env(safe-area-inset-bottom)`.
  - [ ] CA2 El viewport tiene `viewport-fit=cover` y las alturas usan `dvh` o `svh` en lugar de `vh`.
  - [ ] CA3 Con `prefers-reduced-motion: reduce` se desactivan las animaciones.
  - [ ] CA4 El fondo se fija sin `background-attachment: fixed`.
  - [ ] CA5 No hay scroll horizontal en 360px en ninguna sección.
- **Verificación QA:** recorrer las 4 secciones en 375 y 360px; emular reduced-motion.
- **Notas:** —

### T-19 — Galería tipo app
- **Estado:** pendiente
- **Fase:** 3
- **Depende de:** T-04, T-14
- **Objetivo:** Ver las fotos como en la galería del celular.
- **Alcance:** Galería, Lightbox, CSS
- **Fuera de alcance:** miniaturas (T-23).
- **Criterios de aceptación:**
  - [ ] CA1 Lightbox accesible: `aria-label`, foco inicial, foco atrapado y foco devuelto al cerrar.
  - [ ] CA2 Deslizar a izquierda o derecha cambia de foto y deslizar hacia abajo cierra.
  - [ ] CA3 El botón "atrás" del celular cierra la foto, no la app (`history.pushState`).
  - [ ] CA4 La foto y sus botones entran en pantalla en 360×640 (usa `dvh`).
- **Verificación QA:** recorrido en 375 y 360px; simular el `popstate`.
- **Notas:** —

### T-20 — Compartir código, cancelar espera y salir de la sala
- **Estado:** pendiente
- **Fase:** 3
- **Depende de:** T-04
- **Objetivo:** Que no haya pantallas sin salida.
- **Alcance:** pantallas Esperando e Inicio
- **Fuera de alcance:** —
- **Criterios de aceptación:**
  - [ ] CA1 Botón "Compartir código" con `navigator.share`; si no existe, copia al portapapeles con aviso.
  - [ ] CA2 Botón "Cancelar" en la pantalla de espera.
  - [ ] CA3 Opción "Salir de la sala" con confirmación.
- **Verificación QA:** recorrido en 375px.
- **Notas:** —

### T-21 — PWA, ícono propio y vista previa para WhatsApp
- **Estado:** pendiente
- **Fase:** 3
- **Depende de:** T-18
- **Objetivo:** Instalarla en la pantalla de inicio con su ícono y que el link se vea lindo al compartirlo.
- **Alcance:** `index.html`, `public/` (íconos, `manifest.webmanifest`, `og-image`), borrar `public/icons.svg`
- **Fuera de alcance:** notificaciones push.
- **Criterios de aceptación:**
  - [ ] CA1 Favicon propio (no el de Vite), `apple-touch-icon` de 180px e íconos de 192 y 512px (con versión *maskable*).
  - [ ] CA2 `manifest.webmanifest` válido con `display: standalone`, `theme_color` y `background_color`.
  - [ ] CA3 Meta `description`, `theme-color` y `color-scheme`, y Open Graph (`og:title`, `og:description`, `og:image` de 1200×630).
  - [ ] CA4 El título final se decide con el usuario (con o sin nombres).
- **Verificación QA:** validar el manifest; revisar los meta en el HTML servido; Lighthouse PWA si está disponible.
- **Notas:** —

### T-22 — Página 404 personalizada
- **Estado:** pendiente
- **Fase:** 3
- **Depende de:** T-21
- **Objetivo:** Que un link roto muestre algo lindo con un botón para volver.
- **Alcance:** `public/404.html` o `vercel.json`
- **Fuera de alcance:** —
- **Criterios de aceptación:**
  - [ ] CA1 Una ruta inexistente muestra una página con el estilo de la app y un botón "Volver al inicio".
  - [ ] CA2 Pesa menos de 10 kB y no carga React.
- **Verificación QA:** `vite preview` en `/algo-que-no-existe` (en Vercel lo confirma el usuario).
- **Notas:** Prioridad baja.

## Fase 4 · Rendimiento

### T-23 — Fotos livianas: compresión, miniaturas y sin EXIF
- **Estado:** pendiente
- **Fase:** 4
- **Depende de:** T-09
- **Objetivo:** Que la galería cargue rápido con datos móviles.
- **Alcance:** `src/lib/image.ts`, subida en `storage`, Galería, tests
- **Fuera de alcance:** —
- **Criterios de aceptación:**
  - [ ] CA1 Al subir, la imagen se redimensiona a un máximo de 1600px en WebP (calidad ~0.8) y se genera una miniatura de 400px.
  - [ ] CA2 El archivo subido no conserva EXIF (sin GPS).
  - [ ] CA3 Las fotos HEIC de iPhone se convierten o se rechazan con un mensaje claro.
  - [ ] CA4 La galería usa miniaturas con `width`/`height`, `loading="lazy"` y `decoding="async"`, y el lightbox usa la versión grande.
  - [ ] CA5 `cacheControl` de 1 año, ya que las rutas son únicas.
- **Verificación QA:** subir una foto de 4 MB en el proyecto de pruebas y verificar que se guarda en menos de 500 kB y la miniatura en menos de 60 kB; tests de `image.ts`.
- **Notas:** —

### T-24 — Presupuesto de bundle
- **Estado:** pendiente
- **Fase:** 4
- **Depende de:** T-03
- **Objetivo:** Que nadie suba el peso inicial sin darse cuenta.
- **Alcance:** `vite.config.ts`, `.github/workflows/ci.yml`
- **Fuera de alcance:** —
- **Criterios de aceptación:**
  - [ ] CA1 El CI falla si el JS inicial supera 130 kB gzip.
  - [ ] CA2 `manualChunks` separa `vendor-react` y `vendor-supabase` para mejorar la caché.
- **Verificación QA:** build y lectura de los tamaños en la salida.
- **Notas:** —

## Fase 5 · Navidad

### T-25 — Nieve con three.js (liviana y apagable)
- **Estado:** pendiente
- **Fase:** 5
- **Depende de:** T-18, T-24
- **Objetivo:** Que nieve en la página durante diciembre sin hacerla lenta.
- **Alcance:** `src/features/xmas/**`, `package.json` (three), layout principal
- **Fuera de alcance:** la escena de la foto (T-26).
- **Criterios de aceptación:**
  - [ ] CA1 three.js se carga en un chunk aparte con `import()` dinámico; el JS inicial sigue ≤ 130 kB gzip.
  - [ ] CA2 Solo se activa del 1 de diciembre al 6 de enero, después de que la app terminó de cargar, y nunca en la pantalla de vincular.
  - [ ] CA3 Botón ❄️ para apagar y prender, con la preferencia guardada.
  - [ ] CA4 Se desactiva con `prefers-reduced-motion` o `saveData`; se pausa con la pestaña oculta; DPR máximo 1.5; menos de 400 partículas; libera recursos al desmontar.
  - [ ] CA5 La nieve no bloquea toques (`pointer-events: none`) y no tapa la barra inferior.
  - [ ] CA6 Sin errores en consola y sin scroll horizontal en 360px.
- **Verificación QA:** build (tamaños de los chunks); 375 y 360px; verificar el toggle; emular reduced-motion; medir con `performance` que el hilo principal no se bloquea.
- **Notas:** Alternativa liviana si no se hace T-26: Canvas 2D (~2 kB).

### T-26 — Escena navideña con tu foto
- **Estado:** bloqueada
- **Fase:** 5
- **Depende de:** T-25
- **Objetivo:** Una escena 3D navideña (bola de nieve, adorno o polaroid) con la foto que elijas, sobre la nieve.
- **Alcance:** `src/features/xmas/**`, `public/xmas/**`
- **Fuera de alcance:** modelos 3D de personajes con derechos de autor.
- **Criterios de aceptación:**
  - [ ] CA1 La foto se usa como textura dentro de una escena original (no un modelo de Snoopy).
  - [ ] CA2 Se comparte el chunk de three.js con T-25 y los recursos extra pesan menos de 500 kB.
  - [ ] CA3 Se puede cerrar u ocultar, y en 360px no tapa contenido importante.
- **Verificación QA:** como T-25 más la medición del peso de los recursos.
- **Notas:** BLOQUEADA hasta que el usuario elija el camino. La imagen de referencia ya llegó (18/12): ilustración de Snoopy con gorro de Santa, bufanda roja, árbol con estrella, regalos y fondo beige con nieve en puntos. Snoopy tiene derechos de autor, así que no se modela en 3D. Las opciones son: (A) un perrito navideño ORIGINAL en 3D con el mismo ambiente (gorro, bufanda, árbol, regalos y paleta beige/rojo/verde), con un diseño propio que no imite a Snoopy; o (B) la imagen tal cual dentro de una polaroid o adorno 3D, bajo responsabilidad del usuario y solo porque el sitio es privado y `noindex`.
