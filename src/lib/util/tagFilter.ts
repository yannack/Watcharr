export type AgeFilterMode = "off" | "include_unrated" | "strict";

export const AGE_FILTER_MIN = 6;
export const AGE_FILTER_MAX = 18;
export const AGE_FILTER_DEFAULT = 13;

const AGE_TAG_REGEX = /^(\d+)\+$/;

export function parseAgeTag(name: string): number | undefined {
	const match = AGE_TAG_REGEX.exec(name);
	if (!match) {
		return undefined;
	}
	return Number.parseInt(match[1], 10);
}

export function isAgeTag(name: string): boolean {
	return parseAgeTag(name) !== undefined;
}

export function toggleTagTriState(
	includeTags: number[],
	excludeTags: number[],
	tagId: number,
	state: boolean | undefined,
): { includeTags: number[]; excludeTags: number[] } {
	const nextInclude = includeTags.filter((id) => id !== tagId);
	const nextExclude = excludeTags.filter((id) => id !== tagId);
	if (state === true) {
		nextInclude.push(tagId);
	} else if (state === false) {
		nextExclude.push(tagId);
	}
	return { includeTags: nextInclude, excludeTags: nextExclude };
}

export function serializeTagAndAgeQueryParams(filters: {
	includeTags?: number[];
	excludeTags?: number[];
	ageMode?: AgeFilterMode;
	maxAge?: number;
}): Record<string, string> {
	const qp: Record<string, string> = {};
	if (filters.includeTags && filters.includeTags.length > 0) {
		qp["includeTags"] = filters.includeTags.join(",");
	}
	if (filters.excludeTags && filters.excludeTags.length > 0) {
		qp["excludeTags"] = filters.excludeTags.join(",");
	}
	if (filters.ageMode && filters.ageMode !== "off") {
		const age = filters.maxAge ?? AGE_FILTER_DEFAULT;
		const includeUnrated = filters.ageMode === "include_unrated";
		qp["maxAge"] = String(age);
		qp["includeUnratedAge"] = includeUnrated ? "1" : "0";
	}
	return qp;
}
