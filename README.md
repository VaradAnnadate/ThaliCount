# ThaliCount

ThaliCount is an Android-only MVP built with **Expo SDK 58**, **TypeScript**, **Expo Router**, and **Supabase**. Company staff mark whether they will eat so the kitchen cooks the right amount.

## Booking rules (India time / IST)

- Before **7:00 AM IST**, staff can edit **today** and **tomorrow**.
- From **7:00 AM IST**, staff can edit **tomorrow** and the **day after**.
- Editable dates come from the database RPC `public.open_dates()`, never from the phone clock.
- Row Level Security enforces the 7:00 AM IST lock on every insert and update.
- No booking row means **No reply** and is **not** counted as coming.

## 1. Set up Supabase

1. Create a new project at [supabase.com](https://supabase.com).
2. Open **SQL Editor** in the Supabase dashboard.
3. Copy the entire contents of [`supabase/schema.sql`](./supabase/schema.sql) and run it.
   - This creates the `user_role` enum, `profiles`, `bookings`, and `day_actuals` tables, triggers, `open_dates()`, `is_kitchen()`, `day_summary(p_date)`, and all Row Level Security policies.

## 2. Enable self sign-up

1. Go to **Authentication → Providers → Email** (or **Authentication → Sign In / Providers** settings in the dashboard).
2. Turn **on** **"Allow new users to sign up"** so staff can create their own accounts in the app.
3. Optional: turn **off** **"Confirm email"** if you want new users signed in immediately without clicking a confirmation email.
4. All self-registered accounts automatically start with the `employee` role via the `handle_new_user` database trigger.

## 3. Add users (optional, admin)

You can still create accounts manually under **Authentication → Users → Add user → Create new user** (with **Auto Confirm User** on).

## 4. Set the kitchen role and fix names

1. Go to **Table Editor → `profiles`**.
2. For each kitchen staff account, change `role` from `employee` to `kitchen`.
3. Update `full_name` for any user who needs a proper display name.

Or run SQL in the SQL Editor:

```sql
update public.profiles
set role = 'kitchen', full_name = 'Kitchen Team'
where id = 'USER_UUID_HERE';
```

## 5. Configure environment variables

Copy `.env.example` to `.env` inside `thalicount/`:

```bash
cp .env.example .env
```

Fill in your project values from **Supabase → Project Settings → API**:

```env
EXPO_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_YOUR_KEY_HERE
```

- **Never** use a `service_role` or secret key in the mobile app.
- `.env` is listed in `.gitignore` and must stay out of git.

## 6. Run the app in Expo Go (Android)

```bash
cd thalicount
npm install
npx expo start
```

Scan the QR code with **Expo Go** on an Android phone (SDK 58 compatible). Restart the dev server (`npx expo start -c`) after changing `.env`.

## Checks

```bash
npx tsc --noEmit
npx expo-doctor
npx expo lint
```

## Project structure

- `supabase/schema.sql` — exact database schema and RLS policies
- `src/app/_layout.tsx` — root native `Stack` with `Stack.Protected` guards by session and role
- `src/app/index.tsx` — redirects based on session and role
- `src/app/login.tsx` — email and password sign-in and account creation (new users default to `employee`)
- `src/app/(employee)/` — native tabs (`book/`, `my-days/`, `profile/`)
- `src/app/(kitchen)/` — native tabs (`counts/` with `index` and `[date]`, `records/`, `account/`)
- `src/lib/supabase.ts` — Supabase client using `expo-sqlite/localStorage/install` and `AppState` token refresh
- `src/lib/dates.ts` — timezone-safe `YYYY-MM-DD` date utilities
- `src/constants/theme.ts` — ThaliCount light theme tokens
