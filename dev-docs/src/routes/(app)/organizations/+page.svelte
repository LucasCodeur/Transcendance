<script lang="ts">
	import { Button } from "#lib/components/ui/button/index.ts";
	import QuestionMark from '@lucide/svelte/icons/question-mark';
	import * as Card from '#lib/components/ui/card/index.js';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Input } from '#lib/components/ui/input/index.ts';
	import { Label } from '#lib/components/ui/label/index.ts';
	import z from 'zod';
	import { enhance } from '$app/forms';
	import { orgaCreationSchema } from "#lib/schemas/orga.ts"
	import type { UserOrganization } from '#lib/interfaces/organizations/UserOrganization.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	let clientErrors = $state<Record<string, string[] | undefined>>({});
	// this will take error from form error (potentially returning from server)
	// and errors from ClientErrors (javascript part of forms)
	// so wether an error comes from the server or the client, we can display
	// it using an {#if ...}
	let errors = $derived<Record<string, string[] | undefined>>({
		...(form?.errors ?? {}),
		...clientErrors,
	});
</script>

<Card.Root class="mb-4">
	<Card.Header>
		<Card.Title>Your Organizations:</Card.Title>
		<Card.Description>Here you can see organizations you are part of !</Card.Description>
	</Card.Header>

	{#each data.organizations as organization}
			<Card.Content class="flex flex-col gap-4">
				<ul class="flex flex-col divide-y">
					<li class="flex flex-wrap items-center gap-3 py-3">
						<Button href="/organizations/{organization}">{organization}</Button>
						<!-- <Badge>coucou</Badge> -->
					</li>
				</ul>
			</Card.Content>
	{/each}
</Card.Root>

<!-- <div class="mb-5 rounded-sm p-2  border border-black"> -->
<!-- 	<p class="font-bold text-4xl"> Your Organizations: </p> -->
<!-- 	{#each data.organizations as organization} -->
<!-- 		<p class="ml-5 underline p-3"><a href="/organizations/{organization}"><Button>{organization}</Button></a></p> -->
<!-- 	{/each} -->
<!-- </div> -->


<Card.Root class="mb-4">
	<Card.Header>
		<Card.Title>Invitations</Card.Title>
		<Card.Description>Here you will see organizations which send you an invitation:</Card.Description>
	</Card.Header>
	{#each data.invitations as invitation}
		<Card.Content class="flex flex-col gap-4">
			<ul class="flex flex-col divide-y">
				<li class="flex flex-wrap items-center gap-3 py-3">
					<Button variant={'outline'} class="flex-1 font-medium">{invitation}</Button>
					<QuestionMark />

					<!-- <form method="POST" action="?/accept_deny" -->
					<!-- 	use:enhance={ ({ formData, cancel }) => { -->
					<!-- 		socket.emit("friend_accept_deny", Object.fromEntries(formData)) -->
					<!-- 		cancel(); -->
					<!-- 		return ; -->
					<!-- 	}} -->
					<!-- > -->
						<input class="hidden" name="type" value="accept" />
						<Button type="submit" name="organization" value={invitation} class="text-green-500" variant="outline">
							accept
						</Button>
					<!-- </form> -->

					<!-- <form method="POST" action="?/accept_deny" -->
					<!-- 	use:enhance={ ({ formData, cancel }) => { -->
					<!-- 		socket.emit("friend_accept_deny", Object.fromEntries(formData)) -->
					<!-- 		cancel(); -->
					<!-- 		return ; -->
					<!-- 	}} -->
					<!-- > -->
						<input class="hidden" name="type" value="deny" />
						<Button type="submit" name="organization" value={invitation} class="text-red-500 " variant="outline">
							deny
						</Button>
					<!-- </form> -->
				</li>
			</ul>
		</Card.Content>
	{/each}
</Card.Root>



<Card.Root class="mb-4">
	<Card.Header>
		<Card.Title>Create an organization:</Card.Title>
		<Card.Description>Here you can create a new organization</Card.Description>
	</Card.Header>

	<form
		method="POST"
		use:enhance={
			// use:enhance -> this activate javascript in forms 
			// formData: is dynamic object associated with the form 
			// cancel: a function to be called to avoid sending a  
			//		request to the server (for example in case some fields 
			// 		do not respect a certain condition) 
			({formData, cancel}) => {
				// Objec.fromEntries(): convert fromData information to an object
				// safeParse(): parse data from an object and check that it
				//		matches restriction from zod Scheme 
				const parsed = orgaCreationSchema.safeParse(Object.fromEntries(formData));

				if (!parsed.success) {
					clientErrors = z.flattenError(parsed.error).fieldErrors;
					console.log("clientErrors:");
					console.log(clientErrors);
					cancel();
				}
			}
		}
	>
	<Card.Content class="flex flex-col gap-4">
		<div class="flex flex-col gap-2">
				<Label for="orga_name">Name:</Label>
				<Input type="text" name="orga_name" id="orga_name" placeholder="new organization..."/>
				<Button type="submit">Create</Button>
				{#if errors.orga_name}
					<p class="m-2 text-red-600">Errors: {errors.orga_name}</p>
				{/if}
		</div>
	</Card.Content>
	</form>
</Card.Root>

<!-- <div class="mb-5 rounded-sm p-2  border border-black"> -->
<!-- 	<p class="font-bold text-4xl">Create an organization:</p> -->
<!-- 	<form -->
<!-- 		class="m-5" -->
<!-- 		method="POST" -->
<!-- 		use:enhance={ -->
<!-- 			// use:enhance -> this activate javascript in forms  -->
<!-- 			// formData: is dynamic object associated with the form  -->
<!-- 			// cancel: a function to be called to avoid sending a   -->
<!-- 			//		request to the server (for example in case some fields  -->
<!-- 			// 		do not respect a certain condition)  -->
<!-- 			({formData, cancel}) => { -->
<!-- 				// Objec.fromEntries(): convert fromData information to an object -->
<!-- 				// safeParse(): parse data from an object and check that it -->
<!-- 				//		matches restriction from zod Scheme  -->
<!-- 				const parsed = orgaCreationSchema.safeParse(Object.fromEntries(formData)); -->
<!---->
<!-- 				if (!parsed.success) { -->
<!-- 					clientErrors = z.flattenError(parsed.error).fieldErrors; -->
<!-- 					console.log("clientErrors:"); -->
<!-- 					console.log(clientErrors); -->
<!-- 					cancel(); -->
<!-- 				} -->
<!-- 			} -->
<!-- 		} -->
<!-- 	> -->
<!-- 		<label for="orga_name">name:</label> -->
<!-- 		<input type="text" name="orga_name" id="orga_name" /> -->
<!-- 		{#if errors.orga_name} -->
<!-- 			<p class="m-2 text-red-600">Errors: {errors.orga_name}</p> -->
<!-- 		{/if} -->
<!-- 	</form> -->
<!-- </div> -->
