# Setting up Supabase

Quotient keeps your settings, clients, quotes and invoices in Supabase (Postgres) and uses Supabase Auth for sign-in. Every table has row-level security, so each account only ever sees its own rows. Without Supabase keys the app still runs, saving to the browser instead.

## 1. Create the account and project (about 5 minutes, free)

1. Go to [supabase.com](https://supabase.com) and click **Start your project**. Sign up with GitHub (quickest) or email.
2. Create an organization when asked (your name is fine, Free plan).
3. Click **New project**. Name it `quotient`, set a strong database password (save it in your password manager; Quotient doesn't need it), and pick the region closest to you and your users (for Kenya, Frankfurt or Mumbai are usually the nearest on the list). Click **Create new project** and wait a minute or two.

## 2. Create the tables

1. In the project, open **SQL Editor** from the left sidebar and click **New query**.
2. Paste the whole of [`supabase/migrations/20261021000000_init.sql`](../supabase/migrations/20261021000000_init.sql) and click **Run**. You should see "Success. No rows returned".
3. Check **Table Editor**: you should see `profiles`, `clients` and `documents`, each marked as protected by RLS.

(If you later install the [Supabase CLI](https://supabase.com/docs/guides/cli), `supabase link` then `supabase db push` applies the same migrations folder.)

## 3. Copy the URL and key into the app

1. Click **Connect** at the top of the project dashboard (or go to **Project Settings → API Keys**, with the URL under **Project Settings → Data API**).
2. Copy the **Project URL** and the **publishable key** (`sb_publishable_…`). Older projects show an **anon** key instead, which works the same way.
3. In the repo, copy `.env.example` to `.env.local` and paste them in:

   ```
   NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
   ```

   `.env.local` is git-ignored. Don't paste keys into chat, issues or commits. Never use the **secret** / `service_role` key in this app: it bypasses row-level security.
4. Restart `npm run dev`. You'll get a sign-in screen.

## 4. Point sign-in emails at the right place

In **Authentication → URL Configuration**:

- **Site URL**: your live address, for example `https://quotient.vercel.app` (use `http://localhost:3000` until it's deployed).
- **Redirect URLs**: add `http://localhost:3000/**` and your Vercel address with `/**`.

Confirmation and sign-in-link emails send people back to these addresses.

Supabase's built-in email sender only allows a few emails an hour, which is fine for you alone. Before inviting other users, add your own SMTP (Resend, Postmark, etc.) under **Authentication → Emails → SMTP Settings**.

## 5. Vercel

In the Vercel project: **Settings → Environment Variables**, add `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` for Production and Preview, then redeploy. These values are built into the page, so a redeploy is needed after changing them.

## 6. First sign-in

Create your account on the sign-in screen and confirm it from the email. If the browser already has quotes, invoices or settings from browser-only mode, **Quotes & invoices** offers to copy them into your account.

Your GitHub token (for importing effort from commits) stays in your browser and is never stored in Supabase.
