<template>
  <Diagram
    :width="940"
    :height="360"
    label="Traefik Proxy Admin persists routes, domains, and sessions in PostgreSQL, serves dynamic config over HTTP to Traefik, enforces forward-auth on protected requests, and optionally reads Traefik's API and Prometheus metrics."
  >
    <DNode
      :x="16"
      :y="28"
      :w="180"
      :h="78"
      tone="soft"
      kicker="Operator"
      title="Admin UI"
      :lines="['services, domains,', 'auth & global config']"
    />
    <DNode
      :x="16"
      :y="214"
      :w="180"
      :h="84"
      tone="soft"
      kicker="Public / VPN"
      title="Visitors"
      :lines="['HTTPS requests to', 'exposed hostnames']"
    />

    <DNode
      :x="276"
      :y="20"
      :w="228"
      :h="132"
      tone="app"
      kicker="Next.js · :3000"
      title="Traefik Proxy Admin"
      :lines="[
        'GET /api/traefik/config',
        'GET /api/auth/verify',
        'session cache & scheduler',
        'runtime & metrics client',
      ]"
    />

    <DNode
      :x="276"
      :y="224"
      :w="228"
      :h="80"
      kicker="Persistence"
      title="PostgreSQL"
      :lines="['domains, services, auth,', 'sessions & metric samples']"
    />

    <DNode
      :x="620"
      :y="20"
      :w="296"
      :h="132"
      tone="ok"
      kicker="Reverse Proxy · :80 / :443"
      title="Traefik"
      :lines="[
        'polls HTTP provider every 10s',
        'hot-reloads routers & middlewares',
        'issues ACME / wildcard TLS certs',
        'optional :8080 API & /metrics',
      ]"
    />

    <DNode
      :x="620"
      :y="214"
      :w="296"
      :h="90"
      kicker="Internal / Headscale VPN"
      title="Target Services"
      :lines="[
        'HTTP / HTTPS backends (IP:port)',
        'Grafana, Forgejo, Vaultwarden, …',
      ]"
    />

    <DEdge points="196,67 276,67" label="manage" :lx="236" :ly="59" />
    <DEdge points="390,152 390,224" tail label="read / write" :lx="400" :ly="190" anchor="start" />

    <DEdge
      points="620,62 504,62"
      tone="app"
      label="polls /api/traefik/config"
      :lx="562"
      :ly="52"
    />
    <DEdge
      points="504,104 620,104"
      tone="muted"
      dashed
      label="reads API & /metrics"
      :lx="562"
      :ly="120"
    />

    <DEdge
      points="196,256 236,256 236,184 700,184 700,152"
      label="HTTPS request"
      :lx="554"
      :ly="176"
    />
    <DEdge
      points="620,136 558,136 558,136 504,136"
      tone="warn"
      dashed
      label="forward-auth (/api/auth/verify)"
      :lx="562"
      :ly="154"
    />
    <DEdge
      points="768,152 768,214"
      tone="ok"
      label="proxy allowed traffic"
      :lx="780"
      :ly="188"
      anchor="start"
    />
  </Diagram>
</template>
