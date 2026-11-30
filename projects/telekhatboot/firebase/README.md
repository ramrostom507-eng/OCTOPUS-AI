# TELEKHATBOOT Firebase Phone Auth + Supabase

Firebase project: \`telekhatboot\`
Android package: \`com.telekhatboot.mobile\`
Supabase project: \`szzoempldrnhwtgjmtgi\`

## Implemented in source

- Firebase Authentication owns phone-number verification and SMS OTP.
- The Flutter Supabase client sends the Firebase ID token as its access token.
- Firebase UID is stored as text in the proposed messaging schema; it is not cast to UUID.
- A Firebase callable function assigns the ordinary \`role=authenticated\` custom claim. It cannot grant admin privileges.
- Android CI copies the Firebase config and generates the Android application ID \`com.telekhatboot.mobile\`.

## One-time Firebase Console setup

1. In Firebase Console, open Authentication > Sign-in method and enable Phone.
2. Review the SMS region policy and allow the countries TELEKHATBOOT will serve.
3. Add the Android SHA-1 and SHA-256 fingerprints for the signing certificate used by the APK. For the CI-generated unsigned/debug-signed build, obtain them from the Gradle signing report; add the production Play App Signing fingerprints later if publishing through Play.
4. Confirm the Android app registered in Firebase uses exactly \`com.telekhatboot.mobile\`.

## One-time Supabase Console setup

In the TELEKHATBOOT Supabase project, open Authentication > Sign In / Providers > Third-Party Auth and add Firebase with Project ID \`telekhatboot\`.

Do not enable Supabase Phone Auth and do not configure Twilio.

## Deploy the Firebase custom-claim function

Cloud Functions deployment requires the Firebase project to be on the Blaze billing plan, even if usage remains within free quotas. From this directory:

\`\`\`bash
cd projects/telekhatboot/firebase
npm --prefix functions install
firebase deploy --only functions --project telekhatboot
\`\`\`

The app calls \`ensureSupabaseRole\` after Firebase phone verification. The function verifies the Firebase-authenticated caller and grants only the standard authenticated role.

## Supabase database schema

The migration at \`../supabase/migrations/202611280001_initial_messaging_schema.sql\` is a design artifact and is NOT automatically deployed. It must be reviewed and applied to the Supabase project before using the Firebase UID text identity model. Do not apply it over an existing production schema without a migration plan and backup.
