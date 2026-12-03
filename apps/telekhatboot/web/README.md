# TELEKHATBOOT web test platform

This is a lightweight browser-based test page for Firebase Phone Authentication. It is separate from the Flutter mobile app and uses the existing Firebase project `telekhatboot`.

## What it tests
- International phone number entry.
- Firebase web Phone Auth and reCAPTCHA challenge.
- SMS OTP delivery and code verification.
- Browser session persistence and signed-in phone display.
- Arabic, English and French interface.

## Deployment
The GitHub Actions workflow `.github/workflows/telekhatboot-web.yml` publishes this directory to GitHub Pages when changes are pushed to `project/telekhatboot-foundation`.

Expected URL after a successful Pages deployment:

`https://ramrostom507-eng.github.io/OCTOPUS-AI/`

## Firebase setup required once
In Firebase Console for project `telekhatboot`:
1. Enable **Authentication → Sign-in method → Phone**.
2. Add the exact published GitHub Pages hostname `ramrostom507-eng.github.io` to **Authentication → Settings → Authorized domains**.
3. Ensure SMS region policy allows the test destination country.

The browser Firebase config contains only the project's public API key and identifiers. Never add a service-account key or Supabase service-role key to this page.

## Current scope
This page tests phone verification only. It does not create a TELEKHATBOOT messaging profile or send messages. After SMS verification is confirmed, the next integration step is to pass the Firebase ID token to the dedicated TELEKHATBOOT Supabase project and verify profile/session creation.

SMS delivery has not been claimed as working until a real device test succeeds.
