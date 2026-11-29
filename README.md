# Music Academy Website

A full-stack Music Academy platform built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, and **Supabase**.

## Tech Stack

- **Framework:** Next.js (App Router, `src/` directory, Turbopack)
- **Language:** TypeScript (`strict: true`, `@/*` path alias)
- **Styling:** Tailwind CSS
- **Backend & Auth:** Supabase (`client`, `server`, `public`, and server-only `admin`)
- **UI, Forms & Animations:** Framer Motion, React Hook Form, Zod, Lucide React, Sonner
- **Security & Notifications:** Cloudflare Turnstile, Upstash Redis (`@upstash/ratelimit`), Resend

## Getting Started

1. Copy the environment template:

   ```bash
   cp .env.example .env.local
   ```

2. Install dependencies:

   ```bash
   npm install
   ```

3. Fill in all required values in `.env.local` (see External Service Setup below).

4. Run the local development server:

   ```bash
   npm run dev
   ```

   Open [http://localhost:3000](http://localhost:3000) in your browser.

## External Service Setup (Contact Form & Lead Pipeline)

### 1. Cloudflare Turnstile (Invisible Mode)

1. Sign in to the [Cloudflare Dashboard](https://dash.cloudflare.com/) and open **Turnstile**.
2. Click **Add widget**, enter your domain (include `localhost` for local testing), and select **Invisible** widget mode.
3. Copy the **Site Key** into `NEXT_PUBLIC_TURNSTILE_SITE_KEY` and the **Secret Key** into `TURNSTILE_SECRET_KEY` in `.env.local` (never prefix the secret key with `NEXT_PUBLIC_`).

### 2. Upstash Redis (Rate Limiting: 3 Requests / IP / Hour)

1. Sign in to the [Upstash Console](https://console.upstash.com/) and create a Redis database.
2. Copy the **REST URL** into `UPSTASH_REDIS_REST_URL` and the **REST Token** into `UPSTASH_REDIS_REST_TOKEN` in `.env.local`.

### 3. Resend (Owner Enquiry Email Alerts)

1. Sign in to [Resend](https://resend.com/) and verify your sending domain under **Domains** (or use Resend's sandbox sender during initial testing).
2. Create an API key under **API Keys** and set `RESEND_API_KEY` in `.env.local`.
3. Set `RESEND_FROM_EMAIL` (your verified sender) and `OWNER_EMAIL` (the academy owner's inbox) in `.env.local`.

## Available Scripts

- `npm run dev` — Start the Next.js development server
- `npm run build` — Run TypeScript checks and build for production
- `npm run start` — Start the production server
- `npm run lint` — Run ESLint across the project

## Project Architecture

- `src/app/` — App Router pages, route groups `(public)`, `(auth)`, `(admin)`, legal routes, and API Route Handlers (`leads`, `track`, `revalidate`)
- `src/components/` — Reusable UI primitives (`ui/`), layout shells (`layout/`), and domain-specific components (`auth/`, `sections/`, `forms/`, `admin/`)
- `src/lib/` — Supabase clients/queries, auth helpers/actions/permissions, server-only external services (`turnstile`, `rate-limit`, `email`), validation schemas, site config, and utilities
- `src/hooks/`, `src/types/`, `src/constants/` — Client hooks, TypeScript domain types, and shared constants
- `public/` — Static media (`images/hero`, `images/about`, `images/classes`, `images/studio`), `icons/`, and `fonts/`
- `supabase/types/` — Generated Supabase database types (`database.types.ts`)
Samsons - Production Deployment
