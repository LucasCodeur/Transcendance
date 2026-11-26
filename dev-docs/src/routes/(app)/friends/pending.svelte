<script lang="ts">
	import { Button } from "#lib/components/ui/button/index.ts";
	import * as Card from '#lib/components/ui/card/index.js';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Label } from '#lib/components/ui/label/index.ts';
	import QuestionMark from '@lucide/svelte/icons/question-mark';

	let { pending, socket } = $props();

	let pending_state = $state(pending);

	socket.on("pending_friend_request_success", async(successData) => {
		if (pending.includes(successData.newFriend) === false) {
			pending_state.push(successData.newFriend);
		}
	})
</script>


<Card.Root>
	<Card.Header>
		<Card.Title><h2>Pending friend requests</h2></Card.Title>
		<Card.Description>Here you will see friends which sent you requests</Card.Description>
	</Card.Header>

	{#if pending_state.length === 0}
		<Card.Content class="flex flex-col gap-4">
			<ul class="flex flex-col divide-y">
				<li class="flex flex-wrap items-center gap-3 py-3">
					<Label>No request pending...</Label>
				</li>
			</ul>
		</Card.Content>
	{/if}

	{#each pending_state as pending_i}
		<Card.Content class="flex flex-col gap-4">
			<ul class="flex flex-col divide-y">
				<li class="flex flex-wrap items-center gap-3 py-3">
					<Button variant={'outline'} class="flex-1 font-medium">{pending_i}</Button>
					<QuestionMark />

					<form method="POST" action="?/accept_deny">
						<input class="hidden" name="type" value="accept" />
						<Button type="submit" name="friend" value={pending_i} class="text-green-500" variant="outline">
							accept
						</Button>
					</form>

					<form method="POST" action="?/accept_deny">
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

<!-- all about pending friend request -->
<!-- <div class="mb-5 rounded-sm p-2  border border-black"> -->
<!-- 	<p class="font-bold text-4xl">Pending Friend request(s):</p> -->
<!-- 	{#if pending_state.length === 0} -->
<!-- 		<p class="mt-4 ml-4">No request pending...</p> -->
<!-- 	{/if} -->
<!-- 	{#each pending_state as pending_i} -->
<!-- 		<div class="m-5 flex justify-around"> -->
<!-- 				<p class="font-semibold mt-auto mb-auto text-center">{pending_i} sent you a friend request:</p> -->
<!---->
<!-- 				<form method="POST" action="?/accept_deny"> -->
<!-- 					<input class="hidden" name="type" value="accept" /> -->
<!-- 					<Button type="submit" name="friend" value={pending_i} class="text-green-500" variant="outline">accept</Button> -->
<!-- 				</form> -->
<!---->
<!-- 				<form method="POST" action="?/accept_deny"> -->
<!-- 					<input class="hidden" name="type" value="deny" /> -->
<!-- 					<Button type="submit" name="friend" value={pending_i} class="text-red-500 " variant="outline">deny</Button> -->
<!-- 				</form> -->
<!-- 		</div> -->
<!-- 	{/each} -->
<!-- </div> -->
