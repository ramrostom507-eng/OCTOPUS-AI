-- Wateel Translate: optional per-user idempotency for translation jobs.
-- Reconciled against the live public.translation_jobs columns on 2026-12-03.
-- Branch-only migration: do not apply to the live project without an approved rollout.

ALTER TABLE public.translation_jobs
  ADD COLUMN IF NOT EXISTS idempotency_key_hash text;

CREATE UNIQUE INDEX IF NOT EXISTS translation_jobs_user_idempotency_key_uidx
  ON public.translation_jobs (user_id, idempotency_key_hash)
  WHERE idempotency_key_hash IS NOT NULL;

ALTER TABLE public.translation_jobs
  ADD CONSTRAINT translation_jobs_idempotency_key_hash_format_check
  CHECK (idempotency_key_hash IS NULL OR idempotency_key_hash ~ '^[0-9a-f]{64}$');
