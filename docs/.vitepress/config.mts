import { defineConfig } from "vitepress";

export default defineConfig({
  title: "Traefik Proxy Admin",
  titleTemplate: ":title · Traefik Proxy Admin",
  description:
    "Documentation for Traefik Proxy Admin: multi-domain routing, authentication, live Traefik runtime explorer, and externally- or fully-managed deployments.",
  cleanUrls: true,
  lastUpdated: false,
  srcExclude: ["scripts/**"],
  vite: {
    css: {
      postcss: {
        plugins: [],
      },
    },
  },
  head: [
    ["link", { rel: "icon", type: "image/svg+xml", href: "/logo.svg" }],
  ],
  themeConfig: {
    logo: { src: "/logo.svg", alt: "Traefik Proxy Admin" },
    siteTitle: "Traefik Proxy Admin",
    nav: [
      { text: "Guide", link: "/guide/", activeMatch: "/guide/" },
      { text: "Deployment", link: "/deploy/", activeMatch: "/deploy/" },
    ],
    sidebar: {
      "/guide/": [
        {
          text: "Getting Started",
          items: [
            { text: "Overview", link: "/guide/" },
            { text: "Dashboard", link: "/guide/dashboard" },
          ],
        },
        {
          text: "Core Features",
          items: [
            { text: "Multi-Domain Management", link: "/guide/domains" },
            { text: "Services & Routing", link: "/guide/services" },
            { text: "Authentication & Sessions", link: "/guide/authentication" },
            { text: "Runtime Explorer", link: "/guide/runtime" },
          ],
        },
        {
          text: "Configuration",
          items: [
            { text: "Global & Managed Traefik", link: "/guide/configuration" },
          ],
        },
      ],
      "/deploy/": [
        {
          text: "Deployment",
          items: [
            { text: "Getting Started & Modes", link: "/deploy/" },
            { text: "Externally-Managed Traefik", link: "/deploy/external-traefik" },
            { text: "Fully-Managed Traefik Bundle", link: "/deploy/managed-traefik" },
          ],
        },
      ],
    },
    outline: [2, 3],
    search: { provider: "local" },
    socialLinks: [
      { icon: "github", link: "https://github.com/Janhouse/traefik-proxy-admin" },
    ],
  },
});
