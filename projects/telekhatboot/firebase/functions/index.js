const functions = require("firebase-functions/v1");
const admin = require("firebase-admin");

admin.initializeApp();

// Firebase phone verification has already authenticated context.auth.uid.
// This endpoint grants only the ordinary Supabase authenticated role.
// It never accepts a UID from the client and never grants administrative claims.
exports.ensureSupabaseRole = functions.https.onCall(async (_data, context) => {
  if (!context.auth) {
    throw new functions.https.HttpsError(
      "unauthenticated",
      "A verified Firebase session is required."
    );
  }

  const user = await admin.auth().getUser(context.auth.uid);
  const claims = user.customClaims || {};
  if (claims.role !== "authenticated") {
    await admin.auth().setCustomUserClaims(user.uid, {
      ...claims,
      role: "authenticated",
    });
  }
  return { ok: true };
});

// Also assign the claim to newly created users so the role is present
// automatically on later sign-ins, without requiring an extra manual action.
exports.assignSupabaseRoleOnSignup = functions.auth.user().onCreate(async (user) => {
  const record = await admin.auth().getUser(user.uid);
  await admin.auth().setCustomUserClaims(user.uid, {
    ...(record.customClaims || {}),
    role: "authenticated",
  });
});
