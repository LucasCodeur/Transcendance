<script lang="ts">
	import { Button } from "#lib/components/ui/button/index.ts";
	import * as Card from '#lib/components/ui/card/index.js';
	import { enhance } from '$app/forms';
	import { Input } from '#lib/components/ui/input/index.ts';
	import { Label } from '#lib/components/ui/label/index.ts';

	let { data } = $props();

</script>

<h1 class="font-bold text-4xl mb-10">{data.name}</h1>

<Card.Root class="mb-4">
	<Card.Header>
		<Card.Title>Users in this organization:</Card.Title>
		<Card.Description>you will see members of this organization</Card.Description>
	</Card.Header>

	{#each data.users as user}
		<Card.Content class="flex flex-col gap-4">
			<ul class="flex flex-col divide-y">
				<li class="flex flex-wrap justify-between items-center gap-3 py-3">
					<p>
						<span class="underline font-bold">{user.name}{#if user.name === data.me.name}&nbsp;(you){/if}</span> is currently <span class="underline font-bold">{user.role}</span>
					</p>
					{#if user.name !== data.me.name}
						<p>
							<Button variant="outline" class="text-red-500">remove</Button>
						</p>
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

	<Card.Root class="m-4 border-4">
		<Card.Header>
			<Card.Title>New Tree:</Card.Title>
			<Card.Description>Here you can create a new tree</Card.Description>
		</Card.Header>

		<Card.Content class="flex flex-col gap-4">
			<form>
				<div class="flex flex-col gap-2">
					<Label for="">New tree's name:</Label>
					<Input type="text" id="newTreeName" name="newTreeName" placeholder="new tree ..."  />
					<Button type="submit">Create</Button>
				</div>
			</form>
		</Card.Content>
	
	</Card.Root>
</Card.Root>


{#if data.me.role === "owner" || data.me.role === "editor"}
<Card.Root class="mb-4">
	<Card.Header>
		<Card.Title>Invite members:</Card.Title>
		<Card.Description>Here you can invite people to the organization</Card.Description>
	</Card.Header>

	<Card.Content>
		<form
			method="POST"
			action="?/inviteMember"
		>
			<div class="flex flex-col gap-2">
				<Label for="">Member to add:</Label>
				<Input type="text" id="newMemberName" name="newMemberName" placeholder="new member ..."  />
				<Button type="submit">Invite</Button>
			</div>
		</form>
	</Card.Content>

</Card.Root>
{/if}


