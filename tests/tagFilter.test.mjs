import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
	isAgeTag,
	parseAgeTag,
	serializeTagAndAgeQueryParams,
	toggleTagTriState,
} from "../src/lib/util/tagFilter.ts";

describe("Age tag parsing helpers", () => {
	it("parses valid <N>+ age tags", () => {
		assert.equal(parseAgeTag("6+"), 6);
		assert.equal(parseAgeTag("10+"), 10);
		assert.equal(parseAgeTag("13+"), 13);
		assert.equal(parseAgeTag("18+"), 18);
		assert.equal(isAgeTag("13+"), true);
	});

	it("rejects non-age tags and malformed strings", () => {
		for (const bad of [
			"",
			"age?",
			"Kids",
			"13",
			"13++",
			"+13",
			"13abc+",
			"13+ ",
			" 13+",
		]) {
			assert.equal(parseAgeTag(bad), undefined, `expected undefined for ${JSON.stringify(bad)}`);
			assert.equal(isAgeTag(bad), false, `expected false for ${JSON.stringify(bad)}`);
		}
	});
});

describe("toggleTagTriState", () => {
	it("adds tag to includeTags and removes from excludeTags when switched to true", () => {
		const res = toggleTagTriState([2], [6, 9], 6, true);
		assert.deepEqual(res, { includeTags: [2, 6], excludeTags: [9] });
	});

	it("adds tag to excludeTags and removes from includeTags when switched to false", () => {
		const res = toggleTagTriState([2, 6], [9], 6, false);
		assert.deepEqual(res, { includeTags: [2], excludeTags: [9, 6] });
	});

	it("removes tag from both lists when switched to undefined", () => {
		const res1 = toggleTagTriState([2, 6], [9], 6, undefined);
		assert.deepEqual(res1, { includeTags: [2], excludeTags: [9] });

		const res2 = toggleTagTriState([2], [6, 9], 6, undefined);
		assert.deepEqual(res2, { includeTags: [2], excludeTags: [9] });
	});

	it("does not duplicate an already-present tag", () => {
		const res = toggleTagTriState([2, 6], [], 6, true);
		assert.deepEqual(res, { includeTags: [2, 6], excludeTags: [] });
	});
});

describe("serializeTagAndAgeQueryParams", () => {
	it("omits empty tag lists and off age mode", () => {
		assert.deepEqual(
			serializeTagAndAgeQueryParams({
				includeTags: [],
				excludeTags: [],
				ageMode: "off",
				maxAge: 13,
			}),
			{},
		);
	});

	it("serializes includeTags and excludeTags as CSV", () => {
		assert.deepEqual(
			serializeTagAndAgeQueryParams({
				includeTags: [2, 6],
				excludeTags: [4],
				ageMode: "off",
			}),
			{
				includeTags: "2,6",
				excludeTags: "4",
			},
		);
	});

	it("serializes include_unrated age mode with maxAge and includeUnratedAge=1", () => {
		assert.deepEqual(
			serializeTagAndAgeQueryParams({
				includeTags: [2],
				excludeTags: [],
				ageMode: "include_unrated",
				maxAge: 13,
			}),
			{
				includeTags: "2",
				maxAge: "13",
				includeUnratedAge: "1",
			},
		);
	});

	it("serializes strict age mode with maxAge and includeUnratedAge=0", () => {
		assert.deepEqual(
			serializeTagAndAgeQueryParams({
				includeTags: [],
				excludeTags: [1],
				ageMode: "strict",
				maxAge: 12,
			}),
			{
				excludeTags: "1",
				maxAge: "12",
				includeUnratedAge: "0",
			},
		);
	});
});
