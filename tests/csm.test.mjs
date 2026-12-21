import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { buildCsmUrl, extractCsmUrlFromThoughts } from "../src/lib/util/csm.ts";

describe("Common Sense Media URL helpers", () => {
	it("extracts an explicit movie or tv review URL from thoughts", () => {
		const thoughts =
			"CSM 13+: PG-13 survival drama. https://www.commonsensemedia.org/movie-reviews/cast-away\nAwards: Golden Globe";
		assert.equal(
			extractCsmUrlFromThoughts(thoughts),
			"https://www.commonsensemedia.org/movie-reviews/cast-away",
		);
	});

	it("strips trailing punctuation from an explicit URL in thoughts", () => {
		const thoughts =
			"Check review (https://www.commonsensemedia.org/tv-reviews/stranger-things).";
		assert.equal(
			extractCsmUrlFromThoughts(thoughts),
			"https://www.commonsensemedia.org/tv-reviews/stranger-things",
		);
	});

	it("returns undefined when thoughts have no CSM link", () => {
		assert.equal(extractCsmUrlFromThoughts("Great movie!"), undefined);
		assert.equal(extractCsmUrlFromThoughts(undefined), undefined);
	});

	it("prefers explicit CSM URL from thoughts when building URL", () => {
		const url = buildCsmUrl(
			"Cast Away",
			"CSM 13+: https://www.commonsensemedia.org/movie-reviews/cast-away",
		);
		assert.equal(
			url,
			"https://www.commonsensemedia.org/movie-reviews/cast-away",
		);
	});

	it("falls back to Common Sense Media search URL encoded for the title", () => {
		assert.equal(
			buildCsmUrl("Star Wars: The Force Awakens"),
			"https://www.commonsensemedia.org/search/Star%20Wars%3A%20The%20Force%20Awakens",
		);
		assert.equal(
			buildCsmUrl("  Dune: Part Two  ", "No link here"),
			"https://www.commonsensemedia.org/search/Dune%3A%20Part%20Two",
		);
	});

	it("returns undefined if title is empty and no CSM link exists", () => {
		assert.equal(buildCsmUrl("   "), undefined);
		assert.equal(buildCsmUrl(undefined), undefined);
	});
});
