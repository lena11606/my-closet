This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## Authentication setup

1. In Supabase, open **Authentication → Providers**.
   - Enable **Email**.
   - Enable **Google** and enter its OAuth client ID and secret.
2. Open **Authentication → URL Configuration**.
   - Add `http://localhost:3000/auth/callback` to the redirect allow list.
   - Add the deployed callback URL, such as `https://your-domain.com/auth/callback`, for production.
   - Set the site URL to `http://localhost:3000` locally.
3. Run `supabase-auth.sql` in the Supabase SQL Editor to configure wardrobe storage, linked garment cutouts, and row-level security.
4. Configure either `REMOVEBG_API_KEY` (or `BACKGROUND_REMOVAL_API_KEY`) or `HUGGINGFACE_API_KEY` in the app environment to enable AI background removal.
5. Start the app with `npm run dev` and visit `http://localhost:3000/login`.

Email sign-up may require confirmation based on the Supabase email settings. Google sign-in requires provider configuration in both Supabase and Google Cloud.
