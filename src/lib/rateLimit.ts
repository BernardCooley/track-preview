const attempts = new Map<string, number[]>();

export function checkRateLimit(
    key: string,
    maxAttempts: number,
    windowMs: number
): boolean {
    const now = Date.now();
    const timestamps = (attempts.get(key) ?? []).filter(
        (t) => now - t < windowMs
    );
    if (timestamps.length >= maxAttempts) return false;
    timestamps.push(now);
    attempts.set(key, timestamps);
    return true;
}
