"use client";

import { useEffect, useState } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { getFirebaseAuth } from "../../firebase/firebaseInit";
import { useRouter } from "next/navigation";
import { useAuthContext } from "../../Contexts/AuthContext";
import { getUserProfile } from "@/bff/bff";
import AuthGuardSkeleton from "./skeletons/AuthGuardSkeleton";

const AuthGuard = ({ children }: { children: React.ReactNode }) => {
    const router = useRouter();
    const { updateUser, updateUserProfile, setProfileError } = useAuthContext();
    const [ready, setReady] = useState(false);

    useEffect(() => {
        let unsubscribe: (() => void) | undefined;
        getFirebaseAuth().then((auth) => {
            unsubscribe = onAuthStateChanged(auth, async (user) => {
                if (user && user.uid && user.emailVerified) {
                    updateUser({ email: user.email || "", uid: user.uid });
                    try {
                        const profile = await getUserProfile({ userId: user.uid });
                        updateUserProfile(profile);
                    } catch {
                        setProfileError(true);
                    }
                    setReady(true);
                } else if (user && user.uid && !user.emailVerified) {
                    router.replace("/loginRegister?login=true&verifyEmail=true");
                } else {
                    router.replace("/");
                }
            });
        });
        return () => unsubscribe?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [router]);

    if (!ready) {
        return <AuthGuardSkeleton />;
    }

    return <>{children}</>;
};

export default AuthGuard;
