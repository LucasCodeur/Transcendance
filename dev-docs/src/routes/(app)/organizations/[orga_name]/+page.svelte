<script lang="ts">
	import { Button } from "#lib/components/ui/button/index.ts";
	import * as Card from '#lib/components/ui/card/index.js';
	import { enhance } from '$app/forms';
	import SelectRole from "./SelectRole.svelte";
	import { Input } from '#lib/components/ui/input/index.ts';
	import { Label } from '#lib/components/ui/label/index.ts';
	import { memberInviteScheme } from '#lib/schemas/orga.ts';
	import { newTreeScheme } from "#lib/schemas/trees.ts";
	import { z } from "zod";
	import { type OneOrganizationData } from "./types.ts";
    import { tree } from "d3-hierarchy";

	type Props = {
		data: OneOrganizationData;
		form: any;
	}
	let { data, form }: Props = $props();

	let webSocketErrors = $state<Record<string, string[] | undefined>>({});
	let clientErrors = $state<Record<string, string[] | undefined>>({});
	let errors = $derived<Record<string, string[] | undefined>>({
		...(form?.errors ?? {}),
		...clientErrors,
		...webSocketErrors,
	});

</script>

<h1 class="font-bold text-4xl mb-10">{data.name}</h1>

<Card.Root class="mb-4">
	<Card.Header>
		<Card.Title>Member(s) in this organization:</Card.Title>
		<Card.Description>Here you can see member(s) of this organization</Card.Description>
	</Card.Header>

	{#each data.users as user}
		<Card.Content class="flex flex-col gap-4">
			<ul class="flex flex-col divide-y">
				<li class="flex flex-wrap justify-between items-center gap-3 py-3">

					<p>
					{#if data.me && user.name === data.me.name}
						<span class="underline font-bold">
							{user.name}</span> (you) are currently <span class="underline font-bold">{user.role}</span>
					{:else}
						<span class="underline font-bold">
							{user.name}</span> is currently <span class="underline font-bold">{user.role}</span>
					{/if}
					</p>
					{#if data.me && (user.name !== data.me.name && ( data.me.role === "owner" ))}
						<div class="flex gap-2">
							{#if user.role !== "invited"}
							<form class="flex" method="POST" action="?/changeRole" use:enhance={({formData, cancel})=>{
								return;
							}}>
								<input type="text" class="hidden" name="memberName" bind:value={user.name} />
								<SelectRole originRole={user.role}></SelectRole>
							</form>
							{/if}
							<form method="POST" action="?/removeMember">
								<input class="hidden"  name="memberName" bind:value={user.name} />
								<Button type="submit" variant="outline" class="text-red-500">remove</Button>
							</form>
						</div>
					{/if}
				</li>
			</ul>
		</Card.Content>
	{/each}
</Card.Root>

<Card.Root class="mb-4">
	<Card.Header>
		<Card.Title>Trees</Card.Title>
		<Card.Description>Here are the trees in this organization:</Card.Description>
	</Card.Header>


	<Card.Content>
	{#if data.trees.length === 0}
		<p>They are currently no tree in this organization...</p>
	{:else}
		<ul class="flex flex-col divide-y">
			{#each data.trees as tree}
			<li class="flex flex-wrap justify-between items-center gap-3 py-3">
				<Button href="/tree/{tree.id}">{tree.name}</Button>
				{#if data.me && (data.me.role === "owner" || data.me.role === "editor")}
					<form>
						<input class="hidden" name="treeId" bind:value={tree.id} />
						<Button variant="outline" class="text-red-500" type="submit">delete</Button>
					</form>
				{/if}
			</li>
			{/each}
		</ul>
	{/if}
	</Card.Content>

	{#if data.me && (data.me.role === "owner" || data.me.role === "editor")}
	<Card.Root class="m-4 border-4">
		<Card.Header>
			<Card.Title>New Tree:</Card.Title>
			<Card.Description>Here you can create a new tree</Card.Description>
		</Card.Header>

		<Card.Content class="flex flex-col gap-4">
			<form
			method="POST"
			action="?/newTree"
			use:enhance={({ formData, cancel }) => {
				const parsed = newTreeScheme.safeParse(Object.fromEntries(formData));
				if (!parsed.success) {
					clientErrors = z.flattenError(parsed.error).fieldErrors;
					cancel();
					return ;
				}
				return;
			}}
			>
				<div class="flex flex-col gap-2">
					<Label for="">New tree's name:</Label>
					<Input type="text" id="newTreeName" name="newTreeName" placeholder="new tree ..."  />
					<Button type="submit">Create</Button>
					{#if errors.newTreeName}
						<p class="text-red-600 m-3">Error: {errors.newTreeName}</p>
					{/if}
				</div>
			</form>
		</Card.Content>
	</Card.Root>
	{/if}
</Card.Root>


{console.log("errors:")}
{console.log(errors)}
{#if data.me && (data.me.role === "owner" || data.me.role === "editor")}
<Card.Root class="mb-4">
	<Card.Header>
		<Card.Title>Invite members:</Card.Title>
		<Card.Description>Here you can invite people to the organization</Card.Description>
	</Card.Header>

	<Card.Content>
		<form
			method="POST"
			action="?/inviteMember"
			use:enhance={ ({formData, cancel}) => {
				const parsed = memberInviteScheme.safeParse(Object.fromEntries(formData));
				if (!parsed.success) {
					clientErrors = z.flattenError(parsed.error).fieldErrors;
					cancel();
				}
				else {
					clientErrors = {}; // clears potential previous errors
				}
				return ;
			}}
		>
			<div class="flex flex-col gap-2">
				<Label for="">Member to invite:</Label>
				<Input type="text" id="newMemberName" name="newMemberName" placeholder="enter member name here"  />
				<Button type="submit">Invite</Button>
			</div>
			{#if errors.newMemberName}
				<p class="text-red-600 m-3">Error: {errors.newMemberName}</p>
			{/if}
		</form>
	</Card.Content>

</Card.Root>
{/if}


