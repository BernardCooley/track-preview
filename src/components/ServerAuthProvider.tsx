"use client";

import { useEffect, useRef, useState } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { getFirebaseAuth } from "../../firebase/firebaseInit";
import { useRouter } from "next/navigation";
import { AuthContext } from "../../Contexts/AuthContext";
import { User as UserProfile } from "@prisma/client";
import { User } from "../../types";
import * as Sentry from "@sentry/nextjs";

interface Props {
    children: React.ReactNode;
    initialUser: User;
    initialUserProfile: UserProfile;
}

export default function ServerAuthProvider({ children, initialUser, initialUserProfile }: Props) {
    const router = useRouter();
    const [user, setUser] = useState<User | null>(null);
    const [userProfile, setUserProfile] = useState<UserProfile | null>(initialUserProfile);
    const [profileError, setProfileError] = useState(false);
    const sentrySet = useRef(false);

    if (!sentrySet.current) {
        sentrySet.current = true;
        Sentry.setUser({ id: initialUser.uid, email: initialUser.email });
    }

    const updateUser = (u: User | null) => {
        if (u) {
            Sentry.setUser({ id: u.uid, email: u.email });
        } else {
            Sentry.setUser(null);
        }
        setUser(u);
    };

    const updateUserProfile = (p: UserProfile | null) => {
        setUserProfile(p);
    };

    useEffect(() => {
        let unsubscribe: (() => void) | undefined;
        getFirebaseAuth().then((auth) => {
            unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
                if (firebaseUser) {
                    setUser({ uid: firebaseUser.uid, email: firebaseUser.email ?? "" });
                } else {
                    router.replace("/");
                }
            });
        });
        return () => unsubscribe?.();
    }, [router]);

    return (
        <AuthContext.Provider
            value={{
                user,
                updateUser,
                userProfile,
                updateUserProfile,
                profileError,
                setProfileError,
            }}
        >
            {children}
        </AuthContext.Provider>
    );
}
