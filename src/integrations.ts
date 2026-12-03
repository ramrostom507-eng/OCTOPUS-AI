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
    id: "wateel-translate",
    name: "Wateel Translate",
    repository: "ramrostom507-eng/OCTOPUS-AI (projects/wateel-translate/service)",
    backend: "Independent Fastify API package; dedicated Supabase project and deployment planned",
    discoveredInterfaces: [],
    proposedCapabilities: [
      "translation.health.read",
      "translation.capabilities.read",
      "translation.usage.aggregate.read",
      "translation.provider.status.read"
    ],
    state: "adapter_required",
    notes: [
      "Product source currently lives in a dedicated folder/package in this monorepo; it can be extracted to its own repository later.",
      "API scaffold exists with health, language registry, validated text route, provider interface, and tests; no real translation provider is configured.",
      "Wateel Translate must retain independent deployment, identity, database, storage, billing, and secrets.",
      "OCTOPUS-AI is optional control plane, not a runtime dependency for customer translation; translation content and Wateelgram private messages are not exposed by default.",
      "The integration contract is documented in projects/wateel-translate/OCTOPUS-INTEGRATION-CONTRACT.md; no live endpoint or credentials exist yet."
    ]
  },
  {
    id: "chatmalik",
    name: "ChatMALIK",
    repository: "ramrostom507-eng/ChatMALIK",
    backend: "Supabase Auth + Edge Function",
    discoveredInterfaces: ["chatmalik-chat"],
    proposedCapabilities: ["assistant.chat", "assistant.multilingual"],
    state: "gateway_implemented_unverified",
    notes: [
      "A dedicated service-to-service brain adapter is being added at the ChatMALIK Edge Function octopus-brain.",
      "OCTOPUS will send only the current prompt and a short, filtered chat history; ChatMALIK does not read or persist user conversations or private memory through this adapter.",
      "Live routing remains unverified until the shared OCTOPUS_BRAIN_TOKEN is configured on both backends and a real prompt/answer test passes."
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
