<template>
  <Diagram
    :width="940"
    :height="370"
    label="Traefik checks every protected request against /api/auth/verify. Valid sessions and public routes pass directly to the backend; shared links mint a session cookie; unauthenticated visitors are redirected to SSO or rejected with 401."
  >
    <DNode
      :x="16"
      :y="138"
      :w="144"
      :h="84"
      tone="soft"
      kicker="Browser"
      title="Visitor"
      :lines="['HTTPS request', '+ cookies / token']"
    />

    <DNode
      :x="224"
      :y="126"
      :w="176"
      :h="108"
      tone="ok"
      kicker="Reverse Proxy"
      title="Traefik"
      :lines="['matches Host & rules', 'runs global middlewares', 'calls forwardAuth']"
    />

    <DNode
      :x="470"
      :y="24"
      :w="218"
      :h="132"
      tone="app"
      kicker="Admin Panel · forward-auth"
      title="/api/auth/verify"
      mono
      :lines="[
        '1. public → 200 OK',
        '2. valid session cookie → 200',
        '3. shared-link token → session',
        '4. SSO / Basic Auth check',
      ]"
    />

    <DNode
      :x="470"
      :y="224"
      :w="218"
      :h="82"
      kicker="Fast lookup"
      title="Session Cache + DB"
      :lines="['in-memory cache backed by', 'PostgreSQL · httpOnly cookie']"
    />

    <DNode
      :x="756"
      :y="24"
      :w="168"
      :h="84"
      tone="warn"
      kicker="OIDC / OAuth2"
      title="Identity Provider"
      :lines="['login + CSRF state', 'group / user claims']"
    />

    <DNode
      :x="756"
      :y="148"
      :w="168"
      :h="84"
      tone="ok"
      kicker="200 OK"
      title="Target Backend"
      :lines="['receives authorized', 'upstream request']"
    />

    <DNode
      :x="756"
      :y="264"
      :w="168"
      :h="78"
      tone="danger"
      kicker="Denied"
      title="401 / Redirect"
      :lines="['blocks request before', 'reaching backend']"
    />

    <DEdge points="160,180 224,180" label="request" :lx="192" :ly="171" />
    <DEdge points="312,126 312,80 470,80" tone="app" label="forwardAuth" :lx="390" :ly="71" />
    <DEdge points="579,156 579,224" tail tone="muted" label="validate / extend" :lx="589" :ly="193" anchor="start" />
    <DEdge points="688,66 756,66" tone="warn" dashed label="SSO login" :lx="722" :ly="57" />
    <DEdge points="400,190 756,190" tone="ok" label="allowed (200 OK)" :lx="578" :ly="181" />
    <DEdge points="688,128 722,128 722,303 756,303" tone="danger" dashed label="401" :lx="714" :ly="296" anchor="end" />
  </Diagram>
</template>
