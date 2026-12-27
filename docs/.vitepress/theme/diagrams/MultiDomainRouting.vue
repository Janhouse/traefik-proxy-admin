<template>
  <Diagram
    :width="940"
    :height="360"
    label="Multiple base domains each define their own certificate resolver and wildcard setting. Services pick a domain and hostname mode, and the panel generates per-entrypoint routers plus path-scoped wildcard cert-trigger routers."
  >
    <rect class="d-area" x="14" y="14" width="256" height="332" rx="12" />
    <text class="d-area-label" x="28" y="34">Base Domains</text>

    <DNode
      :x="28"
      :y="50"
      :w="228"
      :h="78"
      tone="app"
      kicker="Default · Wildcard"
      title="apps.example.com"
      mono
      :lines="['resolver: letsencrypt-dns', 'cert: *.apps.example.com']"
    />
    <DNode
      :x="28"
      :y="148"
      :w="228"
      :h="78"
      tone="app"
      kicker="Wildcard"
      title="internal.example.net"
      mono
      :lines="['resolver: cloudflare-dns', 'cert: *.internal.example.net']"
    />
    <DNode
      :x="28"
      :y="246"
      :w="228"
      :h="78"
      kicker="Individual cert"
      title="demo.example.org"
      mono
      :lines="['resolver: letsencrypt-tls', 'cert: per-hostname TLS']"
    />

    <rect class="d-area" x="334" y="14" width="268" height="332" rx="12" />
    <text class="d-area-label" x="348" y="34">Services &amp; Hostname Modes</text>

    <DNode
      :x="348"
      :y="50"
      :w="240"
      :h="78"
      kicker="Subdomain mode"
      title="grafana.apps.example.com"
      mono
      :lines="['entryPoints: websecure', 'backend: 10.10.2.15:3000']"
    />
    <DNode
      :x="348"
      :y="148"
      :w="240"
      :h="78"
      kicker="Subdomain + Match rules"
      title="vault.internal.example.net"
      mono
      :lines="['entryPoints: websecure', 'backend: https://10.10.4.18']"
    />
    <DNode
      :x="348"
      :y="246"
      :w="240"
      :h="78"
      kicker="Apex / Custom mode"
      title="demo.example.org"
      mono
      :lines="['auto-disable: 4h', 'backend: 10.10.6.30:8080']"
    />

    <rect class="d-area" x="664" y="14" width="262" height="332" rx="12" />
    <text class="d-area-label" x="678" y="34">Generated Traefik Config</text>

    <DNode
      :x="678"
      :y="56"
      :w="234"
      :h="106"
      tone="ok"
      kicker="Per-entrypoint routers"
      title="router-<id>-<ep>"
      mono
      :lines="[
        'Host(...) && match rules',
        'TLS applied on TLS eps only',
        'global → auth → service mw',
      ]"
    />
    <DNode
      :x="678"
      :y="196"
      :w="234"
      :h="108"
      tone="warn"
      kicker="Wildcard pre-issuance"
      title="cert-trigger routers"
      mono
      :lines="[
        'scoped to /.well-known/...',
        'requests *.domain + apex',
        'never steals real traffic',
      ]"
    />

    <DEdge points="256,89 348,89" tone="app" />
    <DEdge points="256,187 348,187" tone="app" />
    <DEdge points="256,285 348,285" />

    <DEdge points="588,89 678,89" tone="ok" />
    <DEdge points="588,187 632,187 632,118 678,118" tone="ok" />
    <DEdge points="588,285 642,285 642,140 678,140" tone="ok" />
    <DEdge
      points="256,216 302,216 302,334 654,334 654,250 678,250"
      tone="warn"
      dashed
      label="wildcard domains"
      :lx="478"
      :ly="326"
    />
  </Diagram>
</template>
