import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { MANUAL_PROJECTS } from "../js/data/manual-projects.js";
import { SITE } from "../js/data/site.js";

// The V1.0 release gate. These checks describe work that is still pending, so they are
// skipped in normal runs. Run them with RELEASE_CHECK=1 npm test. They pass only when the
// owner-supplied information and decisions listed in docs/V1-RELEASE-CHECKLIST.md are done.
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (relative) => readFileSync(path.join(ROOT, relative), "utf8");
const gate = process.env.RELEASE_CHECK ? false : "set RELEASE_CHECK=1 to run the release gate";

const html = read("index.html");
const metaContent = (selector) => html.match(new RegExp(`<meta[^>]*${selector}[^>]*content="([^"]*)"`))?.[1];
const jsonLd = JSON.parse(html.match(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/)[1]);
const isHttps = (value) => /^https:\/\/[^\s/]+\.[^\s]+$/.test(value || "");

describe("release gate: domain-dependent metadata", { skip: gate }, () => {
  const canonical = html.match(/<link[^>]*rel="canonical"[^>]*href="([^"]*)"/)?.[1];

  it("has no placeholder in the sitemap and only absolute https addresses", () => {
    const sitemap = read("sitemap.xml");
    assert.doesNotMatch(sitemap, /SITE_URL/);
    const locations = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
    assert.ok(locations.length >= 1);
    for (const location of locations) assert.ok(isHttps(location), location);
  });

  it("points robots.txt at the sitemap", () => {
    assert.match(read("robots.txt"), /^Sitemap:\s*https:\/\/\S+/im);
  });

  it("declares a canonical address that og:url and the structured data repeat", () => {
    assert.ok(isHttps(canonical), `canonical: ${canonical}`);
    assert.equal(metaContent('property="og:url"'), canonical);
    assert.equal(jsonLd.url, canonical);
  });

  it("declares a social sharing image with absolute addresses", () => {
    assert.ok(isHttps(metaContent('property="og:image"')), "og:image");
    assert.ok(isHttps(metaContent('name="twitter:image"')), "twitter:image");
    assert.ok(metaContent('property="og:image:alt"'), "og:image:alt");
  });
});

describe("release gate: project content", { skip: gate }, () => {
  it("has no unfinished instructions in the case studies", () => {
    const unfinished = [];
    for (const project of MANUAL_PROJECTS) {
      for (const section of project.caseStudy?.sections ?? project.caseStudy ?? []) {
        if (/Pending confirmation|Add your confirmed|Add only|Add a (specific|verifiable)/.test(section.body)) unfinished.push(`${project.title}: ${section.title}`);
      }
    }
    assert.deepEqual(unfinished, []);
  });

  it("has a screenshot file for every project preview", () => {
    const missing = MANUAL_PROJECTS.filter((project) => project.preview && !existsSync(path.join(ROOT, project.preview))).map((project) => project.preview);
    assert.deepEqual(missing, []);
  });
});

describe("release gate: owner privacy decisions", { skip: gate }, () => {
  it("keeps the date of birth out of the data, the page and the structured data", () => {
    assert.equal("dateOfBirth" in SITE, false);
    assert.equal("birthDate" in jsonLd, false);
    assert.doesNotMatch(read("js/features/identity.js"), /Date of birth|SITE\.dateOfBirth/);
  });

  it("does not display the phone number as text", () => {
    assert.doesNotMatch(read("js/features/profile-details.js"), /contactLink\([^)]*SITE\.whatsapp\s*\)/);
    assert.doesNotMatch(read("js/features/profile-details.js"), /SITE\.whatsapp\s*\)\s*,?\s*\n/);
  });

  it("states the location at city level (city and country only)", () => {
    assert.ok(SITE.location.split(",").length <= 2, SITE.location);
    assert.equal(String(jsonLd.address?.addressLocality || "").includes(","), false);
  });
});
