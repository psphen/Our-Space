# Plan de mejoras — Nuestro Espacio

> Auditoría y plan del 18/12/2026. Las tareas concretas están en [tasks.md](tasks.md).
> Cada tarea se implementa con la skill `our-space-task` y la aprueba el agente `qa-tester`.

## 1. Cómo se trabaja este plan

- **Una tarea a la vez, una rama por tarea** (`task/T-XX-…`). Así ningún cambio pisa a otro y la página nunca recibe un "paquetazo" de cambios juntos.
- **Orden por fases**: primero los cimientos (tests y entorno de pruebas), luego la seguridad, después los bugs, el celular, el rendimiento, la Navidad y por último las funciones nuevas. Agregar funciones sobre una base con bugs solo multiplica los bugs.
- **Ciclo de cada tarea**: implementar → QA independiente en celular (375×812 y 360×640) → si falla, se corrige y se vuelve a probar (máximo 3 rondas; después se frena y se te pregunta).
- **Presupuesto de peso**: el JavaScript inicial no puede pasar de **130 kB gzip** (hoy pesa 118 kB). Todo lo pesado (three.js, escena navideña) se carga aparte y solo cuando hace falta.
- **Nunca se prueba escribiendo en la base de datos real**: por eso la tarea T-01 crea un proyecto de Supabase de pruebas (te queda un lugar gratis).

## 2. Resultado de la auditoría (resumen)

| Chequeo | Resultado |
|---|---|
| Build (`npm run build`) | ✅ sin errores |
| Tipos (TypeScript, modo estricto) | ✅ 0 errores |
| Lint (oxlint) | ✅ 0 avisos (pero tiene muy pocas reglas) |
| Tests automáticos | ❌ no existen |
| Peso JS inicial | 412 kB (118 kB gzip), un solo archivo |
| Vista celular 375px (pantalla inicial) | ✅ sin desbordes · ❌ el texto "Ingresa el código" se corta |

**Bugs más graves**
1. Cualquiera con el código de 6 dígitos puede entrar a la sala y quedarse con el lugar de tu pareja.
2. Si los dos guardan algo casi al mismo tiempo, se pierden cambios (canciones, fechas o fotos que desaparecen).
3. Si al abrir la app falla internet, te manda a la pantalla de vincular y puedes perder la sala en ese celular.
4. Si la creación de la sala falla, la app sigue como si nada, e incluso podría cargar la sala de otra pareja con el mismo código.
5. Si el creador de la sala se vuelve a vincular desde otro celular, queda con el rol cambiado: sus canciones aparecen como "las de tu pareja".
6. Las fotos de iPhone (HEIC) no se ven en Android, y se suben originales de hasta 10 MB.
7. El contador de días cambia un día antes por la zona horaria, y las citas pasadas nunca desaparecen.

**Celular / UX**
- En iPhone, los campos de texto hacen zoom al tocarlos (letra de menos de 16px).
- Hay botones demasiado chicos para el dedo (la ✕, "quitar", "Eliminar").
- Se puede borrar sin confirmación y no hay forma de deshacer.
- Los textos mezclan "tú" y "vos" ("Ingresa" y "Subí"). Se unifica todo a **tú**.
- Hay textos grises con poco contraste, que cuestan leer al sol.
- Faltan modo app (PWA), un ícono propio y una vista previa al compartir el link por WhatsApp.

## 3. Los 6 puntos de seguridad/SEO que pediste: ¿hacen falta?

| Punto | ¿Hace falta? | Por qué |
|---|---|---|
| Forzar HTTPS | ✅ **Ya está hecho** | Vercel ya redirige HTTP→HTTPS y manda HSTS con *preload* (lo verifiqué). No hay nada que agregar. |
| Meta títulos y descripciones | ✅ **Sí, pero no para Google** | Sirven para que el link se vea lindo cuando lo compartes por WhatsApp (título, descripción e imagen). Para buscadores no aplica, porque la vamos a **ocultar de Google**. |
| Datos estructurados (JSON-LD) | ❌ **No** | Solo sirven para que Google entienda la página en sus resultados. Una página privada no debe aparecer en Google, así que sería trabajo sin beneficio. |
| Favicon propio | ✅ **Sí** | Hoy usas el logo por defecto de Vite. Va junto con el ícono para "Agregar a pantalla de inicio" en el celular. |
| Velocidad de carga | ✅ **Sí, es lo más importante** | El problema real son las fotos: hoy se descargan originales de hasta 10 MB. Comprimirlas al subirlas mejora mucho más que cualquier otra cosa. |
| Página 404 personalizada | 🟡 **Opcional, prioridad baja** | La app tiene una sola pantalla, así que casi nadie va a ver un 404. Es barata de hacer, así que va al final de su fase. |

### Más ideas de seguridad (ordenadas por importancia)
1. **Reglas de acceso en Supabase (RLS) + sesión anónima**: hoy la key pública permite leer y escribir cualquier sala si conoces el código. Lo correcto es que cada sala solo la puedan usar sus 2 miembros.
2. **Unirse a una sala solo si está libre**, y que esa regla la haga cumplir la base de datos, no la app.
3. **Códigos imposibles de adivinar** (generados con `crypto`) y que no se repitan.
4. **Bucket de fotos privado** con links temporales firmados. Hoy cualquiera con la URL ve la foto, y la URL incluye el código de la sala.
5. **Borrar la ubicación GPS (EXIF) de las fotos** al subirlas y no guardar el nombre original del archivo.
6. **Límites del bucket en Supabase**: solo imágenes y tamaño máximo, validados en el servidor y no solo en la app.
7. **Ocultar de Google**: `noindex` + `robots.txt`.
8. **Headers de seguridad en `vercel.json`**: CSP, `frame-ancestors` (que nadie meta tu página dentro de otra), `Referrer-Policy`, `Permissions-Policy` y `X-Content-Type-Options`.
9. **GitHub**: activar *secret scanning* + *push protection* (frena commits con keys, como pasó con el `.env`) y Dependabot para actualizar dependencias.
10. **Nombres reales en el título**: hoy "Camila y Stephen" aparece en la pestaña y en las vistas previas. Tú decides si lo dejas.

## 4. Navidad: three.js, nieve y Snoopy

- **Nieve**: se hace con three.js como pediste, pero **cargada aparte** (no suma peso a la carga inicial), solo en diciembre, con un botón ❄️ para apagarla, y desactivada si el celular pide "reducir movimiento" o "ahorro de datos". Así no gasta batería ni hace lenta la página.
  - Alternativa más liviana: nieve con Canvas 2D (~2 kB en vez de ~150 kB). Conviene si al final no hacemos la escena 3D.
- **Snoopy**: Snoopy es un personaje con derechos de autor (Peanuts), así que no conviene modelarlo ni bajar un modelo 3D de internet. Hay dos caminos que sí funcionan:
  - **Tu foto** como textura dentro de la escena 3D: por ejemplo, una bola de nieve, un adorno del árbol o una polaroid que cae con la nieve.
  - **Un perrito navideño original** con diseño propio.
  - ⚠️ **Falta la foto**: no me llegó en la conversación. Esta tarea queda bloqueada hasta tenerla.

## 5. Ideas nuevas para la pareja (fase 6, a elegir)

| Idea | Qué es | Esfuerzo |
|---|---|---|
| 💌 Cartas "Ábrela cuando…" | Cartas que se desbloquean en una fecha o momento ("cuando me extrañes") | M |
| ❓ Pregunta del día | Una pregunta diaria; ves la respuesta del otro recién después de contestar | M |
| 🫶 Botón "Te extraño" | Un toque, y al otro le llega una notificación (necesita PWA y push) | M |
| 📝 Lista de deseos | Cosas para hacer juntos, que se van tachando con foto | S |
| 📅 "Un día como hoy" | Muestra fotos y fechas del mismo día en años anteriores | S |
| 🗺️ Mapa de lugares | Los lugares donde estuvieron, con fotos | L |
| 💬 Reacciones en fotos | Corazones y comentarios en cada foto, y álbumes | M |
| 🎵 Canción de la semana | Una canción destacada, con un link que abre Spotify o YouTube | S |
| ⏳ Cuenta regresiva grande | Hasta el próximo aniversario o encuentro, en la pantalla principal | S |

## 6. Ideas de diseño UX/UI (para celular)

- **Barra de navegación inferior** (Inicio · Fotos · Música · Fechas) en lugar de una sola pantalla larga.
- **Respetar el notch y la barra de gestos** (safe areas) y usar alturas que no salten con la barra del navegador.
- **Hojas inferiores** (bottom sheets) para agregar cosas, en lugar de formularios sueltos.
- **Galería tipo app**: deslizar entre fotos, deslizar hacia abajo para cerrar, zoom con dos dedos y el botón "atrás" del celular que cierre la foto.
- **Avisos con "Deshacer"** en lugar de `alert()` y de borrados sin aviso.
- **Esqueletos de carga** en lugar de pantallas vacías.
- **Modo oscuro** (para usarla de noche) y animaciones que respeten "reducir movimiento".
- **Compartir el código** directo por WhatsApp con el botón nativo del celular.
