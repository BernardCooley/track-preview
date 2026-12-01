"use client";

import { useEffect, useRef } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { getFirebaseAuth } from "../../firebase/firebaseInit";
import { useRouter } from "next/navigation";
import { useAuthContext } from "../../Contexts/AuthContext";
import { User as UserProfile } from "@prisma/client";
import { User } from "../../types";

interface Props {
    children: React.ReactNode;
    initialUser: User;
    initialUserProfile: UserProfile;
}

export default function ServerAuthProvider({ children, initialUser, initialUserProfile }: Props) {
    const router = useRouter();
    const { updateUser, updateUserProfile } = useAuthContext();
    const hydrated = useRef(false);

    if (!hydrated.current) {
        hydrated.current = true;
        updateUser(initialUser);
        updateUserProfile(initialUserProfile);
    }

    useEffect(() => {
        let unsubscribe: (() => void) | undefined;
        getFirebaseAuth().then((auth) => {
            unsubscribe = onAuthStateChanged(auth, (user) => {
                if (!user) {
                    router.replace("/");
                }
            });
        });
        return () => unsubscribe?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [router]);

    return <>{children}</>;
}
