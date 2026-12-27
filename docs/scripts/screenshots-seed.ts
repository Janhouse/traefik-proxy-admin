import bcrypt from "bcryptjs";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "../../lib/db/schema";

export interface SeededWorld {
  domainIds: Record<string, string>;
  serviceIds: Record<string, string>;
  services: Array<{
    key: string;
    id: string;
    name: string;
    hostname: string;
    target: string;
    enabled: boolean;
  }>;
}

export async function seedDemoData(databaseUrl: string): Promise<SeededWorld> {
  const pool = new Pool({ connectionString: databaseUrl });
  const db = drizzle(pool, { schema });

  try {
    const now = new Date();
    const minsAgo = (m: number) => new Date(now.getTime() - m * 60_000);
    const minsFromNow = (m: number) => new Date(now.getTime() + m * 60_000);

    // 1. Multiple base domains with distinct cert resolvers and wildcard modes
    const domainDefs = [
      {
        key: "apps",
        name: "Production Apps",
        domain: "apps.example.com",
        description: "Primary public-facing applications behind wildcard DNS challenge",
        useWildcardCert: true,
        certResolver: "letsencrypt-dns",
        isDefault: true,
      },
      {
        key: "internal",
        name: "Internal Tools",
        domain: "internal.example.net",
        description: "Headscale VPN services exposed selectively with SSO",
        useWildcardCert: true,
        certResolver: "cloudflare-dns",
        isDefault: false,
      },
      {
        key: "demo",
        name: "Customer Demos",
        domain: "demo.example.org",
        description: "Short-lived client preview environments",
        useWildcardCert: false,
        certResolver: "letsencrypt-tls",
        isDefault: false,
      },
      {
        key: "edge",
        name: "Status & Edge",
        domain: "status.example.io",
        description: "Public status pages and custom-hostname endpoints",
        useWildcardCert: true,
        certResolver: "letsencrypt-dns",
        isDefault: false,
      },
    ];

    const domainIds: Record<string, string> = {};
    for (const d of domainDefs) {
      const [inserted] = await db
        .insert(schema.domains)
        .values({
          name: d.name,
          domain: d.domain,
          description: d.description,
          useWildcardCert: d.useWildcardCert,
          certResolver: d.certResolver,
          isDefault: d.isDefault,
        })
        .returning({ id: schema.domains.id });
      domainIds[d.key] = inserted.id;
    }

    // 2. Reusable Basic Auth configurations and users
    const [opsAuth] = await db
      .insert(schema.basicAuthConfigs)
      .values({
        name: "Ops Team",
        description: "Shared credentials for infrastructure and Git tooling",
      })
      .returning({ id: schema.basicAuthConfigs.id });

    const [previewAuth] = await db
      .insert(schema.basicAuthConfigs)
      .values({
        name: "Staging Reviewers",
        description: "Temporary credentials for QA and staging previews",
      })
      .returning({ id: schema.basicAuthConfigs.id });

    const dummyHash = await bcrypt.hash("demo-password-not-used", 6);
    await db.insert(schema.basicAuthUsers).values([
      { configId: opsAuth.id, username: "ops-admin", passwordHash: dummyHash },
      { configId: opsAuth.id, username: "oncall-bot", passwordHash: dummyHash },
      { configId: previewAuth.id, username: "qa-reviewer", passwordHash: dummyHash },
    ]);

    // 3. Services spanning all 4 domains and all 3 hostname modes
    const serviceDefs = [
      {
        key: "grafana",
        name: "Grafana Monitoring",
        domainKey: "apps",
        hostnameMode: "subdomain" as const,
        subdomain: "grafana",
        customHostnames: null,
        hostname: "grafana.apps.example.com",
        targetIp: "10.10.2.15",
        targetPort: 3000,
        entrypoints: ["websecure"],
        isHttps: false,
        enabled: true,
        enableDurationMinutes: null,
        middlewares: ["compression@file"],
        security: [
          {
            securityType: "sso",
            priority: 0,
            config: { groups: ["platform-ops", "engineering"] },
          },
        ],
      },
      {
        key: "forgejo",
        name: "Forgejo Git",
        domainKey: "apps",
        hostnameMode: "subdomain" as const,
        subdomain: "git",
        customHostnames: null,
        hostname: "git.apps.example.com",
        targetIp: "10.10.2.20",
        targetPort: 3000,
        entrypoints: ["websecure"],
        isHttps: false,
        enabled: true,
        enableDurationMinutes: null,
        middlewares: ["rate-limit@file"],
        security: [
          {
            securityType: "basic_auth",
            priority: 0,
            config: { basicAuthConfigId: opsAuth.id },
          },
        ],
      },
      {
        key: "homeassistant",
        name: "Home Assistant",
        domainKey: "internal",
        hostnameMode: "subdomain" as const,
        subdomain: "home",
        customHostnames: null,
        hostname: "home.internal.example.net",
        targetIp: "10.10.4.12",
        targetPort: 8123,
        entrypoints: ["websecure"],
        isHttps: false,
        enabled: true,
        enableDurationMinutes: null,
        middlewares: [],
        security: [
          {
            securityType: "sso",
            priority: 0,
            config: { groups: ["admins"] },
          },
          {
            securityType: "shared_link",
            priority: 1,
            config: { defaultSessionDurationMinutes: 120 },
          },
        ],
      },
      {
        key: "vault",
        name: "Vaultwarden",
        domainKey: "internal",
        hostnameMode: "subdomain" as const,
        subdomain: "vault",
        customHostnames: null,
        hostname: "vault.internal.example.net",
        targetIp: "10.10.4.18",
        targetPort: 8443,
        entrypoints: ["websecure"],
        isHttps: true,
        enabled: true,
        enableDurationMinutes: null,
        middlewares: ["security-headers@file"],
        security: [
          {
            securityType: "sso",
            priority: 0,
            config: { groups: ["engineering"] },
          },
        ],
      },
      {
        key: "preview",
        name: "Client Preview",
        domainKey: "demo",
        hostnameMode: "apex" as const,
        subdomain: null,
        customHostnames: null,
        hostname: "demo.example.org",
        targetIp: "10.10.6.30",
        targetPort: 8080,
        entrypoints: ["websecure"],
        isHttps: false,
        enabled: true,
        enableDurationMinutes: 240,
        middlewares: [],
        security: [
          {
            securityType: "shared_link",
            priority: 0,
            config: { defaultSessionDurationMinutes: 60 },
          },
        ],
      },
      {
        key: "status",
        name: "Status Portal",
        domainKey: "edge",
        hostnameMode: "custom" as const,
        subdomain: null,
        customHostnames: ["status.example.io", "uptime.example.io"],
        hostname: "status.example.io",
        targetIp: "10.10.8.10",
        targetPort: 3001,
        entrypoints: ["websecure"],
        isHttps: false,
        enabled: true,
        enableDurationMinutes: null,
        middlewares: ["compression@file"],
        security: [],
      },
      {
        key: "staging",
        name: "Staging API",
        domainKey: "apps",
        hostnameMode: "subdomain" as const,
        subdomain: "api-staging",
        customHostnames: null,
        hostname: "api-staging.apps.example.com",
        targetIp: "10.10.6.44",
        targetPort: 4000,
        entrypoints: ["websecure"],
        isHttps: false,
        enabled: false,
        enableDurationMinutes: 60,
        middlewares: [],
        security: [
          {
            securityType: "basic_auth",
            priority: 0,
            config: { basicAuthConfigId: previewAuth.id },
          },
        ],
      },
    ];

    const serviceIds: Record<string, string> = {};
    const servicesOut: SeededWorld["services"] = [];

    for (const s of serviceDefs) {
      const [inserted] = await db
        .insert(schema.services)
        .values({
          name: s.name,
          subdomain: s.subdomain,
          hostnameMode: s.hostnameMode,
          customHostnames: s.customHostnames ? JSON.stringify(s.customHostnames) : null,
          domainId: domainIds[s.domainKey],
          targetIp: s.targetIp,
          targetPort: s.targetPort,
          entrypoints: JSON.stringify(s.entrypoints),
          isHttps: s.isHttps,
          insecureSkipVerify: s.isHttps,
          enabled: s.enabled,
          enabledAt: s.enabled ? minsAgo(35) : null,
          enableDurationMinutes: s.enableDurationMinutes,
          middlewares: s.middlewares.length ? JSON.stringify(s.middlewares) : null,
        })
        .returning({ id: schema.services.id });

      serviceIds[s.key] = inserted.id;
      servicesOut.push({
        key: s.key,
        id: inserted.id,
        name: s.name,
        hostname: s.hostname,
        target: `${s.isHttps ? "https" : "http"}://${s.targetIp}:${s.targetPort}`,
        enabled: s.enabled,
      });

      for (const sec of s.security) {
        await db.insert(schema.serviceSecurityConfigs).values({
          serviceId: inserted.id,
          securityType: sec.securityType,
          isEnabled: true,
          priority: sec.priority,
          config: JSON.stringify(sec.config),
        });
      }
    }

    // 4. Rolling traffic metrics over the past 60 minutes (24 buckets)
    const metricProfiles: Record<string, number[]> = {
      grafana: [42, 48, 55, 61, 58, 72, 69, 64, 77, 83, 79, 91, 88, 95, 84, 78, 82, 90, 96, 89, 85, 92, 99, 94],
      forgejo: [18, 22, 19, 25, 31, 28, 34, 29, 26, 38, 41, 35, 30, 28, 33, 39, 44, 37, 32, 29, 36, 40, 38, 34],
      homeassistant: [12, 14, 15, 13, 16, 18, 17, 15, 19, 22, 20, 18, 17, 21, 24, 19, 18, 16, 20, 23, 21, 19, 22, 20],
      vault: [8, 9, 11, 7, 10, 12, 9, 8, 14, 13, 11, 10, 9, 12, 15, 11, 10, 9, 13, 12, 10, 11, 14, 12],
      preview: [4, 6, 9, 15, 22, 18, 14, 11, 8, 12, 16, 19, 14, 10, 9, 13, 17, 15, 12, 10, 14, 16, 13, 11],
      status: [65, 68, 71, 69, 74, 72, 70, 75, 78, 76, 73, 79, 82, 80, 77, 81, 84, 79, 76, 80, 83, 85, 82, 86],
    };

    const metricRows: Array<typeof schema.routerMetricSamples.$inferInsert> = [];
    for (const [key, series] of Object.entries(metricProfiles)) {
      const serviceId = serviceIds[key];
      series.forEach((req2xx, idx) => {
        const minutesBack = (series.length - 1 - idx) * 2.5;
        const req4xx = idx % 7 === 0 ? 1 : 0;
        const total = req2xx + req4xx;
        metricRows.push({
          ts: minsAgo(minutesBack),
          serviceId,
          router: `service-${key}`,
          req2xx,
          req3xx: Math.floor(req2xx * 0.08),
          req4xx,
          req5xx: 0,
          reqOther: 0,
          durSumMs: total * (22 + (idx % 12)),
          durCount: total,
        });
      });
    }
    await db.insert(schema.routerMetricSamples).values(metricRows);

    // 5. Shared link + active sessions (SSO & shared link)
    const [shareLink] = await db
      .insert(schema.sharedLinks)
      .values({
        serviceId: serviceIds.preview,
        token: "demo-share-token-01",
        expiresAt: minsFromNow(180),
        isUsed: true,
        usedAt: minsAgo(18),
        sessionDurationMinutes: 60,
      })
      .returning({ id: schema.sharedLinks.id });

    await db.insert(schema.sessions).values([
      {
        serviceId: serviceIds.grafana,
        sessionToken: "demo-session-sso-alice",
        userIdentifier: "alice@example.com",
        expiresAt: minsFromNow(410),
        lastAccessedAt: minsAgo(2),
        createdAt: minsAgo(70),
      },
      {
        serviceId: serviceIds.vault,
        sessionToken: "demo-session-sso-bob",
        userIdentifier: "bob@example.com",
        expiresAt: minsFromNow(320),
        lastAccessedAt: minsAgo(6),
        createdAt: minsAgo(45),
      },
      {
        serviceId: serviceIds.homeassistant,
        sessionToken: "demo-session-sso-carol",
        userIdentifier: "carol@example.com",
        expiresAt: minsFromNow(195),
        lastAccessedAt: minsAgo(11),
        createdAt: minsAgo(90),
      },
      {
        serviceId: serviceIds.preview,
        sharedLinkId: shareLink.id,
        sessionToken: "demo-session-share-preview",
        userIdentifier: null,
        expiresAt: minsFromNow(42),
        lastAccessedAt: minsAgo(4),
        createdAt: minsAgo(18),
      },
    ]);

    // 6. Global config & SSO config
    await db.insert(schema.appConfig).values([
      {
        key: "traefik_global_config",
        value: JSON.stringify({
          adminPanelDomain: "admin.apps.example.com",
          defaultEntrypoints: ["websecure"],
          globalMiddlewares: ["compression@file", "security-headers@file"],
          defaultEnableDurationMinutes: 720,
        }),
        description: "Global Traefik configuration settings",
      },
      {
        key: "sso_config",
        value: JSON.stringify({
          enabled: true,
          idpUrl: "https://auth.example.com/application/o/traefik-proxy/",
          clientId: "traefik-proxy-admin",
          clientSecret: "demo-client-secret-placeholder",
          redirectUri: "https://admin.apps.example.com/api/auth/sso/callback",
          scopes: ["openid", "profile", "email", "groups"],
        }),
        description: "OIDC / SSO provider configuration",
      },
    ]);

    return { domainIds, serviceIds, services: servicesOut };
  } finally {
    await pool.end();
  }
}
