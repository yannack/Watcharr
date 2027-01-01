export type PresetAgeMode = "off" | "include_unrated" | "strict";

export interface PresetFilters {
	type: string[];
	status: string[];
	meta: {
		thoughts?: boolean;
		rated?: boolean;
	};
	includeTags: number[];
	excludeTags: number[];
	ageMode: PresetAgeMode;
	maxAge: number;
}

export interface FilterPreset {
	id: string;
	name: string;
	filters: PresetFilters;
	customized?: boolean;
}

export interface PresetTagLike {
	id: number;
	name: string;
}

const DEFAULT_PRESET_MAX_AGE = 13;

function emptyPresetFilters(
	includeTags: number[],
	excludeTags: number[],
): PresetFilters {
	return {
		type: [],
		status: [],
		meta: {},
		includeTags,
		excludeTags,
		ageMode: "off",
		maxAge: DEFAULT_PRESET_MAX_AGE,
	};
}

export function buildDefaultHouseholdPresets(
	tags: PresetTagLike[],
): FilterPreset[] {
	const byName = new Map<string, number>();
	for (const t of tags) {
		byName.set(t.name.trim(), t.id);
	}

	const specs: Array<{
		id: string;
		name: string;
		inc: string[];
		exc: string[];
	}> = [
		{
			id: "default-together",
			name: "Together",
			inc: ["Yannick", "Amélie"],
			exc: ["Edgar", "Madeleine"],
		},
		{
			id: "default-yannick-solo",
			name: "Yannick Solo",
			inc: ["Yannick"],
			exc: ["Amélie", "Edgar", "Madeleine"],
		},
		{
			id: "default-amelie-solo",
			name: "Amélie Solo",
			inc: ["Amélie"],
			exc: ["Yannick", "Edgar", "Madeleine"],
		},
		{
			id: "default-kids",
			name: "Kids",
			inc: ["Edgar", "Madeleine"],
			exc: [],
		},
		{
			id: "default-yannick-edgar",
			name: "Yannick + Edgar",
			inc: ["Yannick", "Edgar"],
			exc: ["Amélie", "Madeleine"],
		},
		{
			id: "default-yannick-madeleine",
			name: "Yannick + Madeleine",
			inc: ["Yannick", "Madeleine"],
			exc: ["Amélie", "Edgar"],
		},
		{
			id: "default-amelie-madeleine",
			name: "Amélie + Madeleine",
			inc: ["Amélie", "Madeleine"],
			exc: ["Yannick", "Edgar"],
		},
		{
			id: "default-us-edgar",
			name: "Us + Edgar",
			inc: ["Yannick", "Amélie", "Edgar"],
			exc: ["Madeleine"],
		},
		{
			id: "default-us-madeleine",
			name: "Us + Madeleine",
			inc: ["Yannick", "Amélie", "Madeleine"],
			exc: ["Edgar"],
		},
	];

	const out: FilterPreset[] = [];
	for (const s of specs) {
		const incIds: number[] = [];
		let missingRequired = false;
		for (const n of s.inc) {
			const tid = byName.get(n);
			if (tid === undefined) {
				missingRequired = true;
				break;
			}
			incIds.push(tid);
		}
		if (missingRequired) {
			continue;
		}
		const excIds: number[] = [];
		for (const n of s.exc) {
			const tid = byName.get(n);
			if (tid !== undefined) {
				excIds.push(tid);
			}
		}
		out.push({
			id: s.id,
			name: s.name,
			filters: emptyPresetFilters(incIds, excIds),
		});
	}
	return out;
}

function cloneFilters(f: PresetFilters): PresetFilters {
	const meta: { thoughts?: boolean; rated?: boolean } = {};
	if (f.meta?.thoughts !== undefined) {
		meta.thoughts = f.meta.thoughts;
	}
	if (f.meta?.rated !== undefined) {
		meta.rated = f.meta.rated;
	}
	return {
		type: [...(f.type ?? [])],
		status: [...(f.status ?? [])],
		meta,
		includeTags: [...(f.includeTags ?? [])],
		excludeTags: [...(f.excludeTags ?? [])],
		ageMode: f.ageMode ?? "off",
		maxAge: f.maxAge ?? DEFAULT_PRESET_MAX_AGE,
	};
}

export function applyPresetToFilters(preset: FilterPreset): PresetFilters {
	return cloneFilters(preset.filters);
}

function sameUnorderedSet<T extends string | number>(a: T[], b: T[]): boolean {
	if (a.length !== b.length) {
		return false;
	}
	const sa = [...a].sort();
	const sb = [...b].sort();
	for (let i = 0; i < sa.length; i++) {
		if (sa[i] !== sb[i]) {
			return false;
		}
	}
	return true;
}

export function isPresetActive(
	current: PresetFilters,
	preset: FilterPreset,
): boolean {
	const target = preset.filters;
	if (!sameUnorderedSet(current.type ?? [], target.type ?? [])) {
		return false;
	}
	if (!sameUnorderedSet(current.status ?? [], target.status ?? [])) {
		return false;
	}
	if (!sameUnorderedSet(current.includeTags ?? [], target.includeTags ?? [])) {
		return false;
	}
	if (!sameUnorderedSet(current.excludeTags ?? [], target.excludeTags ?? [])) {
		return false;
	}
	if ((current.meta?.thoughts ?? undefined) !== target.meta?.thoughts) {
		return false;
	}
	if ((current.meta?.rated ?? undefined) !== target.meta?.rated) {
		return false;
	}
	const curAgeMode = current.ageMode ?? "off";
	const tgtAgeMode = target.ageMode ?? "off";
	if (curAgeMode !== tgtAgeMode) {
		return false;
	}
	if (
		curAgeMode !== "off" &&
		(current.maxAge ?? DEFAULT_PRESET_MAX_AGE) !==
			(target.maxAge ?? DEFAULT_PRESET_MAX_AGE)
	) {
		return false;
	}
	return true;
}

export function createPresetFromFilters(
	name: string,
	current: PresetFilters,
	id?: string,
): FilterPreset {
	const cleanName = name.trim() || "Saved View";
	const presetId =
		id ?? `preset-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
	return {
		id: presetId,
		name: cleanName,
		filters: cloneFilters(current),
	};
}

export function updatePresetFilters(
	presets: FilterPreset[],
	id: string,
	newFilters: PresetFilters,
): FilterPreset[] {
	return presets.map((p) => {
		if (p.id === id) {
			return {
				...p,
				customized: true,
				filters: cloneFilters(newFilters),
			};
		}
		return p;
	});
}

export function refreshDefaultPresetDefinitions(
	savedPresets: FilterPreset[],
	latestDefaults: FilterPreset[],
): FilterPreset[] {
	const latestById = new Map<string, FilterPreset>();
	for (const d of latestDefaults) {
		latestById.set(d.id, d);
	}
	return savedPresets.map((p) => {
		const latest = latestById.get(p.id);
		if (!p.customized && latest) {
			return {
				...p,
				filters: cloneFilters(latest.filters),
			};
		}
		return p;
	});
}

export function movePreset(
	presets: FilterPreset[],
	id: string,
	direction: "left" | "right",
): FilterPreset[] {
	const idx = presets.findIndex((p) => p.id === id);
	if (idx === -1) {
		return [...presets];
	}
	const swapIdx = direction === "left" ? idx - 1 : idx + 1;
	if (swapIdx < 0 || swapIdx >= presets.length) {
		return [...presets];
	}
	const next = [...presets];
	const tmp = next[idx];
	next[idx] = next[swapIdx];
	next[swapIdx] = tmp;
	return next;
}

export function deletePreset(
	presets: FilterPreset[],
	id: string,
): FilterPreset[] {
	return presets.filter((p) => p.id !== id);
}
