# Externally-Managed Traefik

In externally-managed mode (the default), you run Traefik yourself and point its HTTP provider at `/api/traefik/config`.

## Traefik Provider Configuration

```yaml
# traefik.yml
providers:
  http:
    endpoints:
      - "http://localhost:3000/api/traefik/config"
    pollInterval: "10s"

api:
  dashboard: true

entryPoints:
  web:
    address: ":80"
  websecure:
    address: ":443"

certificatesResolvers:
  letsencrypt-dns:
    acme:
      email: your-email@example.com
      storage: acme.json
      dnsChallenge:
        provider: cloudflare
        delayBeforeCheck: 10
```

## Optional Traefik API & Metrics

Set these environment variables on the admin panel to enable the Runtime Explorer, entrypoint discovery, route-conflict checks, and per-service request histograms:

```bash
TRAEFIK_API_URL=http://traefik:8080
# Optional; defaults to ${TRAEFIK_API_URL}/metrics
TRAEFIK_METRICS_URL=http://traefik:8080/metrics
```

Enable Prometheus router/service labels on Traefik:

```text
--metrics.prometheus=true
--metrics.prometheus.addRoutersLabels=true
--metrics.prometheus.addServicesLabels=true
--metrics.prometheus.addEntryPointsLabels=true
```
