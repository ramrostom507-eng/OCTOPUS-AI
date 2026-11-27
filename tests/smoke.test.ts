import { describe, expect, it } from "vitest";
describe("OCTOPUS starter", () => { it("documents the initial service health contract", () => { expect({ ok: true, service: "octopus-core", version: "0.1.0" }).toMatchObject({ ok: true, service: "octopus-core" }); }); });
