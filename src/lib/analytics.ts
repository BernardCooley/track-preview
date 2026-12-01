let trackFn: typeof import("@amplitude/unified").track | null = null;

export function track(
    eventName: string,
    eventProperties?: Record<string, any>
) {
    if (trackFn) {
        trackFn(eventName, eventProperties);
        return;
    }
    import("@amplitude/unified").then((mod) => {
        trackFn = mod.track;
        trackFn(eventName, eventProperties);
    });
}
