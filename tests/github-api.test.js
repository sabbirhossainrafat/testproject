import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";

// The module under test talks to window, fetch and localStorage. These are test doubles for
// the browser; no network request is made.
const store = new Map();
let calls;
let responder;

beforeEach(() => {
  store.clear();
  calls = [];
  globalThis.window = { setTimeout, clearTimeout };
  globalThis.localStorage = {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, value) => { store.set(key, String(value)); }
  };
  globalThis.fetch = async (url, init) => {
    calls.push({ url, init });
    return responder(url, calls.length);
  };
});

afterEach(() => {
  delete globalThis.window;
  delete globalThis.localStorage;
  delete globalThis.fetch;
});

const { fetchPublicRepositories, getCachedPublicRepositories, normalizeGitHubRepository } = await import("../js/lib/github-api.js");

const CACHE_KEY = "portfolio.github.public-repositories.v1";

const repo = (id, name, updated, extra = {}) => ({
  id,
  name,
  full_name: `sabbirhossainrafat/${name}`,
  html_url: `https://github.com/sabbirhossainrafat/${name}`,
  description: null,
  homepage: "",
  language: "JavaScript",
  stargazers_count: 1,
  forks_count: 0,
  updated_at: updated,
  pushed_at: updated,
  owner: { login: "sabbirhossainrafat" },
  ...extra
});

const json = (body, headers = {}) => new Response(JSON.stringify(body), { status: 200, headers });

describe("fetchPublicRepositories", () => {
  it("requests the configured owner's repositories and keeps only the fields the site uses", async () => {
    responder = () => json([repo(1, "a", "2026-01-01T00:00:00Z", { fork: 1, archived: 0, topics: null, secret_field: "x" })]);
    const record = await fetchPublicRepositories();
    assert.equal(calls.length, 1);
    assert.match(calls[0].url, /^https:\/\/api\.github\.com\/users\/sabbirhossainrafat\/repos\?type=owner&sort=updated&direction=desc&per_page=100&page=1$/);
    assert.equal(calls[0].init.headers.Accept, "application/vnd.github+json");
    assert.equal(record.source, "api");
    assert.deepEqual(Object.keys(record.repos[0]).includes("secret_field"), false);
    assert.equal(record.repos[0].fork, true);
    assert.equal(record.repos[0].archived, false);
    assert.deepEqual(record.repos[0].topics, []);
  });

  it("sorts newest first and writes a cache entry", async () => {
    responder = () => json([repo(1, "old", "2025-01-01T00:00:00Z"), repo(2, "new", "2026-06-01T00:00:00Z")]);
    const record = await fetchPublicRepositories();
    assert.deepEqual(record.repos.map((entry) => entry.name), ["new", "old"]);
    assert.equal(JSON.parse(store.get(CACHE_KEY)).repos.length, 2);
    assert.equal(getCachedPublicRepositories().repos.length, 2);
  });

  it("follows Link headers across pages and removes duplicate repositories", async () => {
    responder = (url, count) => (count === 1
      ? json([repo(1, "a", "2026-01-01T00:00:00Z"), repo(2, "b", "2026-01-02T00:00:00Z")], { Link: '<https://api.github.com/page-two>; rel="next"' })
      : json([repo(2, "b", "2026-01-02T00:00:00Z"), repo(3, "c", "2026-01-03T00:00:00Z")]));
    const record = await fetchPublicRepositories();
    assert.equal(calls.length, 2);
    assert.equal(calls[1].url, "https://api.github.com/page-two");
    assert.deepEqual(record.repos.map((entry) => entry.id).sort(), [1, 2, 3]);
  });

  it("asks for the next page when a full page arrives without a Link header", async () => {
    const full = Array.from({ length: 100 }, (_, index) => repo(index + 1, `r${index}`, "2026-01-01T00:00:00Z"));
    responder = (url, count) => (count === 1 ? json(full) : json([repo(500, "tail", "2026-02-01T00:00:00Z")]));
    const record = await fetchPublicRepositories();
    assert.equal(calls.length, 2);
    assert.match(calls[1].url, /page=2$/);
    assert.equal(record.repos.length, 101);
  });

  it("stops paging when a full page adds no new repository", async () => {
    const full = Array.from({ length: 100 }, (_, index) => repo(index + 1, `r${index}`, "2026-01-01T00:00:00Z"));
    responder = (url, count) => {
      if (count > 8) throw new Error("runaway pagination");
      return json(full);
    };
    const record = await fetchPublicRepositories();
    assert.ok(calls.length <= 3, `made ${calls.length} requests`);
    assert.equal(record.repos.length, 100);
  });

  it("stops when a Link header points back at a page it has already fetched", async () => {
    responder = (url, count) => {
      if (count > 8) throw new Error("runaway pagination");
      return json([repo(count, `r${count}`, "2026-01-01T00:00:00Z")], { Link: '<https://api.github.com/same-page>; rel="next"' });
    };
    const record = await fetchPublicRepositories();
    assert.ok(calls.length <= 3, `made ${calls.length} requests`);
    assert.ok(record.repos.length >= 1);
  });

  it("serves a fresh cache without a request and refreshes when forced or expired", async () => {
    responder = () => json([repo(1, "a", "2026-01-01T00:00:00Z")]);
    await fetchPublicRepositories();
    assert.equal(calls.length, 1);
    const cached = await fetchPublicRepositories();
    assert.equal(calls.length, 1);
    assert.equal(cached.source, "cache");
    await fetchPublicRepositories({ forceRefresh: true });
    assert.equal(calls.length, 2);
    const stored = JSON.parse(store.get(CACHE_KEY));
    stored.fetchedAt = Date.now() - 31 * 60 * 1000;
    store.set(CACHE_KEY, JSON.stringify(stored));
    await fetchPublicRepositories();
    assert.equal(calls.length, 3);
  });

  it("shares one request between concurrent callers", async () => {
    let release;
    const gate = new Promise((resolve) => { release = resolve; });
    responder = async () => { await gate; return json([repo(1, "a", "2026-01-01T00:00:00Z")]); };
    const pending = [fetchPublicRepositories(), fetchPublicRepositories(), fetchPublicRepositories()];
    release();
    await Promise.all(pending);
    assert.equal(calls.length, 1);
  });
});

describe("fetchPublicRepositories failures", () => {
  it("rejects on an HTTP error, keeps the previous snapshot and allows a retry", async () => {
    responder = () => json([repo(1, "a", "2026-01-01T00:00:00Z")]);
    await fetchPublicRepositories();
    responder = () => new Response("{}", { status: 403 });
    await assert.rejects(() => fetchPublicRepositories({ forceRefresh: true }), /GitHub API returned 403/);
    assert.equal(getCachedPublicRepositories().repos.length, 1);
    responder = () => json([repo(1, "a", "2026-01-01T00:00:00Z"), repo(2, "b", "2026-01-02T00:00:00Z")]);
    const retry = await fetchPublicRepositories({ forceRefresh: true });
    assert.equal(retry.repos.length, 2);
  });

  it("rejects an unexpected response shape and caches nothing", async () => {
    responder = () => json({ message: "not a list" });
    await assert.rejects(() => fetchPublicRepositories(), /unexpected repository response/);
    assert.equal(getCachedPublicRepositories(), null);
  });

  it("rejects when the network fails", async () => {
    responder = () => { throw new TypeError("Failed to fetch"); };
    await assert.rejects(() => fetchPublicRepositories(), /Failed to fetch/);
  });

  it("ignores a corrupt cache entry", () => {
    store.set(CACHE_KEY, "{broken");
    assert.equal(getCachedPublicRepositories(), null);
  });
});

describe("normalizeGitHubRepository", () => {
  it("reduces the accepted spellings to a lower-case owner/name path", () => {
    for (const value of [
      "https://github.com/SabbirHossainRafat/Lumex",
      "https://www.github.com/sabbirhossainrafat/lumex/",
      "https://github.com/sabbirhossainrafat/lumex.git",
      "sabbirhossainrafat/Lumex"
    ]) {
      assert.equal(normalizeGitHubRepository(value), "sabbirhossainrafat/lumex", value);
    }
  });

  it("returns an empty string for other hosts and for empty input", () => {
    for (const value of ["https://example.com/sabbirhossainrafat/lumex", "", "   ", null, undefined]) {
      assert.equal(normalizeGitHubRepository(value), "", String(value));
    }
  });
});
