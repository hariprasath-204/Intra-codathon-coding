# Firebase Setup Guide for ONE DAY INTRACODATHON 2k26

## 1. Overview
ONE DAY INTRACODATHON 2k26 integrates **Firebase Authentication**, **Cloud Firestore**, and **Firebase Storage** to manage team credentials, live autosave snapshots, exam timers, and biometric verification logs.

## 2. Setting Up Firebase Project
1. Visit the [Firebase Console](https://console.firebase.google.com/).
2. Create a new project named `codathan-2k27` (or use existing `teamchallenge-c1166`).
3. Enable **Cloud Firestore** in production mode in your preferred region (`asia-south1` or `us-central1`).
4. Enable **Authentication** with Email/Password and Anonymous access for team sessions.
5. In Project Settings > General, register a Web App and copy the configuration credentials into `.env.local`:
   ```bash
   NEXT_PUBLIC_FIREBASE_API_KEY=AIzaSy...
   NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=teamchallenge-c1166.firebaseapp.com
   NEXT_PUBLIC_FIREBASE_PROJECT_ID=teamchallenge-c1166
   NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=teamchallenge-c1166.firebasestorage.app
   NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=563524123986
   NEXT_PUBLIC_FIREBASE_APP_ID=1:563524123986:web:...
   NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID=G-Q3CH6TR5GE
   ```

## 3. High Availability Fallback Layer
The CODATHAN application includes an active memory-synced database layer (`lib/db-store.ts`) that guarantees 100% platform availability even during Firebase cold-starts, network partitions, or index rebuilds.
