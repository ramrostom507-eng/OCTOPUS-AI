export type IntegrationState = "adapter_required" | "contract_defined" | "gateway_implemented_unverified";

export interface IntegrationBlueprint {
  id: string;
  name: string;
  repository: string;
  backend: string;
  discoveredInterfaces: string[];
  proposedCapabilities: string[];
  state: IntegrationState;
  notes: string[];
}

/**
 * Inventory distinguishes implemented gateway routes from verified upstream connectivity.
 * "gateway_implemented_unverified" means code exists, not that the remote service passed a live test.
 */
export const integrationBlueprints: IntegrationBlueprint[] = [
  {
    id: "chatmalik",
    name: "ChatMALIK",
    repository: "ramrostom507-eng/ChatMALIK",
    backend: "Supabase Auth + Edge Function",
    discoveredInterfaces: ["chatmalik-chat"],
    proposedCapabilities: ["assistant.chat", "account.session-status"],
    state: "gateway_implemented_unverified",
    notes: [
      "OCTOPUS gateway route implemented but upstream connectivity not yet verified: POST /v1/integrations/chatmalik/execute.",
      "The gateway forwards the short-lived ChatMALIK user access token; it does not store refresh tokens.",
      "ChatMALIK keeps a direct Supabase Edge Function fallback if the OCTOPUS gateway is unavailable."
    ]
  },
  {
    id: "wateelgram",
    name: "Wateelgram",
    repository: "ramrostom507-eng/OCTOPUS-AI",
    backend: "Firebase Phone Auth + Wateelgram Supabase (Firebase Third-Party Auth)",
    discoveredInterfaces: [
      "Firebase Phone Authentication",
      "profiles",
      "conversations",
      "messages (opaque encrypted-envelope metadata only)"
    ],
    proposedCapabilities: [
      "messaging.account.profile.read",
      "messaging.username.search",
      "messaging.conversations.list",
      "messaging.translation.request"
    ],
    state: "gateway_implemented_unverified",
    notes: [
      "OCTOPUS gateway route implemented but upstream connectivity is not yet verified: POST /v1/integrations/wateelgram/session validates a delegated Firebase ID token via Wateelgram Supabase Auth.",
      "Configure WATEELGRAM_SUPABASE_URL and WATEELGRAM_SUPABASE_PUBLISHABLE_KEY as Worker secrets/vars before this route can validate sessions.",
      "The initial adapter is identity-validation only; it does not read profiles, conversations, message metadata, message bodies, or encrypted envelopes.",
      "Wateelgram is located in apps/telekhatboot/ inside this OCTOPUS-AI repository; it is not a separate GitHub repository.",
      "The current app authenticates users with Firebase Phone Auth and uses a Firebase ID token with its dedicated Supabase project.",
      "No Wateelgram-specific OCTOPUS gateway route or runtime adapter is implemented yet.",
      "Message bodies and encrypted envelopes are excluded from OCTOPUS access; no plaintext message access is permitted.",
      "The translation capability is a proposed future interface and is not currently implemented.",
      "The integration must forward short-lived user-scoped Firebase ID tokens, preserve Supabase RLS, and never store refresh tokens or service-role credentials."
    ]
  },
  {
    id: "omnivex",
    name: "OMNIVEX",
    repository: "ramrostom507-eng/omnivex",
    backend: "Supabase Auth + Edge Functions",
    discoveredInterfaces: ["omnivex-ai", "omnivex-admin"],
    proposedCapabilities: ["business.analysis", "business.dashboard"],
    state: "gateway_implemented_unverified",
    notes: [
      "OCTOPUS gateway route implemented but upstream connectivity not yet verified: POST /v1/integrations/omnivex/execute forwards to the authenticated omnivex-ai Edge Function.",
      "The gateway forwards the short-lived OMNIVEX user access token; it does not store refresh tokens.",
      "Administrative actions remain unavailable to OCTOPUS and are not exposed by this AI-only route."
    ]
  },
  {
    id: "maksa-arab",
    name: "MAKSA ARAB",
    repository: "ramrostom507-eng/maksa-platform",
    backend: "Supabase database + Edge Function",
    discoveredInterfaces: ["maksa-ai", "requests", "suppliers", "media_posts"],
    proposedCapabilities: ["trade.assistant", "trade.listings.read", "trade.suppliers.read"],
    state: "gateway_implemented_unverified",
    notes: [
      "OCTOPUS gateway route implemented but upstream connectivity not yet verified: POST /v1/integrations/maksa-arab/execute forwards to the authenticated maksa-ai Edge Function.",
      "The gateway forwards the short-lived MAKSA ARAB user access token; it does not store refresh tokens.",
      "Listing, supplier, media, and administrative data operations remain outside this AI-only route and retain existing row-level security."
    ]
  },
  {
    id: "wow-market",
    name: "WOW MARKET",
    repository: "ramrostom507-eng/wow-market",
    backend: "Supabase database",
    discoveredInterfaces: ["products", "seller_profiles", "orders", "order_items", "seller_payouts", "site_analytics_events"],
    proposedCapabilities: ["market.catalog.read", "market.analytics.read"],
    state: "gateway_implemented_unverified",
    notes: [
      "Read-only catalog route implemented but upstream connectivity not yet verified: GET /v1/integrations/wow-market/catalog returns approved products only.",
      "The route exposes a fixed public product projection and never reads orders, payouts, seller-private data, or payment records.",
      "Publishing, ordering, commissions, payouts, and payment mutations remain excluded."
    ]
  },
  {
    id: "syria-real-estate",
    name: "SYRIA REAL ESTATE",
    repository: "ramrostom507-eng/-syria-real-estate",
    backend: "Supabase database + Storage",
    discoveredInterfaces: ["listings", "listing_media", "listing_3d_media", "listing_likes", "listing_comments"],
    proposedCapabilities: ["real-estate.listings.read"],
    state: "gateway_implemented_unverified",
    notes: [
      "Read-only route implemented but upstream connectivity not yet verified: GET /v1/integrations/syria-real-estate/listings returns approved listings and their media metadata.",
      "The route uses the public Supabase key and fixed approved-status filtering; it does not expose pending listings or administrative operations.",
      "Media signing, comments, likes, publishing, and account actions remain handled by the independent SYRIA REAL ESTATE app."
    ]
  }
];

export const armAdapterContract = {
  version: "1.0",
  requiredHeaders: {
    authorization: "Bearer <short-lived delegated token>",
    "content-type": "application/json"
  },
  endpoints: {
    health: {
      method: "GET",
      path: "/octopus/arm/health",
      response: { ok: "boolean", armId: "string", contractVersion: "string" }
    },
    manifest: {
      method: "GET",
      path: "/octopus/arm/manifest",
      response: {
        armId: "string",
        name: "string",
        capabilities: ["string"],
        readOnlyByDefault: true
      }
    },
    execute: {
      method: "POST",
      path: "/octopus/arm/execute",
      request: {
        requestId: "uuid",
        operation: "declared capability identifier",
        input: "JSON object",
        dryRun: true
      },
      response: {
        requestId: "uuid",
        status: "accepted | completed | rejected",
        result: "JSON object"
      }
    }
  },
  rules: [
    "Only capabilities declared by the arm manifest may be called.",
    "Read-only operations are the default.",
    "Every execution must be audited with requestId, actor, armId, operation, and outcome.",
    "A user-scoped access token must be short-lived and must never be persisted by OCTOPUS.",
    "Payments, publishing, destructive changes, account administration, and paid actions require explicit human approval.",
    "Adapters must reject unknown operations and validate input schemas.",
    "Health checks must not reveal secrets, user data, or internal environment values."
  ]
} as const;
