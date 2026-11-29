# sadan.cloud

Implement exactly the screenshot and nothing else

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/0fd07ec0-305c-47b1-a041-c1113df57b56).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```

## Firebase Authentication migration

The Supabase database remains the live data source during the authentication
migration. Firebase user IDs must match the existing Supabase UUIDs so existing
roles and row-level access continue to work. The account migration is a dry run
by default and never copies passwords:

```sh
npm run firebase:auth-users
npm run firebase:auth-users -- --apply
```

To read accounts directly, set `SUPABASE_SERVICE_ROLE_KEY` in the ignored
`.env.local` file and authenticate the Firebase CLI with access to project
`nestin-dc3c1`. Never commit or share the key. If you cannot use that key, an
authorized Supabase project owner can export only `id` and `email` from
`auth.users` as a CSV with the header `id,email`. Keep that file local, then run:

```sh
npm run firebase:auth-users -- --users-file="C:\path\to\supabase-auth-users.csv"
npm run firebase:auth-users -- --users-file="C:\path\to\supabase-auth-users.csv" --apply
```

The command is a dry run unless `--apply` is passed. It creates Firebase
accounts with the existing UUIDs and never copies passwords; users set new
Firebase passwords through password-reset emails. Keep the Supabase database
live until the separate Firestore data migration and feature checks are complete.
This provisions accounts only; it does not remove the app's current Supabase
data dependency.

An authorized project owner can export the minimal CSV from the Supabase SQL
Editor with:

```sql
select id, email from auth.users order by id;
```

The web app also needs `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`,
`VITE_FIREBASE_PROJECT_ID`, and `VITE_FIREBASE_APP_ID` in the local environment
and Lovable's environment settings. Add `localhost` and
`labanyaenclave.lovable.app` to Firebase Authentication's authorized domains.
