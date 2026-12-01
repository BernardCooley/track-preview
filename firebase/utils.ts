"use client";
import { AppRouterInstance } from "next/dist/shared/lib/app-router-context.shared-runtime";
import {
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    EmailAuthProvider,
    signOut,
    sendPasswordResetEmail,
    sendEmailVerification,
    User,
    UserCredential,
    updateEmail,
    updatePassword,
    reauthenticateWithCredential,
} from "firebase/auth";
import { getFirebaseAuth } from "./firebaseInit";
import { deleteUserProfile } from "@/bff/bff";

export const LoginUser = async (
    email: string,
    password: string
): Promise<UserCredential | null> => {
    try {
        const auth = await getFirebaseAuth();
        const userCredential = await signInWithEmailAndPassword(auth, email, password);
        const idToken = await userCredential.user.getIdToken();
        await fetch("/api/auth/session", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ idToken }),
        });
        return userCredential;
    } catch (error) {
        console.error(error);
        throw error;
    }
};

export const LogOut = async (
    router: AppRouterInstance,
    redirect: string = "/loginRegister?login=true"
) => {
    try {
        await fetch("/api/auth/session", { method: "DELETE" });
        const auth = await getFirebaseAuth();
        await signOut(auth);
        router.push(redirect);
    } catch (error) {
        console.error(error);
        throw error;
    }
};

export const RegisterUser = async (
    email: string,
    password: string
): Promise<UserCredential | null> => {
    try {
        const auth = await getFirebaseAuth();
        const userCredential = await createUserWithEmailAndPassword(
            auth,
            email,
            password
        );
        const idToken = await userCredential.user.getIdToken();
        await fetch("/api/auth/session", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ idToken }),
        });
        return userCredential;
    } catch (error) {
        console.error(error);
        throw error;
    }
};

export const ResetPassword = async (email: string) => {
    try {
        const auth = await getFirebaseAuth();
        await sendPasswordResetEmail(auth, email);
    } catch (error) {
        console.error(error);
        throw error;
    }
};

export const DeleteUser = async () => {
    const auth = await getFirebaseAuth();
    const user = auth.currentUser;
    if (!user) throw new Error("No current user");

    await deleteUserProfile({ userId: user.uid });
    await fetch("/api/auth/session", { method: "DELETE" });
    await user.delete();
    await signOut(auth);
};

export const SendVerificationEmail = async (user: User) => {
    try {
        await sendEmailVerification(user);
    } catch (error) {
        throw error;
    }
};

export const GetCurrentUser = async (): Promise<User | null> => {
    try {
        const auth = await getFirebaseAuth();
        return auth.currentUser;
    } catch (error) {
        console.error(error);
        throw error;
    }
};

export const UpdateUserEmail = async (email: string, user: User) => {
    try {
        await updateEmail(user, email);
    } catch (error: any) {
        console.error(error);
        throw error;
    }
};

export const ReauthenticateUser = async (user: User, currentPassword: string) => {
    const credential = EmailAuthProvider.credential(user.email!, currentPassword);
    await reauthenticateWithCredential(user, credential);
};

export const UpdateUserPassword = async (currentPassword: string, newPassword: string, user: User) => {
    await ReauthenticateUser(user, currentPassword);
    await updatePassword(user, newPassword);
};