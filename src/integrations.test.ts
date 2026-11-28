import { describe, expect, it } from "vitest";
import { armAdapterContract, integrationBlueprints } from "./integrations.js";

describe("OCTOPUS integration inventory", () => {
  it("contains exactly the five intended project arms", () => {
    expect(integrationBlueprints.map((arm) => arm.id).sort()).toEqual([
      "chatmalik",
      "maksa-arab",
      "omnivex",
      "syria-real-estate",
      "wow-market",
    ]);
  });

  it("does not claim upstream connectivity before a live verification", () => {
    expect(integrationBlueprints.every(
      (arm) => arm.state === "gateway_implemented_unverified"
    )).toBe(true);
    expect(integrationBlueprints.some(
      (arm) => arm.state === "gateway_live"
    )).toBe(false);
  });

  it("keeps the future adapter contract read-only by default", () => {
    expect(armAdapterContract.endpoints.health.path).toBe("/octopus/arm/health");
    expect(armAdapterContract.endpoints.manifest.path).toBe("/octopus/arm/manifest");
    expect(armAdapterContract.endpoints.execute.request.dryRun).toBe(true);
    expect(armAdapterContract.rules).toContain(
      "Read-only operations are the default."
    );
  });
});
