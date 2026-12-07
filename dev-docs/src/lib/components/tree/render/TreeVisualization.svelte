<script lang="ts">
	import { Button } from '#lib/components/ui/button';
	import { Crosshair, UserPlus, Pencil, Baby, ArrowLeft } from '@lucide/svelte';
	import type { Tree, TreeLink } from '#lib/tree/types.ts';
	import type { Person, Family } from '#lib/schemas/gedcom/gedcomSchemas.ts';
	import { buildTreeIndex } from '#lib/tree/treeIndex.ts';
	import { buildGraphData } from '#lib/tree/graph.ts';
	import { computeSimulation } from '#lib/tree/simulation.ts';
	import { Viewport } from '#lib/tree/viewPort.svelte.ts';
	import { longPress } from '#lib/tree/palette.ts';
	import { zoomStep, personCardWidth, paletteZoom } from '#lib/tree/constants.ts';
	import PersonNodeCard from './PersonNodeCard.svelte';
	import FamilyNodeCard from './FamilyNodeCard.svelte';
	import TreePalette, { type PaletteAction } from './NodePalette.svelte';

	type Props = {
		tree: Tree;
		focusedIndividual: Person;
		interactive: boolean;
	};

	let { tree, focusedIndividual, interactive }: Props = $props();

	let depth = $state(3);
	let width = $state(0);
	let height = $state(0);

	const index = $derived(buildTreeIndex(tree));
	const graph = $derived(buildGraphData(index, focusedIndividual, depth));
	const simulation = $derived(computeSimulation(graph, focusedIndividual.gedcomId));

	const viewport = new Viewport();

	const linkStrokeColor: Record<TreeLink['type'], string> = {
		parent: 'blue',
		child: 'green'
	};

	let lastFocused = $state<Person | null>(null);

	function focusOn(person: Person): void {
		const node = simulation.nodes.find((n) => n.id === person.gedcomId);
		if (lastFocused === person)
			lastFocused = null
		else
			lastFocused = focusedIndividual;
		focusedIndividual = person;
		if (node) viewport.slideTo(node.x, node.y);
		else viewport.reset();
	}

	let paletteNodeId = $state<string | null>(null);

	const paletteNode = $derived(simulation.nodes.find((n) => n.id === paletteNodeId));

	const palettePosition = $derived(
		paletteNode ? {
				x: width / 2 + viewport.x + viewport.k * paletteNode.x,
				y: height / 2 + viewport.y + viewport.k * paletteNode.y
		} : null
	);

	const paletteInner = $derived(viewport.k * (personCardWidth / 2) + 20);

	function openPalette(id: string): void {
		const node = simulation.nodes.find((n) => n.id === id);
		if (!node || !interactive) return;
		paletteNodeId = id;
		viewport.locked = true;
		viewport.centerOn(node.x, node.y, Math.max(viewport.k, paletteZoom));
	}

	function closePalette(): void {
		paletteNodeId = null;
		viewport.locked = false;
	}

	const paletteActions = $derived.by((): [PaletteAction, PaletteAction, PaletteAction] | null => {
		if (!paletteNode) return null;
		if (paletteNode.type === 'family') {
			const family = paletteNode.ref as Family;
			return [
				{ id: 'child', label: 'Enfant', icon: Baby, onselect: () => console.log('add child', family.gedcomId) },
				{ id: 'spouse', label: 'Conjoint', icon: UserPlus, onselect: () => console.log('add spouse', family.gedcomId) },
				{ id: 'edit', label: 'Modifier', icon: Pencil, onselect: () => console.log('edit', family.gedcomId) }
			];
		}
		const person = paletteNode.ref as Person;
		return [
			{ id: 'focus', label: 'Focus', icon: Crosshair, onselect: () => focusOn(person) },
			{ id: 'add', label: 'Ajouter', icon: UserPlus, onselect: () => console.log('add', person.gedcomId) },
			{ id: 'edit', label: 'Modifier', icon: Pencil, onselect: () => console.log('edit', person.gedcomId) }
		];
	});
</script>

<div class="relative h-full w-full overflow-hidden" bind:clientWidth={width} bind:clientHeight={height}>
	<div class="absolute z-10 flex w-full items-center gap-2 p-2">
		{#if interactive}
			<p class="text-green-500">INTERACTIVE</p>
			<span class="text-sm">Depth {depth}</span>
			<Button variant="outline" size="sm" onclick={() => (depth += 1)}>+</Button>
			<Button variant="outline" size="sm" onclick={() => (depth = Math.max(1, depth - 1))}>-</Button>
			{#if lastFocused}
				<Button variant="outline" size="sm" onclick={() => focusOn(lastFocused)}><ArrowLeft/></Button>
			{/if}
		{:else}
			<p class="text-red-500">NOT INTERACTIVE</p>
		{/if}
		<Button variant="outline" size="sm" onclick={() => focusOn(focusedIndividual)}><Crosshair/></Button>
	</div>

	<svg
		{width}
		{height}
		viewBox="{-width / 2} {-height / 2} {width} {height}"
		class="block cursor-grab select-none"
		class:cursor-grabbing={viewport.isPanning}
		{@attach viewport.attach}
	>
		<g transform={viewport.transform}>
			{#each simulation.links as l (l.key)}
				<line x1={l.x1} y1={l.y1} x2={l.x2} y2={l.y2} stroke={linkStrokeColor[l.type]} stroke-width="2" />
			{/each}

			{#each simulation.nodes as n (n.id)}
				<g
					transform="translate({n.x} {n.y})"
					data-node
					{@attach longPress(() => openPalette(n.id))}
				>
					{#if n.type === 'person'}
						<PersonNodeCard
							person={n.ref as Person}
							focused={n.id === focusedIndividual.gedcomId}
							{interactive}
							onselect={focusOn}
							onmore={() => openPalette(n.id)}
						/>
					{:else if n.type === 'family'}
						<FamilyNodeCard
							family={n.ref as Family}
							onselect={() => openPalette(n.id)}
							onmore={() => openPalette(n.id)}
						/>
					{/if}
				</g>
			{/each}
		</g>
	</svg>

	{#if palettePosition && paletteActions}
		<TreePalette
			x={palettePosition.x}
			y={palettePosition.y}
			actions={paletteActions}
			innerRadius={paletteInner}
			outerRadius={paletteInner + 60}
			onclose={closePalette}
		/>
	{/if}
</div>
