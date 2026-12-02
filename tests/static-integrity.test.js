import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { MANUAL_PROJECTS } from "../js/data/manual-projects.js";
import { SITE } from "../js/data/site.js";

// These checks read the project files as text. They catch broken references (missing files,
// wrong import paths, misspelled icon names, dangling ARIA ids) that would otherwise only
// show up as a blank icon or a dead link in the browser. They do not replace browser tests.
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (relative) => readFileSync(path.join(ROOT, relative), "utf8");
const exists = (relative) => existsSync(path.join(ROOT, relative));
const stripQuery = (value) => value.split(/[?#]/)[0];

const html = read("index.html");
const jsFiles = readdirSync(path.join(ROOT, "js"), { recursive: true }).filter((name) => name.endsWith(".js")).map((name) => path.join("js", name));
const cssFiles = readdirSync(path.join(ROOT, "css"), { recursive: true }).filter((name) => name.endsWith(".css")).map((name) => path.join("css", name));
const jsSource = jsFiles.map(read).join("\n");

const staticIds = [...html.matchAll(/\sid="([^"]+)"/g)].map((match) => match[1]);
// Ids that the scripts assign while rendering (literal values only).
const scriptIds = [...jsSource.matchAll(/\bid:\s*"([^"$]+)"/g)].map((match) => match[1]);
const knownIds = new Set([...staticIds, ...scriptIds]);

describe("document structure", () => {
  it("has a language, a title, a viewport and exactly one h1", () => {
    assert.match(html, /<html[^>]*\slang="[a-z-]+"/i);
    assert.match(html, /<title>[^<]{10,}<\/title>/);
    assert.match(html, /<meta[^>]*name="viewport"[^>]*width=device-width/);
    assert.equal((html.match(/<h1[\s>]/g) || []).length, 1);
  });

  it("uses each static id only once", () => {
    const duplicates = staticIds.filter((id, index) => staticIds.indexOf(id) !== index);
    assert.deepEqual([...new Set(duplicates)], []);
  });

  it("points every static ARIA reference at an id that exists", () => {
    const missing = [];
    for (const match of html.matchAll(/\s(aria-labelledby|aria-controls|aria-describedby)="([^"]+)"/g)) {
      for (const id of match[2].split(/\s+/)) {
        if (!knownIds.has(id)) missing.push(`${match[1]}=${id}`);
      }
    }
    assert.deepEqual(missing, []);
  });

  it("gives every image an alt attribute and every new-tab link rel=noopener", () => {
    const images = html.match(/<img\b[^>]*>/g) || [];
    for (const tag of images) assert.match(tag, /\salt="/, tag);
    for (const tag of html.match(/<a\b[^>]*target="_blank"[^>]*>/g) || []) assert.match(tag, /rel="[^"]*noopener/, tag);
  });

  it("makes each in-page link and each navigation target point at an element", () => {
    const targets = new Set([...html.matchAll(/href="#([^"]+)"/g)].map((match) => match[1]));
    for (const match of read("js/features/navigation.js").matchAll(/href:\s*"#([^"]+)"/g)) targets.add(match[1]);
    const missing = [...targets].filter((id) => !knownIds.has(id));
    assert.deepEqual(missing, []);
  });
});

describe("file references", () => {
  it("resolves every local file referenced by index.html", () => {
    const missing = [];
    for (const match of html.matchAll(/\s(?:href|src)="([^"]+)"/g)) {
      const value = match[1];
      if (/^(https?:|mailto:|tel:|#|data:)/.test(value)) continue;
      if (!exists(stripQuery(value))) missing.push(value);
    }
    assert.deepEqual(missing, []);
  });

  it("resolves every relative import between JavaScript modules", () => {
    const missing = [];
    for (const file of jsFiles) {
      for (const match of read(file).matchAll(/from\s+"(\.{1,2}\/[^"]+)"/g)) {
        const target = path.join(path.dirname(file), stripQuery(match[1]));
        if (!exists(target)) missing.push(`${file} -> ${match[1]}`);
      }
    }
    assert.deepEqual(missing, []);
  });

  it("resolves every local url() in the stylesheets", () => {
    const missing = [];
    for (const file of cssFiles) {
      for (const match of read(file).matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/g)) {
        const value = match[1];
        if (/^(https?:|data:|#)/.test(value)) continue;
        if (!exists(path.join(path.dirname(file), stripQuery(value)))) missing.push(`${file} -> ${value}`);
      }
    }
    assert.deepEqual(missing, []);
  });

  it("links every stylesheet file in css/ from index.html", () => {
    const linked = new Set([...html.matchAll(/href="(css\/[^"?]+)/g)].map((match) => match[1]));
    const unlinked = cssFiles.map((file) => file.split(path.sep).join("/")).filter((file) => !linked.has(file));
    assert.deepEqual(unlinked, []);
  });

  it("points every local asset path in the site data at a file", () => {
    const missing = [];
    const visit = (value) => {
      if (typeof value === "string" && /^(\.\/)?(assets\/|[^/]+\.(pdf|png|jpe?g|webp|svg)$)/.test(value) && !exists(stripQuery(value))) missing.push(value);
      else if (value && typeof value === "object") Object.values(value).forEach(visit);
    };
    visit(SITE);
    assert.deepEqual(missing, []);
  });

  it("serves a real PDF as the CV", () => {
    const file = path.join(ROOT, SITE.cv);
    assert.ok(existsSync(file), SITE.cv);
    assert.equal(readFileSync(file).subarray(0, 5).toString("latin1"), "%PDF-");
  });
});

describe("icons", () => {
  const iconSource = read("js/lib/icons.js");
  const lucideBlock = iconSource.match(/const lucideIcons = \{([\s\S]*?)\n\};/)[1];
  const lucideKeys = [...lucideBlock.matchAll(/(?:^|[\s,{])"?([\w-]+)"?\s*:\s*"/g)].map((match) => match[1]);
  const brandBlock = iconSource.match(/const brandIcons = new Set\(\[([\s\S]*?)\]\)/)[1];
  const brandNames = [...brandBlock.matchAll(/"([^"]+)"/g)].map((match) => match[1]);
  const symbols = (file) => new Set([...read(file).matchAll(/<symbol[^>]*\sid="([^"]+)"/g)].map((match) => match[1]));

  it("has a sprite symbol for every named icon", () => {
    const lucide = symbols("assets/icons/lucide.svg");
    const brands = symbols("assets/icons/brands.svg");
    assert.deepEqual(lucideKeys.filter((name) => !lucide.has(name)), []);
    assert.deepEqual(brandNames.filter((name) => !brands.has(name) && !exists(`assets/icons/${name}.svg`)), []);
    assert.ok(lucideKeys.length > 10 && brandNames.length > 10);
  });

  it("only requests icon names the icon helper can resolve", () => {
    const known = new Set([...lucideKeys, ...brandNames]);
    const aliasBlock = iconSource.match(/const aliases = \{([\s\S]*?)\};/)?.[1] || "";
    for (const match of aliasBlock.matchAll(/(?:"([^"]+)"|(\w+))\s*:/g)) known.add(match[1] || match[2]);
    const requested = new Set([
      ...[...html.matchAll(/data-icon="([^"]+)"/g)].map((match) => match[1]),
      ...[...jsSource.matchAll(/\bicon\(\s*"([^"]+)"\s*\)/g)].map((match) => match[1])
    ]);
    assert.deepEqual([...requested].filter((name) => !known.has(name)), []);
  });
});

describe("manifest, structured data and crawler files", () => {
  const manifest = JSON.parse(read("manifest.json"));

  function imageSize(file) {
    const data = readFileSync(path.join(ROOT, file));
    if (data.subarray(1, 4).toString("latin1") === "PNG") return [data.readUInt32BE(16), data.readUInt32BE(20)];
    let offset = 2;
    while (offset < data.length) {
      const marker = data[offset + 1];
      const length = data.readUInt16BE(offset + 2);
      if (marker >= 0xc0 && marker <= 0xc3) return [data.readUInt16BE(offset + 7), data.readUInt16BE(offset + 5)];
      offset += 2 + length;
    }
    return null;
  }

  it("declares the required manifest fields and icons that exist at the stated size", () => {
    for (const field of ["name", "short_name", "start_url", "display"]) assert.ok(manifest[field], field);
    assert.ok(Array.isArray(manifest.icons) && manifest.icons.length > 0);
    for (const icon of manifest.icons) {
      const file = stripQuery(icon.src);
      assert.ok(exists(file), icon.src);
      assert.equal(imageSize(file).join("x"), icon.sizes, `${icon.src} is ${imageSize(file).join("x")}, manifest says ${icon.sizes}`);
    }
  });

  it("has valid JSON-LD with an https profile address for every link", () => {
    const blocks = [...html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].map((match) => JSON.parse(match[1]));
    assert.ok(blocks.length >= 1);
    for (const block of blocks) {
      assert.match(String(block["@context"]), /schema\.org/);
      assert.ok(block["@type"]);
      for (const link of [].concat(block.sameAs || [])) assert.match(link, /^https:\/\/[^\s/]+\.[^\s]+$/, link);
    }
  });

  it("has a well-formed sitemap and a robots file", () => {
    const sitemap = read("sitemap.xml");
    assert.match(sitemap, /<urlset[^>]*>[\s\S]*<\/urlset>/);
    assert.equal((sitemap.match(/<url>/g) || []).length, (sitemap.match(/<\/url>/g) || []).length);
    assert.match(read("robots.txt"), /^User-agent:/im);
  });

  it("keeps the vercel.json configuration valid JSON with the expected header rules", () => {
    const config = JSON.parse(read("vercel.json"));
    const keys = config.headers.flatMap((rule) => rule.headers.map((header) => header.key));
    for (const key of ["X-Content-Type-Options", "Referrer-Policy", "Permissions-Policy", "Content-Security-Policy"]) {
      assert.ok(keys.includes(key), key);
    }
  });
});

describe("image weight", () => {
  const MAX_BYTES = 400 * 1024;

  function referencedImages() {
    const found = new Set();
    for (const match of html.matchAll(/(?:src|href)="([^"?#]+\.(?:png|jpe?g|webp|gif|avif))/g)) found.add(match[1]);
    for (const icon of JSON.parse(read("manifest.json")).icons) found.add(stripQuery(icon.src));
    const visit = (value) => {
      if (typeof value === "string" && /\.(png|jpe?g|webp|gif|avif)$/.test(value) && !/projects\//.test(value)) found.add(value);
      else if (value && typeof value === "object") Object.values(value).forEach(visit);
    };
    visit(SITE);
    return [...found];
  }

  it("keeps every image the page or manifest loads under 400 KB", () => {
    const images = referencedImages();
    assert.ok(images.length >= 3, images.join(", "));
    const heavy = images.filter((file) => statSync(path.join(ROOT, file)).size > MAX_BYTES);
    assert.deepEqual(heavy, []);
  });

  it("provides manifest icons at 192 and 512 pixels", () => {
    const sizes = JSON.parse(read("manifest.json")).icons.map((icon) => icon.sizes);
    assert.ok(sizes.includes("192x192"));
    assert.ok(sizes.includes("512x512"));
  });
});

describe("production address and social metadata", () => {
  const ORIGIN = "https://sabbirhossainrafat.vercel.app";
  const metaContent = (selector) => html.match(new RegExp(`<meta[^>]*${selector}[^>]*content="([^"]*)"`))?.[1];
  const jsonLd = JSON.parse(html.match(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/)[1]);
  const canonical = html.match(/<link[^>]*rel="canonical"[^>]*href="([^"]*)"/)?.[1];

  it("uses the approved address for the canonical link, og:url and the structured data", () => {
    assert.equal(canonical, `${ORIGIN}/`);
    assert.equal(metaContent('property="og:url"'), canonical);
    assert.equal(jsonLd.url, canonical);
  });

  it("lists only the approved address in the sitemap and robots.txt", () => {
    const sitemap = read("sitemap.xml");
    const locations = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
    assert.deepEqual(locations, [`${ORIGIN}/`]);
    assert.match(read("robots.txt"), new RegExp(`^Sitemap: ${ORIGIN}/sitemap\\.xml$`, "m"));
  });

  it("leaves no placeholder address anywhere in the project files", () => {
    const files = [html, read("sitemap.xml"), read("robots.txt"), read("manifest.json"), ...jsFiles.map(read)];
    for (const text of files) assert.doesNotMatch(text, /SITE_URL|example\.com/);
  });

  it("shares one existing image of the stated size with matching alt text", () => {
    const image = metaContent('property="og:image"');
    assert.equal(metaContent('name="twitter:image"'), image);
    assert.ok(image.startsWith(`${ORIGIN}/`), image);
    const file = image.slice(ORIGIN.length + 1);
    assert.ok(exists(file), file);
    const data = readFileSync(path.join(ROOT, file));
    assert.equal(`${data.readUInt32BE(16)}x${data.readUInt32BE(20)}`, `${metaContent('property="og:image:width"')}x${metaContent('property="og:image:height"')}`);
    assert.ok(metaContent('property="og:image:alt"'));
    assert.equal(metaContent('name="twitter:image:alt"'), metaContent('property="og:image:alt"'));
  });
});

describe("project screenshots and case studies", () => {
  it("has a real WebP screenshot under 400 KB and alt text for every project", () => {
    assert.equal(MANUAL_PROJECTS.length, 3);
    for (const project of MANUAL_PROJECTS) {
      assert.ok(exists(project.preview), project.preview);
      const data = readFileSync(path.join(ROOT, project.preview));
      assert.equal(data.subarray(0, 4).toString("latin1"), "RIFF", project.preview);
      assert.equal(data.subarray(8, 12).toString("latin1"), "WEBP", project.preview);
      assert.ok(data.length < 400 * 1024, `${project.preview} is ${data.length} bytes`);
      assert.ok(project.previewAlt.trim().length > 10, project.id);
    }
  });

  it("gives every project the four case-study sections with finished text", () => {
    for (const project of MANUAL_PROJECTS) {
      const sections = project.caseStudy.sections ?? project.caseStudy;
      for (const title of ["Role", "Technology stack", "Technical challenge", "Outcome"]) {
        const section = sections.find((entry) => entry.title === title);
        assert.ok(section, `${project.id}: ${title}`);
        assert.ok(section.body.trim().length > 40, `${project.id}: ${title} is too short`);
        assert.doesNotMatch(section.body, /Pending confirmation|Add your confirmed|Add only|Add a (specific|verifiable)/, `${project.id}: ${title}`);
      }
    }
  });
});
