import bundledChromium from "@sparticuz/chromium";
import { chromium as playwrightChromium } from "@playwright/test";

const baseUrl = process.env.BASE_URL ?? "http://localhost:3000";
const browser = await playwrightChromium.launch({
  headless: true,
  executablePath: await bundledChromium.executablePath(),
  args: bundledChromium.args,
});
const errors = [];

try {
  const desktop = await browser.newPage({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1 });
  desktop.on("pageerror", (error) => errors.push(`desktop pageerror: ${error.message.slice(0, 700)} ... ${error.message.slice(-1800)}`));
  desktop.on("console", async (message) => {
    if (message.type() === "error") {
      const args = await Promise.all(message.args().map((argument) => argument.jsonValue().catch(() => null)));
      errors.push(`desktop console: ${JSON.stringify(args).slice(0, 5000)}`);
    }
  });
  await desktop.goto(baseUrl, { waitUntil: "domcontentloaded" });
  await desktop.evaluate(() => document.fonts.ready);
  await desktop.waitForTimeout(1200);
  await desktop.screenshot({ path: "/tmp/gathering-desktop-hero.png" });

  const heroBefore = await desktop.locator(".reference-hero-photo").evaluate((element) => getComputedStyle(element).transform);
  const heroGeometry = await desktop.locator(".hero-caption").evaluateAll((elements) => elements.map((element) => {
    const style = getComputedStyle(element);
    const rect = element.getBoundingClientRect();
    return { width: rect.width, height: rect.height, left: rect.left, top: rect.top, position: style.position, borderRadius: style.borderRadius, transform: style.transform };
  }));
  await desktop.evaluate(() => window.scrollTo(0, 340));
  await desktop.waitForTimeout(250);
  const heroAfter = await desktop.locator(".reference-hero-photo").evaluate((element) => getComputedStyle(element).transform);

  const holdTop = await desktop.locator(".experience-hold").evaluate((element) => element.getBoundingClientRect().top + window.scrollY);
  await desktop.evaluate((top) => window.scrollTo(0, top + 140), holdTop);
  await desktop.waitForTimeout(350);
  const trackStart = await desktop.locator(".experience-track").evaluate((element) => ({ transform: getComputedStyle(element).transform, left: element.getBoundingClientRect().left }));
  await desktop.evaluate(() => window.scrollBy(0, 420));
  await desktop.waitForTimeout(350);
  const trackMoved = await desktop.locator(".experience-track").evaluate((element) => ({ transform: getComputedStyle(element).transform, left: element.getBoundingClientRect().left }));
  await desktop.screenshot({ path: "/tmp/gathering-desktop-work.png" });

  const desktopLayout = await desktop.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    page: document.documentElement.scrollWidth,
    processCards: document.querySelectorAll(".process-card").length,
    projectCards: document.querySelectorAll(".experience-card").length,
    imagesLoaded: [...document.images].filter((image) => image.complete && image.naturalWidth > 0).length,
    imagesTotal: document.images.length,
    scrollY: window.scrollY,
  }));

  const mobile = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  mobile.on("pageerror", (error) => errors.push(`mobile pageerror: ${error.message.slice(0, 700)} ... ${error.message.slice(-1800)}`));
  mobile.on("console", async (message) => {
    if (message.type() === "error") {
      const args = await Promise.all(message.args().map((argument) => argument.jsonValue().catch(() => null)));
      errors.push(`mobile console: ${JSON.stringify(args).slice(0, 5000)}`);
    }
  });
  await mobile.goto(baseUrl, { waitUntil: "domcontentloaded" });
  await mobile.evaluate(() => document.fonts.ready);
  await mobile.waitForTimeout(800);
  await mobile.screenshot({ path: "/tmp/gathering-mobile-hero.png" });
  const mobileLayout = await mobile.evaluate(() => ({ viewport: document.documentElement.clientWidth, page: document.documentElement.scrollWidth }));
  await mobile.locator(".route-menu-toggle").click();
  const menuOpen = await mobile.locator("#public-menu").evaluate((element) => getComputedStyle(element).visibility === "visible" && getComputedStyle(element).opacity !== "0");

  const routeChecks = [];
  for (const route of ["/what-we-do", "/what-we-do/event-strategy", "/experiences", "/experiences/generation-mental-health-conference", "/platforms", "/our-story", "/our-team", "/insights", "/contact", "/partnerships", "/work-with-us"]) {
    await desktop.goto(`${baseUrl}${route}`, { waitUntil: "domcontentloaded" });
    await desktop.evaluate(() => document.fonts.ready);
      await desktop.waitForTimeout(1200);
    const report = await desktop.evaluate(() => ({
      viewport: document.documentElement.clientWidth,
      page: document.documentElement.scrollWidth,
      title: document.querySelector("main h1")?.textContent?.trim().slice(0, 90) ?? null,
      hero: Boolean(document.querySelector(".reference-subpage-hero")),
      photoSlots: document.querySelectorAll(".subpage-photo").length,
      videoSlot: Boolean(document.querySelector(".subpage-video")),
    }));
    routeChecks.push({ route, ...report });
    const file = route.replace(/^\//, "").replaceAll("/", "-") || "home";
    await desktop.screenshot({ path: `/tmp/gathering-${file || "home"}-hero.png` });
    await desktop.evaluate(() => window.scrollTo(0, Math.min(780, document.documentElement.scrollHeight - window.innerHeight)));
    await desktop.waitForTimeout(300);
    await desktop.screenshot({ path: `/tmp/gathering-${file || "home"}-content.png` });
  }

  await mobile.setViewportSize({ width: 390, height: 844 });
  for (const route of ["/what-we-do", "/experiences", "/platforms", "/our-story", "/our-team", "/contact"]) {
    await mobile.goto(`${baseUrl}${route}`, { waitUntil: "domcontentloaded" });
    await mobile.waitForTimeout(1000);
    const report = await mobile.evaluate(() => ({ viewport: document.documentElement.clientWidth, page: document.documentElement.scrollWidth, title: document.querySelector("main h1")?.textContent?.trim().slice(0, 70) ?? null }));
    routeChecks.push({ route: `mobile:${route}`, ...report });
  }

  console.log(JSON.stringify({
    desktopLayout,
    mobileLayout,
    heroParallaxChanged: heroBefore !== heroAfter,
    heroBefore,
    heroAfter,
    heroGeometry,
    portfolioTrackMoved: trackStart.left !== trackMoved.left,
    trackStart,
    trackMoved,
    mobileMenuOpens: menuOpen,
    routeChecks,
    errors,
    screenshots: ["/tmp/gathering-desktop-hero.png", "/tmp/gathering-desktop-work.png", "/tmp/gathering-mobile-hero.png"],
  }, null, 2));
} finally {
  await browser.close();
}
