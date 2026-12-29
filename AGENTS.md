# Doko --- Project Instructions for AI Agents

## 1. Project overview

Doko is a mobile-first household shopping-list app built with Expo,
React Native, TypeScript, and Supabase.

The immediate goal is a small, polished, working MVP suitable for
demonstrating React Native development skills in an internship
application. Do not build the full grocery marketplace yet.

### MVP user story

A person can create an account or log in with email and password, create
a household group or join an existing group using an invite code, and
collaboratively manage shopping lists belonging to that group.

The app should work on Android first, while keeping the implementation
compatible with iOS.

## 2. Current scope

Build only the features below.

### Authentication

-   Sign up with email and password.
-   Log in with email and password.
-   Log out.
-   Restore the user's session when the app is reopened.
-   Show loading and useful error states.
-   Protect authenticated routes.
-   No Google, Apple, phone, magic-link, or social authentication in
    this MVP.

### Groups

-   A signed-in user can create a group with a name.
-   The creator becomes the group's owner/member.
-   Generate a unique, human-readable invite code when a group is
    created.
-   A signed-in user can join a group by entering its invite code.
-   Show the groups the current user belongs to.
-   Show group details and members.
-   Prevent duplicate membership.
-   A user must not be able to view or modify groups they do not belong
    to.
-   For the MVP, users may belong to more than one group unless the
    existing product requirements explicitly say otherwise.
-   No group chat, advanced roles, invitations by email, or
    member-management dashboard.

### Shopping lists

-   Lists belong to a group.
-   Group members can view lists belonging to their group.
-   Create a list with a title.
-   View all lists in the selected group.
-   Open a list and view its items.
-   Rename a list.
-   Delete a list, with a confirmation step.
-   Add an item to a list.
-   Edit an item's name and quantity.
-   Mark/unmark an item as completed.
-   Delete an item.
-   Show useful empty, loading, success, and error states.
-   Changes should be visible after navigating away and returning.
    Realtime collaboration is optional; do not delay the MVP to
    implement it.

### Basic profile

-   Display the signed-in user's email.
-   Allow logout.
-   Do not build profile-photo upload or profile customization yet.

## 3. Explicitly out of scope

Do not implement these unless the project owner explicitly changes the
scope:

-   Shop-owner or admin marketplace dashboards.
-   Shop discovery, products, categories, inventory, or pricing.
-   Cart, checkout, payments, delivery, or order tracking.
-   Push notifications, chat, or activity feeds.
-   AI recommendations or demand forecasting.
-   Google/social login.
-   Complex permissions or enterprise-grade role management.
-   A separate Express/Node backend.
-   Microservices, server-side abstractions, or speculative future
    features.

Keep the code easy to extend later, but do not build for hypothetical
requirements.

## 4. Technology decisions

-   Mobile framework: Expo + React Native.
-   Language: TypeScript with strict typing where practical.
-   Navigation: Expo Router if it is already configured or is the chosen
    project navigation system. Do not replace an existing working
    navigation setup without a clear reason.
-   Backend-as-a-service: Supabase.
-   Database: Supabase-hosted PostgreSQL.
-   Authentication: Supabase Auth using email/password.
-   Data access: `@supabase/supabase-js`.
-   Use the existing package manager and lockfile. Do not switch package
    managers.
-   Use the existing styling and component system if one exists. Avoid
    introducing a UI framework solely for convenience.
-   Keep data access in small service modules rather than embedding
    Supabase queries throughout screens.
-   Use the project's existing state/data-fetching approach. Do not add
    a state-management library unless the current approach is
    insufficient.

## 5. Suggested data model

Adapt this to the existing repository before creating migrations. Do not
duplicate existing tables or overwrite user data.

### `profiles`

-   `id uuid primary key references auth.users(id) on delete cascade`
-   `display_name text` (optional)
-   `created_at timestamptz`

Create or update the profile when a user signs up, using a safe database
trigger or an explicit authenticated client operation. Never trust a
client-supplied user ID for authorization.

### `groups`

-   `id uuid primary key`
-   `name text not null`
-   `invite_code text unique not null`
-   `created_by uuid references auth.users(id)`
-   `created_at timestamptz`

Generate invite codes with sufficient randomness and enforce uniqueness
in the database. Do not rely only on a client-side uniqueness check.

### `group_members`

-   `group_id uuid references groups(id) on delete cascade`
-   `user_id uuid references auth.users(id) on delete cascade`
-   `role text` constrained to the MVP values `owner` and `member`
-   `joined_at timestamptz`
-   Composite primary key: `(group_id, user_id)`

The group creator is inserted as `owner`. Joining by invite code inserts
the authenticated user as `member`. The client must not be allowed to
assign itself the owner role.

### `shopping_lists`

-   `id uuid primary key`
-   `group_id uuid references groups(id) on delete cascade`
-   `title text not null`
-   `created_by uuid references auth.users(id)`
-   `created_at timestamptz`
-   `updated_at timestamptz`

### `shopping_list_items`

-   `id uuid primary key`
-   `list_id uuid references shopping_lists(id) on delete cascade`
-   `name text not null`
-   `quantity text` or a simple numeric quantity, selected consistently
    by the implementation
-   `is_completed boolean not null default false`
-   `created_by uuid references auth.users(id)`
-   `created_at timestamptz`
-   `updated_at timestamptz`

Add sensible indexes for group membership, invite-code lookup, lists by
group, and items by list.

## 6. Security requirements --- non-negotiable

-   Enable Row Level Security on every table exposed to the mobile
    client.
-   Add and test policies for every read, insert, update, and delete
    operation.
-   Users can read group data only when they are members of that group.
-   Users can read and modify lists/items only when they are members of
    the group that owns the list.
-   A user can only access their own profile.
-   Joining a group must validate the invite code and must not let the
    caller choose an arbitrary group ID or assign themselves owner
    privileges.
-   Prevent unauthorized users from enumerating private group data.
-   Be careful with policy recursion when policies query
    `group_members`. If helper database functions are used, make them
    narrowly scoped and secure; document their security settings.
-   Never put a Supabase `service_role` key, database password, or other
    secret in the app.
-   Only the Supabase project URL and publishable/anon client key may be
    included in Expo public environment variables, with RLS providing
    authorization.
-   Do not disable RLS to make the app work.
-   Do not claim a feature is secure until its policies have been tested
    with at least two different accounts.

## 7. Application structure

First inspect the repository and follow its existing conventions. Do not
perform a large restructure just to match this example.

A reasonable structure, if the project is new:

``` text
src/
  app/                  # Expo Router routes and layouts, if used
  components/           # Shared UI components
  features/
    auth/
    groups/
    shopping-lists/
  lib/
    supabase.ts         # Supabase client setup
  services/             # Small data-access modules, if not kept per feature
  types/
  utils/
supabase/
  migrations/            # Version-controlled SQL migrations
```

Keep screens focused on presentation and user interaction. Put database
operations in small, typed service functions. Avoid giant components and
generic abstraction layers.

## 8. UX and quality expectations

-   Design for a phone screen first.
-   Use consistent spacing, typography, colors, and button styles.
-   Provide keyboard-aware forms and sensible input validation.
-   Disable submit buttons while requests are in progress.
-   Prevent accidental double submission.
-   Show clear feedback for errors and successful actions.
-   Confirm destructive list deletion.
-   Support empty states (no groups, no lists, no items).
-   Handle expired sessions and network failures gracefully.
-   Avoid placeholder buttons and dead-end screens.
-   Do not use mock data in the completed flows. Seed data may be used
    only for local development and must be clearly separated.

## 9. Implementation order

Work in small, testable increments. Do not implement every feature in
one large change.

1.  Inspect the repository, identify the current Expo SDK, navigation,
    package manager, styling system, and existing code. Report findings
    before changing architecture.
2.  Configure Supabase client and environment variables. Verify the app
    can connect.
3.  Create database migrations and RLS policies for profiles, groups,
    memberships, lists, and items. Test the policies.
4.  Implement email/password signup, login, logout, session restoration,
    and protected navigation.
5.  Implement group creation, invite-code generation, joining, group
    listing, and member listing.
6.  Implement shopping-list CRUD within a group.
7.  Implement shopping-item CRUD and completion state.
8.  Polish loading, empty, error, validation, and confirmation states.
9.  Run TypeScript checks, linting (if configured), and the app. Test
    the full flow using at least two accounts.

At each step: - Explain the intended change briefly. - Make the smallest
coherent implementation. - Run relevant checks. - Report changed files,
commands/checks run, and any remaining issues. - Do not silently skip
failing checks.

## 10. Definition of done

The MVP is complete when this end-to-end scenario works on a real device
or emulator:

1.  User A signs up with email and password.
2.  User A closes and reopens the app and remains signed in.
3.  User A creates a group and receives an invite code.
4.  User B signs up and joins that group using the invite code.
5.  Both users can see the group.
6.  User A creates a shopping list in the group.
7.  User B can see and edit that list.
8.  Either user can add, edit, complete, and delete list items.
9.  Either user can rename and delete a list.
10. User C, who is not a group member, cannot read or modify that
    group's data.
11. Logging out clears the authenticated app state and returns the user
    to the login flow.

## 11. Agent coordination rules

-   The primary agent owns the overall plan, integration, and final
    verification.
-   Delegate bounded tasks with explicit files, interfaces, and
    acceptance criteria.
-   Do not have multiple agents edit the same files or database
    migration simultaneously.
-   The Supabase/database agent owns schema and RLS changes. Other
    agents must not independently change policies or migrations.
-   Feature agents should use the agreed schema and service interfaces
    rather than inventing their own data model.
-   The UI agent should build against agreed types and service
    contracts; it should not replace real data with permanent mock data.
-   The QA agent should report reproducible bugs and security gaps, not
    rewrite large sections without approval.
-   Review all generated code. Agents must not add dependencies, broaden
    scope, or change architecture without explaining why.

## 12. Working style

Prioritize a complete, reliable, demonstrable MVP over feature count.

Before coding, inspect the existing repository and identify what is
already implemented. Preserve working code. Ask before destructive
changes, database resets, or replacing existing architecture. If a
requirement is ambiguous, choose the simplest reversible option and
state the assumption.

Do not invent credentials, project IDs, environment values, or completed
test results.
