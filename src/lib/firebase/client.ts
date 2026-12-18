"use client";

import { getApp, getApps, initializeApp, type FirebaseApp } from "firebase/app";
import {
  getAuth,
  GoogleAuthProvider,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
} from "firebase/auth";

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY?.trim() || "",
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN?.trim() || "",
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID?.trim() || "",
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID?.trim() || "",
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET?.trim() || undefined,
  messagingSenderId:
    process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID?.trim() || undefined,
};

export function isFirebaseWebConfigured(): boolean {
  return Boolean(
    firebaseConfig.apiKey &&
      firebaseConfig.authDomain &&
      firebaseConfig.projectId &&
      firebaseConfig.appId
  );
}

export function getFirebaseWebProjectId(): string | null {
  return firebaseConfig.projectId || null;
}

function getClientApp(): FirebaseApp {
  if (!isFirebaseWebConfigured()) {
    throw new Error(
      "Firebase Web SDK environment variables (NEXT_PUBLIC_FIREBASE_*) are not configured."
    );
  }
  if (getApps().length > 0) {
    return getApp();
  }
  return initializeApp(firebaseConfig);
}

export async function signInWithFirebaseGoogle(): Promise<{
  idToken: string;
  email: string | null;
}> {
  const auth = getAuth(getClientApp());
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: "select_account" });
  const cred = await signInWithPopup(auth, provider);
  const idToken = await cred.user.getIdToken();
  return { idToken, email: cred.user.email };
}

export async function signInWithFirebaseEmail(
  email: string,
  password: string
): Promise<{ idToken: string; email: string | null }> {
  const auth = getAuth(getClientApp());
  const cred = await signInWithEmailAndPassword(auth, email, password);
  const idToken = await cred.user.getIdToken();
  return { idToken, email: cred.user.email };
}

export async function signOutFirebaseWeb(): Promise<void> {
  if (!isFirebaseWebConfigured() || getApps().length === 0) return;
  try {
    const auth = getAuth(getApp());
    await signOut(auth);
  } catch {
    // Ignore client sign-out error when Firebase wasn't active
  }
}
