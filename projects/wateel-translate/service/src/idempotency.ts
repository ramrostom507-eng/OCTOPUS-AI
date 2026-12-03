export class IdempotencyKeyConflictError extends Error {
  constructor() {
    super("IDEMPOTENCY_KEY_REPLAYED");
    this.name = "IdempotencyKeyConflictError";
  }
}
