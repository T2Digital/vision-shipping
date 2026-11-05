import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup, UserCredential } from 'firebase/auth';

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY || '',
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || '',
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || '',
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET || '',
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || '',
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID || '',
};

export function isFirebaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_FIREBASE_API_KEY &&
    process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN &&
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID
  );
}

// Initialize Firebase App singleton safely
export function getFirebaseApp() {
  if (!getApps().length) {
    return initializeApp(firebaseConfig);
  }
  return getApp();
}

/**
 * Triggers official Google Sign-In Popup via Firebase
 */
export async function signInWithGoogleFirebase(): Promise<{
  success: boolean;
  email: string;
  name: string;
  avatar: string | null;
  providerId: string;
  idToken?: string;
  error?: string;
}> {
  if (!isFirebaseConfigured()) {
    return {
      success: false,
      error: 'FIREBASE_NOT_CONFIGURED',
      email: '',
      name: '',
      avatar: null,
      providerId: '',
    };
  }

  try {
    const app = getFirebaseApp();
    const auth = getAuth(app);
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });

    const result: UserCredential = await signInWithPopup(auth, provider);
    const user = result.user;
    const idToken = await user.getIdToken();

    return {
      success: true,
      email: user.email || '',
      name: user.displayName || 'مستخدم Google',
      avatar: user.photoURL || null,
      providerId: user.uid,
      idToken,
    };
  } catch (error: any) {
    console.error('Firebase Google Sign-In Error:', error);
    return {
      success: false,
      error: error.message || 'فشل تسجيل الدخول عبر Google',
      email: '',
      name: '',
      avatar: null,
      providerId: '',
    };
  }
}
