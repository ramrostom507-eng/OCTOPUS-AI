# TELEKHATBOOT mobile starter

Flutter Android/iOS starter with Arabic RTL, English and French UI.

## Current sign-in flow

- The app requests a display name and international phone number.
- Supabase Phone Auth sends an SMS one-time password (OTP).
- The app verifies the OTP and updates the signed-in user's display name.
- Supabase Flutter persists the auth session using its default local session storage.
- The app currently exposes Arabic, English and French only. Other device languages currently fall back to Arabic; this is not yet full global localization.

The phone field uses the selected country calling code and submits the international number. A working SMS provider, templates, and provider limits must be configured in the TELEKHATBOOT Supabase Auth project before real SMS sign-in can be considered operational.

## Current messaging status

The app can list authenticated conversations and create a direct conversation by public username. The current new-chat flow does not yet meet the planned phone-number contact discovery requirement.

The conversation screen deliberately does not send messages yet. The database stores opaque message envelopes only; an established, independently reviewed end-to-end encryption protocol must be integrated before enabling message composition or delivery. Do not send plaintext messages.

## Backend and database

The app initializes the dedicated TELEKHATBOOT Supabase project with a client-side publishable key. Never place a Supabase secret/service-role key in the mobile app.

The SQL migration at `projects/telekhatboot/supabase/migrations/202611280001_initial_messaging_schema.sql` is a schema artifact. Confirm the deployed database state before applying or modifying migrations. RLS and database authorization must remain enabled.

## Checks and Android test build

From this directory:

```sh
flutter pub get
flutter analyze
flutter test
flutter create --platforms=android --org com.telekhatboot .
flutter build apk --release
```

GitHub Actions runs these checks and uploads a development APK as the `telekhatboot-android-apk` artifact when the release build succeeds. A successful APK build does not mean the app is ready for public launch.
