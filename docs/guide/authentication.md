# Authentication & Sessions

Services can be left public or protected by one or more layered authentication methods via Traefik forward-auth and Basic Auth middlewares.

## Supported Authentication Methods

1. **None**: Publicly accessible without authentication.
2. **SSO (OIDC / OAuth2)**: Redirects unauthenticated visitors to your identity provider and authorizes them by user or group claims.
3. **Shared Links**: Time-limited, one-use URLs generated per service that grant a bounded browser session when redeemed.
4. **Basic Auth**: Reusable username/password sets managed under **Security** and attached to any number of services.

## Reusable Basic Auth Configurations

Manage shared credential sets on the **Security** page. Passwords are stored as bcrypt hashes, and a single configuration can be referenced by multiple services.

<Shot
  name="security"
  alt="Security page showing reusable basic-auth configurations and user lists"
  caption="Reusable basic-auth credential sets shared across services."
/>

## Active Sessions

Authenticated SSO and shared-link sessions are stored in PostgreSQL with an in-memory cache for fast forward-auth verification. The **Sessions** page lets administrators inspect active sessions, view remaining lifetimes, and revoke individual or all sessions immediately.

<Shot
  name="sessions"
  alt="Sessions page listing active SSO and shared-link sessions with expiry countdowns"
  caption="Active sessions with user/service details, expiry countdowns, and one-click revocation."
/>
