"use client";

import { ChakraProvider, Theme, Toaster, Toast } from "@chakra-ui/react";
import { TrackContextProvider } from "../../context/TrackContext";
import { ThemeContextProvider, useThemeContext } from "../../context/ThemeContext";
import AllContexts from "../../Contexts/AllContexts";
import { system } from "../../ChakraTheme";
import { toaster } from "@/components/toaster";
import { EmotionCacheProvider } from "./emotion";

function AppShell({ children }: { children: React.ReactNode }) {
    const { appearance } = useThemeContext();

    return (
        <Theme appearance={appearance} style={{ minHeight: "100dvh", background: "var(--chakra-colors-brand-bg)" }}>
            <AllContexts>
                <TrackContextProvider>
                    {children}
                    <Toaster toaster={toaster}>
                        {(toast) => (
                            <Toast.Root
                                bg="brand.surfaceRaised"
                                border="1px solid"
                                borderColor="brand.border"
                                rounded="card"
                                shadow="lg"
                            >
                                <Toast.Indicator />
                                <Toast.Title color="brand.textPrimary">
                                    {toast.title}
                                </Toast.Title>
                                <Toast.Description color="brand.textSecondary">
                                    {toast.description}
                                </Toast.Description>
                                <Toast.CloseTrigger />
                            </Toast.Root>
                        )}
                    </Toaster>
                </TrackContextProvider>
            </AllContexts>
        </Theme>
    );
}

export function Providers({ children }: { children: React.ReactNode }) {
    return (
        <EmotionCacheProvider>
            <ChakraProvider value={system}>
                <ThemeContextProvider>
                    <AppShell>{children}</AppShell>
                </ThemeContextProvider>
            </ChakraProvider>
        </EmotionCacheProvider>
    );
}
