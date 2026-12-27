# Fully-Managed Traefik Bundle

`docker-compose.managed.yml` runs PostgreSQL, Traefik Proxy Admin, and Traefik together with `web` (`:80` redirecting to HTTPS), `websecure` (`:443` with TLS), and a default `letsencrypt` TLS-challenge resolver.

## First-Time Setup

```bash
cp docker/managed/.env.example .env
# Set POSTGRES_PASSWORD, ADMIN_PANEL_AUTH (htpasswd), MANAGED_SECRETS_KEY,
# and ADMIN_PANEL_DOMAIN
docker compose -f docker-compose.managed.yml up -d
```

1. Point `ADMIN_PANEL_DOMAIN` (for example, `admin.example.com`) at the host.
2. Start the stack. Traefik fetches the static config from `/api/traefik/static-config` and publishes the admin panel behind HTTP Basic Auth (`ADMIN_PANEL_AUTH`).
3. Open **Configuration** in the panel to set your ACME email, add DNS-challenge resolvers, and store DNS-provider credentials. Traefik restarts automatically within ~30 seconds.

## Safety & Security Model

- **Automatic rollback**: Once a fetched static config runs cleanly for ~20 seconds, the wrapper snapshots it as *last-good*. If a newly applied config causes Traefik to exit early, the wrapper restores *last-good* automatically.
- **Encrypted DNS credentials**: DNS-provider secrets are write-only, encrypted at rest using AES-256-GCM keyed by `MANAGED_SECRETS_KEY`, and never served over HTTP. The panel decrypts them into a `0600` env file on an in-memory `tmpfs` volume mounted read-only into Traefik.
- **Minimal attack surface**: Only ports `80` and `443` are published. The admin panel (`:3000`) and Traefik API (`:8080`) stay on the internal Compose network.
