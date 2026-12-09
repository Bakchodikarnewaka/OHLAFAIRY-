import { getApp, getApps, initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

// Public web config (safe to expose: data is protected by Firestore/Storage rules). Env vars override.
const cfg = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY || 'AIzaSyAJ1AcTmjkd5_WXiS8PZ6gMTM_i9Tj-Obw',
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || 'oh-la-fairy.firebaseapp.com',
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || 'oh-la-fairy',
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET || 'oh-la-fairy.firebasestorage.app',
  messagingSenderId: '590068453670',
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID || '1:590068453670:web:63b59340bb3a13c322f1e7',
};
export const app = getApps().length ? getApp() : initializeApp(cfg);
export const db = getFirestore(app);
export const getAuthClient = () => getAuth(app);
export const getStorageClient = () => getStorage(app);
