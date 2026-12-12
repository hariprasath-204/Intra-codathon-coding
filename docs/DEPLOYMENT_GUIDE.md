# Vercel Deployment Guide for ONE DAY INTRACODATHON 2k26

## Prerequisites
- Node.js 18+ or 20+
- Vercel CLI (`npm i -g vercel`) or Vercel GitHub Integration

## 1. Local Production Build Test
Verify that the project builds with zero type errors:
```bash
npm run build
```

## 2. Deploying via Vercel CLI
From the root directory (`d:\Hari\second`):
```bash
npx vercel
```
For production:
```bash
npx vercel --prod
```

## 3. Configuring Environment Variables in Vercel
In your Vercel Project Dashboard > **Settings > Environment Variables**, add:
- `NEXT_PUBLIC_FIREBASE_API_KEY`
- `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`
- `NEXT_PUBLIC_FIREBASE_PROJECT_ID`
- `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`
- `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`
- `NEXT_PUBLIC_FIREBASE_APP_ID`
- `NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID`
- `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME`
- `NEXT_PUBLIC_CLOUDINARY_API_KEY`
- `NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET`
- `ONLINECOMPILER_API_KEY`
- `ONLINECOMPILER_API_URL`
- `ADMIN_SECRET_KEY`

## 4. Edge & Concurrency Recommendations
- Next.js Node.js runtime is configured for execution queue durability.
- Enable automatic branch previews for staging testing before event day.
