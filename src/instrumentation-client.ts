import * as Sentry from "@sentry/nextjs";

Sentry.init({
    dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
    release: process.env.NEXT_PUBLIC_VERCEL_GIT_COMMIT_SHA,
    tracesSampleRate: process.env.NODE_ENV === "development" ? 1.0 : 0.05,
    integrations: [],
    replaysSessionSampleRate: 0.1,
    replaysOnErrorSampleRate: 1.0,
    ignoreErrors: [
        "Failed to fetch",
        "NetworkError",
        "Load failed",
        /Amplitude Logger/,
    ],
    denyUrls: [
        /amplitude\.com/,
    ],
});

if (typeof window !== "undefined") {
    const loadReplay = () => {
        import("@sentry/nextjs").then(({ replayIntegration }) => {
            Sentry.addIntegration(replayIntegration());
        });
    };

    if (typeof requestIdleCallback !== "undefined") {
        requestIdleCallback(loadReplay);
    } else {
        setTimeout(loadReplay, 3000);
    }
}

export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
