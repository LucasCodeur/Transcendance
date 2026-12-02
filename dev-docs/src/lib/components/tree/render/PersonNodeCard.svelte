<svelte:options namespace="svg" />

<script lang="ts">
	import type { Person } from '#lib/schemas/gedcomSchema.ts';

	type Props = {
		person: Person;
		focused?: boolean;
		width?: number;
		height?: number;
		radius?: number;
		fill?: string;
		focusedFill?: string;
		stroke?: string;
		focusedStroke?: string;
		textColor?: string;
		focusedTextColor?: string;
		fontSize?: number;
		onselect?: (person: Person) => void;
	};

	let {
		person,
		focused = false,
		width = 110,
		height = 40,
		radius = 6,
		fill = 'white',
		focusedFill = 'blue',
		stroke = '#333',
		focusedStroke = '#333',
		textColor = 'blue',
		focusedTextColor = 'white',
		fontSize = 12,
		onselect
	}: Props = $props();

	function select()
	{
		onselect?.(person);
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

<g role="button" tabindex="0" aria-label={person.fullname} class="cursor-pointer" onclick={select} onkeydown={onKeyDown}>
	<rect
		x={-width / 2}
		y={-height / 2}
		{width}
		{height}
		rx={radius}
		fill={focused ? focusedFill : fill}
		stroke={focused ? focusedStroke : stroke} />
	<text text-anchor="middle" dy="0.35em" font-size={fontSize} fill={focused ? focusedTextColor : textColor}>
		{person.fullname}
	</text>
</g>
