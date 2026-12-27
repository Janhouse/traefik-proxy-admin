/**
 * Captures light and dark WebP screenshots of Traefik Proxy Admin for the
 * VitePress documentation and README.
 *
 * Usage:
 *   pnpm docs:screenshots [--only dashboard,domains,...] [--build]
 *
 * Spins up a throwaway PostgreSQL container (tmpfs, never touches any dev DB),
 * applies Drizzle migrations, seeds multi-domain demo data, starts Next.js on
 * an ephemeral localhost port, stubs live Traefik API responses in Playwright,
 * and saves WebP pairs into docs/public/screenshots/<name>-{light,dark}.webp.
 */
import { execFileSync, spawn, type ChildProcess } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import net from "node:net";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import type { BrowserContext, Page } from "playwright";
import type {
  BackendHealthResponse,
  CertificatesResponse,
  CertResolversResponse,
  EntrypointsResponse,
  MiddlewaresResponse,
  RouteConflictsResponse,
  RuntimeResponse,
} from "../../lib/traefik-client-types";
import type { ManagedModeResponse } from "../../lib/managed-traefik-types";
import { seedDemoData, type SeededWorld } from "./screenshots-seed";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, "../..");
const OUT = join(ROOT, "docs/public/screenshots");

// ── CLI flags ──────────────────────────────────────────────────────────────

const argv = process.argv.slice(2);
const hasFlag = (name: string) => argv.includes(`--${name}`);
const onlySet = (() => {
  const idx = argv.findIndex((a) => a === "--only" || a.startsWith("--only="));
  if (idx < 0) return null;
  const raw = argv[idx].includes("=") ? argv[idx].split("=")[1] : argv[idx + 1];
  return new Set(
    (raw ?? "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
  );
})();

// ── Helpers ────────────────────────────────────────────────────────────────

function getFreePort(): Promise<number> {
  return new Promise((resolvePort, reject) => {
    const srv = net.createServer();
    srv.unref();
    srv.on("error", reject);
    srv.listen(0, "127.0.0.1", () => {
      const addr = srv.address();
      const port = typeof addr === "object" && addr ? addr.port : 0;
      srv.close(() => resolvePort(port));
    });
  });
}

async function waitForHttp(url: string, timeoutMs = 45_000): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // Server still booting
    }
    await new Promise((r) => setTimeout(r, 400));
  }
  throw new Error(`Timed out waiting for ${url}`);
}

function startThrowawayPostgres(): { containerId: string; databaseUrl: string } {
  console.log("Starting throwaway PostgreSQL container…");
  const containerId = execFileSync(
    "docker",
    [
      "run",
      "--rm",
      "-d",
      "--tmpfs",
      "/var/lib/postgresql/data:rw",
      "-e",
      "POSTGRES_DB=traefik_docs",
      "-e",
      "POSTGRES_USER=docs",
      "-e",
      "POSTGRES_PASSWORD=docs",
      "-p",
      "127.0.0.1::5432",
      "postgres:16-alpine",
    ],
    { encoding: "utf8" }
  ).trim();

  const portOut = execFileSync("docker", ["port", containerId, "5432/tcp"], {
    encoding: "utf8",
  }).trim();
  const hostPort = portOut.split("\n")[0].split(":").pop()?.trim();
  if (!hostPort) {
    throw new Error(`Could not determine mapped Postgres port: ${portOut}`);
  }

  // Wait until pg_isready succeeds twice (initdb + server start)
  const deadline = Date.now() + 60_000;
  let readyCount = 0;
  while (Date.now() < deadline) {
    try {
      execFileSync(
        "docker",
        ["exec", containerId, "pg_isready", "-U", "docs", "-d", "traefik_docs"],
        { stdio: "ignore" }
      );
      readyCount++;
      if (readyCount >= 2) break;
    } catch {
      readyCount = 0;
    }
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 500);
  }
  if (readyCount < 2) {
    throw new Error("Timed out waiting for throwaway PostgreSQL to accept connections");
  }

  return {
    containerId,
    databaseUrl: `postgresql://docs:docs@127.0.0.1:${hostPort}/traefik_docs`,
  };
}

// ── Mock Traefik payloads ──────────────────────────────────────────────────

function buildTraefikMocks(world: SeededWorld, managedMode: boolean) {
  const nowIso = new Date().toISOString();

  const health: BackendHealthResponse = {
    configured: true,
    reachable: true,
    checkedAt: nowIso,
    services: Object.fromEntries(
      world.services.map((s) => [
        s.id,
        s.enabled
          ? { state: "up", up: 1, total: 1, source: "traefik" as const }
          : { state: "na", up: 0, total: 0, source: "none" as const },
      ])
    ),
  };

  const entrypoints: EntrypointsResponse = {
    configured: true,
    reachable: true,
    entrypoints: [
      { name: "web", address: ":80" },
      { name: "websecure", address: ":443" },
    ],
  };

  const middlewares: MiddlewaresResponse = {
    configured: true,
    reachable: true,
    middlewares: [
      { name: "compression@file", type: "compress", provider: "file", status: "enabled" },
      { name: "security-headers@file", type: "headers", provider: "file", status: "enabled" },
      { name: "rate-limit@file", type: "rateLimit", provider: "file", status: "enabled" },
      { name: "forward-auth@http", type: "forwardAuth", provider: "http", status: "enabled" },
    ],
  };

  const certResolvers: CertResolversResponse = {
    configured: true,
    reachable: true,
    resolvers: [
      { name: "letsencrypt-dns", source: "router" },
      { name: "cloudflare-dns", source: "router" },
      { name: "letsencrypt-tls", source: "entrypoint" },
    ],
  };

  const conflicts: RouteConflictsResponse = {
    configured: true,
    reachable: true,
    routers: [],
  };

  const certificates: CertificatesResponse = {
    configured: true,
    reachable: true,
    supported: true,
    certificates: [
      {
        name: "a1b2c3d4e5f60718293a4b5c6d7e8f90",
        commonName: "*.apps.example.com",
        sans: ["apps.example.com", "*.apps.example.com"],
        issuer: "Let's Encrypt",
        serialNumber: "04:9A:1F:2B:8C:7D:6E:5F",
        notBefore: new Date(Date.now() - 20 * 86_400_000).toISOString(),
        notAfter: new Date(Date.now() + 70 * 86_400_000).toISOString(),
        daysRemaining: 70,
        keyType: "ECDSA",
        keySize: 256,
        signatureAlgorithm: "ECDSA-SHA256",
        status: "enabled",
      },
      {
        name: "f0e1d2c3b4a5968778695a4b3c2d1e0f",
        commonName: "*.internal.example.net",
        sans: ["internal.example.net", "*.internal.example.net"],
        issuer: "Let's Encrypt",
        serialNumber: "03:4C:8E:12:9F:3A:7B:11",
        notBefore: new Date(Date.now() - 12 * 86_400_000).toISOString(),
        notAfter: new Date(Date.now() + 78 * 86_400_000).toISOString(),
        daysRemaining: 78,
        keyType: "ECDSA",
        keySize: 256,
        signatureAlgorithm: "ECDSA-SHA256",
        status: "enabled",
      },
    ],
  };

  const enabledServices = world.services.filter((s) => s.enabled);
  const runtime: RuntimeResponse = {
    configured: true,
    reachable: true,
    syncedAt: nowIso,
    version: { version: "3.7.4", codename: "cheddar" },
    entrypoints: entrypoints.entrypoints,
    counts: {
      httpRouters: enabledServices.length + 1,
      httpServices: enabledServices.length + 1,
      middlewares: middlewares.middlewares.length,
      tcpRouters: 0,
      tcpServices: 0,
      tcpMiddlewares: 0,
      udpRouters: 0,
      udpServices: 0,
      plugins: 0,
      certificates: certificates.certificates.length,
    },
    httpRouters: [
      {
        name: "admin-panel@http",
        rule: "Host(`admin.apps.example.com`)",
        entryPoints: ["websecure"],
        service: "admin-panel@http",
        middlewares: ["security-headers@file"],
        provider: "http",
        status: "enabled",
        health: "up",
      },
      ...enabledServices.map((s) => ({
        name: `service-${s.key}@http`,
        rule: `Host(\`${s.hostname}\`)`,
        entryPoints: ["websecure"],
        service: `service-${s.key}@http`,
        middlewares:
          s.key === "status"
            ? ["compression@file"]
            : ["compression@file", "forward-auth@http"],
        provider: "http",
        status: "enabled",
        health: "up" as const,
      })),
    ],
    httpServices: [
      {
        name: "admin-panel@http",
        type: "loadbalancer",
        servers: ["http://127.0.0.1:3000"],
        up: 1,
        total: 1,
        provider: "http",
        health: "up",
      },
      ...enabledServices.map((s) => ({
        name: `service-${s.key}@http`,
        type: "loadbalancer",
        servers: [s.target],
        up: 1,
        total: 1,
        provider: "http",
        health: "up" as const,
      })),
    ],
    middlewares: [
      {
        name: "compression@file",
        type: "compress",
        provider: "file",
        usedBy: ["service-grafana@http", "service-status@http"],
      },
      {
        name: "security-headers@file",
        type: "headers",
        provider: "file",
        usedBy: ["admin-panel@http", "service-vault@http"],
      },
      {
        name: "rate-limit@file",
        type: "rateLimit",
        provider: "file",
        usedBy: ["service-forgejo@http"],
      },
      {
        name: "forward-auth@http",
        type: "forwardAuth",
        provider: "http",
        usedBy: [
          "service-grafana@http",
          "service-homeassistant@http",
          "service-vault@http",
        ],
      },
    ],
    tcpRouters: [],
    tcpServices: [],
    tcpMiddlewares: [],
    udpRouters: [],
    udpServices: [],
    plugins: [],
  };

  const managed: ManagedModeResponse = managedMode
    ? {
        managed: true,
        adminAuthConfigured: true,
        config: {
          entrypoints: [
            { name: "web", port: 80, redirectToEntrypoint: "websecure" },
            {
              name: "websecure",
              port: 443,
              tls: { enabled: true, certResolver: "letsencrypt-dns" },
            },
          ],
          certResolvers: [
            {
              name: "letsencrypt-dns",
              email: "ops@example.com",
              challenge: "dnsChallenge",
              dnsProvider: "cloudflare",
            },
            {
              name: "letsencrypt-tls",
              email: "ops@example.com",
              challenge: "tlsChallenge",
            },
          ],
          logLevel: "INFO",
        },
        secretNames: ["CF_DNS_API_TOKEN"],
        secretsEnv: {
          materialized: true,
          writtenAt: nowIso,
          stale: false,
        },
        secretsUndecryptable: false,
        status: {
          currentHash: "8c3e1a9d4f7b",
          lastAppliedHash: "8c3e1a9d4f7b",
          lastFetchedAt: nowIso,
          pending: false,
          rejected: false,
        },
      }
    : {
        managed: false,
        adminAuthConfigured: false,
        config: null,
        secretNames: [],
        status: null,
      };

  return {
    health,
    entrypoints,
    middlewares,
    certResolvers,
    conflicts,
    certificates,
    runtime,
    managed,
  };
}

async function installTraefikRoutes(
  ctx: BrowserContext,
  world: SeededWorld,
  managedMode: boolean
) {
  const mocks = buildTraefikMocks(world, managedMode);
  await ctx.route("**/api/traefik/**", async (route) => {
    const pathname = new URL(route.request().url()).pathname;
    if (pathname === "/api/traefik/health") return route.fulfill({ json: mocks.health });
    if (pathname === "/api/traefik/runtime") return route.fulfill({ json: mocks.runtime });
    if (pathname === "/api/traefik/entrypoints") return route.fulfill({ json: mocks.entrypoints });
    if (pathname === "/api/traefik/middlewares") return route.fulfill({ json: mocks.middlewares });
    if (pathname === "/api/traefik/cert-resolvers") return route.fulfill({ json: mocks.certResolvers });
    if (pathname === "/api/traefik/conflicts") return route.fulfill({ json: mocks.conflicts });
    if (pathname === "/api/traefik/certificates") return route.fulfill({ json: mocks.certificates });
    if (pathname === "/api/traefik/managed") return route.fulfill({ json: mocks.managed });
    return route.continue();
  });
}

// ── Shot definitions ───────────────────────────────────────────────────────

interface ShotDef {
  name: string;
  path: (w: SeededWorld) => string;
  ready: string | RegExp;
  managed?: boolean;
  act?: (page: Page) => Promise<void>;
}

const SHOTS: ShotDef[] = [
  {
    name: "dashboard",
    path: () => "/",
    ready: "Grafana Monitoring",
  },
  {
    name: "domains",
    path: () => "/domains",
    ready: "apps.example.com",
  },
  {
    name: "services",
    path: () => "/services",
    ready: "Grafana Monitoring",
  },
  {
    name: "service-edit",
    path: (w) => `/services/${w.serviceIds.grafana}/edit`,
    ready: "Grafana Monitoring",
  },
  {
    name: "runtime",
    path: () => "/runtime",
    ready: "service-grafana@http",
  },
  {
    name: "security",
    path: () => "/security",
    ready: "Ops Team",
    act: async (page) => {
      // Expand the first Basic Auth config row so users are visible
      const expandBtn = page.getByRole("button", { name: /Ops Team|Expand/i }).first();
      if (await expandBtn.isVisible().catch(() => false)) {
        await expandBtn.click().catch(() => {});
      }
    },
  },
  {
    name: "sessions",
    path: () => "/sessions",
    ready: "alice@example.com",
  },
  {
    name: "config",
    path: () => "/config",
    ready: "Admin Panel Domain",
  },
  {
    name: "config-managed",
    path: () => "/config",
    ready: "Managed Traefik",
    managed: true,
    act: async (page) => {
      const heading = page.getByText("Managed Traefik", { exact: false }).first();
      await heading.evaluate((el) => {
        el.scrollIntoView({ block: "start" });
        window.scrollBy(0, -88);
      });
    },
  },
  {
    name: "traefik-config",
    path: () => "/traefik-config",
    ready: "traefik.yml",
  },
];

// ── In-browser PNG -> WebP encoder ─────────────────────────────────────────

const QUALITY = 0.9;
const ENCODE_WEBP = `async (b64, quality) => {
  const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
  const bmp = await createImageBitmap(new Blob([bytes], { type: "image/png" }));
  const canvas = new OffscreenCanvas(bmp.width, bmp.height);
  canvas.getContext("2d").drawImage(bmp, 0, 0);
  const out = await canvas.convertToBlob({ type: "image/webp", quality });
  if (out.type !== "image/webp") throw new Error("no WebP encoder: " + out.type);
  const buf = new Uint8Array(await out.arrayBuffer());
  let s = "";
  for (let i = 0; i < buf.length; i += 0x8000) {
    s += String.fromCharCode(...buf.subarray(i, i + 0x8000));
  }
  return btoa(s);
}`;

// ── Main ───────────────────────────────────────────────────────────────────

async function main() {
  const started = Date.now();

  if (hasFlag("build") || !existsSync(join(ROOT, ".next/BUILD_ID"))) {
    console.log("Building Next.js app…");
    execFileSync("pnpm", ["build"], { cwd: ROOT, stdio: "inherit" });
  }

  let containerId: string | null = null;
  let nextProc: ChildProcess | null = null;
  let closeBrowser: (() => Promise<void>) | null = null;
  let cleaned = false;

  const cleanup = async () => {
    if (cleaned) return;
    cleaned = true;
    await closeBrowser?.().catch(() => {});
    if (nextProc && !nextProc.killed) {
      nextProc.kill("SIGTERM");
    }
    if (containerId) {
      try {
        execFileSync("docker", ["rm", "-f", containerId], { stdio: "ignore" });
      } catch {
        // Already stopped/removed
      }
    }
  };

  process.on("SIGINT", () => void cleanup().then(() => process.exit(130)));
  process.on("SIGTERM", () => void cleanup().then(() => process.exit(143)));

  try {
    const pg = startThrowawayPostgres();
    containerId = pg.containerId;

    console.log("Running Drizzle migrations…");
    execFileSync("pnpm", ["exec", "drizzle-kit", "migrate"], {
      cwd: ROOT,
      env: { ...process.env, DATABASE_URL: pg.databaseUrl },
      stdio: "inherit",
    });

    console.log("Seeding multi-domain demo data…");
    const world = await seedDemoData(pg.databaseUrl);

    const port = await getFreePort();
    const baseUrl = `http://127.0.0.1:${port}`;
    console.log(`Starting Next.js on ${baseUrl}…`);

    nextProc = spawn("pnpm", ["exec", "next", "start", "-p", String(port), "-H", "127.0.0.1"], {
      cwd: ROOT,
      env: {
        ...process.env,
        NODE_ENV: "production",
        DATABASE_URL: pg.databaseUrl,
        NEXT_PUBLIC_BASE_URL: baseUrl,
        BUILD_ID: "v1.0.0",
        TRAEFIK_API_URL: "http://127.0.0.1:18080",
        TRAEFIK_MANAGED: "false",
      },
      stdio: ["ignore", "pipe", "pipe"],
    });

    nextProc.stderr?.on("data", (chunk: Buffer) => {
      const msg = chunk.toString().trim();
      if (msg && !msg.includes("ECONNREFUSED")) {
        process.stderr.write(`[next] ${msg}\n`);
      }
    });

    await waitForHttp(`${baseUrl}/api/health`);

    const { chromium } = await import("playwright");
    mkdirSync(OUT, { recursive: true });
    for (const f of readdirSync(OUT)) {
      if (f.startsWith("_failed-")) rmSync(join(OUT, f));
    }

    const browser = await chromium
      .launch()
      .catch(() => chromium.launch({ executablePath: "/usr/bin/chromium" }));
    closeBrowser = () => browser.close();

    const encoderPage = await (await browser.newContext()).newPage();
    const toWebp = async (png: Buffer) =>
      Buffer.from(
        (await encoderPage.evaluate(
          `(${ENCODE_WEBP})(${JSON.stringify(png.toString("base64"))}, ${QUALITY})`
        )) as string,
        "base64"
      );

    const shots = SHOTS.filter((s) => !onlySet || onlySet.has(s.name));
    if (onlySet) {
      for (const n of onlySet) {
        if (!SHOTS.some((s) => s.name === n)) {
          console.warn(`Warning: unknown shot "${n}"`);
        }
      }
    }

    const failed: string[] = [];

    for (const theme of ["light", "dark"] as const) {
      for (const managedMode of [false, true] as const) {
        const batch = shots.filter((s) => Boolean(s.managed) === managedMode);
        if (batch.length === 0) continue;

        const ctx = await browser.newContext({
          viewport: { width: 1440, height: 900 },
          deviceScaleFactor: 1.5,
          colorScheme: theme,
          reducedMotion: "reduce",
          locale: "en-US",
        });

        await ctx.addInitScript(`
          try { localStorage.setItem("theme", ${JSON.stringify(theme)}); } catch {}
          document.addEventListener("DOMContentLoaded", () => {
            const style = document.createElement("style");
            style.textContent = "footer.app-footer span.ml-auto.font-mono { visibility: hidden; }";
            document.head.append(style);
          });
        `);
        await installTraefikRoutes(ctx, world, managedMode);

        for (const shot of batch) {
          const page = await ctx.newPage();
          const pageErrors: string[] = [];
          page.on("pageerror", (e) => pageErrors.push(e.message));

          try {
            await page.goto(`${baseUrl}${shot.path(world)}`, {
              waitUntil: "networkidle",
            });
            const readyLoc =
              typeof shot.ready === "string"
                ? page.getByText(shot.ready, { exact: false })
                : page.getByText(shot.ready);
            await readyLoc.first().waitFor({ timeout: 15_000 });

            if (shot.act) await shot.act(page);

            await page.evaluate("document.fonts.ready");
            await page.waitForTimeout(500);

            const outFile = join(OUT, `${shot.name}-${theme}.webp`);
            const png = await page.screenshot({
              animations: "disabled",
              caret: "hide",
            });
            writeFileSync(outFile, await toWebp(png));
            console.log(`  wrote ${outFile.replace(`${ROOT}/`, "")}`);

            if (pageErrors.length) {
              console.warn(`    page errors: ${pageErrors.join("; ")}`);
            }
          } catch (err) {
            failed.push(`${shot.name}-${theme}`);
            console.error(`  FAILED ${shot.name}-${theme}: ${String(err)}`);
            await page
              .screenshot({ path: join(OUT, `_failed-${shot.name}-${theme}.png`) })
              .catch(() => {});
          } finally {
            await page.close();
          }
        }

        await ctx.close();
      }
    }

    await browser.close();
    closeBrowser = null;

    if (failed.length) {
      throw new Error(`Failed shots: ${failed.join(", ")}`);
    }

    console.log(
      `Done in ${((Date.now() - started) / 1000).toFixed(1)}s → ${OUT.replace(`${ROOT}/`, "")}`
    );
  } finally {
    await cleanup();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
