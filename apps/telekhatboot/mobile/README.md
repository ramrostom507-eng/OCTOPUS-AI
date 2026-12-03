# WATEELGRAM mobile app

Flutter Android/iOS app with Arabic RTL, English and French UI.

## Phone sign-in

- The app asks for a display name and an international phone number.
- Supabase Auth sends and verifies the SMS one-time password (OTP).
- Supabase Auth owns the account, UUID identity and persistent session.
- The same Supabase session authorizes database, Storage and Realtime requests.
- No Firebase SDK, Firebase ID token, or Firebase third-party-auth trust is used.
- No email address or password is required in the user-facing sign-in flow.

Enable Phone in the Supabase project's Auth Providers settings and configure an SMS provider (for example Twilio, Vonage or MessageBird). Provider credentials and SMS charges are managed in Supabase/provider settings; never put provider secrets in the mobile app. Until a provider is configured, real SMS delivery cannot work.

## Messaging status

The app can list authenticated conversations and create a direct conversation by public username. Phone-number contact discovery is not implemented yet.

The conversation screen deliberately does not send messages yet. The database stores opaque message envelopes only; an established, independently reviewed end-to-end encryption protocol must be integrated before enabling message composition or delivery. Do not send plaintext messages.

## Backend and database

The app initializes the dedicated Wateelgram Supabase project. The mobile app contains only the Supabase project URL and publishable key; never put a Supabase secret/service-role key in the mobile app.

The schema keeps profile identifiers as text for compatibility, storing the Supabase Auth UUID as text. RLS policies authorize requests with `auth.uid()::text` and grant access only to the `authenticated` role. Keep RLS enabled.

Explicitly expose the required `public` tables through Supabase Data API settings before using PostgREST. Keep grants least-privilege.

## Checks and Android test build

From this directory:

```sh
flutter pub get
flutter analyze
flutter test
```

GitHub Actions generates the Android project with application ID `com.telekhatboot.mobile` and uploads a development APK artifact when the build succeeds. A successful APK build does not mean SMS delivery is configured or that the app is ready for public launch.
