module.exports = {
    ci: {
        collect: {
            startServerCommand: "npm run start",
            startServerReadyPattern: "Ready in",
            startServerReadyTimeout: 30000,
            puppeteerScript: "./lighthouse/auth-script.js",
            url: [
                "http://localhost:3000/",
                "http://localhost:3000/how-it-works",
                "http://localhost:3000/pricing",
                "http://localhost:3000/explore?reviewStep=1",
                "http://localhost:3000/explore?reviewStep=4",
                "http://localhost:3000/new-tracks",
                "http://localhost:3000/settings",
                "http://localhost:3000/account",
                "http://localhost:3000/history",
            ],
            numberOfRuns: 1,
            settings: {
                preset: "desktop",
                onlyCategories: ["performance"],
                skipAudits: ["uses-http2"],
            },
        },
        assert: {
            assertions: {
                "first-contentful-paint": [
                    "warn",
                    { maxNumericValue: 3000 },
                ],
                "largest-contentful-paint": [
                    "warn",
                    { maxNumericValue: 4000 },
                ],
                "total-blocking-time": [
                    "warn",
                    { maxNumericValue: 600 },
                ],
                "cumulative-layout-shift": [
                    "warn",
                    { maxNumericValue: 0.25 },
                ],
                "speed-index": [
                    "warn",
                    { maxNumericValue: 4500 },
                ],
                "categories:performance": [
                    "warn",
                    { minScore: 0.7 },
                ],
            },
        },
        upload: {
            target: "temporary-public-storage",
        },
    },
};
