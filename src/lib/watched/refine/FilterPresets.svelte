<script lang="ts">
	import Icon from "@/lib/Icon.svelte";
	import Modal from "@/lib/Modal.svelte";
	import {
		applyPresetToFilters,
		buildDefaultHouseholdPresets,
		createPresetFromFilters,
		deletePreset,
		isPresetActive,
		movePreset,
		refreshDefaultPresetDefinitions,
		updatePresetFilters,
		type FilterPreset,
	} from "@/lib/util/filterPresets";
	import { clearActiveFilters, store } from "@/store.svelte";
	import { onMount } from "svelte";

	const STORAGE_KEY = "watcharrFilterPresetsV1";

	let savedPresets: FilterPreset[] | null = $state(null);
	let lastSelectedPresetId: string | null = $state(null);
	let editMode = $state(false);
	let saveModalOpen = $state(false);
	let newViewName = $state("");

	let currentTags = $derived(store.tags ?? []);
	let defaultPresets = $derived(buildDefaultHouseholdPresets(currentTags));

	let presets = $derived(
		savedPresets
			? refreshDefaultPresetDefinitions(savedPresets, defaultPresets)
			: defaultPresets,
	);

	let activePreset = $derived(
		presets.find((p) => isPresetActive(store.activeFilters, p)),
	);

	let updatablePreset = $derived(
		lastSelectedPresetId && store.hasActiveFilters && !activePreset
			? presets.find((p) => p.id === lastSelectedPresetId)
			: undefined,
	);

	onMount(() => {
		try {
			const raw = localStorage.getItem(STORAGE_KEY);
			if (raw) {
				const parsed: unknown = JSON.parse(raw);
				if (Array.isArray(parsed)) {
					savedPresets = parsed as FilterPreset[];
				}
			}
		} catch (err) {
			console.warn("Failed to load filter presets:", err);
		}
	});

	function persistPresets(next: FilterPreset[]) {
		savedPresets = next;
		try {
			localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
		} catch (err) {
			console.warn("Failed to save filter presets:", err);
		}
	}

	function selectAll() {
		lastSelectedPresetId = null;
		clearActiveFilters();
		window.scrollTo({ top: 0 });
	}

	function selectPreset(p: FilterPreset) {
		if (editMode) {
			return;
		}
		if (isPresetActive(store.activeFilters, p)) {
			lastSelectedPresetId = null;
			clearActiveFilters();
		} else {
			lastSelectedPresetId = p.id;
			store.activeFilters = applyPresetToFilters(p);
		}
		window.scrollTo({ top: 0 });
	}

	function handleUpdateExisting() {
		if (!updatablePreset) {
			return;
		}
		const next = updatePresetFilters(
			presets,
			updatablePreset.id,
			store.activeFilters,
		);
		persistPresets(next);
	}

	function openSaveModal() {
		newViewName = "";
		saveModalOpen = true;
	}

	function handleSaveView() {
		const trimmed = newViewName.trim();
		if (!trimmed) {
			return;
		}
		const created = createPresetFromFilters(trimmed, store.activeFilters);
		persistPresets([...presets, created]);
		lastSelectedPresetId = created.id;
		saveModalOpen = false;
	}

	function handleMove(id: string, dir: "left" | "right") {
		persistPresets(movePreset(presets, id, dir));
	}

	function handleDelete(id: string) {
		if (lastSelectedPresetId === id) {
			lastSelectedPresetId = null;
		}
		persistPresets(deletePreset(presets, id));
	}

	function handleResetDefaults() {
		savedPresets = null;
		lastSelectedPresetId = null;
		editMode = false;
		try {
			localStorage.removeItem(STORAGE_KEY);
		} catch (err) {
			console.warn("Failed to reset filter presets:", err);
		}
	}
</script>

<div class="presets-bar">
	<div class="pills">
		<button
			type="button"
			class="pill"
			class:active={!store.hasActiveFilters}
			onclick={selectAll}
		>
			All
		</button>

		{#each presets as p, idx (p.id)}
			{@const active = activePreset?.id === p.id}
			{#if editMode}
				<div class="pill edit-pill">
					<button
						type="button"
						class="mini"
						disabled={idx === 0}
						title="Move left"
						onclick={() => handleMove(p.id, "left")}
					>
						‹
					</button>
					<span class="label">{p.name}</span>
					<button
						type="button"
						class="mini"
						disabled={idx === presets.length - 1}
						title="Move right"
						onclick={() => handleMove(p.id, "right")}
					>
						›
					</button>
					<button
						type="button"
						class="mini danger"
						title="Remove tab"
						onclick={() => handleDelete(p.id)}
					>
						×
					</button>
				</div>
			{:else}
				<button
					type="button"
					class="pill"
					class:active
					onclick={() => selectPreset(p)}
				>
					{p.name}
				</button>
			{/if}
		{/each}

		{#if updatablePreset && !editMode}
			<button
				type="button"
				class="pill save-pill"
				title="Overwrite this tab with current filters"
				onclick={handleUpdateExisting}
			>
				<Icon i="refresh" wh={14} />
				Update "{updatablePreset.name}"
			</button>
		{/if}

		{#if store.hasActiveFilters && !activePreset && !editMode}
			<button type="button" class="pill save-pill" onclick={openSaveModal}>
				<Icon i="add" wh={14} />
				{updatablePreset ? "Save New" : "Save View"}
			</button>
		{/if}

		{#if editMode}
			<button
				type="button"
				class="pill reset-pill"
				onclick={handleResetDefaults}
			>
				Reset Defaults
			</button>
		{/if}

		<button
			type="button"
			class="pill icon-pill"
			class:active={editMode}
			title={editMode ? "Done editing tabs" : "Customize tabs on this device"}
			onclick={() => (editMode = !editMode)}
		>
			<Icon i={editMode ? "check" : "pencil"} wh={14} />
		</button>
	</div>
</div>

{#if saveModalOpen}
	<Modal
		title="Save Filter View"
		desc="Save your current filters as a quick 1-tap tab on this device."
		maxWidth="380px"
		onClose={() => (saveModalOpen = false)}
	>
		<form
			class="save-form"
			onsubmit={(e) => {
				e.preventDefault();
				handleSaveView();
			}}
		>
			<input
				type="text"
				placeholder="e.g. Kids Tonight"
				maxlength="28"
				bind:value={newViewName}
			/>
			<button type="submit" disabled={!newViewName.trim()}>Save Tab</button>
		</form>
	</Modal>
{/if}

<style lang="scss">
	.presets-bar {
		width: 100%;
		padding: 6px 15px 4px 15px;
	}

	.pills {
		display: flex;
		flex-flow: row nowrap;
		align-items: center;
		gap: 6px;
		overflow-x: auto;
		scrollbar-width: none;
		padding-bottom: 4px;

		&::-webkit-scrollbar {
			display: none;
		}
	}

	.pill {
		display: inline-flex;
		align-items: center;
		gap: 5px;
		flex: 0 0 auto;
		width: auto;
		min-width: 0;
		height: 32px;
		padding: 4px 12px;
		border-radius: 999px;
		border: 2px solid $accent-color;
		background-color: $bg-color;
		color: $text-color;
		font-size: 13px;
		font-weight: 600;
		white-space: nowrap;
		cursor: pointer;
		transition:
			background-color 150ms ease,
			color 150ms ease,
			border-color 150ms ease;

		@media (hover: hover) and (pointer: fine) {
			&:not(.active):hover {
				border-color: $text-color;
				background-color: $accent-color;
			}
		}

		&.active {
			background-color: $text-color;
			border-color: $text-color;
			color: $bg-color;
		}
	}

	.save-pill,
	.reset-pill {
		border-style: dashed;
		border-color: $text-color;
	}

	.icon-pill {
		padding: 4px 9px;
		margin-left: auto;
	}

	.edit-pill {
		padding: 2px 6px;
		gap: 4px;
		border-color: $text-color;
		cursor: default;

		.label {
			padding: 0 2px;
		}

		button.mini {
			display: inline-flex;
			align-items: center;
			justify-content: center;
			width: 20px;
			height: 22px;
			min-width: 0;
			padding: 0;
			border: none;
			border-radius: 50%;
			background: transparent;
			color: inherit;
			font-size: 15px;
			line-height: 1;
			cursor: pointer;

			&:disabled {
				opacity: 0.3;
				cursor: default;
			}

			@media (hover: hover) and (pointer: fine) {
				&.danger:hover {
					background-color: $error;
					color: white;
				}
			}
		}
	}

	.save-form {
		display: flex;
		flex-flow: column;
		gap: 12px;
		margin-top: 8px;

		input {
			width: 100%;
			padding: 10px 12px;
			border: 2px solid $text-color;
			border-radius: 8px;
			background-color: $bg-color;
			color: $text-color;
			font-size: 15px;
		}
	}
</style>
