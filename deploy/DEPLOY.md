# Deploying Armá tu mate

It runs on the same server as FitManager and the portfolio, behind the same
Caddy, with the same rules: Docker Compose, HTTPS from Caddy, no published
ports apart from Caddy's 80 and 443, and SSH only over Tailscale.

```
Browser ──HTTPS──► Caddy (automatic certificate)
                      ├──► FitManager API
                      ├──► portfolio
                      └──► mate (Next.js, port 3000 inside the Docker network only)
                              └── SQLite in the volume `mate-data`
```

The address is `matecito.matiassauan.com`. To use another one, change it in
`Caddyfile.mate` and set `MATE_SITE_URL` (see [Settings](#settings)).

## On the server

| Path | What it is |
|---|---|
| `~/arma-tu-mate` | Clone of this repository |
| `~/FitManager` | The compose project. Run every `docker compose` command here. |
| `~/FitManager/docker-compose.override.yml` | Where the `mate` service goes (see `compose.mate.yml`) |
| `~/FitManager/.env` | Optional settings. Never in Git. |
| `~/caddy/Caddyfile` | The **live** Caddyfile (see `Caddyfile.mate`) |

## First time

1. **DNS.** At Cloudflare, add an A record for `matecito` with the server's IP, set
   to **DNS only** (grey cloud).

2. **Code.** While the repository is private, the server needs a read-only key:

   ```bash
   ssh-keygen -t ed25519 -f ~/.ssh/arma-tu-mate -N "" && cat ~/.ssh/arma-tu-mate.pub
   ```

   Add the line it prints in GitHub, under the repository's *Settings → Deploy
   keys*, without write access. Then:

   ```bash
   git clone -c core.sshCommand="ssh -i ~/.ssh/arma-tu-mate" git@github.com:matzon1/arma-tu-mate.git ~/arma-tu-mate
   ```

   If the repository is public, this is enough:

   ```bash
   git clone https://github.com/matzon1/arma-tu-mate.git ~/arma-tu-mate
   ```

3. **Service.** Edit `~/FitManager/docker-compose.override.yml`. Copy the `mate`
   service from `compose.mate.yml` under the existing `services:`, and the
   volume `mate-data` under `volumes:` at the end of the file (add that key if
   it is not there). Check it, then build and start only this service:

   ```bash
   cd ~/FitManager && docker compose config --quiet && docker compose build mate && docker compose up -d --no-deps mate
   ```

   `docker compose ps mate` has to say `healthy` after a few seconds.

4. **Caddy.** Add the block of `Caddyfile.mate` to `~/caddy/Caddyfile`. Edit the
   file in place (`nano`), because replacing it breaks the container's mount.
   Reload only if the check passes:

   ```bash
   docker compose exec caddy caddy validate --config /etc/caddy/Caddyfile && docker compose exec caddy caddy reload --config /etc/caddy/Caddyfile
   ```

## Update

Push to GitHub first, then on the server:

```bash
cd ~/arma-tu-mate && git pull --ff-only && cd ~/FitManager && docker compose build mate && docker compose up -d --no-deps mate
```

Name the service and keep `--no-deps`. A plain `docker compose up -d` also
restarts the other projects on whatever image was built last.

## Settings

All of them are optional and go in `~/FitManager/.env`.

| Variable | What it is |
|---|---|
| `MATE_SITE_URL` | Public address, `https://matecito.matiassauan.com` by default. It is used at build time, so build again after changing it. |
| `MATE_SMTP_URL` | Mail account that sends the codes and invitations: `smtps://user:password@server:465` |
| `MATE_MAIL_FROM` | Sender: `Armá tu mate <mate@example.com>` |

Without the two mail settings, sharing by link works the same and the email
option stays off. After changing them, start the service again with
`docker compose up -d --no-deps mate`.

## Backup

Only the accounts are stored (a name and an email). This saves a copy next to
the compose file:

```bash
docker compose exec mate node -e "new (require('node:sqlite').DatabaseSync)('/data/mate.db').exec(\"VACUUM INTO '/tmp/mate.db'\")" && docker compose exec -T mate cat /tmp/mate.db > mate-backup.db && docker compose exec mate rm /tmp/mate.db
```

The database appears after the first login, so before that there is nothing to save.

## Security settings

| Where | Setting |
|---|---|
| Image | Multi-stage build with only the files needed to run. The server runs as the `node` user. `.dockerignore` keeps `.env` files and the development database out. |
| Container | Read-only filesystem (`/tmp` and Next's cache are tmpfs, `/data` is a volume), all Linux capabilities dropped, `no-new-privileges`, memory and process limits, no published port. |
| Headers | Content-Security-Policy with everything from the site itself, HSTS, `nosniff`, `X-Frame-Options: DENY`, a strict referrer policy and a Permissions-Policy that turns off camera, microphone and location. They are set in `next.config.ts`. |
| Accounts | Codes and sessions stored as hashes, cookies with `HttpOnly` and `Secure`, and limits per address and per email. |

The policy allows inline scripts, because Next.js writes them into pages that
are built ahead of time.

## Checks

GitHub Actions runs the linter, the types and the tests on every push. It also
builds the image and starts it with `compose.mate.yml`, so the limits above are
tested with each change.
