<svelte:options namespace="svg" />

<script lang="ts">
	import type { Family } from '#lib/schemas/gedcomSchema.ts';

	type Props = {
		family: Family;
		radius?: number;
		fill?: string;
		stroke?: string;
		onselect?: (family: Family) => void;
	};

	let {
		family,
		radius = 5,
		fill = '#333',
		stroke = 'none',
		onselect
	}: Props = $props();

	function select()
	{
		onselect?.(family);
	}

	function onKeyDown(e: KeyboardEvent)
	{
		if (e.key === 'Enter' || e.key === ' ')
		{
			e.preventDefault();
			select();
		}
	}
</script>

{#if onselect}
	<g role="button" tabindex="0" aria-label="Famille" class="cursor-pointer" onclick={select} onkeydown={onKeyDown}>
		<circle r={radius * 2} fill="transparent" />
		<circle r={radius} {fill} {stroke} />
	</g>
{:else}
	<circle r={radius} {fill} {stroke} />
{/if}
