# Deploying Armá tu mate

It runs on the same server as FitManager and the portfolio, behind the same
Caddy, with the same rules: Docker Compose, HTTPS from Caddy, no published
ports apart from Caddy's 80 and 443, and SSH only over Tailscale.

```
git push ──► GitHub Actions: checks, builds and publishes the image
                      │
                      ▼  ghcr.io/matzon1/arma-tu-mate
Browser ──HTTPS──► Caddy (automatic certificate)
                      ├──► FitManager API
                      ├──► portfolio
                      └──► mate (Next.js, port 3000 inside the Docker network only)
```

The server never builds the game: it has 1 GB of memory, and building takes
about that much. It only downloads the finished image, which is public.

The game stores nothing on the server, so there is no database, no secret and
no backup.

## On the server

| Path | What it is |
|---|---|
| `~/FitManager` | The compose project. Run every `docker compose` command here. |
| `~/FitManager/docker-compose.override.yml` | Where the `mate` service goes (see `compose.mate.yml`) |
| `~/caddy/Caddyfile` | The **live** Caddyfile (see `Caddyfile.mate`) |

## First time

1. **DNS.** At Cloudflare, add an A record for `matecito` with the server's IP, set
   to **DNS only** (grey cloud).

2. **Service.** Edit `~/FitManager/docker-compose.override.yml` and copy the `mate`
   service from `compose.mate.yml` under the existing `services:`. Check the
   file, then download and start only this service:

   ```bash
   cd ~/FitManager && docker compose config --quiet && docker compose pull mate && docker compose up -d --no-deps mate
   ```

   `docker compose ps mate` has to say `healthy` after a few seconds.

3. **Caddy.** Add the block of `Caddyfile.mate` to `~/caddy/Caddyfile`. Edit the
   file in place (`nano`), because replacing it breaks the container's mount.
   Reload only if the check passes:

   ```bash
   docker compose exec caddy caddy validate --config /etc/caddy/Caddyfile && docker compose exec caddy caddy reload --config /etc/caddy/Caddyfile
   ```

## Update

Push to GitHub and wait until the
[workflow](https://github.com/matzon1/arma-tu-mate/actions) is green. Then, on
the server:

```bash
cd ~/FitManager && docker compose pull mate && docker compose up -d --no-deps mate
```

Name the service and keep `--no-deps`. A plain `docker compose up -d` also
restarts the other projects on whatever image was built last.

Each version is also published under its commit. To go back to one, change
`latest` in the override file to the first 7 characters of that commit and run
the same command.

## Another address

The address is part of the image, because the pages are built ahead of time and
carry it in their link previews. To change it, edit `SITE_URL` in the
`Dockerfile` and the name in `Caddyfile.mate`, and push.

## Security settings

| Where | Setting |
|---|---|
| Image | Multi-stage build with only the files needed to run. The server runs as the `node` user. `.dockerignore` keeps `.env` files out. |
| Container | Read-only filesystem (`/tmp` and Next's cache are tmpfs), all Linux capabilities dropped, `no-new-privileges`, memory and process limits, no published port. |
| Headers | Content-Security-Policy with everything from the site itself, HSTS, `nosniff`, `X-Frame-Options: DENY`, a strict referrer policy and a Permissions-Policy that turns off camera, microphone and location. They are set in `next.config.ts`. |
| Image registry | The workflow publishes with its own temporary token, only from `main` and only after every check passes. There is no saved key. |

The policy allows inline scripts, because Next.js writes them into pages that
are built ahead of time.

## Checks

GitHub Actions runs the linter, the types and the tests on every push. Then it
builds the image and starts it with `compose.mate.yml`, so the limits above are
tested with each change. The image that is published is that same one.
