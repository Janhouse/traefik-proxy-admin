<template>
  <Diagram
    :width="940"
    :height="350"
    label="Externally-managed mode supplies only dynamic config to a Traefik you already operate; fully-managed mode also serves traefik.yml and encrypted DNS credentials on tmpfs with automatic restart and rollback."
  >
    <rect class="d-area" x="14" y="14" width="444" height="322" rx="12" />
    <text class="d-area-label" x="28" y="34">Externally-managed (default)</text>

    <DNode
      :x="32"
      :y="54"
      :w="188"
      :h="88"
      tone="app"
      kicker="Admin Panel"
      title="Dynamic config"
      :lines="['services, domains,', 'auth & middlewares']"
    />
    <DNode
      :x="32"
      :y="186"
      :w="188"
      :h="88"
      tone="soft"
      kicker="Managed by you"
      title="Your traefik.yml"
      :lines="['entrypoints, ACME', 'resolvers & env vars']"
    />
    <DNode
      :x="266"
      :y="112"
      :w="174"
      :h="106"
      tone="ok"
      kicker="Your host"
      title="Existing Traefik"
      :lines="['hot-reloads HTTP', 'provider routes;', 'keeps other providers']"
    />
    <DEdge points="220,98 244,98 244,148 266,148" tone="app" label="HTTP" :lx="242" :ly="88" />
    <DEdge points="220,230 244,230 244,186 266,186" tone="muted" label="static" :lx="242" :ly="246" />
    <DChip :x="236" :y="306" text="Hot-reload only · no restarts" tone="idle" />

    <rect class="d-area" x="482" y="14" width="444" height="322" rx="12" />
    <text class="d-area-label" x="496" y="34">Fully-managed bundle (TRAEFIK_MANAGED=true)</text>

    <DNode
      :x="500"
      :y="54"
      :w="196"
      :h="116"
      tone="app"
      kicker="Admin Panel · internal"
      title="Dynamic + Static"
      :lines="[
        '/api/traefik/config',
        '/api/traefik/static-config',
        'encrypted DNS secrets',
      ]"
    />
    <DNode
      :x="500"
      :y="206"
      :w="196"
      :h="72"
      tone="warn"
      kicker="RAM only · 0600"
      title="tmpfs secrets mount"
      :lines="['decrypted env file', 'mounted :ro in Traefik']"
    />
    <DNode
      :x="738"
      :y="84"
      :w="172"
      :h="164"
      tone="ok"
      kicker="Compose bundle"
      title="Wrapper + Traefik"
      :lines="[
        'polls static config (30s)',
        'restarts on change',
        '20s grace period',
        'auto-rollback to',
        'last-good config',
      ]"
    />
    <DEdge points="696,104 738,104" tone="app" label="poll" :lx="717" :ly="96" />
    <DEdge points="598,170 598,206" tone="warn" label="write" :lx="608" :ly="192" anchor="start" />
    <DEdge points="696,242 718,242 718,196 738,196" tone="warn" label="env" :lx="718" :ly="258" />
    <DChip :x="704" :y="306" text="Only :80 / :443 published · auto-rollback" tone="ok" />
  </Diagram>
</template>
