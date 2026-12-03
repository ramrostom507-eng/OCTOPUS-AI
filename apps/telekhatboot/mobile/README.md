# WATEELGRAM mobile starter

Flutter Android/iOS starter with Arabic RTL, English and French UI.

## Phone-only device sign-in

- The app asks for an international phone number only. No password, SMS, OTP, email, or display-name form is shown.
- Firebase Anonymous Authentication creates a device-bound Firebase identity; Firebase persists that session on the device.
- The entered phone number is self-declared and stored only in local app preferences. It is not verified, not used as a trusted identity claim, and is not published in the profile.
- The account cannot be recovered on another device or after app data is cleared unless a recovery method is added later. Signing out also removes the locally saved phone label.
- Enable **Anonymous** under Firebase Console → Authentication → Sign-in method. Phone provider enablement is not required for this flow.
- Supabase uses the Firebase ID token as its third-party access token. The Firebase issuer/audience restrictions in the Supabase RLS migration remain required.

## Messaging status

The app can list authenticated conversations and create a direct conversation by public username. Phone-number contact discovery is not implemented yet.

The conversation screen deliberately does not send messages yet. The database stores opaque message envelopes only; an established, independently reviewed end-to-end encryption protocol must be integrated before enabling message composition or delivery. Do not send plaintext messages.

## Backend and database

The app initializes Firebase and the dedicated WATEELGRAM Supabase project. Never place a Supabase secret/service-role key in the mobile app.

Supabase trusts Firebase Auth through the Third-Party Auth integration. Confirm the Firebase project issuer and audience match the restrictive RLS policies before testing database operations.

The initial UUID-based schema is preserved as the original migration. The follow-up migration `202611300001_firebase_phone_identity.sql` converts the empty tables to Firebase UID text identities; `202611300002_firebase_anon_rls.sql` allows the configured Firebase JWT to use the intended RLS policies. Keep RLS enabled.

## Checks and Android test build

From this directory:

```sh
flutter pub get
flutter analyze
flutter test
```

GitHub Actions generates the Android project with application ID `com.telekhatboot.mobile`, copies the Firebase config, and uploads a development APK as the `telekhatboot-android-apk` artifact when the release build succeeds. A successful APK build does not mean the app is ready for public launch.
