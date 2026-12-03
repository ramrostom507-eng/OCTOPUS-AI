import { describe, expect, it } from "vitest";
import { armAdapterContract, integrationBlueprints } from "./integrations.js";

describe("OCTOPUS integration inventory", () => {
  it("contains the five gateway arms plus the planned Wateel Translate arm", () => {
    expect(integrationBlueprints.map((arm) => arm.id).sort()).toEqual([
      "chatmalik",
      "maksa-arab",
      "omnivex",
      "syria-real-estate",
      "wateel-translate",
      "wow-market",
    ]);
  });

  it("does not claim upstream connectivity before a live verification", () => {
    const gatewayArms = integrationBlueprints.filter((arm) => arm.id !== "wateel-translate");
    expect(gatewayArms.every((arm) => arm.state === "gateway_implemented_unverified")).toBe(true);
    expect(integrationBlueprints.find((arm) => arm.id === "wateel-translate")?.state).toBe("adapter_required");
  });

  it("keeps the future adapter contract read-only by default", () => {
    expect(armAdapterContract.endpoints.health.path).toBe("/octopus/arm/health");
    expect(armAdapterContract.endpoints.manifest.path).toBe("/octopus/arm/manifest");
    expect(armAdapterContract.endpoints.execute.request.dryRun).toBe(true);
    expect(armAdapterContract.rules).toContain("Read-only operations are the default.");
  });
});
