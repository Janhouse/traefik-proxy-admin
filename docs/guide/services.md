# Services & Routing

Services map external hostnames to internal HTTP or HTTPS backends and control entrypoints, match rules, middlewares, and auto-disable timers.

<Shot
  name="services"
  alt="Services list showing proxy routes across multiple domains, traffic sparklines, reachability, and auth badges"
  caption="Services list spanning multiple base domains with traffic histograms, reachability chips, and authentication indicators."
/>

## Hostname Modes

Each service belongs to one of your configured base domains and uses one of three hostname modes:

- **Subdomain**: Combines a subdomain prefix with the selected base domain (`grafana.apps.example.com`).
- **Apex**: Routes directly on the base domain itself (`demo.example.org`).
- **Custom**: Routes on one or more explicit hostnames (`status.example.io`, `uptime.example.io`).

## Creating & Editing a Service

<Shot
  name="service-edit"
  alt="Service configuration form with domain selector, hostname mode, target backend, and routing rules"
  caption="Editing a service: choose from any configured base domain, set backend protocol/headers, and configure match rules."
/>

Key controls available per service:

- **Target backend**: Internal IP/hostname, port, HTTP vs HTTPS, and optional `insecureSkipVerify` for self-signed upstream certificates.
- **Entrypoints**: Select one or more discovered Traefik entrypoints (or fall back to the global default entrypoints).
- **Match rules**: Structured Traefik v3 routing rules (path prefixes, headers, methods) with drag-and-drop ordering.
- **Middlewares & headers**: Attach per-service Traefik middlewares (applied after global and auth middlewares) and custom upstream request headers.
- **Auto-disable timer**: Optionally keep a route enabled for a fixed duration (for example, 1 hour or 24 hours) before automatically disabling it.
- **Traffic & reachability**: When Traefik API and Prometheus metrics are enabled, each row shows live reachability and a 1-hour request histogram.
