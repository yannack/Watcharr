<script lang="ts">
	import Chip from "@/lib/generic/Chip.svelte";
	import Icon from "@/lib/Icon.svelte";
	import { store } from "@/store.svelte";
	import { sortToReadable } from "./refiners";

	function triStateColor(b: boolean) {
		if (b) {
			return "success";
		}
		return "error";
	}

	function tagNameById(id: number): string | undefined {
		return store.tags?.find((t) => t.id === id)?.name;
	}

	function removeType(t: string) {
		store.activeFilters = {
			...store.activeFilters,
			type: store.activeFilters.type.filter((x) => x !== t),
		};
		window.scrollTo({ top: 0 });
	}

	function removeStatus(s: string) {
		store.activeFilters = {
			...store.activeFilters,
			status: store.activeFilters.status.filter((x) => x !== s),
		};
		window.scrollTo({ top: 0 });
	}

	function clearMeta(key: "thoughts" | "rated") {
		const nextMeta = { ...store.activeFilters.meta };
		delete nextMeta[key];
		store.activeFilters = {
			...store.activeFilters,
			meta: nextMeta,
		};
		window.scrollTo({ top: 0 });
	}

	function clearAge() {
		store.activeFilters = {
			...store.activeFilters,
			ageMode: "off",
		};
		window.scrollTo({ top: 0 });
	}

	function removeIncludeTag(id: number) {
		store.activeFilters = {
			...store.activeFilters,
			includeTags: store.activeFilters.includeTags.filter((x) => x !== id),
		};
		window.scrollTo({ top: 0 });
	}

	function removeExcludeTag(id: number) {
		store.activeFilters = {
			...store.activeFilters,
			excludeTags: store.activeFilters.excludeTags.filter((x) => x !== id),
		};
		window.scrollTo({ top: 0 });
	}
</script>

<div class="list">
	{#if store.activeSort && store.activeSort[0]}
		<Chip body={sortToReadable(store.activeSort[0])}>
			{#snippet icon()}
				<Icon
					i="arrow"
					facing={store.activeSort[1] === "UP" ? "up" : "down"}
					wh="18"
				/>
			{/snippet}
		</Chip>
	{/if}

	{#snippet filterIcon()}
		<Icon i="add" wh="16" />
	{/snippet}

	{#snippet filterIconNeg()}
		<Icon i="minus" wh="16" />
	{/snippet}

	{#if store.activeFilters.type}
		{#each store.activeFilters.type as t (t)}
			<Chip
				body={t === "tv" ? "show" : t}
				bg="success"
				icon={filterIcon}
				title="Remove filter"
				onClick={() => removeType(t)}
			/>
		{/each}
		{#each store.activeFilters.status as s (s)}
			<Chip
				body={s}
				bg="success"
				icon={filterIcon}
				title="Remove filter"
				onClick={() => removeStatus(s)}
			/>
		{/each}
	{/if}

	{#if store.activeFilters.meta}
		{#if store.activeFilters.meta.thoughts != undefined}
			<Chip
				body="thoughts"
				bg={triStateColor(store.activeFilters.meta.thoughts)}
				icon={store.activeFilters.meta.thoughts ? filterIcon : filterIconNeg}
				title="Remove filter"
				onClick={() => clearMeta("thoughts")}
			/>
		{/if}
		{#if store.activeFilters.meta.rated != undefined}
			<Chip
				body="rated"
				bg={triStateColor(store.activeFilters.meta.rated)}
				icon={store.activeFilters.meta.rated ? filterIcon : filterIconNeg}
				title="Remove filter"
				onClick={() => clearMeta("rated")}
			/>
		{/if}
	{/if}

	{#if store.activeFilters.ageMode !== "off"}
		{@const ageLabel =
			store.activeFilters.ageMode === "include_unrated"
				? `Age ≤ ${store.activeFilters.maxAge}+ (+?)`
				: `Age ≤ ${store.activeFilters.maxAge}+`}
		<Chip
			body={ageLabel}
			bg="success"
			preserveCase={true}
			title="Remove age filter"
			onClick={clearAge}
		/>
	{/if}

	{#each store.activeFilters.includeTags as tagId (tagId)}
		{@const name = tagNameById(tagId)}
		{#if name}
			<Chip
				body={name}
				bg="success"
				icon={filterIcon}
				preserveCase={true}
				title="Remove tag filter"
				onClick={() => removeIncludeTag(tagId)}
			/>
		{/if}
	{/each}

	{#each store.activeFilters.excludeTags as tagId (tagId)}
		{@const name = tagNameById(tagId)}
		{#if name}
			<Chip
				body={name}
				bg="error"
				icon={filterIconNeg}
				preserveCase={true}
				title="Remove tag filter"
				onClick={() => removeExcludeTag(tagId)}
			/>
		{/if}
	{/each}
</div>

<style lang="scss">
	.list {
		display: flex;
		flex-flow: row;
		flex-wrap: wrap;
		gap: 5px;
		text-transform: capitalize;
	}
</style>
