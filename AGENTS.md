<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Contexto del proyecto (memoria del agente)

_Actualizado: 2026-12-02_

## Resumen

**GROU Asesores** es el sitio corporativo B2B de una consultora de gestión de riesgos, ciberseguridad y cumplimiento ISO 31000, en español, con un blog y la home gestionados desde un Sanity Studio embebido (la home es el singleton `homePage`, con fallback a los textos por defecto). El proyecto fue scaffolded con v0.app (`generator: 'v0.app'` en los metadatos).

- Rama actual: `main`, sincronizada con `origin/main`. El feature de páginas legales entró en 5 commits (`af85152` modelo de contenido, `3a149e0` datos del sitio y footer, `741580f` páginas legales, `4b646c5` home y rebrand, `31ee393` newsletter sin checkbox); antes, `d4a9489` (Reveal sin JS), `bb27454` (modelo editable de Sanity), `56b0aa4` (home/UI/consentimiento) y `898f319` (docs y plan legal).
- Páginas legales implementadas en `/legal/[slug]` (Aviso legal y Privacidad) con `legalPage` + `siteSettings`, footer Legal de 2 links y links de privacidad en los formularios. La página de cookies se retiró por decisión del cliente (el sitio público no usa cookies propias); la mención del iframe de Zoho quedó en Privacidad. **Pendientes del cliente:** dominio real y revisión de las reglas de uso del logo. Los datos del responsable y los dos textos legales ya están cargados; el freno `reviewed` se retiró, así que las páginas se publican e indexan. Detalle en `odd/tasks/legal-pages.md`.
- `AGENTS.md` lo reescribe parcialmente `next dev` (bloque superior); no eliminar ese bloque.

## Stack principal

- **Next.js 16.4.6** (App Router) + **React 19.3.1** + **TypeScript 5.7.3** (`strict` y el build valida tipos).
- **ESLint 9** (flat config) + **Vitest 3** (131 tests) + GitHub Actions (`.github/workflows/ci.yml`, con `actions/checkout@v7` y `actions/setup-node@v7`, que corren sobre el runtime node24).
- **GGA 2.10** (Gentleman Guardian Angel) + **OpenCode CLI** (`opencode`): hook de `pre-commit` que revisa los TS/JS en staging contra `AGENTS.md` con el agente de solo lectura `gga-reviewer`.
- **Sanity 6.20.0** + **next-sanity 13.3.4**: CMS headless, Studio montado en `/studio`, plugin Vision y estructura de contenido personalizada.
- **Tailwind CSS v4** vía `@tailwindcss/postcss` (sin `tailwind.config`), con `tw-animate-css` y `shadcn/tailwind.css`.
- **shadcn** estilo `base-nova`, RSC, color base `neutral`, iconos **lucide-react**, primitivas **@base-ui/react**, `class-variance-authority`, `clsx`, `tailwind-merge`.
- **@vercel/analytics** (solo en producción).

### Gestor de paquetes y build en Windows

Se usa **npm** (`package-lock.json`); se eliminó `pnpm-workspace.yaml` y `styled-components`.

Los scripts `dev`/`build`/`start` pasan por `scripts/next.mjs`, que normaliza el *casing* real de la ruta con `fs.realpathSync.native` antes de arrancar Next. Si se ejecuta Next con un casing distinto al del disco (p. ej. `desktop\proyectos` vs `Desktop\Proyectos`), Next resuelve React dos veces y el build falla con `TypeError: Cannot read properties of null (reading 'useContext')` al prerenderizar `/_global-error`. **No usar `npx next build` directamente en Windows.** En Linux/macOS el wrapper es un no-op.

## Organización de carpetas

```text
app/
  layout.tsx                  Layout raíz: metadata/viewport, <SanityLive />, Analytics, globals.css
  page.tsx                    Home (Server Component): sanityFetch de posts + singleton homePage y props al cliente
  blog/page.tsx               Índice del blog: listado completo con buscador y filtros
  blog/[slug]/page.tsx        Detalle del artículo, generateMetadata y notFound()
  api/contact/route.ts        POST del formulario (validación + rate limit + webhook)
  studio/[[...tool]]/page.tsx Sanity Studio embebido (force-static)
  sitemap.ts / robots.ts      SEO
  not-found.tsx               404 propio
  global-error.tsx            500 propio
  globals.css                 Diseño casi completo (~20 KB, 38 líneas con reglas comprimidas)

components/
  home-page.tsx               Client Component con toda la landing (~13,5 KB)
  multiline-text.tsx          Respeta los saltos de línea de los títulos editables
  site-header.tsx             Cabecera compartida (Client: menú móvil con aria-expanded)
  site-footer.tsx             Pie compartido (Server Component)
  contour-field.tsx           Textura "Relieve" (Server Component, SVG determinista)
  contact-form.tsx            Formulario con estados de envío/error/éxito
  blog-card.tsx               Tarjeta de artículo, compartida por la home y /blog
  blog-list.tsx               Listado del blog con buscador y filtros (cliente)
  about-section.tsx           Sección "Nosotros": carrusel de cartas con fundido cruzado + panel de contenido
  post-body.tsx               PortableText (Server Component): imágenes, video (YouTube/Vimeo/Drive/directo), enlaces
  ui/button.tsx               Botón shadcn/base-ui con cva (sin usar)

lib/
  blog.ts                     Tipos SanityPost/BlogPost, mapPosts(), fecha es-ES, lectura, acentos
  home-content.ts             Tipos del contenido de la home, resolveHomeContent() y fallback campo por campo
  content-defaults.ts         Textos actuales de la home: defaults del sitio y del seed
  legal-routes.ts             Slugs, labels y links legales (seguro para componentes cliente)
  legal.ts                    Resolución de legalPage, tokens de datos y fecha es-AR
  legal-content.ts            Borradores v1 de Aviso legal y Privacidad
  site-settings.ts            Tipos, defaults y resolución de los datos del sitio
  site-settings-server.ts     getSiteSettings() cacheado; solo servidor
  contact.ts                  Validación del formulario (pura, testeable)
  rate-limit.ts               Rate limit en memoria (5/min por IP)
  site.ts                     URL canónica y metadatos base
  utils.ts                    cn()
  *.test.ts                   Tests de blog, contacto y rate limit

sanity/
  env.ts                      apiVersion 2026-10-20 y validación de variables de entorno
  structure.ts                Orden del Studio: Home (singleton), Artículos, Categorías, Autores
  lib/client.ts               createClient (useCdn: true)
  lib/image.ts                urlFor()
  lib/live.ts                 defineLive -> sanityFetch + SanityLive
  lib/queries.ts              POSTS_QUERY, CATEGORIES_QUERY, POST_QUERY, SITEMAP_QUERY, HOME_QUERY (defineQuery/GROQ)
  schemaTypes/                post, author, category, blockContent, homePage, objects/, index

public/                       Iconos de la G (32, 48, 96 y 192), apple-touch de 180 y placeholders
sanity.config.ts              Config del Studio (basePath /studio, schema, Vision)
sanity.cli.ts                 Config del CLI de Sanity
next.config.mjs               cabeceras de seguridad + cdn.sanity.io (sin ignoreBuildErrors)
tsconfig.json                 Alias @/* -> ./*, moduleResolution bundler
components.json               Config de shadcn
eslint.config.mjs             Flat config (core-web-vitals + typescript)
vitest.config.ts              Tests (alias @ + env de Sanity de prueba)
scripts/next.mjs              Wrapper de Next que normaliza el casing del cwd en Windows
scripts/seed-home.ts          Seed idempotente del singleton homePage (sube/reusa los assets de Nosotros)
scripts/seed-legal.ts         Seed de siteSettings y de las legalPage; no pisa contenido existente
scripts/seed-sectors.ts       Seed del sector Inmobiliaria de ejemplo; no pisa contenido existente
scripts/remove-cookies-page.ts  Elimina la legalPage de cookies (sitio y Studio; idempotente)
.github/workflows/ci.yml      Lint + typecheck + tests + build
.env.example                  Variables de entorno documentadas
.env.local                    NEXT_PUBLIC_SANITY_PROJECT_ID, NEXT_PUBLIC_SANITY_DATASET, SANITY_API_READ_TOKEN (no versionado)
.gga                          Configuración de revisión de código con IA
opencode.jsonc                Agente `gga-reviewer` de solo lectura para el hook de GGA
```

## Flujo de datos

- Las páginas usan `sanityFetch` de `defineLive` (home, detalle y `generateMetadata`); el sitemap usa `client.fetch`.
- La home hace `sanityFetch` de `HOME_QUERY` (documento `_id: 'homePage'`) y pasa el resultado por `resolveHomeContent` (`lib/home-content.ts`): si el documento o un campo falta o queda vacío, usa `lib/content-defaults.ts`. `<SanityLive />` refresca la página al publicar, sin recompilar.
- `lib/blog.ts` normaliza la respuesta de Sanity (`SanityPost`) al modelo de UI (`BlogPost`): slug, fecha formateada, tiempo de lectura, color de acento por categoría y URLs de imagen.
- `useCdn: true` en el cliente de Sanity.
- `defineLive` solo recibe `serverToken` (`SANITY_API_READ_TOKEN`); no se expone ningún token al navegador.
- El blog no usa `generateStaticParams`; el detalle se renderiza dinámicamente.
- **Orden de la home**: hero → «Programa de seguros» () → «Riesgos y Seguros» () → «Nosotros» () → blog → newsletter → contacto. Riesgos va inmediatamente después de las etapas porque ambos forman «Servicios», y por eso  no tiene entrada propia en el navbar: el link «Servicios» apunta a  y el acordeón sigue debajo.
- La home muestra solo los 4 últimos artículos; el listado completo con búsqueda y filtros vive en `/blog` (`components/blog-list.tsx`, compartido con `blog-card.tsx`).
- En `/blog` el artículo más reciente va como destacado (`components/blog-hero.tsx`) y el resto en una grilla de 3 columnas con una tarjeta ancha (`post-card-wide`) cada 5. El destacado se oculta mientras hay un filtro o búsqueda activos.
- Cada post expone dos URLs de imagen desde `mapPosts`: `imageUrl` (800×500, tarjetas) y `heroImageUrl` (1600×900, destacado). El recorte usa el hotspot del Studio, así que el mismo punto de interés vale para las dos proporciones.
- `siteSettings` (singleton `_id: siteSettings`) es la única fuente de razón social, CUIT, domicilio, contacto, jurisdicción y matrícula/logo SSN. La home deriva de ahí los datos de contacto (`homePage.contact.details` se retiró) y las páginas legales resuelven tokens `{{legalName}}`, `{{taxId}}`, `{{ssn}}`, etc. Un campo vacío se renderiza como `[PENDIENTE: …]`, nunca como un valor inventado.
- `legalPage` se lee por slug en `/legal/[slug]`; si el documento no existe o un campo está vacío, usa los borradores de `lib/legal-content.ts`. El cliente retiró el freno de revisión: no hay banner de borrador ni `noindex`, y el sitemap lista las dos páginas en cuanto existen. Los datos faltantes se siguen marcando `[PENDIENTE: …]` en el texto, que es la única señal visible.
- El formulario hace `POST /api/contact`. Entrega en cascada: **SMTP de Zoho Mail** (`SMTP_USER`, `SMTP_PASS`, `CONTACT_TO`, `CONTACT_FROM`; el mail lo arma `lib/contact-email.ts`), después `CONTACT_WEBHOOK_URL`, y si no hay ninguno de los dos, en dev se registra en consola y en producción responde `503`.

## Modelo de contenido (Sanity)

- **homePage**: singleton (`_id: homePage`) registrado con `defineSingleton` en `sanity.config.ts` y `S.listItem().singleton('homePage')` como primera entrada del Studio. Grupos por sección: nav, hero, stages, about, risks, blog, newsletter, contact, footer. Las tarjetas del hero, las etapas y los slides son siempre 3 (validación `min/max`); los títulos multilínea son `text` y `components/multiline-text.tsx` respeta los saltos; los íconos de las etapas son un select cerrado (`diagnostico|diseno|seguimiento`). Los datos de contacto (domicilio, email y teléfono) ya no se editan en la home: salen de `siteSettings`. El copy del formulario de contacto vive en `contact.form` (etiquetas, textos de ejemplo, botón, nota y texto del enlace a privacidad); los mensajes de validación y de estado siguen en código. La newsletter no usa checkbox: muestra la leyenda «Al suscribirte, aceptás nuestra política de privacidad.» con link a `/legal/privacidad`, y la aceptación se entiende por el envío del formulario; `validateNewsletterInput` ya no valida consentimiento. La nota del formulario de contacto enlaza la misma página. El Studio edita el draft y la página lee el publicado (con fallback a `lib/content-defaults.ts`); después de un cambio de schema hay que recargar `/studio` para que un documento abierto tome los campos nuevos. La perspectiva **Published** es de solo lectura: para editar hay que estar en **Drafts**, si no el Studio intenta parchear el documento publicado y falla con “Attempted to patch a read-only document”. Ese error también aparece al usar **Remove field** sobre un campo huérfano en Published: hay que quitarlo en Drafts y publicar, o correr `scripts/patch-home-legal.ts` (que parchea el publicado por API). No mezclar: publicar el draft antes de correr el script, o descartar el draft. Los ítems de navegación llevan `variant` (`link`/`button`); el CTA «Suscribirse» se renderiza como `.button.button-dark.button-navy` con el navy `#0d3858`, igual que el submit de la newsletter. Ese campo de `linkItem` solo se usa en `nav.items`. Las redes se editan en `nav.socials` (`socialItem`: red cerrada + URL) y se muestran en el navbar como siluetas monocromas, en el footer con el color claro del pie, junto al mail fijo, y en los datos de la sección de contacto (`.contact-socials`, la misma lista en blanco sobre el fondo oscuro); una lista vacía las oculta y el campo ausente cae a los 4 defaults. A ≤900px el menú colapsa y las redes quedan visibles en la barra. El footer tiene Explora con los 6 links del navbar en 2 columnas de 3 (grupo editable que ocupa 2 del grid de 3) + Legal estructural con Aviso legal y Privacidad; un grupo con más de 3 links se abre en 2 columnas. La sección Empresa se eliminó; `footer.socials` se retiró (las redes salen de `nav.socials`) y el footer bottom no usa Reveal para no quedar oculto al final del scroll. Los objetos reutilizables viven en `sanity/schemaTypes/objects/` (`heroCard`, `stage`, `aboutSlide`, `riskTerm`, `riskSection`/`riskGroup`, `linkItem`, `socialItem`). La foto del retrato es `public/nosotros-1-pablo-arroyo-logo-oscuro.jpg`: la foto original con el logo de GROU en la esquina superior izquierda y «ASESORES» en azul oscuro, compuesto con `sharp` sobre `public/grou-logo.webp` escalado a 145px de ancho y ubicado en (21, 21) — el mismo margen que tenía la versión con el logo blanco arriba a la derecha. `scripts/patch-about-slide-image.ts` sube ese archivo y repunta el slide.
- **siteSettings**: singleton (`_id: siteSettings`) con razón social, CUIT, domicilio legal y de atención al público, teléfono, email, email de privacidad, web, jurisdicción, condición y matrícula SSN, registro, `ssnUrl`, `ssnLogo` (imagen con alt) y `ssnShowInFooter`. El logo del footer solo aparece si el cliente activa ese flag (reglas de uso); la línea con la matrícula se muestra siempre que esté cargada. Los campos requeridos los completa el cliente: no se siembran datos inventados.
- **blogPage**: singleton (`_id: blogPage`) con el título en dos líneas (la segunda en cursiva), la bajada, el texto del buscador, los dos mensajes de lista vacía y el SEO de `/blog`. Todos los campos caen a los textos por defecto de `lib/blog-page.ts`, así que la portada se edita de a un campo y nunca queda vacía.
- **sector**: `title`, `slug` libre (minúsculas y guiones), `summary`, `body` Portable Text, `order` para el desplegable, `reviewed` y SEO. Cada documento es una página en `/sectores/[slug]`, enlazada **solo** desde el desplegable «Sectores» del navbar (nada la enlaza desde la home). Se muestra como borrador con `noindex` y fuera del sitemap mientras `reviewed` sea false; sumar una industria es crear el documento, sin tocar código. Si no hay ningún documento, el desplegable y `/sectores/inmobiliaria` caen al ejemplo de `lib/sector-defaults.ts`.
- **legalPage**: `title`, `slug` (solo `aviso-legal` o `privacidad`), `body` Portable Text sin imágenes ni video, `lastUpdated` y SEO (sin `reviewed`: el freno se retiró a pedido del cliente). Los textos usan tokens `{{…}}` para los datos de `siteSettings`. `scripts/seed-legal.ts` crea los documentos y no pisa contenido existente. La página de cookies se retiró: `scripts/remove-cookies-page.ts` borra `legalPage-cookies` y su draft si existían.
- **post**: `title`, `slug`, `excerpt` (máx. 280), `author` (referencia), `mainImage` (con `alt`), `categories[]` (referencias), `publishedAt`, `body`.
- **author**: `name`, `slug`, `image`, `bio` (Portable Text).
- **category**: `title`, `slug`, `description`.
- **blockContent**: rich text con h1–h4, cita, listas, negrita/cursiva, enlaces; imágenes con `alt` (con warning); objeto `video` con URL de YouTube (incluye Shorts y `youtu.be`), Vimeo (canales y enlaces no listados con hash), Google Drive o URL directa de archivo (MP4/WebM…).
- **Render de video** (`components/post-body.tsx`): resuelve la URL con `URL` (no regex sueltas), restringe `video.url` a `http(s)` en el esquema y solo cae a `<video>` si la URL termina en extensión de video; el resto se ignora. Los encabezados se mapean h1→`h2` … h4→`h5` (h4/h5 estilizados en `globals.css`).
- **Excepción `next/image`**: las imágenes dentro de Portable Text usan `<img>` con `eslint-disable` (no exponen dimensiones conocidas); es una desviación aceptada y documentada aquí.

## Diseño

- **Tokens**: definidos en el bloque `@theme` de `app/globals.css` (Tailwind v4, CSS-first): `--color-ink`, `--color-signal`, `--color-signal-text`, `--color-paper`, `--color-line`, `--color-muted`, `--color-surface-dark/deep`, `--color-signal-light`, `--color-on-dark*`. Las variables históricas (`--teal`, `--ink`, `--navy`…) apuntan a esos tokens, así que cambiar un token repinta todo el sitio. **`--color-signal` (`#0d3858`, el navy del botón Suscribirse) pinta fondos, bordes, focos y la textura Relieve; `--color-signal-text` (`#1a6ea8`, un azul más claro, 5,47:1 sobre blanco) es para textos de acento y la barra de progreso de las etapas del programa de seguros. `--color-signal-light` (`#6fc0ca`) y `--color-signal-soft` (`#d8eef0`) siguen siendo cian y solo se usan sobre superficies oscuras y en el arte de las tarjetas del blog.** Cambiar uno de esos tokens repinta de golpe todo lo que lo usa: si un color tiene que quedar distinto en botones que en textos, se separa en el token, no por selector.
- **Tamaños de texto**: ningún `<p>` de texto corrido queda en 14px; `--fs-small` es para controles, etiquetas, enlaces y `<small>`. Por eso las tarjetas del hero y del blog, el texto de las etapas, el panel de riesgos, el puente del newsletter, la nota de privacidad, los estados de formulario, el aviso de borrador y la línea de matrícula (footer y páginas legales) usan `--fs-body` (16px), también en móvil. Las excepciones son las etiquetas en mayúscula (`section-kicker`, `services-timeline-label`, el rótulo del 500) y la nota corta de la newsletter, que van en `--fs-micro`.
- **Carrusel de "Nosotros"** (`components/about-section.tsx`): tres marcos fijos —el frontal nítido y dos detrás, con `blur`— y dentro de cada marco las tres imágenes siempre montadas como capas. La rotación es una **animación CSS** (`@keyframes about-layer`, ciclo de 5,4 s en `--about-cycle`), no un temporizador de React: la home es una sola isla cliente y, cuando el ciclo dependía de un `useEffect`, no arrancaba hasta que hidrataba toda la página, así que en una carga fría la primera imagen quedaba quieta varios segundos. Cada capa lleva su `animation-delay` negativo (`--about-delay`, calculado por marco y posición), el fundido de entrada termina justo en el borde del turno —así la imagen ya está opaca cuando le toca y el primer pintado muestra la primera foto sin esperar— y el `z-index` va animado para que la que entra quede encima de la que sale. El subtítulo se apaga 0,35 s antes del cambio: nunca queda un nombre viejo sobre la foto nueva ni se superponen dos textos. Los puntos son `<button>` que saltan de turno moviendo `currentTime` en todas las animaciones (`goTo`), sin estado de React. La rotación espera a que carguen las tres fotos (o fallen): hasta entonces `.about-visual` no lleva `is-ready` y las animaciones quedan pausadas en el primer pintado —una capa sin imagen era un marco vacío a mitad del fundido, que en una carga fría o lenta se veía como un carrusel congelado entre dos fotos—; cada capa `.about-layer` lleva `data-about-index` (en el div, no en `<Image>`: los props `data-*` no están en la API documentada de next/image y su render de cliente los descarta mientras el SSR los escribe en el HTML, rompiendo la hidratación) y `onLoad`/`onError` de cada `<Image>` llaman a `markLoaded`; las imágenes ya en caché se cuentan al montar (`img.complete`, porque no disparan `onLoad`). Se quitó la pausa por `:hover`: el puntero podía entrar en medio del fundido y congelar la transición, y en táctil el navegador podía dejar `:hover` pegado tras un toque. Solo se conserva `:has(:focus-visible)` para pausar deliberadamente con teclado mientras se lee el subtítulo; `prefers-reduced-motion` repone duración e iteración con `!important` porque la regla global apaga las animaciones: se quitan el zoom y el desplazamiento, nunca el fundido. Los logos van con `object-fit: contain` y su capa lleva fondo opaco, porque con `contain` la capa no cubre el marco y asomaría la imagen anterior.
- **Tipografía**: una sola familia, **Archivo**, vía `next/font/google` (`--font-archivo` en `app/layout.tsx`). Títulos en peso 600 y tracking `-.02em`.
- **"Relieve"**: la textura de fondo. Curvas de nivel que evocan un mapa de relieve del riesgo. `components/contour-field.tsx` (Server Component, generación determinista para no romper la hidratación) + `.contour-field-page` / `.contour-field-panel` en `globals.css`.
  - `page`: una sola capa detrás de **toda** la página. Exige un `viewBox` alto (`1200×3200`); con uno apaisado, `preserveAspectRatio="slice"` lo escala ~8× en una página de ~4850px y las curvas quedan gigantes.
  - `panel`: se usa dentro de una sección concreta (contacto, fondo oscuro).
  - La deriva va en **unidades del `viewBox`** (`translate3d(-62px,28px,0)`), nunca en `%`: el porcentaje resuelve contra el bbox de cada grupo y la velocidad se vuelve impredecible. Duraciones 32s/48s ≈ 6 px/s renderizados.
  - El SVG lleva `inset:-10%` de sobremedida para que la deriva no descubra los bordes.
  - **Piso de perceptibilidad**: `#0e7f8c` al 7,5% sobre blanco da ~1,06:1 de contraste — invisible. Necesita ~0,5 de opacidad para llegar a ~2:1.
  - Las secciones claras (`hero`, `services`, `blog`) no llevan fondo propio para que la textura las atraviese; `tools-section` conserva su ritmo con `rgba(243,246,246,.72)`.
- **Sección de contacto**: en escritorio es una grilla de dos columnas —título y datos del sitio a la izquierda, formulario a la derecha— y en móvil (≤650px) el `order` del CSS la reordena a título → formulario → datos, para que el formulario no quede después de los datos. `.contact-details` es un item propio de la grilla (`.contact-details-reveal`), no vive dentro de `.contact-copy`.
- **Columna de lectura** (`.article-header`, `.article-hero-image`, `.article-content`, `.article-footer`): `width: min(800px, 100% - 12vw)`. No volver a `max-width: 800px` + `padding: 0 9vw`: el padding se resta del ancho máximo y el texto queda en ~541px, desalineado con la imagen.
- **Texto largo sin espacios**: `.article-body` y `.article-header` usan `overflow-wrap: anywhere` para que URLs o hashes no desborden la columna.
- **Navbar sticky**: requiere que `.site-shell` use `overflow: clip` (no `hidden`), porque un ancestro con `overflow: hidden` crea un contenedor de scroll y rompe el `sticky`.
- **Scroll suave**: Lenis se monta en `components/smooth-scroll.tsx` para todo el sitio, pero **no** en `/studio`: el Studio scrollea en paneles internos y Lenis intercepta la rueda a nivel de ventana, así que los deja clavados. Tampoco se monta con `prefers-reduced-motion: reduce`.
- **Accesibilidad**: foco visible global, variante de foco claro sobre superficies oscuras, skip link a `#contenido`, `scroll-margin-top: 96px` (navbar sticky), y `prefers-reduced-motion` que congela animaciones y transiciones.

## Observaciones y deuda técnica

- **`package-lock.json` con npm 10**: este equipo tiene npm 11, que poda del lock las variantes por plataforma de `@typescript/typescript-*`. El CI usa Node 22 (npm 10) y `npm ci` falla con `Missing: @typescript/typescript-<plataforma> from lock file`. Al agregar dependencias, regenerar con `npx npm@10 install --package-lock-only --include=optional` antes de commitear el lock.
- **Aviso de seguridad de Next:** si la versión de Next está afectada por un advisory conocido, `next build` corta con `SecurityFatalError: Your version of Next.js is affected by a known security vulnerability`. No es un fallo del código: hay que actualizar Next (`npm view next dist-tags` marca la versión segura en `latest`) y volver a correr el build, no desactivar el chequeo. El 2026-11-22 se subió de 16.4.2 a 16.4.6 con `npx npm@10 install next@16.4.6` para conservar las variantes del lock; React quedó en 19.3.1.

- El diseño vive casi todo en `app/globals.css` con clases globales y reglas en una sola línea; Tailwind está configurado pero se usa poco.
- Contenido comercial de servicios está hardcodeado en `home-page.tsx`; domicilio, email y teléfono ya salen de `siteSettings`.
- **Datos legales:** `siteSettings` y los dos `legalPage` ya están cargados en producción (razón social, CUIT, domicilio, contacto, jurisdicción, matrícula y logo SSN). Las páginas se indexan y no muestran banner; el texto lo valida el abogado/compliance del cliente y se edita en el Studio. Si algún dato se vacía, el texto legal lo marca `[PENDIENTE: …]` — no cargar valores de ejemplo. La matrícula no aparece en el footer hasta cargar `siteSettings.ssnRegistration`.
- **Patches por API y Studio abierto:** si se cambia un documento con un script (`patch-*.ts`) mientras el Studio tiene ese documento abierto, publicar desde esa pestaña escribe el estado viejo y pisa el cambio. Pasó con la foto del carrusel de Nosotros: se había apuntado al asset con logo y una publicación posterior desde el Studio la revirtió a la original. Después de un patch, recargá el Studio antes de publicar; si algo se revierte, volver a correr el script es idempotente.
- **Campos nuevos del schema:** un campo `required` agregado a un documento ya publicado lo deja inválido en el Studio y bloquea publicar. Los campos nuevos deben ser opcionales o tener fallback en el resolver (como `contact.form.privacyLinkLabel`). Al quitar un campo, el documento existente muestra “Unknown field found”: se limpia con “Remove field” o con un patch acotado. `scripts/patch-home-legal.ts` quita `homePage.contact.details` (mockups) y completa el label de privacidad solo si falta; es idempotente.
- **Sin página de cookies:** el sitio público no tiene cookies propias ni storage, así que el cliente decidió no publicar una política de cookies. La mención del iframe de Zoho (cookies de terceros) vive en la Política de privacidad. Si se agrega GA/Meta/Ads, implementar un CMP con bloqueo previo y actualizar esa sección de Privacidad antes de activarlo.
- **Links legales estructurales:** el grupo Legal del footer no se edita desde Sanity (`LEGAL_ROUTES`); así una página legal no puede quedar despublicada ni apuntar a otra sección. Explora sigue siendo editable y ocupa 2 columnas.
- **Favicon en Google:** el sitio declara la G en 32/48/96/192 (`metadata.icons` en `app/layout.tsx`) y `app/favicon.ico` con 16/32/48, que Next sirve en `/favicon.ico`. Google exige un cuadrado (mínimo 8px), recomienda más de 48px y refresca el icono de los resultados en días o semanas; después de cambiarlo hay que pedir la recaptura de la home en Search Console. Un `/favicon.ico` en 404 hace que muestre el globo genérico.
- **Dominio:** el canónico por defecto es `https://www.grouasesores.com.ar` (`lib/site.ts`), y se puede pisar con `NEXT_PUBLIC_SITE_URL`. Afecta canonical, sitemap, Open Graph y el `siteHost` que va en el mail de contacto. En Vercel la variable no está cargada, así que manda el default del código; el correo de respaldo del código (`CONTACT_EMAIL`) es `parroyo@grouasesores.com.ar`, la casilla real del cliente; la fuente de verdad es `siteSettings.email`.
- La cantidad de etapas y slides está fijada en 3 por validación: el carrusel de Nosotros está diseñado para tres marcos.
- La home lee nav y footer del singleton; las páginas de blog y el 404 siguen usando los defaults. Fase 2 pendiente: compartir ese chrome y validaciones finas. Fase 3: `presentationTool`/`@sanity/visual-editing`.
- El rate limit del formulario es en memoria: no sirve con varias instancias (mover a Redis/KV si escala).
- `components/ui/button.tsx` es código muerto de shadcn (no se importa en ningún sitio).
- `@sanity/icons` v5: importar iconos desde subpaths (`@sanity/icons/Video`), no desde la raíz; los exports raíz son stubs `never` y rompen dev/build.
- Build en Windows: usar `npm run build` (pasa por `scripts/next.mjs`); no ejecutar `npx next build` con un casing de ruta distinto al del disco.
- El blog no usa `generateStaticParams`; si se quiere ISR/estático, añadirlo.
- GGA revisa los archivos TS/JS en staging contra `AGENTS.md` en cada commit (`.gga` + `.git/hooks/pre-commit`). Usa el agente de solo lectura `gga-reviewer` (`opencode.jsonc`, sin edición/shell/red). Proveedor por defecto: `opencode:opencode/deepseek-v4.1-flash-free` (la suscripción de opencode CLI; cero costo). Contexto: `opencode:openrouter/deepseek/deepseek-v4.1-flash#max` funciona pero OpenRouter pide reservar 256k tokens de salida y sin saldo el hook aborta el commit; `google/gemini-3.5-flash` ya no existe y los 3.6/3.8 contestan "high demand". El esfuerzo de razonamiento va como `#variant` al final del modelo, **no** con `OPENCODE_VARIANT` (esta versión rechaza `--variant`). El modelo gratuito no es determinista: la misma tanda puede salir PASSED o FAILED; ante un FAILED conviene releer los hallazgos antes de tocar código. Cualquier modelo de Anthropic, OpenAI o DeepSeek de OpenRouter se usa tal cual anteponiendo `opencode:openrouter/...` (lista completa comentada en `.gga`); también hay gratuitos de OpenRouter (`recursive/flint-v1.0:free`, `xingchen-agi/xing4.0-29b-a4b:free`). Los `opencode/*-free` agotaron su límite ("Free usage limit reached") y `deepseek/*` directo sigue bloqueado por falta de saldo. El agente `gga-reviewer` usa un `system` que obliga a empezar por `STATUS: PASSED|FAILED`, porque GGA solo lee esa marca en las primeras 30 líneas. No añadir `steps: 1` al agente: rompe los modelos de Anthropic vía OpenRouter ("Provider returned error"). Anthropic, OpenAI y DeepSeek de OpenRouter están verificados con este agente. `git commit --no-verify` lo omite. En Windows requiere `gga` en el `PATH` (`%USERPROFILE%\bin`) y `opencode` disponible en Git Bash. No corre en CI (no hay credenciales del proveedor en Actions).

## Comandos

```bash
npm run dev       # next dev vía scripts/next.mjs
npm run build     # next build vía scripts/next.mjs
npm run start     # next start vía scripts/next.mjs
npm run lint      # ESLint
npm run typecheck # tsc --noEmit
npm test          # Vitest
gga run           # revisión de IA de los archivos en staging (hook de pre-commit)
npx sanity exec scripts/seed-home.ts --with-user-token  # siembra el singleton homePage (idempotente)
npx sanity exec scripts/seed-legal.ts --with-user-token  # crea siteSettings vacío y las legalPage en borrador (no pisa)
npx sanity exec scripts/seed-sectors.ts --with-user-token  # crea el sector Inmobiliaria de ejemplo (no pisa)
npx sanity exec scripts/seed-blog-page.ts --with-user-token  # crea la portada del blog con los textos actuales (no pisa)
npx sanity exec scripts/remove-cookies-page.ts --with-user-token  # elimina la legalPage de cookies y su draft (idempotente)
npx sanity exec scripts/patch-home-legal.ts --with-user-token  # limpia contact.details y completa el label de privacidad (no pisa)
gga config        # configuración efectiva de GGA
gga cache status  # estado de la caché (LOCALAPPDATA\gga\cache en Windows)
npx sanity ...    # CLI usando sanity.cli.ts
```
