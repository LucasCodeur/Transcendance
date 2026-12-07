<script lang="ts">
	import type { Component } from 'svelte';

	export type PaletteAction = {
		id: string;
		label: string;
		icon?: Component;
		onselect: () => void;
	};

	import { fade, scale } from 'svelte/transition';

	type Props = {
		x: number;
		y: number;
		actions: [PaletteAction, PaletteAction, PaletteAction];
		onclose: () => void;
		innerRadius?: number;
		outerRadius?: number;
		gapDegrees?: number;
		reach?: number;
	};

	let {
		x,
		y,
		actions,
		onclose,
		innerRadius = 110,
		outerRadius = 170,
		gapDegrees = 4,
		reach = 60
	}: Props = $props();

	let svgElement = $state<SVGSVGElement>();
	let activeId = $state<string | null>(null);

	const step = $derived((2 * Math.PI) / actions.length);

	function polar(radius: number, angle: number): [number, number] {
		return [radius * Math.cos(angle), radius * Math.sin(angle)];
	}

	function sectorPath(start: number, end: number, inner: number, outer: number): string {
		const [x0, y0] = polar(outer, start);
		const [x1, y1] = polar(outer, end);
		const [x2, y2] = polar(inner, end);
		const [x3, y3] = polar(inner, start);
		const large = end - start > Math.PI ? 1 : 0;
		return `M${x0} ${y0} A${outer} ${outer} 0 ${large} 1 ${x1} ${y1} L${x2} ${y2} A${inner} ${inner} 0 ${large} 0 ${x3} ${y3} Z`;
	}

	const segments = $derived.by(() => {
		const gap = (gapDegrees * Math.PI) / 180;
		const middleRadius = (innerRadius + outerRadius) / 2;
		return actions.map((action, i) => {
			const middle = -Math.PI / 2 + i * step;
			const [labelX, labelY] = polar(middleRadius, middle);
			return {
				action,
				path: sectorPath(middle - step / 2 + gap / 2, middle + step / 2 - gap / 2, innerRadius, outerRadius),
				labelX,
				labelY
			};
		});
	});

	const mask = $derived(
		`radial-gradient(circle at ${x}px ${y}px, transparent ${innerRadius}px, black ${innerRadius + 1}px)`
	);

	function actionAt(clientX: number, clientY: number): PaletteAction | null {
		if (!svgElement) return null;
		const rect = svgElement.getBoundingClientRect();
		const dx = clientX - (rect.left + rect.width / 2);
		const dy = clientY - (rect.top + rect.height / 2);
		const distance = Math.hypot(dx, dy);
		if (distance < innerRadius || distance > outerRadius + reach) return null;
		const turn = 2 * Math.PI;
		const angle = (((Math.atan2(dy, dx) + Math.PI / 2 + step / 2) % turn) + turn) % turn;
		return actions[Math.floor(angle / step)] ?? null;
	}

	function select(action: PaletteAction): void {
		action.onselect();
		onclose();
	}

	function onpointermove(event: PointerEvent): void {
		activeId = actionAt(event.clientX, event.clientY)?.id ?? null;
	}

	function onpointerup(event: PointerEvent): void {
		const action = actionAt(event.clientX, event.clientY);
		if (action) select(action);
	}

	function onkeydown(event: KeyboardEvent, action: PaletteAction): void {
		if (event.key === 'Enter' || event.key === ' ') {
			event.preventDefault();
			select(action);
		}
	}
</script>

<svelte:window
	{onpointermove}
	{onpointerup}
	onkeydown={(e) => e.key === 'Escape' && onclose()}
/>

<div
	class="absolute inset-0 z-20 bg-background/30 backdrop-blur-sm"
	style="mask-image: {mask}; -webkit-mask-image: {mask};"
	onpointerdown={onclose}
	transition:fade={{ duration: 150 }}
	aria-hidden="true"
></div>

<svg
	bind:this={svgElement}
	class="absolute z-30 overflow-visible"
	style:left="{x - outerRadius}px"
	style:top="{y - outerRadius}px"
	width={outerRadius * 2}
	height={outerRadius * 2}
	viewBox="{-outerRadius} {-outerRadius} {outerRadius * 2} {outerRadius * 2}"
	role="menu"
	transition:scale={{ duration: 150, start: 0.85 }}
>
	{#each segments as segment (segment.action.id)}
		{@const active = activeId === segment.action.id}
		<path
			d={segment.path}
			class="cursor-pointer stroke-border outline-none transition-colors focus-visible:fill-accent {active
				? 'fill-accent'
				: 'fill-popover'}"
			role="menuitem"
			tabindex="0"
			aria-label={segment.action.label}
			onkeydown={(e) => onkeydown(e, segment.action)}
		/>
		<g
			class="pointer-events-none {active
				? 'fill-accent-foreground text-accent-foreground'
				: 'fill-popover-foreground text-popover-foreground'}"
			transform="translate({segment.labelX} {segment.labelY})"
		>
			{#if segment.action.icon}
				<segment.action.icon x={-9} y={-18} width={18} height={18} />
			{/if}
			<text y={segment.action.icon ? 14 : 4} text-anchor="middle" class="text-xs font-medium">
				{segment.action.label}
			</text>
		</g>
	{/each}
</svg>
