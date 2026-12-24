# Armá tu mate

[![CI](https://github.com/matzon1/arma-tu-mate/actions/workflows/ci.yml/badge.svg)](https://github.com/matzon1/arma-tu-mate/actions/workflows/ci.yml)

A 3D game about preparing mate, the South American drink, in a warm country kitchen.
You choose a mate and a yerba, heat the water, build the *montañita*, pour, and drink.
Built with Next.js, React, TypeScript and three.js. In Spanish and English.

**Play it: [matecito.matiassauan.com](https://matecito.matiassauan.com)**

![The kitchen table with the three mates](docs/screenshots/home.jpg)

| Look at it up close | Choose a yerba |
|---|---|
| ![A mate up close](docs/screenshots/mate.jpg) | ![The page of a yerba](docs/screenshots/yerba.jpg) |
| **Pour and drink** | **Tereré, with cold orange juice** |
| ![A mate with foam](docs/screenshots/pour.jpg) | ![Tereré](docs/screenshots/terere.jpg) |

## Features
- **Three mates.** The Argentine one, the Uruguayan *camionero* and the Paraguayan tereré. Each one can be turned around with the mouse or a finger, and so can its straw.
- **Nine yerbas.** Each has a page with its history, taste, type and best temperature.
- **The whole ritual.** Kettle, thermos, yerba, *montañita*, straw. The water temperature and the amount decide if the mate has foam.
- **You can fail.** Too much water washes the yerba, overflows and wets the table.
- **Sharing with a link.** The friend who opens it sees your mate served on the table, just as you made it, and can try the same one. No accounts.
- **Sound.** Recorded sounds and quiet lo-fi music, each with its own button.
- **Keyboard and phone.** Every action in the 3D scene also has a button.

## Design decisions
- **The rules know nothing about 3D.** `domain/session` is a reducer with no React and no three.js. It decides what can be done and what goes wrong, and the tests cover it without a browser.
- **The scene stays, the camera moves.** The 3D world lives in the layout. Each screen is a real URL, but going from one to another only moves the camera and loads nothing again.
- **No live lights.** The light of the house is calculated once in Blender and saved in the textures. It looks the same on a phone and on a computer, and it runs fast.
- **The recipe is the link.** The temperature, the amount and the shape travel in the URL. The server saves nothing and the link does not expire.
- **A missing translation does not compile.** Both languages share one type, and a test finds texts that nobody translated.
- **No personal data.** There are no accounts and no database.

## Architecture
```
Browser ──HTTPS──► Caddy (automatic certificate)
                      └──► Next.js (one container, stores nothing)
                             └── pages built ahead of time, 3D models and sounds
```

```
src/
  domain/      Rules, catalog and recipes. No React, no 3D, no texts
  game/        The live game: what the hand holds, tilt, flow, sounds
  world/       The 3D house: room, objects, yerba, camera, materials
  features/    The panels of each screen
  components/  Buttons, meters and other controls
  i18n/        Texts in each language
  app/         Routes
blender/       Scripts that model the objects and calculate the light
deploy/        Docker Compose service, Caddy block and deployment guide
```

The code comments are in Spanish. There is a longer guide, also in Spanish, in [docs/GUIA.md](docs/GUIA.md).

## Tech stack
- **App:** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS, Zustand
- **3D:** three.js, React Three Fiber, custom shaders, Blender (Python scripts)
- **Tests:** Vitest (game rules, catalog, geometry, sounds, texts, links)
- **Deployment:** Docker (multi-stage build), GitHub Actions and Container Registry, Docker Compose, Caddy

## Run locally

You need Node.js 24 or newer.

```bash
npm install
npm run dev
```

The app opens at http://localhost:3000. It needs no configuration.

### Checks
```bash
npm run lint
npm run typecheck
npm test
npm run build
```

### With Docker
This builds the production image and runs it with the same limits as the server.

```bash
MATE_SITE_URL=http://localhost:3000 docker compose -f deploy/compose.mate.yml -f deploy/compose.local.yml --project-directory . up --build
```

## Deployment
Every push to `main` is checked, built and published as an image by GitHub Actions. It runs on the same VPS as my other projects: one container behind Caddy, with no published port, a read-only filesystem and no root user. The steps are in [deploy/DEPLOY.md](deploy/DEPLOY.md).

## Credits
The kitchen props and the music are CC0. The sounds are CC0 or free recordings. The yerba labels and brands belong to their owners and are **not** free to reuse. The full list is in [docs/GUIA.md](docs/GUIA.md#créditos).

Made by [Matias Sauan](https://matiassauan.com).
