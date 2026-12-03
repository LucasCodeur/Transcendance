<script lang="ts">
	import { Button } from "#lib/components/ui/button/index.ts";
	import * as Card from '#lib/components/ui/card/index.js';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Label } from '#lib/components/ui/label/index.ts';
	import QuestionMark from '@lucide/svelte/icons/question-mark';
	import { enhance } from '$app/forms';
    import { getContext } from "svelte";
    import type { Socket } from "socket.io-client";

	let { pending } = $props();

	const socket: Socket = getContext('friendSocket');

</script>

<Card.Root>
	<Card.Header>
		<Card.Title><h2>Pending friend requests</h2></Card.Title>
		<Card.Description>Here you will see friends which sent you requests</Card.Description>
	</Card.Header>

	{#if pending.length === 0}
		<Card.Content class="flex flex-col gap-4">
					<Label>No request pending...</Label>
		</Card.Content>
	{/if}

	{#each pending as pending_i}
		<Card.Content class="flex flex-col gap-4">
			<ul class="flex flex-col divide-y">
				<li class="flex flex-wrap items-center gap-3 py-3">
					<Button variant={'outline'} class="flex-1 font-medium">{pending_i}</Button>
					<QuestionMark />

					<form method="POST" action="?/accept_deny"
						use:enhance={ ({ formData, cancel }) => {
							socket.emit("friend_accept_deny", Object.fromEntries(formData))
							cancel();
							return ;
						}}
					>
						<input class="hidden" name="type" value="accept" />
						<Button type="submit" name="friend" value={pending_i} class="text-green-500" variant="outline">
							accept
						</Button>
					</form>

					<form method="POST" action="?/accept_deny"
						use:enhance={ ({ formData, cancel }) => {
							socket.emit("friend_accept_deny", Object.fromEntries(formData))
							cancel();
							return ;
						}}
					>
						<input class="hidden" name="type" value="deny" />
						<Button type="submit" name="friend" value={pending_i} class="text-red-500 " variant="outline">
							deny
						</Button>
					</form>
				</li>
			</ul>
		</Card.Content>
	{/each}
</Card.Root>
