<template>
  <Diagram
    :width="940"
    :height="310"
    label="DNS provider credentials are write-only in the UI, stored encrypted at rest with AES-256-GCM, and materialized into a 0600 env file on an in-memory tmpfs volume mounted read-only into the Traefik container."
  >
    <DNode
      :x="16"
      :y="46"
      :w="188"
      :h="96"
      tone="soft"
      kicker="Admin UI · write-only"
      title="DNS Credentials"
      :lines="[
        'set or replace tokens',
        'values never returned',
        'DB stores names only',
      ]"
    />

    <DNode
      :x="268"
      :y="34"
      :w="218"
      :h="120"
      tone="app"
      kicker="Panel volume · /data"
      title="AES-256-GCM Store"
      :lines="[
        'managed-secrets.enc',
        'keyed by MANAGED_SECRETS_KEY',
        'authenticated envelope header',
        'no HTTP endpoint serves it',
      ]"
    />

    <DNode
      :x="552"
      :y="34"
      :w="176"
      :h="120"
      tone="warn"
      kicker="tmpfs · RAM only"
      title="managed_secrets"
      mono
      :lines="[
        'traefik.env (0600)',
        'never written to disk',
        'never sent over HTTP',
        'mounted :ro in Traefik',
      ]"
    />

    <DNode
      :x="772"
      :y="34"
      :w="154"
      :h="120"
      tone="ok"
      kicker="Traefik container"
      title="Wrapper + lego"
      :lines="[
        'polls env file (30s)',
        'injects env vars',
        'restarts Traefik',
        'issues ACME certs',
      ]"
    />

    <DNode
      :x="552"
      :y="204"
      :w="374"
      :h="84"
      tone="ghost"
      kicker="Safety net · /data/wrapper"
      title="Last-good snapshot &amp; rollback"
      :lines="[
        'Config surviving ~20s grace period is saved as last-good (no secrets).',
        'Early exit restores last-good automatically and ignores rejected hash.',
      ]"
    />

    <DEdge points="204,94 268,94" tone="app" label="encrypt" :lx="236" :ly="84" />
    <DEdge points="486,94 552,94" tone="warn" label="decrypt" :lx="519" :ly="84" />
    <DEdge points="728,94 772,94" tone="ok" label="source" :lx="750" :ly="84" />
    <DEdge points="849,154 849,204" tone="muted" dashed label="20s grace" :lx="859" :ly="182" anchor="start" />
  </Diagram>
</template>
