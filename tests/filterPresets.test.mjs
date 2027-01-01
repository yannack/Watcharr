import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
	applyPresetToFilters,
	buildDefaultHouseholdPresets,
	createPresetFromFilters,
	deletePreset,
	isPresetActive,
	movePreset,
	refreshDefaultPresetDefinitions,
	updatePresetFilters,
} from "../src/lib/util/filterPresets.ts";

const SAMPLE_TAGS = [
	{ id: 1, name: "Yannick" },
	{ id: 2, name: "Amélie" },
	{ id: 3, name: "Edgar" },
	{ id: 4, name: "Madeleine" },
	{ id: 5, name: "Streaming" },
];

describe("buildDefaultHouseholdPresets", () => {
	it("builds all 9 strict household presets dynamically by tag name", () => {
		const presets = buildDefaultHouseholdPresets(SAMPLE_TAGS);
		assert.deepEqual(
			presets.map((p) => p.name),
			[
				"Together",
				"Yannick Solo",
				"Amélie Solo",
				"Kids",
				"Yannick + Edgar",
				"Yannick + Madeleine",
				"Amélie + Madeleine",
				"Us + Edgar",
				"Us + Madeleine",
			],
		);

		const byName = Object.fromEntries(presets.map((p) => [p.name, p.filters]));
		assert.deepEqual(byName["Together"].includeTags, [1, 2]);
		assert.deepEqual(byName["Together"].excludeTags, [3, 4]);

		assert.deepEqual(byName["Yannick Solo"].includeTags, [1]);
		assert.deepEqual(byName["Yannick Solo"].excludeTags, [2, 3, 4]);

		assert.deepEqual(byName["Amélie Solo"].includeTags, [2]);
		assert.deepEqual(byName["Amélie Solo"].excludeTags, [1, 3, 4]);

		assert.deepEqual(byName["Kids"].includeTags, [3, 4]);
		assert.deepEqual(byName["Kids"].excludeTags, []);

		assert.deepEqual(byName["Yannick + Edgar"].includeTags, [1, 3]);
		assert.deepEqual(byName["Yannick + Edgar"].excludeTags, [2, 4]);

		assert.deepEqual(byName["Yannick + Madeleine"].includeTags, [1, 4]);
		assert.deepEqual(byName["Yannick + Madeleine"].excludeTags, [2, 3]);

		assert.deepEqual(byName["Amélie + Madeleine"].includeTags, [2, 4]);
		assert.deepEqual(byName["Amélie + Madeleine"].excludeTags, [1, 3]);

		assert.deepEqual(byName["Us + Edgar"].includeTags, [1, 2, 3]);
		assert.deepEqual(byName["Us + Edgar"].excludeTags, [4]);

		assert.deepEqual(byName["Us + Madeleine"].includeTags, [1, 2, 4]);
		assert.deepEqual(byName["Us + Madeleine"].excludeTags, [3]);
	});

	it("omits presets whose required include tags are missing", () => {
		const partial = buildDefaultHouseholdPresets([
			{ id: 10, name: "Yannick" },
			{ id: 20, name: "Amélie" },
		]);
		assert.deepEqual(
			partial.map((p) => p.name),
			["Together", "Yannick Solo", "Amélie Solo"],
		);
		assert.deepEqual(partial[0].filters.excludeTags, []);
	});
});

describe("applyPresetToFilters & isPresetActive", () => {
	it("round-trips a preset into active filters and detects active state regardless of array order", () => {
		const [together] = buildDefaultHouseholdPresets(SAMPLE_TAGS);
		const applied = applyPresetToFilters(together);
		assert.equal(isPresetActive(applied, together), true);

		const reordered = {
			...applied,
			includeTags: [2, 1],
			excludeTags: [4, 3],
		};
		assert.equal(isPresetActive(reordered, together), true);

		const modified = {
			...applied,
			includeTags: [1, 2, 5],
		};
		assert.equal(isPresetActive(modified, together), false);
	});
});

describe("createPresetFromFilters & updatePresetFilters", () => {
	it("snapshots and deep-copies all filter fields with a trimmed name", () => {
		const live = {
			type: ["movie"],
			status: ["planned"],
			meta: { thoughts: true },
			includeTags: [3, 4, 5],
			excludeTags: [],
			ageMode: "strict",
			maxAge: 13,
		};
		const preset = createPresetFromFilters("  Kids Tonight  ", live, "p-custom");
		assert.equal(preset.id, "p-custom");
		assert.equal(preset.name, "Kids Tonight");

		live.type.push("tv");
		live.includeTags.push(1);
		live.meta.thoughts = false;

		assert.deepEqual(preset.filters.type, ["movie"]);
		assert.deepEqual(preset.filters.includeTags, [3, 4, 5]);
		assert.equal(preset.filters.meta.thoughts, true);
		assert.equal(preset.filters.ageMode, "strict");
		assert.equal(preset.filters.maxAge, 13);
	});

	it("overwrites an existing preset's filters in-place while preserving order and name", () => {
		const defaults = buildDefaultHouseholdPresets(SAMPLE_TAGS);
		const updatedFilters = {
			type: ["tv"],
			status: ["watching"],
			meta: {},
			includeTags: [2, 4, 5],
			excludeTags: [1, 3],
			ageMode: "off",
			maxAge: 13,
		};
		const next = updatePresetFilters(
			defaults,
			"default-amelie-madeleine",
			updatedFilters,
		);
		assert.equal(next.length, defaults.length);
		const target = next.find((p) => p.id === "default-amelie-madeleine");
		assert.equal(target.name, "Amélie + Madeleine");
		assert.deepEqual(target.filters.type, ["tv"]);
		assert.deepEqual(target.filters.includeTags, [2, 4, 5]);
		// marks it customized so auto-refresh won't clobber user's manual edit
		assert.equal(target.customized, true);
	});
});

describe("refreshDefaultPresetDefinitions", () => {
	it("refreshes uncustomized default-* presets while preserving user order, deletions, custom presets, and customized defaults", () => {
		const latest = buildDefaultHouseholdPresets(SAMPLE_TAGS);
		const staleSaved = [
			// Custom user tab placed first
			{
				id: "preset-123",
				name: "Friday Sci-Fi",
				filters: {
					type: ["movie"],
					status: ["planned"],
					meta: {},
					includeTags: [1, 5],
					excludeTags: [],
					ageMode: "off",
					maxAge: 13,
				},
			},
			// Old stale default-amelie-madeleine (missing -Yannick exclusion, NOT customized)
			{
				id: "default-amelie-madeleine",
				name: "Amélie + Madeleine",
				filters: {
					type: [],
					status: [],
					meta: {},
					includeTags: [2, 4],
					excludeTags: [3],
					ageMode: "off",
					maxAge: 13,
				},
			},
			// Manually customized default-kids (must NOT be clobbered)
			{
				id: "default-kids",
				name: "Kids",
				customized: true,
				filters: {
					type: ["movie"],
					status: ["planned"],
					meta: {},
					includeTags: [3, 4],
					excludeTags: [],
					ageMode: "strict",
					maxAge: 13,
				},
			},
		];

		const refreshed = refreshDefaultPresetDefinitions(staleSaved, latest);
		assert.deepEqual(
			refreshed.map((p) => p.id),
			["preset-123", "default-amelie-madeleine", "default-kids"],
		);
		// Stale default got updated with strict -Yannick exclusion [1, 3]
		assert.deepEqual(refreshed[1].filters.excludeTags, [1, 3]);
		// Customized default kept its custom movie/planned/strict-13 filters!
		assert.deepEqual(refreshed[2].filters.type, ["movie"]);
		assert.equal(refreshed[2].filters.ageMode, "strict");
	});
});

describe("movePreset & deletePreset", () => {
	const items = [
		{ id: "a", name: "A", filters: { type: [], status: [], meta: {}, includeTags: [1], excludeTags: [], ageMode: "off", maxAge: 13 } },
		{ id: "b", name: "B", filters: { type: [], status: [], meta: {}, includeTags: [2], excludeTags: [], ageMode: "off", maxAge: 13 } },
		{ id: "c", name: "C", filters: { type: [], status: [], meta: {}, includeTags: [3], excludeTags: [], ageMode: "off", maxAge: 13 } },
	];

	it("reorders left and right cleanly and clamps at boundaries without mutating input", () => {
		assert.deepEqual(
			movePreset(items, "a", "left").map((x) => x.id),
			["a", "b", "c"],
		);
		assert.deepEqual(
			movePreset(items, "b", "left").map((x) => x.id),
			["b", "a", "c"],
		);
		assert.deepEqual(
			movePreset(items, "b", "right").map((x) => x.id),
			["a", "c", "b"],
		);
		assert.deepEqual(
			movePreset(items, "c", "right").map((x) => x.id),
			["a", "b", "c"],
		);
		assert.deepEqual(
			items.map((x) => x.id),
			["a", "b", "c"],
		);
	});

	it("deletes a preset by id cleanly", () => {
		assert.deepEqual(
			deletePreset(items, "b").map((x) => x.id),
			["a", "c"],
		);
	});
});
