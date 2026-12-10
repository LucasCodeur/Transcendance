<script lang="ts">
	import { Button } from "#lib/components/ui/button/index.ts";
	import * as Select from '#lib/components/ui/select/index.ts' 

	const roles = [
		{ value: "owner", label: "owner" },
		{ value: "editor", label: "editor" },
		{ value: "contributor", label: "contributor" },
		{ value: "viewer", label: "viewer" },
	];

	let { originRole } = $props();

	let selectedRole = $derived(originRole);
	let eheh="disabled"
</script>

<Select.Root type="single" name="role" items={roles} bind:value={selectedRole}>
	<Select.Trigger class="w-full max-w-48">
		<Select.Value placeholder="Select a role" />
	</Select.Trigger>
	<Select.Content>
		<Select.Group>
			<Select.Label>Roles</Select.Label>
			{#each roles as role (role.value)}
				<Select.Item value={role.value} label={role.label}>
					{role.label}
				</Select.Item>
			{/each}
		</Select.Group>
	</Select.Content>
</Select.Root>
{#if selectedRole !== originRole }
	<Button  type="submit">apply</Button>
{:else}
	<Button disabled type="submit">apply</Button>
{/if}
