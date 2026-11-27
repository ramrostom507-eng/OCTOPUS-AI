export type ArmStatus = "pending" | "active" | "disabled";
export interface Arm { id: string; name: string; baseUrl: string; capabilities: string[]; status: ArmStatus; createdAt: string; }
export interface AuditEvent { id: string; action: string; subject: string; at: string; }
