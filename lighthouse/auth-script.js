/**
 * Puppeteer script that signs in via Firebase before Lighthouse audits.
 * Requires LIGHTHOUSE_TEST_EMAIL and LIGHTHOUSE_TEST_PASSWORD in .env.
 * Runs before each URL but skips login if already authenticated.
 */
require("dotenv").config();

let loggedIn = false;

module.exports = async (browser, { url }) => {
    if (loggedIn) return;

    const page = await browser.newPage();

    await page.goto("http://localhost:3000/loginRegister?login=true", {
        waitUntil: "networkidle0",
    });

    const emailInput = await page.$('input[aria-label="Email"]');
    if (!emailInput) {
        await page.close();
        loggedIn = true;
        return;
    }

    await page.type('input[aria-label="Email"]', process.env.LIGHTHOUSE_TEST_EMAIL);
    await page.type('input[aria-label="Password"]', process.env.LIGHTHOUSE_TEST_PASSWORD);
    await page.click('button[type="submit"]');

    await page.waitForFunction(
        () => window.location.pathname === "/explore",
        { timeout: 30000 }
    );

    loggedIn = true;
    await page.close();
};
