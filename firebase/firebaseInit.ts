import type { Auth } from "firebase/auth";

const firebaseConfig = {
    apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
    authDomain: process.env.FIREBASE_AUTH_DOMAIN,
    projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    appId: process.env.FIREBASE_APP_ID,
};

let authInstance: Auth | null = null;

export async function getFirebaseAuth(): Promise<Auth> {
    if (!authInstance) {
        const { initializeApp } = await import("firebase/app");
        const { getAuth } = await import("firebase/auth");
        const app = initializeApp(firebaseConfig);
        authInstance = getAuth(app);
    }
    return authInstance;
}
