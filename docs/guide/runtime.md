# Runtime Explorer

The Runtime Explorer provides a read-only view of everything Traefik currently has loaded across every provider—HTTP/TCP/UDP routers, services, middlewares, plugins, and certificates—without needing to open Traefik's own dashboard separately.

<Shot
  name="runtime"
  alt="Runtime explorer showing live Traefik HTTP routers, services, middlewares, and providers"
  caption="Read-only live Traefik runtime snapshot across HTTP, file, and Docker providers."
/>

## Requirements

Set `TRAEFIK_API_URL` in the admin panel environment to point at Traefik's API endpoint (for example, `http://traefik:8080`). Enabling Traefik's API unlocks:

- Live router, service, middleware, and provider inspection on **Runtime**.
- Entrypoint and certificate-resolver discovery in the service editor.
- Route-conflict detection when another provider already claims a hostname.
- Optional Prometheus request metrics (`TRAEFIK_METRICS_URL`, defaulting to `${TRAEFIK_API_URL}/metrics`).
