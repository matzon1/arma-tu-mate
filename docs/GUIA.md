# Guía de Armá tu mate

Cómo se juega, cómo está hecho y dónde se cambia cada cosa. Para instalarlo y publicarlo, están el [README](../README.md) y [deploy/DEPLOY.md](../deploy/DEPLOY.md).

Es un juego 3D en una cocina: mirás los mates de cerca y elegís uno, leés la ficha de cada yerba, calentás el agua, llenás el termo, armás la montañita, cebás la cantidad que quieras y tomás.
Hecho con Next.js (App Router), React, TypeScript, Tailwind CSS y three.js (React Three Fiber).

## Comandos

```bash
npm install
npm run dev        # http://localhost:3000
npm test           # reglas del juego, catálogo, sonidos, charco, textos, cuentas e invitaciones
npm run typecheck
npm run lint
npm run build
```

## Cómo se juega

- **Tocar un mate** lo acerca. Arrastrando se gira y se mira por dentro; también con los botones. Con "Bombilla", o tocándola, se levanta ella y se la da vuelta entera. Las flechas de los costados, o las del teclado, pasan de un mate a otro sin volver atrás. Ahí mismo se elige con qué yerba: la argentina y la uruguaya van con cualquiera de los dos mates.
- **Tocar una yerba** la acerca y muestra su historia, gusto, tipo y temperatura. Esa temperatura queda marcada después en la pava.
- **Pasar el mouse** por algo que se puede tocar le dibuja una silueta. El nombre de la lista y su objeto se marcan juntos.
- **Escape** vuelve de cualquiera de las dos vistas.
- **La pava corta sola** al llegar a la temperatura, y recién ahí se desenrosca el tapón del termo. Después de llenarlo, se vuelve a enroscar. Si cambiás de yerba con el termo ya lleno, el agua no se calienta otra vez.
- **La montañita** se arma inclinando el mate: la yerba cae hacia un lado. La bombilla entra por el otro, termina de empujarla y queda apoyada contra el borde.
- **La espumita** sale cuando el agua está a la temperatura ideal de esa yerba y el mate queda bien servido.
- **Tocar** el termo o la jarra sirve los mililitros elegidos en "Cuánta agua". La barra muestra hasta dónde llenar y desde dónde rebalsa.
- **Mantener apretado y arrastrar hacia abajo** lo inclina más y sale más; al soltar, se corta.
- **Arrastrar para el costado** corre el chorro: si no cae en el mate, moja la mesa.
- **Si te pasás de agua** el mate rebalsa y la yerba se lava. Con la yerba lavada o con mucha agua en la mesa, "¡Fallaste!" y se vuelve a intentar.
- **El tereré** se mira de cerca como los otros mates, vaso y bombilla, y de ahí se pasa a la jarra. En el estante de yerbas, "Paraguay" va directo a cebar. Se muestra armado, con yerba, hielo, menta y la rodaja de naranja. La yerba se pone naranja recién al servir el jugo.
- **Compartir** se ofrece con un avisito al terminar el primer mate: copia un enlace (en el celular, abre el menú de compartir) sin registrarse. Quien lo abre prueba lo mismo, con el agua, la montañita y la cantidad ya elegidas. El aviso se va al cebar de nuevo; si alguien lo cierra, no vuelve en toda la visita, y queda el botón "Compartir".
- **La música** arranca con el primer toque, bajita, y baja más mientras se ceba o se toma. Tiene su botón, aparte del de sonido.
- La pava, el paquete y el mate también se tocan. Cada acción tiene además su botón, así que se puede jugar con teclado.

## Idiomas

Cada pantalla está en `/es` y en `/en`. Quien entra sin idioma en la dirección va al último que eligió o al de su navegador (`src/proxy.ts`). Se cambia desde el inicio y desde una invitación.

Los textos están en `src/i18n/es` y `src/i18n/en`, con la misma forma: si falta uno, no compila, y los tests avisan si algo quedó sin traducir. Para sumar un idioma: su carpeta, y su código en `src/i18n/lang.ts`.

## Compartir, cuentas y mails

El enlace lleva la receta entera en la dirección (`/es/invitacion/argentino/baldo?ml=40&agua=70&forma=montanita&de=Ana`): no se guarda nada y no vence.

La cuenta solo hace falta para mandar mails desde el sitio. Para entrar alcanza con el mail: llega un código de seis números, sin contraseña. Se guardan solo el nombre y el mail en una base SQLite (`datos/mate.db`); los códigos y las sesiones, como huella. Del amigo que recibe la invitación no queda la dirección.

En desarrollo no hace falta configurar nada: el código aparece en pantalla y los mails quedan en `datos/correo`. Para que salgan de verdad, copiá `.env.example` como `.env.local` y completá:

| Variable | Qué es |
| --- | --- |
| `SMTP_URL` | Cuenta de correo que manda: `smtps://usuario:clave@servidor:465` |
| `MAIL_FROM` | Remitente: `"Armá tu mate <mate@ejemplo.com>"` |
| `SITE_URL` | Dirección pública del sitio, para los enlaces de los mails y la foto que aparece al pegar un enlace en un chat. En producción es obligatoria, también al compilar |
| `DATA_DIR` | Carpeta de la base. En un contenedor tiene que ser un volumen, o las cuentas se pierden en cada actualización |

Necesita un servidor Node 24 o más nuevo (usa `node:sqlite`): no sirve como sitio estático.

## Estructura

```
blender/        Scripts que modelan los objetos, la cocina y su luz
src/
  app/          Rutas, todas adentro de [lang]: / , /mates/[mateId] , /yerbas/[mateId] , /yerbas/[mateId]/[yerbaId] , /matear/[mateId]/[yerbaId] , /invitacion/[mateId]/[yerbaId]
  i18n/         Los textos en cada idioma y cómo se elige uno
  domain/       Sin React, 3D ni textos
    catalog/    Mates, yerbas, temperaturas y combinaciones válidas
    recipe/     Una elección completa: cómo viaja en la URL
    session/    Máquina de estados del cebado (reducer, selectores, constantes)
  server/       Base de datos, cuentas, límites y mails
  game/         Estado vivo del juego (store.ts)
    held.ts     Qué hace en cada instante lo que se tiene en la mano
    flow.ts     Tiempos, inclinación y caudales
                Además: giro del mate y la bombilla, tapón del termo, sorbos, sonidos y música
  world/        La casa en 3D
    room/       La cocina con su luz ya calculada
    light/      Revelado de la imagen y reflejos de la mesa
    objects/    Mates, termo, pava, paquetes, jarra, chorro, charco, vapor, sombras
    yerba/      La yerba servida: relieve (terrain), superficie, hojitas, agua con espuma, costado del vaso, y la que cae
    puddle.ts   Cuentas del agua que se corre por la mesa
    fall.ts     Caída de la yerba: medidas y memoria del pico. El recorrido de cada hojita, en materials/falling.ts
    molding.ts  Montañita: cómo se inclina el mate y cómo empuja la bombilla. La simulación, en geometry/mound.ts
    straws.ts   Medidas de cada bombilla y cómo se apoya contra el borde
    strawPose.ts  Recorrido de la bombilla: mesa, mano y mate
    camera/     Encuadre de cada paso
    geometry/   Formas; materials/ vidrio y texturas; layout.ts posiciones en metros
  features/     Paneles de cada pantalla, con sus acciones de servidor (cuenta, compartir)
  components/   Controles de interfaz
  lib/          Reproductor de audio, música, rutas y enlaces
```

La escena vive en el layout: al navegar no se recarga, solo se mueve la cámara. La URL define dónde está.

## Cambios frecuentes

- **Agregar una yerba:** su id en `domain/catalog/types.ts`, sus datos y su molienda (`fina` o `gruesa`) en `yerbas.ts`, su temperatura en `water.ts`, su ficha en cada idioma en `i18n/*/catalog.ts` (y la fuente acá abajo), su etiqueta en `public/packs/<id>-front.webp` y `<id>-side.webp` (1408 px de alto), sus medidas y su color en `world/objects/Pack.tsx` y su lugar en `world/layout.ts`.
- **Ajustar ritmos y cantidades:** `domain/session/constants.ts` y `game/flow.ts`.
- **Tapón del termo:** los tiempos de `game/stopper.ts` siguen a las grabaciones `desenrosque.mp3` y `enrosque.mp3`; si se cambia un sonido, hay que ajustarlos.
- **Bombilla:** su largo sale de `blender/bombillas.py` y sus medidas están en `STRAWS` (`world/straws.ts`). El lugar donde toca el borde se calcula solo con esas medidas y el perfil del mate; para qué lado se recuesta, en `TURNS`.
- **Caída de la yerba:** velocidad y largo en `FALL` (`world/fall.ts`), cantidad de hojitas en `yerba/YerbaFall.tsx`, y cómo arranca y termina en `packFlow` (`game/flow.ts`).
- **Chorro de agua y jugo:** `world/stream.ts` lo arma con gotas que caen por su peso; el grosor sale del caudal, en `Pouring.tsx`.
- **Cuánto se llenan la yerba y el agua:** `fill` en `world/geometry/vessels.ts` (hoy, tres cuartos).

## Modelos 3D

La cocina, el termo, la pava, los mates, las tres bombillas, la jarra, las medialunas, la menta, la naranja, la yerba, la espumita y las demás texturas salen de los scripts de `blender/` (Blender 5.3). Para cambiar una medida o un material, se edita el script y se vuelve a exportar:

```bash
blender -b --factory-startup -P blender/termo.py
```

Cada script escribe directo en `public/models`, `public/textures` o `public/luz`. `blender/vista.py` saca una foto de control.

## La luz

No hay luces en vivo: se calculan en Blender (Cycles) y el juego las lee. Por eso se ve igual en compu y en celular, y anda rápido.

| Qué | Script | Sale |
| --- | --- | --- |
| Luz de la casa, los muebles y las cosas fijas | `hornear.py -- casa` (o `muebles`, `cosas`) | `models/cocina-*.glb` y `luz/*.webp` |
| Lo que reflejan e ilumina a los objetos que se mueven | `hornear.py -- entorno` | `luz/entorno.exr` |
| Sombra de cada objeto sobre la mesa | `sombras.py` | `luz/sombra-*.webp` |

Si se cambia un mueble, una ventana o una luz en `cocina.py`, hay que volver a correr los tres. Tardan unos 10 minutos con placa de video. Para probar antes de calcular: `cocina.py -- vista inicio carpeta`.

## Fuentes de las fichas

| Yerba | De dónde sale |
| --- | --- |
| Playadito | [Bichos de Campo](https://bichosdecampo.com/la-experiencia-cooperativa-detras-de-una-cebada-con-yerba-playadito), [El Cronista](https://www.cronista.com/apertura/empresas/playadito-la-formula-de-sus-130-duenos-para-que-sea-la-yerba-mas-vendida-del-pais-y-llegar-a-china), etiqueta |
| Taragüi, La Merced, Mañanita | [Las Marías: historia](https://www.lasmarias.com.ar/historias) y [marcas](https://www.lasmarias.com.ar/marcas), [El Cronista](https://www.cronista.com/apertura/empresas/fracaso-en-su-primer-intento-pero-su-hijo-logro-crear-la-yerba-mas-vendida-del-pais-como-nacio-taragui) |
| Unión | Las Marías (marcas) y [Wikipedia](https://en.wikipedia.org/wiki/Establecimiento_Las_Mar%C3%ADas) para el año 1982 |
| Andresito | [Argentina.gob.ar](https://www.argentina.gob.ar/node/341084), [Misiones Online](https://misionesonline.net/2022/09/12/cooperativa-yerbatera-andresito/); gusto según [reseñas de compradores](https://mates.cl/products/yerba-mate-andresito) |
| CBSé | La Nación, El Cronista y [Open Food Facts](https://world.openfoodfacts.org/product/7790710000102/yerba-mate-hierbas-cbse) para las hierbas |
| Baldo | [iProfesional](https://www.iprofesional.com/negocios/453831-se-durmio-la-industria-de-la-yerba-argentina-polemica-por-baldo-y-la-seleccion), [El Cronista](https://www.cronista.com/apertura/empresas/la-historia-detras-de-la-yerba-favorita-de-messi-que-acompanara-a-la-argentina-en-qatar) |
| Canarias | [El Cronista](https://www.cronista.com/apertura/empresas/la-historia-detras-de-la-yerba-favorita-de-messi-que-acompanara-a-la-argentina-en-qatar) |
| Tereré | [UNESCO](https://ich.unesco.org/en/RL/practices-and-traditional-knowledge-of-terere-in-the-culture-of-poha-nana-guarani-ancestral-drink-in-paraguay-01603) |

**Temperaturas:** no encontramos ninguna marca que publique la suya. El rango es el de cada tipo de yerba: 75 a 80 °C es lo que recomienda el INYM ([nota](https://noticiasdel6.com/como-preparar-el-mate-perfecto-los-errores-comunes-que-hay-que-evitar/)); 65 a 75 °C para la molienda fina lo dio un productor en Matear 2026 ([nota](https://examedia.com.ar/portada/post/88071359)); el extremo bajo para suaves y compuestas viene de [Matequiel](https://matequiel.com.ar/blog/a-que-temperatura-tiene-que-estar-el-agua-del-mate-la-respuesta-que-nadie-te-dio-bien).

## Créditos

- Cocina, olla, plantas, canasto, reloj, limones y foto del jardín: [Poly Haven](https://polyhaven.com) (CC0).
- Música: "A cup of tea" y "Cat caffe", de TAD, del [lofi Compilation](https://opengameart.org/content/lofi-compilation) (CC0). Están un poco más lentas y con los agudos más suaves que las originales.
- Letra: [Inter](https://rsms.me/inter/), de Rasmus Andersson (licencia OFL).
- Sonidos: [BigSoundBank](https://bigsoundbank.com) (hervor, agua y jugo), [Freesound](https://freesound.org/people/felix.blume/sounds/666127/) (sorbo y ruido de la bombilla: "Mate yerba drinking with a straw", grabado por felix.blume en la Patagonia, CC0) y [Wikimedia Commons](https://commons.wikimedia.org) (pava eléctrica, dominio público).
- Yerba y bombilla al clavarse: hojas de té sacudidas ([634165](https://freesound.org/s/634165/), Erbsland-Music) y hojas secas apretadas con la mano ([765873](https://freesound.org/s/765873/), Tshire22001). Mate al cebarse: ["cebar-mate-2"](https://freesound.org/s/650276/) (wojtek_g). Los tres, CC0.
- Corte de la pava y tapón del termo, todos de Freesound y CC0: [503558](https://freesound.org/s/503558/) (nickmaysoundmusic), [447968](https://freesound.org/s/447968/) (jamieorpen), [650000](https://freesound.org/s/650000/) (NathanaelBray) y [644395](https://freesound.org/s/644395/) (frenchiefitz).
- Etiquetas, enderezadas a partir de fotos de los paquetes: Carrefour Argentina (La Merced, Mañanita), Jumbo Argentina (Taragüi, Unión, Baldo, CBSé), yerbamarket.com (Canarias), theargentino.com (Playadito) y foto propia (Andresito). **No son fotos de uso libre.** Los costados de Unión, Mañanita, Canarias, Andresito y Baldo están armados con partes de su propio frente.
- Las marcas y etiquetas de yerba pertenecen a sus dueños. Conviene pedir permiso antes de un uso comercial.
