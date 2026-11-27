import type { Arm, AuditEvent } from "./types.js";
const arms = new Map<string, Arm>();
const events: AuditEvent[] = [];
export const store = {
 listArms: () => [...arms.values()],
 addArm: (arm: Arm) => { arms.set(arm.id, arm); return arm; },
 addEvent: (event: AuditEvent) => { events.unshift(event); if (events.length > 500) events.pop(); },
 listEvents: () => events.slice(0, 100)
};
