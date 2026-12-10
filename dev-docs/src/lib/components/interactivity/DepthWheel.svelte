<script lang="ts">
	import { untrack } from 'svelte';
	import { Spring } from 'svelte/motion';
	import { ChevronUp, ChevronDown } from '@lucide/svelte';
	import { cn } from '#lib/utils';

	type Props = {
		value: number;
		min?: number;
		max?: number;
		itemHeight?: number;
		visible?: number;
		class?: string;
	};

	let {
		value = $bindable(),
		min = 1,
		max = 8,
		itemHeight = 24,
		visible = 2.5,
		class: className
	}: Props = $props();

	const position = new Spring(untrack(() => value), { stiffness: 0.18, damping: 0.55 });

	let drum = $state<HTMLDivElement>();
	let dragging = $state(false);
	let startY = 0;
	let startPosition = 0;
	let wheelAccumulated = 0;

	const values = $derived(Array.from({ length: max - min + 1 }, (_, i) => min + i));
	const height = $derived(itemHeight * (visible * 2 + 1));

	$effect(() => {
		const target = value;
		if (!untrack(() => dragging)) position.target = target;
	});

	function clamp(next: number): number {
		return Math.min(max, Math.max(min, next));
	}

	function setValue(next: number): void {
		value = clamp(Math.round(next));
		position.target = value;
	}

	function onpointerdown(event: PointerEvent): void {
		if (event.button !== 0) return;
		drum?.setPointerCapture(event.pointerId);
		dragging = true;
		startY = event.clientY;
		startPosition = position.current;
	}

	function onpointermove(event: PointerEvent): void {
		if (!dragging) return;
		const next = startPosition - (event.clientY - startY) / itemHeight;
		const soft = Math.min(max + 0.35, Math.max(min - 0.35, next));
		position.set(soft, { instant: true });
		const rounded = clamp(Math.round(soft));
		if (rounded !== value) value = rounded;
	}

	function onpointerup(event: PointerEvent): void {
		if (!dragging) return;
		dragging = false;
		drum?.releasePointerCapture(event.pointerId);

		if (Math.abs(event.clientY - startY) < 4 && drum) {
			const rect = drum.getBoundingClientRect();
			const offset = (event.clientY - (rect.top + rect.height / 2)) / itemHeight;
			setValue(startPosition + offset);
			return;
		}

		position.target = value;
	}

	function onwheel(event: WheelEvent): void {
		event.preventDefault();
		event.stopPropagation();
		wheelAccumulated += event.deltaMode === 1 ? event.deltaY * 40 : event.deltaY;
		if (Math.abs(wheelAccumulated) < 60) return;
		setValue(value + (wheelAccumulated > 0 ? 1 : -1));
		wheelAccumulated = 0;
	}

	function onkeydown(event: KeyboardEvent): void {
		const steps: Record<string, number> = { ArrowUp: -1, ArrowDown: 1, PageUp: -2, PageDown: 2 };
		if (event.key in steps) {
			event.preventDefault();
			setValue(value + steps[event.key]);
		} else if (event.key === 'Home') {
			event.preventDefault();
			setValue(min);
		} else if (event.key === 'End') {
			event.preventDefault();
			setValue(max);
		}
	}

	function wheelAttach(element: HTMLElement) {
		element.addEventListener('wheel', onwheel, { passive: false });
		return () => element.removeEventListener('wheel', onwheel);
	}

	function itemStyle(item: number): { transform: string; opacity: number; hidden: boolean } {
		const offset = item - position.current;
		const distance = Math.abs(offset);
		return {
			transform: `translateY(${offset * itemHeight}px) rotateX(${-offset * 22}deg) scale(${1 - distance * 0.07})`,
			opacity: Math.max(0, 1 - distance / (visible + 0.5)),
			hidden: distance > visible + 0.5
		};
	}
</script>

<div
	class={cn(
		'flex w-14 flex-col items-center gap-1 rounded-full border bg-background/70 py-2 shadow-lg backdrop-blur-md select-none',
		className
	)}
>

	<button
		type="button"
		class="flex size-7 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground disabled:opacity-30"
		aria-label="Decrease depth"
		disabled={value <= min}
		onclick={() => setValue(value - 1)}
	>
		<ChevronUp class="size-4" />
	</button>

	<div
		bind:this={drum}
		class={cn('relative w-full touch-none', dragging ? 'cursor-grabbing' : 'cursor-grab')}
		style:height="{height}px"
		style:perspective="320px"
		style:mask-image="linear-gradient(to bottom, transparent, black 30%, black 70%, transparent)"
		role="slider"
		tabindex="0"
		aria-label="depth"
		aria-valuemin={min}
		aria-valuemax={max}
		aria-valuenow={value}
		aria-orientation="vertical"
		{onpointerdown}
		{onpointermove}
		{onpointerup}
		onpointercancel={onpointerup}
		{onkeydown}
		{@attach wheelAttach}
	>
		<div
			class="pointer-events-none absolute inset-x-1.5 top-1/2 -translate-y-1/2 rounded-full border bg-accent/60"
			style:height="{itemHeight}px"
		></div>

		{#each values as item (item)}
			{@const style = itemStyle(item)}
			{#if !style.hidden}
				<div
					class={cn(
						'pointer-events-none absolute inset-x-0 top-1/2 flex items-center justify-center tabular-nums',
						item === value ? 'text-base font-semibold text-foreground' : 'text-sm text-muted-foreground'
					)}
					style:height="{itemHeight}px"
					style:margin-top="{-itemHeight / 2}px"
					style:transform={style.transform}
					style:opacity={style.opacity}
				>
					{item}
				</div>
			{/if}
		{/each}
	</div>

	<button
		type="button"
		class="flex size-7 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground disabled:opacity-30"
		aria-label="Increase depth"
		disabled={value >= max}
		onclick={() => setValue(value + 1)}
	>
		<ChevronDown class="size-4" />
	</button>
</div>
