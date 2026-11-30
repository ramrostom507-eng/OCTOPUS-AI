# TELEKHATBOOT Firebase Phone Auth + Supabase

Firebase project: \`telekhatboot\`
Android package: \`com.telekhatboot.mobile\`
Supabase project: \`szzoempldrnhwtgjmtgi\`

## Implemented in source

- Firebase Authentication owns phone-number verification and SMS OTP.
- The Flutter Supabase client sends the Firebase ID token as its access token.
- Firebase UID is stored as text in the Supabase profiles and messaging tables.
- Supabase treats Firebase tokens without a custom role claim as the \`anon\` database role; strict RLS policies validate the Firebase issuer, audience and subject before allowing any row access.
- Android CI copies the Firebase config and generates application ID \`com.telekhatboot.mobile\`.

No Firebase Cloud Functions or paid custom-claims service is required for this design.

## One-time Firebase Console setup

1. Open [Firebase Authentication providers](https://console.firebase.google.com/project/telekhatboot/authentication/providers) and enable Phone.
2. Review the SMS region policy and allow the countries TELEKHATBOOT will serve.
3. Add the Android SHA-1 and SHA-256 fingerprints printed by the GitHub Actions step **Print Android signing fingerprints for Firebase Phone Auth**.
4. Confirm the Android app registered in Firebase uses exactly \`com.telekhatboot.mobile\`.

## One-time Supabase Console setup

Open [TELEKHATBOOT Third-Party Auth](https://supabase.com/dashboard/project/szzoempldrnhwtgjmtgi/auth/third-party) and add Firebase with Project ID \`telekhatboot\`.

Do not enable Supabase Phone Auth and do not configure Twilio.

## Supabase database

The original UUID-based schema is preserved in \`../supabase/migrations/202611280001_initial_messaging_schema.sql\`. The follow-up migration \`../supabase/migrations/202611300001_firebase_phone_identity.sql\` converted the empty tables to Firebase UID text identities and was successfully applied to the live Supabase project on 2026-11-30. Migration \`202611300002_firebase_anon_rls.sql\` allows Firebase JWTs to use the anon role only after strict issuer/audience checks.

After enabling Firebase Third-Party Auth, expose the required \`public\` tables through Supabase Data API settings. Keep RLS enabled and do not expose service-role keys in the app.
