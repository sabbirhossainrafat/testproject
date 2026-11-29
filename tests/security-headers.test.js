import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (relative) => readFileSync(path.join(ROOT, relative), "utf8");

const config = JSON.parse(read("vercel.json"));
const policy = config.headers
  .flatMap((rule) => rule.headers)
  .find((header) => header.key === "Content-Security-Policy").value;
const directives = Object.fromEntries(
  policy.split(";").map((part) => part.trim()).filter(Boolean).map((part) => {
    const [name, ...values] = part.split(/\s+/);
    return [name, values];
  })
);

const html = read("index.html");
const jsFiles = readdirSync(path.join(ROOT, "js"), { recursive: true }).filter((name) => name.endsWith(".js")).map((name) => path.join("js", name));
const jsSource = jsFiles.map(read).join("\n");

describe("Content Security Policy", () => {
  it("allows scripts and connections only from the site and the two services it calls", () => {
    assert.deepEqual(directives["script-src"], ["'self'"]);
    assert.deepEqual(directives["connect-src"].sort(), ["'self'", "https://api.github.com", "https://api.web3forms.com"].sort());
    assert.deepEqual(directives["default-src"], ["'self'"]);
    assert.deepEqual(directives["frame-ancestors"], ["'none'"]);
    assert.deepEqual(directives["base-uri"], ["'self'"]);
  });

  it("does not allow inline styles or inline scripts", () => {
    for (const name of ["style-src", "script-src", "default-src"]) {
      assert.equal(directives[name].includes("'unsafe-inline'"), false, name);
      assert.equal(directives[name].includes("'unsafe-eval'"), false, name);
    }
  });

  it("lists the image hosts the page uses instead of every https address", () => {
    const images = directives["img-src"];
    assert.equal(images.includes("https:"), false);
    assert.equal(images.includes("*"), false);
    for (const host of ["'self'", "data:", "https://avatars.githubusercontent.com", "https://ghchart.rshah.org"]) {
      assert.ok(images.includes(host), host);
    }
  });

  it("matches the external image hosts the code actually loads", () => {
    assert.match(jsSource, /https:\/\/ghchart\.rshah\.org/);
    const external = new Set([...html.matchAll(/<img[^>]*\ssrc="(https?:\/\/[^"]+)"/g)].map((match) => new URL(match[1]).origin));
    for (const origin of external) assert.ok(directives["img-src"].includes(origin), origin);
  });
});

describe("code that the strict style policy depends on", () => {
  it("has no inline style attributes or style elements in index.html", () => {
    assert.doesNotMatch(html, /\sstyle\s*=/i);
    assert.doesNotMatch(html, /<style[\s>]/i);
  });

  it("never writes a style attribute or style element from JavaScript", () => {
    assert.doesNotMatch(jsSource, /setAttribute\(\s*["']style["']/);
    assert.doesNotMatch(jsSource, /\.cssText\s*=/);
    assert.doesNotMatch(jsSource, /createElement\(\s*["']style["']/);
    assert.doesNotMatch(jsSource, /\bstyle:\s*["'`]/);
    assert.doesNotMatch(jsSource, /insertAdjacentHTML|\.innerHTML\s*=/);
  });
});

describe("other response headers", () => {
  const headers = Object.fromEntries(config.headers.flatMap((rule) => rule.headers.map((header) => [header.key, header.value])));

  it("keeps the standard hardening headers", () => {
    assert.equal(headers["X-Content-Type-Options"], "nosniff");
    assert.equal(headers["Referrer-Policy"], "strict-origin-when-cross-origin");
    assert.match(headers["Permissions-Policy"], /camera=\(\)/);
    assert.match(headers["Permissions-Policy"], /microphone=\(\)/);
    assert.match(headers["Permissions-Policy"], /geolocation=\(\)/);
  });

  it("caches static assets for an hour and revalidates them", () => {
    const rule = config.headers.find((entry) => entry.source === "/assets/(.*)");
    assert.ok(rule);
    assert.match(rule.headers[0].value, /max-age=3600/);
    assert.match(rule.headers[0].value, /must-revalidate/);
  });
});
