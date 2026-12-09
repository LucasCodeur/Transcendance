<script lang="ts">
	import type { Person } from '#lib/schemas/gedcom/gedcomSchemas.ts';

	type Props = {
		person: Person;
	};

	let { person }: Props = $props();
</script>

<p>{person.fullName}</p>
<input type='text'/>
