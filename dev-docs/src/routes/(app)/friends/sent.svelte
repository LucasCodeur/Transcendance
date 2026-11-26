<script lang="ts">
	import * as Card from '#lib/components/ui/card/index.js';
	import { Label } from '#lib/components/ui/label/index.ts';

	let { sent, socket } = $props();

	let sent_state = $state(sent);

	socket.on("send_friend_request_success", async(successData) => {
		// only push if newFriend no in list)
		if (sent_state.includes(successData.newFriend) === false) {
			sent_state.push(successData.newFriend);
		}
	})
</script>

<Card.Root class="mt-4">
	<Card.Header>
		<Card.Title><h2>Sent friend requests</h2></Card.Title>
		<Card.Description>Here you will see friends requests you sent</Card.Description>
	</Card.Header>

	{#if sent_state.length === 0}
		<Card.Content>
			<ul class="flex flex-col divide-y">
				<li class="flex flex-wrap items-center gap-3 py-3">
					<p>You have not sent any friend request not accepted yet !</p>
				</li>
			</ul>
		</Card.Content>
	{/if}

	{#each sent_state as sent_i}
		<Card.Content>
			<ul class="flex flex-col divide-y">
				<li class="flex flex-wrap items-center gap-3 py-3">
					<Label>{sent_i} (waiting to be accept)</Label>
				</li>
			</ul>
		</Card.Content>
	{/each}
</Card.Root>


<!-- all about sent_state friend request -->
<!-- <div class="mb-5 rounded-sm p-2  border border-black"> -->
<!-- 	<p class="font-bold text-4xl">Friend request(s) sent:</p> -->
<!-- 	{#if sent_state.length === 0} -->
<!-- 		<p class="mt-4 ml-4">You have not sent any friend request not accepted yet !</p> -->
<!-- 	{/if} -->
<!-- 	{#each sent_state as sent_i} -->
<!-- 		<p class="mt-4 ml-4">{sent_i} (waiting to be accept)</p> -->
<!-- 	{/each} -->
<!-- </div> -->
