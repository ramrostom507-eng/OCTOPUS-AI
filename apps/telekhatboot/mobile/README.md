# TELEKHATBOOT mobile starter

Flutter Android/iOS starter with Arabic RTL, English and French UI.

## Phone sign-in

- The app requests a display name and international phone number.
- Firebase Authentication sends and verifies the SMS one-time password (OTP).
- Supabase is used for application data, profiles, conversations, message envelopes and Realtime.
- The Firebase ID token is passed to Supabase as the third-party access token.
- The app persists the Firebase session on the device.
- No email address or password is required for the user-facing sign-in flow.

Firebase Phone Auth must be enabled in the Firebase Console. The Android app must be registered with package ID \`com.telekhatboot.mobile\`, and the signing certificate SHA fingerprints must be configured.

## Messaging status

The app can list authenticated conversations and create a direct conversation by public username. Phone-number contact discovery is not implemented yet.

The conversation screen deliberately does not send messages yet. The database stores opaque message envelopes only; an established, independently reviewed end-to-end encryption protocol must be integrated before enabling message composition or delivery. Do not send plaintext messages.

## Backend and database

The app initializes Firebase and the dedicated TELEKHATBOOT Supabase project. Never place a Supabase secret/service-role key in the mobile app.

Supabase trusts Firebase Auth through the Third-Party Auth integration. Firebase custom claim \`role=authenticated\` is assigned by the Firebase callable function in \`projects/telekhatboot/firebase/functions\`. That function must be deployed before database operations can work.

The initial UUID-based schema is preserved as the original migration. The follow-up migration \`202611300001_firebase_phone_identity.sql\` converts the empty tables to Firebase UID text identities and was applied to the live TELEKHATBOOT project on 2026-11-30. Keep RLS enabled.

## Checks and Android test build

From this directory:

\`\`\`sh
flutter pub get
flutter analyze
flutter test
\`\`\`

GitHub Actions generates the Android project with application ID \`com.telekhatboot.mobile\`, copies the Firebase config, and uploads a development APK as the \`telekhatboot-android-apk\` artifact when the release build succeeds. A successful APK build does not mean the app is ready for public launch.
