# Getting Started & Deployment Modes

Traefik Proxy Admin runs in two deployment modes depending on how much of Traefik you want the panel to own.

| Mode | Who owns `traefik.yml` | Best for |
| --- | --- | --- |
| **Externally-managed (default)** | You manage Traefik static config; the panel provides dynamic HTTP routes | Existing Traefik setups, custom plugins, multi-provider clusters |
| **Fully-managed bundle** | The panel owns both static and dynamic config via `docker-compose.managed.yml` | Single-host installs wanting one-command setup and UI-managed ACME/entrypoints |

## Local Development Quick Start

```bash
git clone https://github.com/Janhouse/traefik-proxy-admin.git
cd traefik-proxy-admin
pnpm install

# Start PostgreSQL (and optional local Traefik)
docker compose -f docker-compose.dev.yml up -d

# Push database schema
cp .env.example .env
pnpm db:push

# Start development server
pnpm dev
```

The admin panel is available at `http://localhost:3000`.
