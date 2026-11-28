# TELEKHATBOOT mobile starter

Flutter Android/iOS starter with Arabic RTL, English and French UI.

## Live backend

The running app initializes the dedicated TELEKHATBOOT Supabase project using its public publishable key. The key is intended for client-side use and is protected by database grants and RLS. Never place a Supabase secret/service-role key in the mobile app.

The app currently supports:
- Email/password sign-up and sign-in.
- Profile creation by the database auth trigger.
- Username lookup.
- Creating direct conversations.
- Listing the signed-in user's conversations.
- Sign-out and Arabic/English/French UI direction.

The conversation screen deliberately does not send messages yet. The database stores opaque message envelopes only; an established, independently reviewed end-to-end encryption protocol must be integrated before enabling message composition or delivery. Do not send plaintext messages.

## Database

The dedicated project is TELEKHATBOOT in Frankfurt. The SQL migration is stored at `projects/telekhatboot/supabase/migrations/202611280001_initial_messaging_schema.sql`. RLS is enabled on all four public tables. Private trigger guards enforce blocking on conversation and message inserts.

Configure Supabase Auth email/password confirmation and redirect settings before public testing. Ensure the four required tables and RPC are exposed through the Data API as intended; do not disable RLS.

## Checks and Android test build

```sh
flutter pub get
flutter analyze
flutter test
flutter create --platforms=android --org com.telekhatboot .
flutter build apk --release
```

The GitHub Actions workflow runs analysis and widget tests, builds a release APK, and uploads it as the `telekhatboot-android-apk` artifact. The APK is a development test build, not a store-ready release.
