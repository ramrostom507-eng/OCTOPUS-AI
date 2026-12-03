# WATEELGRAM mobile app

Flutter Android/iOS app with Arabic RTL, English and French UI.

## Current account flow

- Create an account or sign in with an international phone number and password.
- Supabase Auth owns the account and persists the session on the device.
- SMS/OTP phone-ownership verification is deliberately deferred to a later phase.
- For the current no-SMS phase, enable the Supabase Phone provider and disable phone confirmation in Supabase Auth. If phone confirmation is enabled, signup will return a pending confirmation and this app will not pretend the account is ready.
- Use a strong password (at least 8 characters). Do not share passwords or verification codes.
- Phone numbers can be reassigned by mobile carriers. Do not enable SMS-based password recovery or treat the number as verified until the later ownership-verification/MFA phase is implemented.

## Future SMS verification

The account layer is isolated behind `TelekhatbootBackend`. A later OTP phase can add phone ownership verification, resend/cooldown handling, and verification when changing a phone number without changing the existing password sign-in API. No SMS provider has been selected or configured by this change.

## Messaging status

The app can list authenticated conversations and create a direct conversation by public username. Phone-number contact discovery is not implemented yet.

The conversation screen deliberately does not send messages yet. The database stores opaque message envelopes only; an established, independently reviewed end-to-end encryption protocol must be integrated before enabling message composition or delivery. Do not send plaintext messages.

## Backend and database

The app uses the WATEELGRAM Supabase project. The mobile app contains only the project URL and publishable key; never put a Supabase secret/service-role key in the mobile app.

Apply the new migration `202612030001_supabase_phone_password_auth.sql` before using this branch with the live database. It changes RLS authorization from Firebase JWT claims to authenticated Supabase Auth UUIDs while preserving the existing text-ID schema and application tables. Keep RLS enabled. This repository change does not apply the migration to the live project.

## Checks and Android test build

From this directory:

```sh
flutter pub get
flutter analyze
flutter test
```

GitHub Actions generates the Android project with application ID `com.telekhatboot.mobile` and uploads a development APK artifact when the release build succeeds. A successful APK build does not mean the service is ready for public launch.
