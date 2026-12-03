# TELEKHATBOOT V51 — Continuation notes

- Flutter package version: `0.1.0+51`.
- GitHub Actions mobile workflow: automatic on pushes to `main` and `project/telekhatboot-foundation`, with analyze, tests, Android APK build and artifact upload.
- APK build number: `max(51, github.run_number)` to remain monotonic and never fall below 51.
- RLS proposal is stored separately under `projects/telekhatboot/supabase/proposals/` and is REVIEW ONLY. It has not been applied to any Supabase project.
- Before applying the RLS proposal, update the Flutter backend to use the exact-username RPC and remove username updates from the sign-in upsert path; then test the complete auth, lookup, inbox and conversation flows in a disposable project.
- Images, video, camera, voice messages, calls and reviewed E2EE remain future implementation work; they are not claimed as implemented by this package.

## Corrections in the follow-up pass
- Workflow now really uses `max(51, GITHUB_RUN_NUMBER)` for the APK build number (the previous notes described it but the workflow only used the run number).
- `verifyPhoneOtp` no longer upserts `username` from the client; it retries the display-name update once. The profile row is created by the database trigger.
- `findUser` calls `search_profile_by_username` and falls back to the legacy lookup if the function is not deployed.
- The RLS proposal had a bug (`id` bound to `conversations.id` inside the policy subquery); fixed as `profiles.id`. Still review-only and NOT applied.
- Not executed here: flutter pub get/analyze/test, APK build, SMS delivery.
