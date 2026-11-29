import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { MANUAL_PROJECTS } from "../js/data/manual-projects.js";
import { scoreProjectSearch } from "../js/lib/algorithms.js";

// Synthetic project used to pin down the ranking rules: a name match is worth 12, a tag
// match 7 and a description match 3; a query contained in the name adds a bonus of 3.
const sample = {
  title: "Lumex",
  focus: ["Assistant"],
  technologies: ["JavaScript"],
  topics: ["chatbot"],
  description: "A conversational sample about libraries"
};

describe("scoreProjectSearch ranking", () => {
  it("scores an empty or punctuation-only query as zero", () => {
    for (const query of ["", "   ", "!!!", undefined, null]) {
      assert.equal(scoreProjectSearch(sample, query), 0, String(query));
    }
  });

  it("weights name above tags above description", () => {
    assert.equal(scoreProjectSearch(sample, "lumex"), 15);
    assert.equal(scoreProjectSearch(sample, "chatbot"), 7);
    assert.equal(scoreProjectSearch(sample, "conversational"), 3);
  });

  it("requires every word of the query to match, otherwise reports no match", () => {
    assert.equal(scoreProjectSearch(sample, "lumex zebra"), -1);
    assert.equal(scoreProjectSearch(sample, "zebra"), -1);
  });

  it("adds the scores of several matching words", () => {
    assert.equal(scoreProjectSearch(sample, "lumex javascript"), 19);
  });

  it("matches the start of a word and a fragment of a word", () => {
    assert.ok(scoreProjectSearch(sample, "lum") > 0);
    assert.ok(scoreProjectSearch(sample, "conver") > 0);
  });

  it("tolerates one wrong or missing letter and a swapped pair of letters", () => {
    const missing = scoreProjectSearch(sample, "lumx");
    const swapped = scoreProjectSearch(sample, "lmuex");
    assert.ok(missing > 0 && missing < 12, `missing letter scored ${missing}`);
    assert.ok(swapped > 0 && swapped < 12, `swapped letters scored ${swapped}`);
  });

  it("does not guess at very short or very different words", () => {
    assert.equal(scoreProjectSearch(sample, "lxx"), -1);
    assert.equal(scoreProjectSearch(sample, "lumexxxxxx"), -1);
  });

  it("ignores case, accents and punctuation", () => {
    assert.equal(scoreProjectSearch(sample, "L\u00dcMEX"), scoreProjectSearch(sample, "lumex"));
    assert.equal(scoreProjectSearch(sample, "  lumex!! "), scoreProjectSearch(sample, "lumex"));
    assert.ok(scoreProjectSearch({ title: "Caf\u00e9 Finder" }, "cafe") > 0);
  });

  it("copes with projects that have no tags or description", () => {
    assert.equal(scoreProjectSearch({ title: "Solo" }, "solo"), 15);
    assert.equal(scoreProjectSearch({ title: "Solo" }, "other"), -1);
  });
});

describe("scoreProjectSearch on the real project data", () => {
  it("ranks each portfolio project first when its own title is searched", () => {
    for (const project of MANUAL_PROJECTS) {
      const scores = MANUAL_PROJECTS.map((candidate) => [candidate.id, scoreProjectSearch(candidate, project.title)]);
      const best = scores.reduce((top, entry) => (entry[1] > top[1] ? entry : top));
      assert.equal(best[0], project.id, `${project.title}: ${JSON.stringify(scores)}`);
      assert.ok(best[1] > 0);
    }
  });

  it("matches none of the projects for a nonsense query", () => {
    for (const project of MANUAL_PROJECTS) {
      assert.equal(scoreProjectSearch(project, "qqzzxxyy"), -1);
    }
  });
});
