<script lang="ts">
	import Icon from "@/lib/Icon.svelte";
	import tooltip from "@/lib/actions/tooltip.js";
	import { buildCsmUrl, extractCsmUrlFromThoughts } from "@/lib/util/csm";

	interface Props {
		title?: string;
		thoughts?: string;
	}

	let { title, thoughts }: Props = $props();

	const csmUrl = $derived(buildCsmUrl(title, thoughts));
	const hasDirectLink = $derived(Boolean(extractCsmUrlFromThoughts(thoughts)));
</script>

{#if csmUrl}
	<a
		class="btn"
		href={csmUrl}
		rel="external noopener noreferrer"
		target="_blank"
		use:tooltip={{
			text: hasDirectLink
				? "Open Common Sense Media review"
				: "Search on Common Sense Media",
			pos: "bot",
		}}
	>
		<Icon i="people" wh={15} />CSM
	</a>
{/if}

<style lang="scss">
	a.btn {
		max-width: fit-content;
		width: fit-content;
		white-space: nowrap;
		gap: 6px;
		justify-content: flex-start;
		font-size: 14px;
	}
</style>
