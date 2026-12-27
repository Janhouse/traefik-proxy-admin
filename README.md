# Traefik Dynamic Proxy Admin Panel

Admin panel for managing Traefik dynamic configurations with authentication support, including shared links and SSO integration.

Can be used standalone but built in mind with Headscale and other VPN to expose internally hosted servcices to the outside world. Enabling functionality in some ways **similar to Tailscale Funnel but for Headscale**. Inspired by the approach of Pangolin.

## Features

- **Multi-Domain Management**: Configure multiple base domains, each with its own certificate resolver, wildcard TLS option, and default flag
- **Dynamic Traefik Configuration**: Automatically generates Traefik configurations from PostgreSQL
- **Flexible Service Routing**: Full CRUD for proxy services with subdomain, apex, and custom hostnames, entrypoints, match rules, and auto-disable timers
- **Multiple Authentication Methods**:
  - No authentication
  - Shared links with expiry
  - SSO integration (OIDC/OAuth2) with group/user authorization
  - Reusable HTTP Basic Auth credential sets
- **Live Runtime Explorer**: Read-only view of active Traefik routers, services, middlewares, certificates, and request metrics
- **Session Management**: Memory-cached sessions with admin oversight and instant revocation
- **Modern UI**: Built with Next.js 16, React 19, TypeScript, and shadcn/ui (light & dark themes)

## Screenshots

Screenshots automatically adapt to your light or dark theme preference.

### Dashboard
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/public/screenshots/dashboard-dark.webp">
  <source media="(prefers-color-scheme: light)" srcset="docs/public/screenshots/dashboard-light.webp">
  <img alt="Dashboard showing multi-domain services, reachability, and live Traefik runtime" src="docs/public/screenshots/dashboard-light.webp">
</picture>

### Multi-Domain Management
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/public/screenshots/domains-dark.webp">
  <source media="(prefers-color-scheme: light)" srcset="docs/public/screenshots/domains-light.webp">
  <img alt="Domains table listing multiple base domains with certificate resolvers and wildcard settings" src="docs/public/screenshots/domains-light.webp">
</picture>

### Services & Traffic
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/public/screenshots/services-dark.webp">
  <source media="(prefers-color-scheme: light)" srcset="docs/public/screenshots/services-light.webp">
  <img alt="Services list spanning multiple base domains with traffic histograms and reachability chips" src="docs/public/screenshots/services-light.webp">
</picture>

### Service Configuration
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/public/screenshots/service-edit-dark.webp">
  <source media="(prefers-color-scheme: light)" srcset="docs/public/screenshots/service-edit-light.webp">
  <img alt="Service editor with base domain selector, hostname mode, and routing rules" src="docs/public/screenshots/service-edit-light.webp">
</picture>

### Live Traefik Runtime Explorer
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/public/screenshots/runtime-dark.webp">
  <source media="(prefers-color-scheme: light)" srcset="docs/public/screenshots/runtime-light.webp">
  <img alt="Runtime explorer showing live Traefik routers, services, and middlewares" src="docs/public/screenshots/runtime-light.webp">
</picture>

## Documentation

Full user, deployment, and reference documentation (with theme-aware screenshots and architecture diagrams) is published at **[https://janhouse.github.io/traefik-manager-docs/](https://janhouse.github.io/traefik-manager-docs/)**.

The documentation source lives in [`docs/`](docs/index.md) and is built with VitePress:

```bash
pnpm docs:dev          # Run the VitePress docs site locally
pnpm docs:build        # Build the static docs site into docs/.vitepress/dist
pnpm docs:screenshots  # Regenerate light/dark WebP screenshots via Playwright
```

## Architecture

```
┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐
│   Admin Panel   │────▶│   PostgreSQL    │     │     Traefik     │
│   (Next.js)     │     │   Database      │     │    Reverse      │
└─────────────────┘     └─────────────────┘     │     Proxy       │
                                                 └─────────────────┘
                                                          │
                              ┌───────────────────────────┘
                              ▼
                        ┌─────────────────┐
                        │  Target Services │
                        │ (HTTP/HTTPS)     │
                        └─────────────────┘
```

## Deployment Modes

There are two ways to run this panel:

- **Externally-managed Traefik (default)** — you run and configure Traefik
  yourself; the panel only supplies the *dynamic* configuration via Traefik's
  HTTP provider. Everything below in [Quick Start](#quick-start) and
  [Traefik Configuration](#traefik-configuration) describes this mode. It is
  the most flexible and powerful option.
- **Fully-managed Traefik** — a one-command docker compose bundle where the
  panel also owns Traefik's *static* configuration (entrypoints, ACME
  certificate resolvers) and Traefik restarts itself when you change them.
  See [Fully-Managed Traefik Bundle](#fully-managed-traefik-bundle).

## Fully-Managed Traefik Bundle

The bundle (`docker-compose.managed.yml`) starts PostgreSQL, the admin panel
and Traefik together with sane defaults: `web` (:80, redirecting to https),
`websecure` (:443, default TLS) and a `letsencrypt` TLS-challenge resolver.

```bash
cp docker/managed/.env.example .env
# set POSTGRES_PASSWORD, ADMIN_PANEL_AUTH (htpasswd entry), MANAGED_SECRETS_KEY
# and ADMIN_PANEL_DOMAIN — see the comments in the file
docker compose -f docker-compose.managed.yml up -d
```

How it works:

- The panel serves Traefik's `traefik.yml` at `/api/traefik/static-config`.
  A small wrapper script inside the Traefik container fetches it on boot,
  polls it every 30 seconds, and **restarts Traefik automatically** when it
  changes (static config cannot be hot-reloaded). The config page shows
  whether Traefik has picked up the latest config yet.
- **Rollback**: once Traefik has run a fetched config for ~20 s the wrapper
  snapshots it as *last-good* under `/data/wrapper` on the Traefik volume
  (the config only — credentials are never written to persistent storage). If Traefik exits before a newly
  applied config reaches that grace period, the wrapper logs a loud warning,
  restores last-good and restarts from it — and keeps ignoring that rejected
  config until the panel serves a different one or a five-minute cooldown
  expires (`RETRY_SECONDS` on the wrapper), allowing transient startup failures
  to recover automatically. Last-good is also used at
  boot when the panel is unreachable (before falling back to a minimal
  built-in config). Saves are validated server-side (types, known fields
  only, ACME email format, known lego DNS provider codes with a custom
  escape hatch, a TLS-enabled listener on container port 443 with no redirect), so
  the rollback is the safety net, not the first line of defense.
- **Admin access**: container port 443 must remain a TLS listener because the
  supplied compose publishes only 80/443. Extra listeners are allowed, but
  moving the only TLS listener to 8443 is rejected. Plain HTTP-only managed
  configurations are unsupported, including behind an upstream TLS terminator.
  The admin router remains HTTPS-only and authenticated on Traefik's default
  listeners, following the running configuration even after entrypoint renames
  and rollback. Its high priority reserves the entire admin hostname: user
  services must use another hostname, including services with path rules.
  The minimal recovery config has no certificate resolver, so recovery HTTPS
  uses Traefik's default self-signed certificate and shows a browser warning.
  The config page flags a missing heartbeat after 90 seconds (three default
  wrapper polls); adjust this threshold if you customise the polling interval.
- Entrypoints and certificate resolvers are edited in the **Managed Traefik**
  section on the config page. DNS-challenge resolvers also need their provider
  credentials (e.g. `CF_DNS_API_TOKEN` for Cloudflare); set them right there
  under **DNS provider credentials** — any number of them, for one or several
  resolvers/providers. Credentials are **write-only**: they can be set or
  replaced through the web but are never returned, and there is **no HTTP
  endpoint that serves them** — not to the wrapper, not to anyone. Values are
  stored **encrypted at rest** in a file on the panel volume (AES-256-GCM with
  the envelope header bound as authenticated data, keyed by
  `MANAGED_SECRETS_KEY`, at least 32 characters) — never in the database,
  which keeps only the names. To hand them to Traefik the panel decrypts them
  and writes a shell-sourceable env file (mode 0600) onto the `managed_secrets`
  volume, which compose backs with a **tmpfs** and mounts read-only into the
  Traefik container: the plaintext exists in RAM only, never on disk and never
  on the network. The wrapper polls that file, injects the variables as env,
  and restarts Traefik when they change (within its 30 s poll). After a host
  reboot the tmpfs is empty until the panel rewrites it on startup. The
  managed status reports `secretsEnv: { materialized, writtenAt, stale }`.
  You can still hard-code credentials as env vars on the `traefik` service
  instead, if you prefer.
- **Rotating `MANAGED_SECRETS_KEY`** makes the stored credentials
  unreadable — they are gone, not recoverable. The managed status then
  reports `secretsUndecryptable: true`; saving credentials again with
  `reset: true` (or removing every stored name) discards the old file and
  starts fresh, after which you re-enter the values. Credential files written
  by pre-release builds (format v1, no authenticated header) are treated the
  same way.
- **Security model**: only ports 80/443 are published. The panel (3000) and
  the Traefik API (8080) stay on the internal compose network; the panel is
  reachable only through an auto-generated Traefik route on your
  *Admin Panel Domain*, protected by HTTP basic auth from `ADMIN_PANEL_AUTH`
  (required — the bundle refuses to start without it). The wrapper fetches
  the **static config** (no secrets in it) over plain HTTP inside the compose
  network; **credentials never travel over the network** — they move through
  the in-memory `managed_secrets` volume only, and the wrapper's working copy
  lives on a `tmpfs` (`/run`) in the Traefik container.

First-time setup:

1. In `.env` set `ADMIN_PANEL_DOMAIN` to the DNS name you will use for the
   panel (e.g. `admin.example.com`) and point that record at the host. In
   managed mode the panel seeds its *Admin Panel Domain* from this variable
   on first start — only while the stored value is still the default; a
   domain set later in the UI always wins.
2. `docker compose -f docker-compose.managed.yml up -d`. Traefik starts with
   built-in defaults, fetches the managed config and publishes the admin
   route; the panel becomes available at `https://admin.example.com` behind
   the basic-auth prompt within about a minute (the first certificate
   issuance takes a moment).
3. On the **Configuration** page set your ACME email in the **Managed
   Traefik** section (and any DNS-provider credentials). Traefik restarts
   within ~30 seconds.

## Quick Start

### 1. Clone and Install Dependencies

```bash
git clone <repository-url>
cd traefik-proxy-admin
pnpm install
```

### 2. Set up PostgreSQL

```bash
# Start PostgreSQL with Docker Compose
docker-compose up -d

# Generate and run database migrations
pnpm db:generate
pnpm db:push
```

### 3. Environment Configuration

```bash
cp .env.example .env
# Edit .env with your configuration
```

### 4. Start the Development Server

```bash
pnpm dev
```

The admin panel will be available at `http://localhost:3000`

## Database Schema

### Services Table
- Service configuration (name, subdomain, target IP/port)
- Authentication method (none, shared_link, sso)
- Enable/disable status
- SSO user/group authorization

### Shared Links Table
- One-time or expiring shared links
- Session duration configuration
- Usage tracking

### Sessions Table
- Active user sessions
- Memory-cached for performance
- Automatic cleanup of expired sessions

### App Config Table
- Application-wide configuration
- SSO provider settings
- Global domain and certificate configuration
- Global middleware settings

## API Endpoints

### Traefik Configuration
- `GET /api/traefik/config` - Dynamic Traefik configuration

### Service Management
- `GET /api/services` - List all services
- `POST /api/services` - Create new service
- `PUT /api/services/[id]` - Update service
- `DELETE /api/services/[id]` - Delete service
- `POST /api/services/share-link` - Generate shared link

### Authentication
- `GET /api/auth/verify` - Forward-auth endpoint for Traefik
- `POST /api/auth/shared-link` - Authenticate with shared link
- `GET /api/auth/sso/login` - Initiate SSO login
- `GET /api/auth/sso/callback` - SSO callback handler

### Session Management
- `GET /api/sessions` - List active sessions
- `DELETE /api/sessions` - Delete all sessions
- `DELETE /api/sessions/[id]` - Delete specific session

### Global Configuration
- `GET /api/config` - Get global Traefik configuration
- `PUT /api/config` - Update global configuration

## Domains & Global Configuration

### Multi-Domain Configuration
- Manage any number of **Base Domains** on the **Domains** page (e.g., `apps.example.com`, `internal.example.net`, `demo.example.org`)
- Each domain has its own **Certificate Resolver** (e.g., `letsencrypt-dns`, `cloudflare-dns`, `letsencrypt-tls`) and **Wildcard Certificate** toggle (`*.domain` to keep service names out of CT logs)
- Services select a base domain and can route via **subdomain** (`{subdomain}.{domain}`), **apex** (`{domain}`), or **custom** hostnames

### Global Settings
- **Admin Panel Domain**: Hostname used for Traefik forward-auth callbacks and managed-mode routing
- **Default Entrypoints**: Default Traefik entrypoints pre-selected for new services
- **Global Middlewares**: Applied to all services automatically, combined with per-service middlewares (Order: Global → Auth → Service-specific)

## Traefik Configuration

Configure Traefik to use this service as a configuration provider:

```yaml
# traefik.yml
providers:
  http:
    endpoints:
      - "http://localhost:3000/api/traefik/config"
    pollInterval: "10s"

# Forward authentication
api:
  dashboard: true

entryPoints:
  web:
    address: ":80"
  websecure:
    address: ":443"

# Configure your certificate resolver for wildcard certificates
certificatesResolvers:
  letsencrypt-dns:  # Match this name in admin panel
    acme:
      email: your-email@example.com
      storage: acme.json
      dnsChallenge:
        provider: cloudflare  # Your DNS provider
        delayBeforeCheck: 10
```

### Example Global Configuration
```json
{
  "certResolver": "letsencrypt-dns",
  "globalMiddlewares": ["compression", "security-headers", "rate-limit"]
}
```

This configuration will:
- Make services accessible as `{service}.exposed.example.com`
- Use wildcard certificate `*.exposed.example.com`
- Apply compression, security headers, and rate limiting to all services

## Authentication Methods

### 1. No Authentication
Services are publicly accessible without any authentication.

### 2. Shared Links
- Generate time-limited, one-use links
- Configurable session duration
- Automatic session creation upon link usage

### 3. SSO Integration
- Configurable OAuth2/OIDC providers
- Group and user-based authorization
- Automatic session management

## SSO Configuration

SSO settings are managed through the admin panel and stored in the `app_config` table:

```json
{
  "enabled": true,
  "idpUrl": "https://your-idp.com",
  "clientId": "your-client-id",
  "clientSecret": "your-client-secret",
  "redirectUri": "http://localhost:3000/api/auth/sso/callback",
  "scopes": ["openid", "profile", "groups"]
}
```

## Session Management

- Sessions are stored in PostgreSQL and cached in memory for performance
- Automatic cleanup of expired sessions
- Admin interface for viewing and managing active sessions
- Real-time session validation for Traefik forward-auth

## Development

### Database Commands

```bash
# Generate new migration
pnpm db:generate

# Push schema changes
pnpm db:push

# View database in Drizzle Studio
pnpm db:studio
```

### Project Structure

```
src/
├── components/ui/          # shadcn/ui components
├── db/                    # Database schema and connection
├── lib/                   # Utility functions
│   ├── traefik-config.ts  # Traefik configuration generation
│   ├── session-manager.ts # Session management with memory cache
│   ├── shared-links.ts    # Shared link utilities
│   ├── sso-config.ts      # SSO configuration and handlers
│   └── utils.ts           # General utilities
app/
├── api/                   # API routes
│   ├── services/          # Service CRUD operations
│   ├── sessions/          # Session management
│   ├── traefik/           # Traefik configuration endpoint
│   └── auth/              # Authentication endpoints
├── sessions/              # Session management UI
├── auth/                  # Authentication pages
└── page.tsx               # Main admin panel
```

## Security Considerations

- All authentication tokens are stored securely with httpOnly cookies
- CSRF protection through state parameters in SSO flows
- Session tokens are cryptographically secure random values
- Forward-auth validation prevents unauthorized access
- Automatic session cleanup prevents token accumulation

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

Licensed under the GNU Affero General Public License v3.0 or later (AGPL-3.0-or-later).

This means you are free to use, modify, and distribute this software, but if you
run a modified version as a network service, you must make your source code
available to its users. See the [LICENSE](LICENSE) file for the full text.