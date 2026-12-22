<script lang="ts">
	import type { Snippet } from "svelte";

	type AcceptedColor = "success" | "error";

	interface Props {
		body: string;
		bg?: AcceptedColor;
		icon?: Snippet;
		onClick?: () => void;
		title?: string;
		preserveCase?: boolean;
	}

	let {
		body,
		icon,
		bg,
		onClick,
		title,
		preserveCase = false,
	}: Props = $props();
</script>

{#if onClick}
	<button
		type="button"
		class="chip clickable"
		class:preserve-case={preserveCase}
		data-bg={bg}
		onclick={onClick}
		{title}
	>
		{#if icon}
			<span class="icon-wrap">
				{@render icon()}
			</span>
		{/if}
		<span>{body}</span>
		<span class="dismiss" aria-hidden="true">×</span>
	</button>
{:else}
	<div class="chip" class:preserve-case={preserveCase} data-bg={bg}>
		{#if icon}
			<span class="icon-wrap">
				{@render icon()}
			</span>
		{/if}
		<span>{body}</span>
	</div>
{/if}

<style lang="scss">
	.chip {
		display: flex;
		align-items: center;
		gap: 3px;
		border: none;
		border-radius: 10px;
		padding: 3px 7px;
		user-select: none;
		width: auto;
		min-width: 0;
		font-size: inherit;
		font-weight: inherit;
		text-transform: inherit;
		color: inherit;
		background-color: $accent-color;

		&.preserve-case {
			text-transform: none;
		}

		&.clickable {
			cursor: pointer;
			transition: opacity 150ms ease;

			&:hover {
				opacity: 0.85;
			}
		}

		&[data-bg="success"] {
			background-color: $success;
			color: white;
		}

		&[data-bg="error"] {
			background-color: $error;
			color: white;
		}

		.icon-wrap {
			display: flex;
		}

		.dismiss {
			margin-left: 2px;
			font-size: 14px;
			line-height: 1;
			opacity: 0.85;
		}
	}
</style>
