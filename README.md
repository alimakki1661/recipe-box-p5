# Recipe Box — CSC 436 Project 5

A private recipe box. Sign in, add recipes, see only your own.

| | |
|---|---|
| **Site** | https://recipe-web-p5.vercel.app |
| **API** | https://recipe-api-p5.vercel.app |
| **Health** | https://recipe-api-p5.vercel.app/api/health |

Built on the Project 4 Recipe API, extended with Supabase Auth and
**Track A** — Row Level Security.

## How a request works

React site signs in with Supabase Auth and gets an access token. It sends
that token to the Express API as `Authorization: Bearer <token>`. The API
verifies the token with the secret key, then opens a database connection
AS that user, using the publishable key plus their token. Postgres then
applies the RLS policies.

The API contains no ownership checks. There is no `.eq("user_id", ...)`
anywhere in the routes. The database refuses, so the rules hold no matter
which door a request comes through.

## Reading is private

Each user sees only their own recipes, enforced in the database:

    create policy "Users read their own recipes"
      on public.recipes for select
      to authenticated
      using ((select auth.uid()) = user_id);

The class template used `using (true)`, making every recipe readable by
anyone. This app narrows that to the owner and gives `anon` no grant at
all, so a stranger holding the publishable key gets zero rows through
Supabase's data API.

Writing was always private: only the owner can add, edit or delete.

## The four policies

| Policy | Action | Rule |
|---|---|---|
| Users read their own recipes | SELECT | `auth.uid() = user_id` |
| Users add their own recipes | INSERT | `with check auth.uid() = user_id` |
| Users edit their own recipes | UPDATE | `using` and `with check` |
| Users delete their own recipes | DELETE | `auth.uid() = user_id` |

`using` filters rows that already exist. `with check` inspects a new or
changed row. An insert has no existing row, so it can only use
`with check`; an update does both, which stops a user editing their own
recipe into someone else's name.

`user_id` defaults to `auth.uid()` at the column level, so a row cannot
be created without an owner.

## Keys

The publishable key lives in the site and the API; RLS still applies to
it. The secret key lives only in the API, never in the browser. It skips
RLS, so it is used only to verify tokens — never to read or write
recipes.

The secret key appears in exactly one function, `getSupabase()` in
`src/supabase.ts`, called only by `requireAuth`. Every recipe query goes
through `supabaseAs(token)` instead.

`requireUser()` throws if the bouncer did not run. There is no fallback
to the secret key on purpose: forgetting the middleware fails loudly
instead of quietly skipping every policy.

## Environment variables

API (`p5-api/.env`): `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`,
`SUPABASE_PUBLISHABLE_KEY`, `CORS_ORIGINS`.

Site (`p5-web/.env`): `VITE_API_URL`, `VITE_SUPABASE_URL`,
`VITE_SUPABASE_PUBLISHABLE_KEY`.

Anything beginning with `VITE_` is pasted into the built JavaScript and
is readable by anyone, so the secret key never goes there.

`CORS_ORIGINS` is an explicit allow list, not a wildcard. An unknown
origin's preflight gets 403 and no `Access-Control-Allow-Origin` header.

## Running it locally

Run both migrations in the Supabase SQL Editor, in order, then turn off
Confirm email under Authentication > Sign In / Providers > Email.

    cd p5-api && npm install && npm start      # port 3000
    cd p5-web && npm install && npm run dev    # port 5173

Set `CORS_ORIGINS=http://localhost:5173` and
`VITE_API_URL=http://localhost:3000` for local work.

## Endpoints

All require `Authorization: Bearer <token>`.

| Method | Path | Returns |
|---|---|---|
| GET | `/api/recipes` | your recipes; `?category=lunch` filters |
| GET | `/api/recipes/:id` | one recipe, or 404 |
| POST | `/api/recipes` | 201 plus a `Location` header |
| PUT | `/api/recipes/:id` | the updated recipe, or 404 |
| DELETE | `/api/recipes/:id` | `{ deleted: true, id }`, or 404 |

Public: `/` and `/api/health`.

Another user's recipe returns 404, not 403 — the API never confirms that
a row with that id exists.

## What was tested

| Attack | Result |
|---|---|
| No token | 401 |
| Forged token | 401 |
| Forged token, database unreachable | 401, never 500 |
| Body carrying its own `user_id` | 400, unknown field |
| Account 2 reads account 1's recipes | not returned |
| Account 2 deletes account 1's recipe | 404, row unchanged |
| Preflight from an unknown origin | 403, no CORS headers |

The ownership results come from the policies, not from application code.
