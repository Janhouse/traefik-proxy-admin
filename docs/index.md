---
layout: home

hero:
  name: Traefik Proxy Admin
  text: Multi-domain reverse proxy control plane for Traefik
  tagline: Manage dynamic routes across multiple base domains, layer SSO, shared links, and basic auth, and inspect live Traefik runtime state from one web UI.
  actions:
    - theme: brand
      text: Read the Guide
      link: /guide/
    - theme: alt
      text: Deployment Modes
      link: /deploy/

features:
  - title: Multi-Domain Management
    details: Configure any number of base domains, each with its own certificate resolver, wildcard certificate setting, and default flag.
  - title: Flexible Service Routing
    details: Expose internal services via subdomains, apex domains, or custom hostnames with entrypoints, match rules, middlewares, and auto-disable timers.
  - title: Layered Authentication
    details: Protect individual services with OIDC/OAuth2 SSO, one-time expiring shared links, or reusable HTTP Basic Auth credential sets.
  - title: Live Runtime & Managed Mode
    details: Inspect live Traefik routers, services, middlewares, and metrics, or let the panel manage Traefik static configuration and encrypted DNS credentials.
---

<div style="max-width: 1152px; margin: 24px auto 0; padding: 0 24px;">
  <Shot
    name="dashboard"
    alt="Traefik Proxy Admin dashboard showing multi-domain services, reachability, and live Traefik runtime"
    caption="Dashboard overview: service health across multiple base domains alongside live Traefik runtime stats."
  />
</div>
