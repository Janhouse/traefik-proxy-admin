# Overview

Traefik Proxy Admin is a web-based control plane for generating dynamic Traefik configurations stored in PostgreSQL. It works standalone or alongside VPNs such as Headscale to expose internal services safely to the public internet.

## How It Works

1. You define one or more **Domains** with their certificate resolvers and wildcard settings.
2. You create **Services** pointing at internal `IP:port` targets, choosing a base domain and hostname mode (`subdomain`, `apex`, or `custom`).
3. You optionally attach **Authentication** (SSO, expiring shared links, or reusable Basic Auth configs) to each service.
4. Traefik polls `/api/traefik/config` via its HTTP provider and applies routing updates automatically.

## Two Deployment Modes

- **Externally-managed Traefik (default)**: You run and configure Traefik yourself; the panel supplies dynamic routing configuration over HTTP.
- **Fully-managed Traefik**: A Docker Compose bundle where the panel also manages Traefik's static configuration (`traefik.yml`), entrypoints, ACME resolvers, and encrypted DNS-provider credentials.

See [Deployment Modes](/deploy/) to pick the right setup.
