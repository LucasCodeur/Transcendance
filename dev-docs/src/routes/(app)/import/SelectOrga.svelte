<script lang="ts">
	import * as Card from '#lib/components/ui/card/index.js';
	import * as Select from '#lib/components/ui/select/index.ts' 
	import * as Field from "#lib/components/ui/field/index.js";
	import * as RadioGroup from "#lib/components/ui/radio-group/index.js";
	import { Label } from "#lib/components/ui/label/index.ts";
	import { Input } from "#lib/components/ui/input/index.ts";

	const { errors, orgasData } = $props();

	const orgas = [];
	//orgas.push({value: "select an organization", label:"select an organization"});
	for (const orgaData of orgasData) {
		if (orgaData.role === "owner")
			orgas.push({value: orgaData.orgaName, label: orgaData.orgaName});
	};

	let selectedOrga = $state();//$derived(orgas[0].value);
	let orgaOption = $state("new");
	let newOrgaName = $state("");
</script>


<div class="flex flex-col gap-3">
<Label  for="newTreeName">New tree's name:</Label>
<Input type="text" name="newTreeName" id="newTreeName" placeholder="enter tree name here..." />
{#if errors.newTreeName}
	<p class="w-100/100 text-red-600 mr-3 ml-3 mb-3">Error: {errors.newTreeName}</p>
{/if}
</div>



<Card.Root class="mt-4">
	<Card.Content class="flex flex-col gap-4">
	<p>Chose an option between one of both bellow :</p>
	{#if errors.orgaName}
		<p class="text-red-600 m-3">Error: {errors.orgaName}</p>
	{/if}
	</Card.Content>
</Card.Root>

<RadioGroup.Root bind:value={orgaOption} class="w-full">
<Card.Root class="w-100/100 mt-4">
	<Card.Header>
	<Field.Label for="newOrganization">
		<Field.Field orientation="horizontal">
			<Field.Content>
				<Field.Title>New Organization</Field.Title>
				<Field.Description>to create an org and import the tree in this new org</Field.Description>
			</Field.Content>
			<RadioGroup.Item value="new" id="newOrganization" />
		</Field.Field>
	</Field.Label>
	</Card.Header>

	<Card.Content class="flex flex-col gap-4">
{#if orgaOption === "existing"}
<Label class="opacity-25" for="newOrgaName">New organization's name:</Label>
<Input disabled type="text" name="orgaName" id="newOrgaName" placeholder="enter name here..." bind:value={newOrgaName}/>
{:else}
<input class="hidden" type="text" name="orgaOption" bind:value={orgaOption} />
<Label for="newOrgaName">New organization's name:</Label>
<Input type="text" name="orgaName" id="newOrgaName" bind:value={newOrgaName} placeholder="enter name here..."/>
{/if}

</Card.Content>
</Card.Root>

<Card.Root class="mt-4">
	<Card.Header>

	{#if orgas.length === 0 }
		<p class="text-red-600">Following option is not availaible: you have no organization in which you have permission to create a tree!</p>
	{/if}

	<Field.Label for="existingOrganization">
		<Field.Field orientation="horizontal">
			<Field.Content>
				{#if orgas.length === 0 }
				<Field.Title class="opacity-25">Existing Organization</Field.Title>
				<Field.Description class="opacity-25">to import tree in an existing org</Field.Description>
				{:else}
				<Field.Title>Existing Organization</Field.Title>
				<Field.Description>to import tree in an existing org</Field.Description>
				{/if}
			</Field.Content>
		{#if orgas.length === 0 }
			<RadioGroup.Item disabled value="existing" id="existingOrganization" />
		{:else}
			<RadioGroup.Item  value="existing" id="existingOrganization" />
		{/if}
		</Field.Field>
	</Field.Label>
	</Card.Header>


	<Card.Content class="flex flex-col gap-4">
{#if orgaOption === "existing"}
<input class="hidden" type="text" name="orgaOption" bind:value={orgaOption} />
<Select.Root type="single" name="orgaName" items={orgas} bind:value={selectedOrga}>
	<Select.Trigger class="w-full">
		<Select.Value placeholder="Select an organization" />
	</Select.Trigger>
	<Select.Content>
		<Select.Group>
			<Select.Label>Roles</Select.Label>
			{#each orgas as orga (orga.value)}
				<Select.Item value={orga.value} label={orga.label}>
					{orga.label}
				</Select.Item>
			{/each}
		</Select.Group>
	</Select.Content>
</Select.Root>
{:else}
<Select.Root disabled type="single" name="orgaName" items={orgas} bind:value={selectedOrga}>
	<Select.Trigger class="w-full">
		<Select.Value placeholder="Select an organization" />
	</Select.Trigger>
	<Select.Content>
		<Select.Group>
			<Select.Label>Roles</Select.Label>
			{#each orgas as orga (orga.value)}
				<Select.Item value={orga.value} label={orga.label}>
					{orga.label}
				</Select.Item>
			{/each}
		</Select.Group>
	</Select.Content>
</Select.Root>
{/if}
	</Card.Content>

</Card.Root>
</RadioGroup.Root>
