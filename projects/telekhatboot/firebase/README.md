# TELEKHATBOOT Firebase Phone Auth + Supabase

Firebase project: \`telekhatboot\`
Android package: \`com.telekhatboot.mobile\`
Supabase project: \`szzoempldrnhwtgjmtgi\`

## Implemented in source

- Firebase Authentication owns phone-number verification and SMS OTP.
- The Flutter Supabase client sends the Firebase ID token as its access token.
- Firebase UID is stored as text in the Supabase profiles and messaging tables.
- A Firebase callable function assigns only the ordinary \`role=authenticated\` custom claim; it cannot grant admin privileges.
- Android CI copies the Firebase config and generates application ID \`com.telekhatboot.mobile\`.

## One-time Firebase Console setup

1. Open [Firebase Authentication providers](https://console.firebase.google.com/project/telekhatboot/authentication/providers) and enable Phone.
2. Review the SMS region policy and allow the countries TELEKHATBOOT will serve.
3. Add the Android SHA-1 and SHA-256 fingerprints for the APK signing certificate.
4. Confirm the Android app registered in Firebase uses exactly \`com.telekhatboot.mobile\`.

## One-time Supabase Console setup

Open [TELEKHATBOOT Third-Party Auth](https://supabase.com/dashboard/project/szzoempldrnhwtgjmtgi/auth/third-party) and add Firebase with Project ID \`telekhatboot\`.

Do not enable Supabase Phone Auth and do not configure Twilio.

## Deploy the Firebase custom-claim function

Cloud Functions deployment requires the Firebase project to be on the Blaze billing plan, even if usage remains within free quotas. From this directory:

\`\`\`bash
cd projects/telekhatboot/firebase
npm --prefix functions install
firebase deploy --only functions --project telekhatboot
\`\`\`

The app calls \`ensureSupabaseRole\` after Firebase phone verification. The function verifies the Firebase-authenticated caller and grants only the standard authenticated role. The app cannot complete Supabase database access until this function is deployed.

## Supabase database

The original UUID-based schema is preserved in \`../supabase/migrations/202611280001_initial_messaging_schema.sql\`. The follow-up migration \`../supabase/migrations/202611300001_firebase_phone_identity.sql\` was successfully applied to the live Supabase project on 2026-11-30. The tables were verified empty before conversion.

After enabling Firebase Third-Party Auth, expose the required \`public\` tables through Supabase Data API settings. Keep RLS enabled and do not expose service-role keys in the app.
