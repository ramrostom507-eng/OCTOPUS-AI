# TELEKHATBOOT mobile starter

Flutter starter for Android and iOS, with Arabic RTL, English and French UI.

## Configure a Supabase project

The mobile client reads only the public project URL and anon/publishable key at build time. Never put a Supabase service-role key in the app.

```sh
flutter pub get
flutter run --dart-define=SUPABASE_URL=https://YOUR_PROJECT.supabase.co --dart-define=SUPABASE_ANON_KEY=YOUR_PUBLIC_ANON_KEY
```

The SQL migration under `projects/telekhatboot/supabase/migrations` must first be reviewed and applied to a dedicated TELEKHATBOOT Supabase project. Do not apply it to any of the user's existing project databases. Configure Supabase Auth email/password and the Data API exposure for the four public tables deliberately; RLS remains mandatory.

## Client adapter

`lib/telekhatboot_backend.dart` provides Supabase Auth sign-up/sign-in, public username lookup, atomic direct-conversation creation, conversation listing, a realtime message stream, opaque-envelope submission, and block/unblock operations.

The send method accepts only a pre-encrypted opaque envelope. No encryption protocol is implemented here, so this build must not claim end-to-end encryption. The existing inbox remains sample UI until the authentication and chat screens are wired to the adapter.

## Checks

```sh
flutter analyze
flutter test
```
