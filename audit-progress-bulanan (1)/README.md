# Audit Progress Bulanan — PT Aksara Riksa Perdana

A highly polished, responsive Single Page Web Application (SPA) designed to manage monthly audit progress reports for employees ("karyawan") and auditors of PT Aksara Riksa Perdana.

---

## 📂 File Architecture

- `/index.html` — Single HTML shell containing all view layers (Loading, Login, Employee Form, and Auditor Dashboard).
- `/app.js` — Core client-side controller handling authentication, view routing, submissions, and printing.
- `/supabase-config.js` — Isolates Supabase app configuration and exports the initialized client instance.
- `/vercel.json` — Vercel routing configuration for SPA single-page rewriting.

---

## 🛠️ Setup & Deployment Guide

### 1. Prerequisites (Supabase Project Setup)
Follow these steps to initialize your backend infrastructure on Supabase:
1. Open the [Supabase Console](https://supabase.com/) and click **New Project**. Select your organization, set a project name (e.g., `audit-progress-aksara`), choose a database password, and create the project.
2. Go to **Project Settings > API** to retrieve your project's `Project URL` and `anon public` API key.
3. Define these in your environment variables or in your config file.

### 2. Configure Environment Variables
You can configure these variables in Vercel or locally inside a `.env` file (which is loaded by Vite):
- `VITE_SUPABASE_URL` = Your Supabase Project URL
- `VITE_SUPABASE_ANON_KEY` = Your Supabase Project `anon` public key

### 3. Database Schema Setup
Run the following SQL script inside the **Supabase SQL Editor** to create the necessary tables and set up Row Level Security (RLS) rules:

```sql
-- Create "users" table to handle roles
create table public.users (
  id uuid references auth.users on delete cascade primary key,
  role text not null check (role in ('karyawan', 'auditor')),
  name text,
  displayName text
);

-- Create "submissions" table to store monthly reports
create table public.submissions (
  id bigint generated always as identity primary key,
  uid uuid references public.users(id) on delete cascade,
  email text not null,
  displayName text not null,
  month integer not null,
  monthName text not null,
  year integer not null,
  capaian text not null,
  kendala text not null,
  solusi text not null,
  fileUrl text,
  fileName text,
  submittedAt timestamptz not null default now()
);

-- Enable RLS
alter table public.users enable row level security;
alter table public.submissions enable row level security;

-- Policies for "users"
create policy "Allow users to read their own record"
  on public.users for select
  using (auth.uid()::text = id::text);

create policy "Allow internal insertions on user sign-up"
  on public.users for insert
  with check (true);

-- Policies for "submissions"
create policy "Allow employees to insert their own reports"
  on public.submissions for insert
  with check (auth.uid()::text = uid::text);

create policy "Allow employees to read their own reports"
  on public.submissions for select
  using (
    auth.uid()::text = uid::text or 
    exists (
      select 1 from public.users 
      where id::text = auth.uid()::text and role = 'auditor'
    )
  );

create policy "Allow auditors to see all reports"
  on public.submissions for select
  using (
    exists (
      select 1 from public.users 
      where id::text = auth.uid()::text and role = 'auditor'
    )
  );
```

### 4. Storage Bucket Setup
To allow employees to upload supporting documents, create a bucket for files:
1. Go to **Storage** in the Supabase Sidebar.
2. Click **New Bucket**, set the bucket name to `submissions`, and make it **Public** (or configure custom authenticated RLS read/write access policies).
3. Under the `submissions` bucket, add a Storage Policy to allow authenticated uploads:
   - **Allowed operations**: Select `INSERT` and `SELECT`.
   - **Policy definition**: Allow if `auth.role() = 'authenticated'`.

### 5. How to Create User Accounts
Follow this workflow to register employees and auditors:
1. Go to **Authentication > Users** in the Supabase sidebar and click **Add User > Create User**.
2. Enter the user's email (e.g. `karyawan1@aksara.co.id` or `auditor@aksara.co.id`) and a secure password. Uncheck the "Send email confirmation" box if you want them to be active immediately.
3. Copy the newly created user's **User UID / ID**.
4. Go to the **Table Editor > users** table.
5. Click **Insert row** and fill in:
   - **id**: Paste the copied User UID/ID.
   - **role**: Set exactly to `karyawan` or `auditor`.
   - **name**: Display name (e.g., `Budi Santoso`).
   - **displayName**: Same as name.

### 6. How to Deploy to Vercel
Deploy your application to production easily using the Vercel CLI:
1. Install Vercel CLI globally if you haven't already:
   ```bash
   npm install -g vercel
   ```
2. Run the deployment command inside the root folder:
   ```bash
   vercel
   ```
3. Follow the interactive setup prompts to link to your Vercel account and set up the project.
4. Set up the Environment Variables (`VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`) in the Vercel Dashboard under **Settings > Environment Variables**.
5. For production rollout, run:
   ```bash
   vercel --prod
   ```
