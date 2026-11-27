# Adventurer's HandBook

Your personal skill-building companion for **Calligraphy**, **Qur'anic Arabic**, **Workout Programs**, **Culinary Arts**, and a **Pinterest-meets-Notion Inspiration & Notes Board** — with 5 themes, PWA support, Demo Mode out of the box, and Capacitor mobile readiness.

---

## 1. Running Locally

1. **Install dependencies:**
   ```bash
   npm install
   ```
2. **Start the development server:**
   ```bash
   npm run dev
   ```
3. Open [http://localhost:3000](http://localhost:3000) in your browser.

> **Demo / Mock Mode:** If `.env.local` is not configured (or uses placeholder values), the app automatically runs in **Demo Mode** using `localStorage` persistence so you can explore skills, track progress, switch themes, and create/edit/bookmark Pins, Notes, and Hybrid posts immediately.

---

## 2. Setting Up Free Supabase + `schema.sql` + `.env.local`

1. Create a free project at [supabase.com](https://supabase.com).
2. Open **SQL Editor** in your Supabase Dashboard, paste the contents of [`supabase/schema.sql`](supabase/schema.sql), and click **Run**.
   - This creates `profiles`, `skill_progress`, `posts`, `post_bookmarks`, `post_likes`, `keep_alive`, the `handle_new_user()` auth trigger, strict Row Level Security (RLS) policies, and the public `post-images` Storage bucket.
3. Copy `.env.example` to `.env.local`:
   ```bash
   cp .env.example .env.local
   ```
4. Fill in your Supabase credentials from **Project Settings → API**:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
   # Optional: used by /api/health if you want service-role access
   # SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
   CRON_SECRET=pick_a_long_random_secret
   NEXT_PUBLIC_APP_URL=https://your-deployed-domain.vercel.app
   ```
5. Restart `npm run dev` to connect to your live Supabase instance.

---

## 3. Setting Up `cron-job.org` & GitHub Actions for `/api/health`

Free-tier Supabase projects pause after 7 days of inactivity. `/api/health` updates the `keep_alive` table to keep your database awake.

### Option A: GitHub Actions (Included)
1. In your GitHub repository, open **Settings → Secrets and variables → Actions**.
2. Add repository secrets:
   - `APP_URL`: Your deployed app URL (e.g. `https://adventurers-handbook.vercel.app`)
   - `CRON_SECRET`: Same value as `CRON_SECRET` in your hosting environment variables
3. [`.github/workflows/keep-alive.yml`](.github/workflows/keep-alive.yml) runs automatically twice a week (`0 10 * * 1,4`) and can also be triggered manually via **Actions → Run workflow**.

### Option B: cron-job.org
1. Create a free account at [cron-job.org](https://cron-job.org).
2. Create a cron job pointing to:
   ```text
   https://your-deployed-domain.vercel.app/api/health?secret=YOUR_CRON_SECRET
   ```
   *(Or pass header `Authorization: Bearer YOUR_CRON_SECRET`.)*
3. Schedule it every 3 days (e.g. Monday & Thursday). Expect HTTP `200` with `{"status":"ok","timestamp":"..."}`.

---

## 4. Installing as PWA & Building Android APK / iOS App with Capacitor

### Progressive Web App (PWA)
- **Android / Desktop (Chrome, Edge):** Visit the deployed HTTPS site and click **Install App** in the prompt banner or browser address bar.
- **iOS Safari:** Tap **Share** (`□↑`) → **Add to Home Screen**.
- Offline fallback is handled by [`public/sw.js`](public/sw.js) and [`public/offline.html`](public/offline.html), while `/api/*` and Supabase traffic remain network-only.

### Native Mobile Wrapper (Capacitor)
[`capacitor.config.ts`](capacitor.config.ts) points the native shell to `NEXT_PUBLIC_APP_URL`.

1. Install Capacitor packages when ready to package native binaries:
   ```bash
   npm install @capacitor/core @capacitor/cli @capacitor/android @capacitor/ios
   ```
2. Set `NEXT_PUBLIC_APP_URL` to your deployed HTTPS URL, then sync:
   ```bash
   npx cap add android
   npx cap add ios
   npx cap sync
   ```
3. Open native IDEs to build signed APKs / App Store builds:
   ```bash
   npx cap open android   # Android Studio -> Build APK / AAB
   npx cap open ios       # Xcode (macOS) -> Archive & Distribute
   ```

---

## 5. Adding New Skills, Recipes, Workouts, or Themes

- **New Skills:** Add an entry to `skills` in [`src/config/skills.ts`](src/config/skills.ts) with a unique `slug`, `title`, `description`, `icon`, `color`, `gradient`, and `modules`. Create any dedicated module view under `src/app/skills/[slug]/`.
- **New Recipes or Workouts:** Extend the culinary or workout curriculum/content files under `src/config/` or `src/app/skills/` (or publish them directly on the `/board` as **Hybrid** blueprints with checklists!).
- **New Themes:** Add a new `ThemeId` to [`src/types/index.ts`](src/types/index.ts), define its CSS variable palette in [`src/config/themes.ts`](src/config/themes.ts), and mirror the palette entry inside `themeInitScript` in [`src/app/layout.tsx`](src/app/layout.tsx) for zero-flash startup.
