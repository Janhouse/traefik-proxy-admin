# Multi-Domain Management

Traefik Proxy Admin supports **multiple base domains** simultaneously. Each domain is configured independently with its own certificate resolver, wildcard TLS behaviour, and default status.

<Shot
  name="domains"
  alt="Domains table listing multiple base domains with certificate resolvers and wildcard settings"
  caption="Multiple base domains configured with distinct certificate resolvers and wildcard settings."
/>

## Domain Options

| Field | Description |
| --- | --- |
| **Name** | Human-readable label shown in dropdowns and tables (for example, `Production Apps`). |
| **Domain** | Base DNS name (for example, `apps.example.com`). Services in subdomain mode resolve as `<subdomain>.<domain>`. |
| **Certificate Resolver** | Traefik ACME resolver name (for example, `letsencrypt-dns` or `letsencrypt-tls`). |
| **Wildcard Certificate** | Requests a wildcard certificate (`*.domain`) alongside the apex domain so individual service names stay out of Certificate Transparency logs. |
| **Default Domain** | Pre-selected automatically when creating a new service. |

## Sorting & Validation

- Domains are sorted alphabetically by default and support interactive column sorting.
- A domain cannot be deleted while services still reference it. Reassign or remove dependent services first.
