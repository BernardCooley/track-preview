import { cookies } from "next/headers";
import { adminAuth } from "../../firebase/firebaseAdmin";

const SESSION_COOKIE_NAME = "__session";
const SESSION_MAX_AGE = 60 * 60 * 24 * 14; // 14 days

export async function createSession(idToken: string): Promise<void> {
    const expiresIn = SESSION_MAX_AGE * 1000;
    const sessionCookie = await adminAuth.createSessionCookie(idToken, { expiresIn });
    const cookieStore = await cookies();
    cookieStore.set(SESSION_COOKIE_NAME, sessionCookie, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: SESSION_MAX_AGE,
    });
}

export async function getServerAuth(): Promise<{ uid: string } | null> {
    try {
        const cookieStore = await cookies();
        const cookie = cookieStore.get(SESSION_COOKIE_NAME);
        if (!cookie?.value) return null;
        const decoded = await adminAuth.verifySessionCookie(cookie.value, true);
        return { uid: decoded.uid };
    } catch (error) {
        console.error("[getServerAuth] verification failed:", error);
        return null;
    }
}

export async function destroySession(): Promise<void> {
    const cookieStore = await cookies();
    cookieStore.delete(SESSION_COOKIE_NAME);
}
