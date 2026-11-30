"use client";

import { Flex } from "@chakra-ui/react";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { getFirebaseAuth } from "../../firebase/firebaseInit";

export default function HomeClient({
    children,
}: {
    children: React.ReactNode;
}) {
    const router = useRouter();

    useEffect(() => {
        let unsubscribe: (() => void) | undefined;
        getFirebaseAuth().then((auth) => {
            unsubscribe = onAuthStateChanged(auth, (user) => {
                if (user && user.uid) {
                    router.push("/explore");
                }
            });
        });
        return () => unsubscribe?.();
    }, [router]);

    return (
        <Flex
            as="main"
            minH="100dvh"
            direction="column"
            alignItems="center"
            px={[6, 8]}
        >
            {children}
        </Flex>
    );
}
