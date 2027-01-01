<script lang="ts">
	import tooltip from "@/lib/actions/tooltip";
	import Icon from "@/lib/Icon.svelte";
	import Menu, { type MenuConfig } from "@/lib/Menu.svelte";
	import SwitchTri from "@/lib/SwitchTri.svelte";
	import {
		AGE_FILTER_MAX,
		AGE_FILTER_MIN,
		isAgeTag,
		toggleTagTriState,
	} from "@/lib/util/tagFilter";
	import { store, clearActiveFilters } from "@/store.svelte";
	import type { AgeFilterMode } from "@/types";

	interface Props extends Pick<MenuConfig, "trackEl"> {}

	let { trackEl }: Props = $props();

	let draftMaxAge = $derived(store.activeFilters.maxAge);

	let filterableTags = $derived(
		(store.tags ?? []).filter((t) => !isAgeTag(t.name)),
	);

	function filterClicked(type: "type" | "status", f: string) {
		const current = store.activeFilters[type] ?? [];
		const nextList = current.includes(f)
			? current.filter((a) => a !== f)
			: [...current, f];
		store.activeFilters = {
			...store.activeFilters,
			[type]: nextList,
		};
		window.scrollTo({ top: 0 });
	}

	function setAgeMode(mode: AgeFilterMode) {
		store.activeFilters = {
			...store.activeFilters,
			ageMode: mode,
			maxAge: draftMaxAge,
		};
		window.scrollTo({ top: 0 });
	}

	function tagTriValue(tagId: number): boolean | undefined {
		if (store.activeFilters.includeTags.includes(tagId)) {
			return true;
		}
		if (store.activeFilters.excludeTags.includes(tagId)) {
			return false;
		}
		return undefined;
	}

	function tagSwitched(tagId: number, value: boolean | undefined) {
		const next = toggleTagTriState(
			store.activeFilters.includeTags,
			store.activeFilters.excludeTags,
			tagId,
			value,
		);
		store.activeFilters = {
			...store.activeFilters,
			includeTags: next.includeTags,
			excludeTags: next.excludeTags,
		};
		window.scrollTo({ top: 0 });
	}
</script>

<Menu width="235px" {trackEl}>
	<div class="title">
		<h4 class="norm sm-caps">type</h4>
		{#if store.hasActiveFilters}
			<button
				class="plain"
				use:tooltip={{ text: "Clear", pos: "left" }}
				onclick={() => {
					clearActiveFilters();
					window.scrollTo({ top: 0 });
				}}
			>
				<Icon i="close-circle" wh={18} />
			</button>
		{/if}
	</div>
	<div class="type-filter">
		<button
			class:active={store.activeFilters.type.includes("tv")}
			onclick={() => filterClicked("type", "tv")}
		>
			SHOW
		</button>
		<button
			class:active={store.activeFilters.type.includes("movie")}
			onclick={() => filterClicked("type", "movie")}
		>
			MOVIE
		</button>
		<button
			class:active={store.activeFilters.type.includes("book")}
			onclick={() => filterClicked("type", "book")}
		>
			BOOK
		</button>
		{#if store.serverFeatures?.games}
			<button
				class:active={store.activeFilters.type.includes("game")}
				onclick={() => filterClicked("type", "game")}
			>
				GAME
			</button>
		{/if}
	</div>
	<h4 class="norm sm-caps">status</h4>
	<button
		class={`plain ${store.activeFilters.status.includes("planned") ? "on" : ""}`}
		onclick={() => filterClicked("status", "planned")}
	>
		planned
	</button>
	<button
		class={`plain ${store.activeFilters.status.includes("watching") ? "on" : ""}`}
		onclick={() => filterClicked("status", "watching")}
	>
		watching
		{#if store.serverFeatures?.games}
			(playing)
		{/if}
	</button>
	<button
		class={`plain ${store.activeFilters.status.includes("finished") ? "on" : ""}`}
		onclick={() => filterClicked("status", "finished")}
	>
		finished
		{#if store.serverFeatures?.games}
			(played)
		{/if}
	</button>
	<button
		class={`plain ${store.activeFilters.status.includes("hold") ? "on" : ""}`}
		onclick={() => filterClicked("status", "hold")}
	>
		on hold
	</button>
	<button
		class={`plain ${store.activeFilters.status.includes("dropped") ? "on" : ""}`}
		onclick={() => filterClicked("status", "dropped")}
	>
		dropped
	</button>
	<h4 class="norm sm-caps">meta</h4>
	<div class="meta-filter">
		<div class="tri">
			<span>Thoughts</span>
			<SwitchTri
				value={store.activeFilters.meta.thoughts}
				onSwitch={(v) => {
					const nextMeta = { ...store.activeFilters.meta };
					if (v === undefined) {
						delete nextMeta.thoughts;
					} else {
						nextMeta.thoughts = v;
					}
					store.activeFilters = {
						...store.activeFilters,
						meta: nextMeta,
					};
				}}
			/>
		</div>
		<div class="tri">
			<span>Rated</span>
			<SwitchTri
				value={store.activeFilters.meta.rated}
				onSwitch={(v) => {
					const nextMeta = { ...store.activeFilters.meta };
					if (v === undefined) {
						delete nextMeta.rated;
					} else {
						nextMeta.rated = v;
					}
					store.activeFilters = {
						...store.activeFilters,
						meta: nextMeta,
					};
				}}
			/>
		</div>
	</div>
	<h4 class="norm sm-caps">age</h4>
	<div class="age-filter">
		<div class="age-mode">
			<button
				class:active={store.activeFilters.ageMode === "off"}
				onclick={() => setAgeMode("off")}
			>
				Off
			</button>
			<button
				class:active={store.activeFilters.ageMode === "include_unrated"}
				onclick={() => setAgeMode("include_unrated")}
			>
				+ Unrated
			</button>
			<button
				class:active={store.activeFilters.ageMode === "strict"}
				onclick={() => setAgeMode("strict")}
			>
				Strict
			</button>
		</div>
		{#if store.activeFilters.ageMode !== "off"}
			<div class="age-slider">
				<div class="age-slider-label">
					<span>Max age</span>
					<strong>{draftMaxAge}+</strong>
				</div>
				<input
					type="range"
					min={AGE_FILTER_MIN}
					max={AGE_FILTER_MAX}
					step={1}
					value={draftMaxAge}
					oninput={(e) => {
						draftMaxAge = Number(e.currentTarget.value);
					}}
					onchange={() => {
						store.activeFilters = {
							...store.activeFilters,
							maxAge: draftMaxAge,
						};
						window.scrollTo({ top: 0 });
					}}
				/>
			</div>
		{/if}
	</div>
	{#if filterableTags.length > 0}
		<h4 class="norm sm-caps">tags</h4>
		<div class="meta-filter">
			{#each filterableTags as t (t.id)}
				<div class="tri">
					<span title={t.name}>{t.name}</span>
					<SwitchTri
						value={tagTriValue(t.id)}
						onSwitch={(v) => tagSwitched(t.id, v)}
					/>
				</div>
			{/each}
		</div>
	{/if}
</Menu>

<style lang="scss">
	h4:not(:first-child) {
		margin-top: 8px;
		margin-bottom: 8px;
	}

	.title {
		display: flex;
		flex-flow: row;
		align-items: center;
		margin-bottom: 8px;
		gap: 5px;
		/* Always height of when clear filters btn is shown so there is no jump */
		min-height: 26px;

		button.plain {
			display: flex;
			align-items: center;
			justify-content: center;
			width: 28px;
			height: 26px;
			padding: 2px 3px;
			border-radius: 8px;

			&:first-of-type {
				margin-left: auto;
			}
		}
	}

	button.plain {
		text-transform: capitalize;
		position: relative;

		&.on::before {
			content: "\2713";
		}

		&::before {
			position: absolute;
			top: 4px;
			left: 7.5px;
			font-family:
				system-ui,
				-apple-system,
				BlinkMacSystemFont;
			font-size: 18px;
		}
	}

	.type-filter {
		display: flex;
		flex-flow: row;
		flex-wrap: wrap;
		gap: 3px;
		width: 100%;

		button {
			flex: 1 1 45%;
			/* The !important overrides the border-radius set in <Menu> on hover for all buttons. */
			border-radius: 10px !important;
		}
	}

	.age-filter {
		display: flex;
		flex-flow: column;
		gap: 8px;
	}

	.age-mode {
		display: flex;
		flex-flow: row;
		gap: 3px;
		width: 100%;

		button {
			flex: 1 1 0;
			padding: 6px 4px;
			font-size: 12px;
			white-space: nowrap;
			border-radius: 10px !important;
		}
	}

	.age-slider {
		display: flex;
		flex-flow: column;
		gap: 4px;

		.age-slider-label {
			display: flex;
			flex-flow: row;
			justify-content: space-between;
			align-items: center;
			font-size: 13px;
		}

		input[type="range"] {
			width: 100%;
			cursor: pointer;
			accent-color: $text-color;
		}
	}

	.meta-filter {
		display: flex;
		flex-flow: column;
		gap: 5px;
	}

	.tri {
		display: flex;
		flex-flow: row;
		align-items: center;
		gap: 5px;

		span {
			margin-right: auto;
			font-size: 14px;
			overflow: hidden;
			text-overflow: ellipsis;
			white-space: nowrap;
		}
	}
</style>
