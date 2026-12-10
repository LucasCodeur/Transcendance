<script lang="ts">
	import { untrack } from 'svelte';
	import { Button } from '#lib/components/ui/button';
	import { Crosshair, UserPlus, Pencil, Baby, ArrowLeft, Trash2 } from '@lucide/svelte';
	import type { Tree, TreeLink } from '#lib/tree/types.ts';
	import type { Person, Family } from '#lib/schemas/gedcom/gedcomSchemas.ts';
	import { buildTreeIndex } from '#lib/tree/treeIndex.ts';
	import { buildGraphData } from '#lib/tree/graph.ts';
	import { computeSimulation } from '#lib/tree/simulation.ts';
	import { Viewport } from '#lib/tree/viewPort.svelte.ts';
	import { LayoutAnimator, type VisibleNode, type VisibleLink } from '#lib/tree/layoutAnimator.svelte.ts';
	import { longPress } from '#lib/tree/palette.ts';
	import {
		personCardWidth,
		personCardHeight,
		paletteZoom,
		minDepth,
		maxDepth,
		depthWheelThreshold,
		baseScale,
		paletteThickness,
		paletteMinRadius,
		paletteBlur
	} from '#lib/tree/constants.ts';
	import PersonNodeCard from './PersonNodeCard.svelte';
	import FamilyNodeCard from './FamilyNodeCard.svelte';
	import DepthWheel from '#lib/components/interactivity/DepthWheel.svelte';
	import TreePalette, { type PaletteAction } from '#lib/components/interactivity/NodePalette.svelte';
	import InteractivityDialog, {
		type InteractivityTarget
	} from '#lib/components/interactivity/InteractivityDialog.svelte';

	type Props = {
		tree: Tree;
		focusedIndividual: Person;
		interactive: boolean;
	};

	let { tree, focusedIndividual, interactive }: Props = $props();

	let width = $state(0);
	let height = $state(0);

	const viewport = new Viewport();

	let depth = $state(1);

	function changeDepth(step: number): void {
		depth = Math.min(maxDepth, Math.max(minDepth, depth + step));
	}

	function depthWheel(svg: SVGSVGElement) {
		let accumulated = 0;

		function onwheel(event: WheelEvent): void {
			if (!event.shiftKey) return;
			event.preventDefault();
			const delta = event.deltaY || event.deltaX;
			accumulated += event.deltaMode === 1 ? delta * 40 : delta;
			if (Math.abs(accumulated) < depthWheelThreshold) return;
			changeDepth(accumulated > 0 ? 1 : -1);
			accumulated = 0;
		}

		svg.addEventListener('wheel', onwheel, { passive: false });
		return () => svg.removeEventListener('wheel', onwheel);
	}

	const index = $derived(buildTreeIndex(tree));
	const graph = $derived(buildGraphData(index, focusedIndividual, depth));
	const simulation = $derived(computeSimulation(graph, focusedIndividual.gedcomId));

	const animator = new LayoutAnimator();
	let pendingShift = { x: 0, y: 0 };

	$effect(() => {
		const { nodes, links } = simulation;
		untrack(() => {
			animator.update(nodes, links, pendingShift);
			pendingShift = { x: 0, y: 0 };
		});
	});

	$effect(() => () => animator.stop());

	const linkStrokeColor: Record<TreeLink['type'], string> = {
		parent: 'blue',
		child: 'green'
	};

	let lastFocused = $state<Person | null>(null);

	function focusOn(person: Person): void {
		const node = simulation.nodes.find((n) => n.id === person.gedcomId);
		if (lastFocused === person)
		{
			lastFocused = null
		}
		else if (focusedIndividual !== person)
		{
			lastFocused = focusedIndividual;
			if (node) pendingShift = { x: node.x, y: node.y };
			focusedIndividual = person;
		}
		if (node) viewport.slideTo(node.x, node.y);
		else viewport.reset();
	}

	let paletteNodeId = $state<string | null>(null);
	let interactivityTarget = $state<InteractivityTarget | null>(null);

	const paletteNode = $derived(simulation.nodes.find((n) => n.id === paletteNodeId));

	const palettePosition = $derived(
		paletteNode
			? {
				x: width / 2 + baseScale * (viewport.x + viewport.k * paletteNode.x),
				y: height / 2 + baseScale * (viewport.y + viewport.k * paletteNode.y)
			}
			: null
	);

	const paletteInner = $derived.by(() => {
		if (paletteNode?.type !== 'person') return paletteMinRadius;
		const scale = baseScale * viewport.k;
		const diagonal = Math.hypot((personCardWidth * scale) / 2, (personCardHeight * scale) / 2);
		return Math.max(paletteMinRadius, diagonal + 16);
	});

	let beforePalette = { x: 1,  y: 1, k: 1 };

	function openPalette(id: string): void {
		const node = simulation.nodes.find((n) => n.id === id);
		if (!node || !interactive) return;
		beforePalette = { x: viewport.x, y: viewport.y, k: viewport.k };
		paletteNodeId = id;
		viewport.locked = true;
		viewport.centerOn(node.x, node.y, Math.max(viewport.k, paletteZoom));
	}

	function closePalette(): void {
		const node = paletteNode;
		paletteNodeId = null;
		viewport.locked = false;
		if (node) {
			viewport.centerOn(
				-beforePalette.x / beforePalette.k,
				-beforePalette.y / beforePalette.k,
				beforePalette.k
			);
		}
	}

	const viewBox = $derived(
		`${-width / (2 * baseScale)} ${-height / (2 * baseScale)} ${width / baseScale} ${height / baseScale}`
	);

	const highlightedNode = $derived(animator.nodes.find((n) => n.id === paletteNodeId));

	const highlightedLinks = $derived(
		paletteNodeId ? animator.links.filter((l) => l.source === paletteNodeId || l.target === paletteNodeId) : []
	);

	const paletteActions = $derived.by((): PaletteAction[] => {
		if (!paletteNode) return [];
		if (paletteNode.type === 'family') {
			const family = paletteNode.ref as Family;
			return [
				{ id: 'child', label: 'Child', icon: Baby, onselect: () => console.log('add child', family.gedcomId) },
				{ id: 'spouse', label: 'Spouse', icon: UserPlus, onselect: () => console.log('add spouse', family.gedcomId) },
				{ id: 'edit', label: 'Edit', icon: Pencil, onselect: () => (interactivityTarget = { type: 'family', family }) },
				{
					id: 'delete',
					label: 'Delete',
					icon: Trash2,
					danger: true,
					confirmTitle: 'Are you sure to delete this family ?',
					confirmDescription: 'Persons will not be deleted, only their family link.',
					onselect: () => console.log('delete', family.gedcomId)
				}
			];
		}
		const person = paletteNode.ref as Person;
		return [
			{ id: 'focus', label: 'Focus', icon: Crosshair, onselect: () => focusOn(person) },
			{ id: 'add', label: 'Add', icon: UserPlus, onselect: () => console.log('add', person.gedcomId) },
			{ id: 'edit', label: 'Edit', icon: Pencil, onselect: () => (interactivityTarget = { type: 'person', person }) },
			{
				id: 'delete',
				label: 'Delete',
				icon: Trash2,
				danger: true,
				confirmTitle: `Are you sure to delete ${person.fullname ?? 'cette personne'} ?`,
				onselect: () => console.log('delete', person.gedcomId)
			}
		];
	});
</script>

<div
	class="relative h-full w-full overflow-hidden"
	bind:clientWidth={width}
	bind:clientHeight={height}
>
	<div class="absolute z-10 flex-column items-center gap-2 p-2">
		<Button variant="outline" size="sm" onclick={() => focusOn(focusedIndividual)}><Crosshair/></Button>
		{#if lastFocused}
			<Button variant="outline" size="sm" onclick={() => focusOn(lastFocused)}><ArrowLeft/></Button>
		{/if}
	</div>

	{#if interactive}
		<DepthWheel
			bind:value={depth}
			min={minDepth}
			max={maxDepth}
			class="absolute top-1/2 right-4 z-10 -translate-y-1/2"
		/>
	{/if}

	{#snippet link(l: VisibleLink)}
		<line
			x1={l.x1}
			y1={l.y1}
			x2={l.x2}
			y2={l.y2}
			stroke={linkStrokeColor[l.type]}
			stroke-width="2"
			opacity={l.opacity}
		/>
	{/snippet}

	{#snippet card(n: VisibleNode)}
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
	{/snippet}

	<svg
		{width}
		{height}
		{viewBox}
		class="block cursor-grab select-none transition-[filter] duration-150"
		class:cursor-grabbing={viewport.isPanning}
		style:filter={paletteNodeId ? `blur(${paletteBlur}px)` : 'none'}
		{@attach viewport.attach}
		{@attach depthWheel}
	>
		<g transform={viewport.transform}>
			{#each animator.links as l (l.key)}
				{@render link(l)}
			{/each}

			{#each animator.nodes as n (n.id)}
				<g
					transform="translate({n.x} {n.y})"
					opacity={n.opacity}
					style:pointer-events={n.exiting ? 'none' : undefined}
					data-node
					{@attach longPress(() => openPalette(n.id))}
				>
					{@render card(n)}
				</g>
			{/each}
		</g>
	</svg>

	{#if palettePosition && paletteActions.length > 0}
		<TreePalette
			x={palettePosition.x}
			y={palettePosition.y}
			actions={paletteActions}
			innerRadius={paletteInner}
			onclose={closePalette}
		/>

		<svg
			{width}
			{height}
			{viewBox}
			class="pointer-events-none absolute inset-0 z-[25]"
			style:clip-path="circle({paletteInner}px at {palettePosition.x}px {palettePosition.y}px)"
		>
			<g transform={viewport.transform}>
				{#each highlightedLinks as l (l.key)}
					{@render link(l)}
				{/each}
				{#if highlightedNode}
					<g transform="translate({highlightedNode.x} {highlightedNode.y})">
						{@render card(highlightedNode)}
					</g>
				{/if}
			</g>
		</svg>
	{/if}

	<InteractivityDialog target={interactivityTarget} onclose={() => (interactivityTarget = null)} />
</div>
