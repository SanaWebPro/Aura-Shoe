# AURA into the Future — Running Shoes Store

Step into the Future. Comfort, Style and Performance in Every Step. Online running shoes store built with React 19, Vite, Tailwind CSS v4, Express, WhatsApp ordering, Local Storage, Admin Dashboard, and the AURA Shopping Assistant (English and Roman Urdu).

## Environment Variables

Copy `.env.example` to `.env` and configure:

- `GEMINI_API_KEY` — Required for the server-side AI chatbot (`/api/chat`).
- `VITE_WHATSAPP_NUMBER` — Admin WhatsApp number in international format without `+` or spaces (e.g. `923001234567`).
- `ADMIN_USERNAME` — Username for the Admin Dashboard (default: `admin`).
- `ADMIN_PASSWORD` — Admin password for `/admin/login`. When left unset in preview, the Admin Login screen offers a one-time setup form.
- `SESSION_SECRET` — Optional secret used to sign Admin session tokens.
- `VITE_CLERK_PUBLISHABLE_KEY` — Clerk Publishable Key (`pk_test_...` / `pk_live_...`) for customer sign-in (`@clerk/react`).
- `CLERK_SECRET_KEY` — Server-only Clerk Secret Key (`sk_test_...` / `sk_live_...`) used by Express (`@clerk/express`) to verify checkout and order requests. Never expose this in frontend code.

## Clerk Authentication Setup

This project uses **React 19 + Vite + Express** (rather than Next.js), so it integrates `@clerk/react` on the frontend and `@clerk/express` on the backend.

1. Create an application in the [Clerk Dashboard](https://dashboard.clerk.com/) and enable your preferred sign-in methods (Email/Password, Google, etc.).
2. Copy **Publishable Key** → `VITE_CLERK_PUBLISHABLE_KEY` and **Secret Key** → `CLERK_SECRET_KEY` into `.env` (or your host's Secrets settings).
3. In Clerk Dashboard → **Paths**, configure:
   - Sign-in URL: `/sign-in`
   - Sign-up URL: `/sign-up`
   - After sign-in / sign-up fallback URL: `/`
4. Add your app URL (e.g. `http://localhost:3000` and your deployed domain) to allowed origins/redirect URLs.
5. Browsing, search, wishlist, cart, chatbot, and public pages work without login; checkout (`/checkout`) and order history (`/account`) require sign-in.

## Installation & Local Development

```bash
npm install
npm run dev
```

The app runs on `http://localhost:3000`.

## Production Build

```bash
npm run build
npm run start
```

## GitHub & Cloud Deployment

1. Push this repository to GitHub:
   ```bash
   git init
   git add .
   git commit -m "Update branding to AURA into the Future"
   git branch -M main
   git remote add origin <your-repo-url>
   git push -u origin main
   ```
2. On your hosting platform (Cloud Run, Vercel, Railway, Render, etc.):
   - Set **Build Command**: `npm run build`
   - Set **Start Command**: `npm run start`
   - Add the environment variables from `.env.example` in the host's Environment / Secrets settings.
   - Do **not** commit your `.env` file or real secrets to GitHub.
