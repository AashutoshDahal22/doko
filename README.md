# Doko

Doko is an Android-first Expo SDK 58 app for household shopping. Milestones 1 and 2 cover email and password accounts, a persistent session, protected Home and Profile tabs, household creation, joining by invite code, and membership lists. Shopping lists are a later milestone.

## Run the app

1. Use Node 24 and npm. Run `npm ci` from the repository root.
2. Follow the [database setup](supabase/README.md) to review and apply the migrations using the pinned Supabase CLI. The database includes shopping lists and items ahead of their mobile screens.
3. Keep `doko_private` out of the exposed API schemas. Enable email/password signup in Supabase Auth. If email confirmation is enabled, configure a working site URL, confirm the account in the browser, then return to Doko to log in.
4. Copy `.env.example` to `.env.local` and provide the project URL and **publishable** key starting with `sb_publishable_`. Expo embeds public values in the app. Never put service keys, database passwords, or access tokens in these variables.
5. Run `npm start` and open the project with an SDK 58 compatible client. Restart Expo when settings change. The setup page indicates missing or invalid client configuration. Native splash changes need a fresh native build to verify.

## Architecture

- Expo Router keeps session restoration and protected routes in `src/app/_layout.tsx`. Home and Profile share the existing platform-specific tab components.
- Auth and group operations live under `src/features`. Supabase uses Expo SQLite key-value storage on native and browser storage on web.
- A membership grants access to that household and its roster. Private profile data is not queried. Members see a short identifier, their role and join date.
- The database generates the 16-character invite, assigns the owner atomically, and only accepts an invite code when joining. Share codes privately. They remain valid until changed in the database. Review invite attempt throttling before public launch.

## Verify each milestone

Run `npm test`, `npm run lint`, and `npx tsc --noEmit`. The Node tests use native TypeScript stripping. Run `npm run db:test` against an isolated local Supabase stack to check the SQL permissions for three identities and anonymous access.

### Milestone 1

- Open a protected link while signed out. Check that only the login flow appears.
- Check invalid credentials, signup with the configured confirmation mode, login, a cold restart, and background/foreground transitions.
- Test offline recovery during session refresh. Log out from Profile and verify that Back, reload and a protected deep link cannot restore private screens.

### Milestone 2

- Account A creates two households. Check the owner role, distinct invite codes and both Home entries.
- Account B tries an invalid code, joins one household, then tries the same code again. Check that only one membership exists, B sees only the joined household and A sees both people on reopening it.
- Account C must see neither household, including through a direct link. Verify denied reads and writes through the API as well.
- Check double taps, no connection, retry, malformed links, Android Back and iOS navigation. If creation is interrupted, check Home before retrying.

The original demo screens are preserved in `src/components/examples`. The template reset script moves or deletes application source and is not part of setup.
