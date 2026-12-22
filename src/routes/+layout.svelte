<script lang="ts">
	import Notifications from "@/lib/Notifications.svelte";
	import { onMount } from "svelte";

	interface Props {
		children?: import("svelte").Snippet;
	}

	let { children }: Props = $props();

	function resetTooltipPos() {
		const t = document.getElementById("tooltip");
		if (t) {
			t.style.top = "0";
			t.style.left = "0";
		}
	}

	onMount(() => {
		window.addEventListener("resize", resetTooltipPos);

		if ("serviceWorker" in navigator) {
			navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch((e) => {
				console.warn("Service worker registration failed:", e);
			});
		}

		return () => {
			window.removeEventListener("resize", resetTooltipPos);
		};
	});
</script>

<div id="tooltip"></div>

<Notifications />

{@render children?.()}

<style lang="scss">
	@use "../styles/norm.scss";
</style>
