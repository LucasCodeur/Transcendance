<svelte:options namespace="svg" />

<script lang="ts">
	import type { Family } from '#lib/schemas/gedcomSchema.ts';
	import { familyCardWidth, familyCardHeight } from '#lib/tree/constants.ts';
	import { Heart, HeartCrack, Link2, Baby, Ellipsis } from '@lucide/svelte';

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

	const married = $derived(family.marriage?.date?.raw !== null);
	const divorced = $derived(family.divorce?.date?.raw !== null);

	const marriageYear = $derived(family.marriage?.date?.raw.slice(-4));
	const divorceYear = $derived(family.divorce?.date?.raw.slice(-4));
	const marriageCity = $derived(family.marriage?.place?.split(',')[0]?.trim());

	const childCount = $derived(family.childGedcomIds?.length ?? family.childIds?.length ?? 0);

	const years = $derived.by(() => {
		if (divorced) return `${marriageYear ?? '?'} - ${divorceYear ?? '?'}`;
		return marriageYear ?? '';
	});

	const kind = $derived(divorced ? 'Divorced' : married ? 'Married' : 'Union');

	const details = $derived(
		[
			kind,
			family.marriage?.date && `Married ${family.marriage.date.raw}`,
			family.marriage?.place && `in ${family.marriage.place}`,
			family.divorce?.date && `Divorced ${family.divorce.date}`,
			family.divorce?.place && `in ${family.divorce.place}`,
			childCount > 0 && `${childCount} ${childCount > 1 ? 'children' : 'child'}`
		]
			.filter(Boolean)
			.join(' ')
	);
</script>

<foreignObject x={-width / 2} y={-height / 2} {width} {height}>
	<div class="flex h-full w-full items-center justify-center">
		<div
			title={details}
			class={cn(
				'flex cursor-default items-center gap-2 rounded-[22px] border bg-background py-2.5 px-3 text-xs shadow-sm',
				divorced ? 'border-dashed text-muted-foreground' : 'text-foreground'
			)}
		>
			<div class="flex min-w-0 flex-col gap-0.5">
				<div class="flex items-center gap-1.5">
					{#if divorced}
						<HeartCrack class="size-3 shrink-0" />
					{:else if married}
						<Heart class="size-3 shrink-0" />
					{:else}
						<Link2 class="size-3 shrink-0" />
					{/if}

					{#if years}
						<span class="shrink-0 font-medium tabular-nums">{years}</span>
					{/if}

					{#if marriageCity}
						<span class="max-w-24 truncate text-muted-foreground">{marriageCity}</span>
					{/if}
				</div>

				{#if childCount > 0}
					<div class="flex items-center gap-1.5 text-muted-foreground">
						<Baby class="size-3 shrink-0" />
						<span class="tabular-nums">{childCount} {childCount > 1 ? 'children' : 'child'}</span>
					</div>
				{/if}
			</div>

			<Button
				variant="ghost"
				size="icon"
				aria-label="Family actions"
				class="size-6 shrink-0 rounded-full"
				onclick={() => onmore?.(family)}
			>
				<Ellipsis class="size-3" />
			</Button>
		</div>
	</div>
</foreignObject>
