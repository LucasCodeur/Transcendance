<script lang="ts">
	import type { Family } from '#lib/schemas/gedcom/gedcomSchemas.ts';

	type Props = {
		family: Family;
	};

	let { family }: Props = $props();
</script>

<!-- <p>{person.fullname}</p> -->
