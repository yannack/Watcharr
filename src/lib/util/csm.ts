const CSM_URL_REGEX =
	/https?:\/\/(?:www\.)?commonsensemedia\.org\/[^\s)>\]]+/i;

/**
 * Extract an explicit Common Sense Media URL from a user's notes (`thoughts`),
 * stripping trailing sentence punctuation if present.
 */
export function extractCsmUrlFromThoughts(
	thoughts?: string,
): string | undefined {
	if (!thoughts) {
		return undefined;
	}
	const match = thoughts.match(CSM_URL_REGEX);
	if (!match) {
		return undefined;
	}
	return match[0].replace(/[.,;:!?]+$/, "");
}

/**
 * Build a Common Sense Media URL for a movie or TV show.
 * Prefers an explicit CSM review URL stored in `thoughts`, otherwise falls back
 * to Common Sense Media's search page for the title.
 */
export function buildCsmUrl(
	title?: string,
	thoughts?: string,
): string | undefined {
	const direct = extractCsmUrlFromThoughts(thoughts);
	if (direct) {
		return direct;
	}
	const cleanTitle = title?.trim();
	if (!cleanTitle) {
		return undefined;
	}
	return `https://www.commonsensemedia.org/search/${encodeURIComponent(cleanTitle)}`;
}
