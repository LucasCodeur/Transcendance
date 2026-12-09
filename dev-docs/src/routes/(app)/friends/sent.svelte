<script lang="ts">
	import * as Card from '#lib/components/ui/card/index.js';
	import { Label } from '#lib/components/ui/label/index.ts';
    import { Socket } from 'socket.io-client';
    import { getContext } from 'svelte';

	let { sent } = $props();

	const socket: Socket = getContext('friendSocket');

	socket.on("friend_request_success", async(successData:{friendName: string, newFriend: string}) => {
		// only push if newFriend no in list)
		if (sent.includes(successData.newFriend) === false) {
			sent.push(successData.newFriend);
		}
	})
</script>

<Card.Root class="mt-4">
	<Card.Header>
		<Card.Title><h2>Sent friend requests</h2></Card.Title>
		<Card.Description>Here you will see friends requests you sent</Card.Description>
	</Card.Header>

	{#if sent.length === 0}
		<Card.Content>
			<ul class="flex flex-col divide-y">
				<li class="flex flex-wrap items-center gap-3 py-3">
					<p>You have not sent any friend request not accepted yet !</p>
				</li>
			</ul>
		</Card.Content>
	{/if}

	<Card.Content>
		<ul class="flex flex-col divide-y">
			{#each sent as sent_i}
				<li class="flex flex-wrap items-center gap-3 py-3">
					<Label>{sent_i} (waiting to be accept)</Label>
				</li>
			{/each}
		</ul>
	</Card.Content>
</Card.Root>
