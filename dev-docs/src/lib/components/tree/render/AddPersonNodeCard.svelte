<svelte:options namespace="svg" />

<script lang="ts">
	import type { Person } from '#lib/schemas/gedcomSchema.ts';
	import * as Card from '#lib/components/ui/card';
	import { Button } from '#lib/components/ui/button';
	import { personCardWidth, personCardHeight } from '#lib/tree/constants.ts'
	import { cn } from '#lib/utils';

	type Props = {
		target?: string,
		focused?: boolean;
		width?: number;
		height?: number;
		onselect?: (person: Person) => void;
		onmore?: (person: Person) => void;
	};

	let { target, focused = false, width = personCardWidth, height = personCardHeight, onselect, onmore }: Props = $props();

	const margin = 4;

</script>

<!-- <foreignObject -->
<!-- 	x={-width / 2 - margin} -->
<!-- 	y={-height / 2 - margin} -->
<!-- 	width={width + margin * 2} -->
<!-- 	height={height + margin * 2}> -->
<!-- 	<div class="h-full w-full p-1"> -->
<!-- 		<Card.Root -->
<!-- 			class={cn( -->
<!-- 				'flex h-full flex-row items-center gap-1 rounded-lg py-0 pr-1 pl-3 shadow-sm transition-colors', -->
<!-- 				focused ? 'border-primary bg-primary text-primary-foreground' : 'hover:bg-accent' -->
<!-- 			)}> -->
<!-- 			<button -->
<!-- 				type="button" -->
<!-- 				class="min-w-0 flex-1 cursor-pointer rounded-md py-2 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring" -->
<!-- 				onclick={() => onselect?.(person)}> -->
<!-- 				<p class="truncate text-sm font-medium"> -->
<!-- 					{person.fullname} -->
<!-- 				</p> -->
<!-- 				<p class={cn('truncate text-xs', focused ? 'text-primary-foreground/70' : 'text-muted-foreground')}> -->
<!-- 					{person.birth?.date?.slice(0, 4)} - {person.death?.date?.slice(0, 4)} -->
<!-- 				</p> -->
<!-- 			</button> -->
<!-- 			<Button -->
<!-- 				variant="ghost" -->
<!-- 				size="icon" -->
<!-- 				aria-label="Person actions" -->
<!-- 				class={cn( -->
<!-- 					'size-7 shrink-0', -->
<!-- 					focused && 'text-primary-foreground hover:bg-primary-foreground/15 hover:text-primary-foreground' -->
<!-- 				)} -->
<!-- 				onclick={() => onmore?.(person)}> -->
<!-- 				... -->
<!-- 			</Button> -->
<!-- 		</Card.Root> -->
<!-- 	</div> -->
<!-- </foreignObject> -->

<foreignObject
	x={-width / 2 - margin}
	y={-height / 2 - margin}
	width={width + margin * 2}
	height={height + margin * 2}
	>
	{#if target === 'parent'}
		<Button variant="outline">+ parent</Button>
	{:else if target === 'child'}
		<Button variant="outline">+ child</Button>
	{/if}
</foreignObject>
