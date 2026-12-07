<svelte:options namespace="svg" />

<script lang="ts">
	import type { Family } from '#lib/schemas/gedcomSchema.ts';
	import {
		familyCardWidth,
		familyCardHeight
	} from '#lib/tree/constants.ts';

	import { Button } from '#lib/components/ui/button';
	import { cn } from '#lib/utils';

	type Props = {
		family: Family;
		width?: number;
		height?: number;
		onselect?: (family: Family) => void;
		onmore?: (family: Family) => void;
	};

	let { family, width = familyCardWidth, height = familyCardHeight, onselect, onmore }: Props = $props();

	const marriageYear = $derived(family.marriage?.date?.slice(0, 4));
	const divorceYear = $derived(family.divorce?.date?.slice(0, 4));
	const divorced = $derived(divorceYear !== undefined);

	const label = $derived(
		divorced ? `${marriageYear ?? '?'} - ${divorceYear}` : (marriageYear ?? '')
	);
</script>

<foreignObject x={-width / 2} y={-height / 2} {width} {height}>
	<div class="flex h-full w-full items-center justify-center">
		<div
			class={cn(
				'flex items-center gap-0.5 rounded-full border bg-background py-0.5 pr-0.5 shadow-sm',
				label ? 'pl-2.5' : 'pl-0.5',
				divorced ? 'border-dashed text-muted-foreground' : 'text-foreground'
			)}>
			{#if label}
				<button
					type="button"
					class="cursor-pointer rounded-full text-xs whitespace-nowrap outline-none focus-visible:ring-2 focus-visible:ring-ring"
					onclick={() => onselect?.(family)}>
					{label}
				</button>
			{/if}
			<Button
				variant="ghost"
				size="icon"
				aria-label="Family actions"
				class="size-5 rounded-full text-xs"
				onclick={() => onmore?.(family)}>
				...
			</Button>
		</div>
	</div>
</foreignObject>
