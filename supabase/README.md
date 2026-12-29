# Doko database

Run commands at the repository root with Node 24 and `npm ci`. The project pins Supabase CLI v3. SQL in [migrations](migrations) is the source of truth. Keep CLI logins, database credentials and local state out of Git and Expo.

## Local development

Start Docker Desktop. For a fresh local stack, the CLI applies migrations during startup. For an existing local stack, review pending changes before applying them.

```sh
npx supabase start
npm run db:migrate -- --dry-run
npm run db:migrate
npm run db:test
npx supabase db lint --schema public,doko_private --fail-on error
npm run db:types
npx tsc --noEmit
```

The SQL tests run only on an isolated local database. They insert test users, switch to API roles with different Auth subjects and roll back their transactions. Type generation writes the local public schema to `src/lib/database.types.ts`. Use `npx supabase migration new change_name` for future changes. Commit the new SQL and regenerated types together.

## Hosted development project

The CLI login is separate from the mobile app login. Use the project reference from the host in `EXPO_PUBLIC_SUPABASE_URL` and verify the target printed by the CLI. Use the CLI prompts for credentials.

```sh
npx supabase login
npx supabase link <project-ref>
npx supabase migration list --remote
npx supabase db push --remote --dry-run --skip-vault
```

Before authorizing a push, inspect existing tables, functions, Auth triggers and policies in the dashboard. A dry run lists files and does not validate SQL against existing objects. The first migration expects an empty household schema. The second supports existing Auth accounts and households from that baseline. If the baseline was applied manually, reconcile its exact definition and history first. Stop on mismatches and preserve existing data.

After authorization, run the following and confirm only the expected changes.

```sh
npx supabase db push --remote --skip-vault
npx supabase migration list --remote
```

In Supabase, enable email/password signup and the Data API for `public`. Keep `doko_private` unexposed. The migrations set grants and RLS. Only the project URL and publishable key belong in the app. Verify signups and household access with separate test accounts before release.

## Access model

| Table | Authenticated access |
| --- | --- |
| profiles | Read self and edit own display name. A private Auth trigger creates rows and the migration backfills existing accounts. |
| groups | Members read the household and invite. Only its owner can edit the name. |
| group_members | Members read their household roster. Only the create and join RPCs can add members through the API. |
| shopping_lists | Members can read, create, rename and delete lists in their household. |
| shopping_list_items | Members can read and manage items on visible lists. Quantity is optional text, e.g. `2 kg`. Deleting a list deletes its items. |

The public `create_group(p_name)` and `join_group(p_invite_code)` RPCs run as the caller. They delegate to private functions that run as the database function owner and derive the actor from `auth.uid()`. The private `my_group_ids()` helper returns only the caller's memberships without recursively applying roster policies. These functions and the signup trigger use a fixed empty search path and restricted execution grants. The timestamp trigger runs as the caller. Column grants prevent changing parents, creators, roles, IDs and timestamps. Creator references preserve authored records and block removing a referenced profile.
