"use client";

import { useEffect, useState } from "react";
import type { ComponentType } from "react";

export default function AmplitudeLoader() {
    const [Component, setComponent] = useState<ComponentType | null>(null);

    useEffect(() => {
        let loaded = false;
        const load = () => {
            if (loaded) return;
            loaded = true;
            import("./amplitude").then((mod) => {
                setComponent(() => mod.default);
            });
        };

        const events = ["click", "scroll", "touchstart", "keydown"] as const;
        const handler = () => {
            events.forEach((e) => window.removeEventListener(e, handler));
            load();
        };
        events.forEach((e) =>
            window.addEventListener(e, handler, { once: true, passive: true })
        );

        const timeout = setTimeout(() => {
            events.forEach((e) => window.removeEventListener(e, handler));
            load();
        }, 10000);

        return () => {
            clearTimeout(timeout);
            events.forEach((e) => window.removeEventListener(e, handler));
        };
    }, []);

    return Component ? <Component /> : null;
}
