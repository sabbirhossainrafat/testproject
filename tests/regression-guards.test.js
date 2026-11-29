import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";

// Static guards for defects that can only be observed in a browser (menu behaviour, focus
// styles, hit areas). They check that the fix is still present in the source. They do not
// prove the behaviour; that was verified by running the page in a browser.
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (relative) => readFileSync(path.join(ROOT, relative), "utf8");

describe("browser-only regression guards", () => {
  it("decides whether a click was inside the navigation with composedPath, not event.target", () => {
    const source = read("js/features/navigation.js");
    assert.match(source, /event\.composedPath\(\)\.includes\(nav\)/);
    assert.doesNotMatch(source, /nav\.contains\(event\.target\)/);
  });

  it("keeps a visible keyboard focus ring on text inputs and the textarea", () => {
    const css = read("css/style.css");
    assert.match(css, /input:focus-visible,\s*textarea:focus-visible\s*\{[^}]*outline:\s*2px solid/);
  });

  it("keeps the larger hit areas on the three small text controls", () => {
    const css = read("css/style.css");
    for (const selector of [".case-study-trigger", ".text-link", ".journey-note summary"]) {
      assert.ok(css.includes(`${selector}::after`), selector);
    }
    assert.match(css, /@media \(pointer:coarse\)\{[^}]*::after/);
  });

  it("names the footer back-to-top link and labels the Projects section", () => {
    const html = read("index.html");
    assert.match(html, /<a href="#home" class="btn" aria-label="Back to top">/);
    assert.match(html, /<section id="projects"[^>]*aria-labelledby="projects-title"/);
    assert.match(html, /<h2 id="projects-title">/);
  });

  it("moves keyboard focus to the selected interest tab immediately, not inside the fade timer", () => {
    const source = read("js/features/profile-details.js");
    const focusAt = source.indexOf("if (moveFocus) buttons[index].focus();");
    const timerAt = source.indexOf("categoryTimer = window.setTimeout");
    assert.ok(focusAt !== -1 && timerAt !== -1);
    assert.ok(focusAt < timerAt, "focus must be set before the delayed panel update");
    assert.equal(source.split("buttons[index].focus()").length - 1, 1);
  });

  it("keeps the contact form honeypot out of the tab order and screen readers", () => {
    const html = read("index.html");
    const honeypot = html.match(/<input[^>]*name="botcheck"[^>]*>/)?.[0] || "";
    assert.match(honeypot, /tabindex="-1"/);
    assert.match(honeypot, /aria-hidden="true"/);
  });
});
