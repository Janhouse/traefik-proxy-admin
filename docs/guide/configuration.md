# Global & Managed Traefik Configuration

The **Configuration** page controls panel-wide defaults, SSO provider settings, and—when running in fully-managed mode—Traefik's static configuration.

## Global Settings

<Shot
  name="config"
  alt="Global configuration page with admin panel domain, default entrypoints, global middlewares, and SSO settings"
  caption="Global settings: admin panel domain, default entrypoints, global middlewares, and OIDC/SSO configuration."
/>

- **Admin Panel Domain**: Public hostname where Traefik forwards auth callbacks and reaches the admin panel.
- **Default Entrypoints**: Pre-selected entrypoints applied to new services (for example, `websecure`).
- **Global Middlewares**: Traefik middlewares automatically prepended to every generated router (for example, `compression`, `security-headers`, `rate-limit`).
- **SSO Provider**: OIDC/OAuth2 issuer URL, client ID/secret, redirect URI, and scopes.

## Managed Traefik Static Configuration

When `TRAEFIK_MANAGED=true` (see [Fully-Managed Traefik Bundle](/deploy/managed-traefik)), the **Configuration** page reveals the **Managed Traefik** section:

<Shot
  name="config-managed"
  alt="Managed Traefik static configuration section with entrypoints, ACME resolvers, and encrypted DNS credentials"
  caption="Managed Traefik mode: edit entrypoints, ACME certificate resolvers, and write-only encrypted DNS provider credentials."
/>

- **Entrypoints**: Manage listening ports, HTTP-to-HTTPS redirects, and default TLS resolvers. Container port `443` must remain TLS-enabled without a redirect so the admin panel stays reachable.
- **Certificate Resolvers**: Configure `tlsChallenge`, `httpChallenge`, or `dnsChallenge` resolvers with ACME emails and DNS providers.
- **DNS Provider Credentials**: Write-only secrets encrypted at rest with AES-256-GCM (`MANAGED_SECRETS_KEY`) and materialized only onto an in-memory `tmpfs` mount shared with Traefik.

## Traefik Setup Snippets

The **Traefik Config** button in the top navigation opens ready-to-copy `traefik.yml` and `docker-compose.yml` snippets populated from your current configuration and default domain.

<Shot
  name="traefik-config"
  alt="Traefik Configuration setup page with copyable traefik.yml and docker-compose.yml snippets"
  caption="Copyable traefik.yml and docker-compose.yml snippets for connecting an external Traefik instance."
/>
