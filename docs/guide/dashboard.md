# Dashboard

The Dashboard gives a live overview of configured services, backend reachability, and the connected Traefik runtime.

<Shot
  name="dashboard"
  alt="Dashboard showing service stats, multi-domain health feed, and Traefik runtime summary"
  caption="Dashboard with multi-domain service health and connected Traefik runtime summary."
/>

## What You See

- **Stat strip**: Total services, enabled routes, reachable backends, and unreachable backends.
- **Service health feed**: Enabled services sorted to the top with their primary hostname, status badge, and live reachability chip. Clicking any row opens that service.
- **Traefik runtime panel**: Connected Traefik version, active entrypoints, and counts of HTTP routers, services, and middlewares when `TRAEFIK_API_URL` is configured.
- **Quick links**: Direct shortcuts to Runtime, Domains, Security, and Sessions.
