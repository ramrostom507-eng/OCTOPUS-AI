# Wateelgram browser beta

This is the first browser-based test platform for Wateelgram. It is intentionally being built before the mobile app is prepared for store publication.

## Current scope

- Responsive Arabic, English and French web interface.
- Firebase Phone Authentication with SMS OTP and reCAPTCHA.
- Firebase ID token passed to the dedicated Supabase project.
- Create/read the user's profile.
- Search for another user by username.
- Create and list one-to-one conversations.
- Read message-envelope metadata and subscribe to new message rows in Realtime.

## Deliberately disabled

Sending message content is disabled. The project does not yet contain a reviewed end-to-end encryption protocol or a safe key-exchange/multi-device design. The browser must not send plaintext private messages or claim E2EE. This beta is for validating registration, account/profile creation, user discovery, conversation creation and the basic browser experience.

## Deployment

The GitHub Actions workflow `.github/workflows/telekhatboot-web.yml` deploys this directory to GitHub Pages when a commit is pushed to `feature/wateelgram-rebuild`.

Expected URL after a successful deployment:

`https://ramrostom507-eng.github.io/OCTOPUS-AI/`

## Required one-time console configuration

1. In Firebase project `telekhatboot`, enable **Authentication → Sign-in method → Phone**.
2. Add `ramrostom507-eng.github.io` to Firebase Authentication **Authorized domains**.
3. Review the SMS region policy and enable the countries used by testers. SMS quotas and charges may apply.
4. In Supabase project `szzoempldrnhwtgjmtgi`, configure Firebase under **Authentication → Third-Party Auth** with project ID `telekhatboot`.
5. Ensure the `public` tables `profiles`, `conversations`, and `messages` are exposed through Supabase Data API settings, with RLS enabled. Never expose a service-role key in the browser.

The browser uses only the Firebase web configuration and Supabase publishable key. These are client-side identifiers, not service-role secrets. The Supabase database and RLS must be configured correctly before real accounts can access it.

## Test with two accounts

Use two separate phone numbers and two separate browser sessions/devices. Sign in with account A, note its generated username, then sign in with account B in another browser and search for A's username. Create the conversation and verify it appears in both inboxes. Message sending remains disabled until secure encryption is implemented.

## Release status

This is a private-in-practice early beta but GitHub Pages may be publicly reachable. Do not enter sensitive personal data. No production readiness, audited E2EE, or successful SMS delivery is claimed until tested.
