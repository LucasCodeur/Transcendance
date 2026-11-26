<script lang="ts">
	import { Button } from "#lib/components/ui/button/index.ts";
	import Friends from "./friends.svelte"
	import AddFriends from "./addFriends.svelte"
	import Pending from "./pending.svelte"
	import Sent from "./sent.svelte"

	import { io } from 'socket.io-client';

	interface Friend {
		pending: string[],
		friends: string[],
		sent: string[],
	}

	import type { PageProps } from './$types';
	let { data, form }: PageProps = $props();

	const	socket = $state(io());

	let friendData = $state(data);

	socket.on("pending_friend_request_success", (successData) => {
		if (friendData.pending.includes(successData.newFriend) === false) {
			friendData.pending.push(successData.newFriend);
		}
	})

	socket.on("friend_accept_deny_success", (successData) => {
		if (successData.type === 'deny') {
			removeElem(friendData.pending, successData.friendName);
			removeElem(friendData.sent, successData.friendName);
			removeElem(friendData.friends, successData.friendName);
		}

		if (successData.type === 'accept') {
			removeElem(friendData.pending, successData.friendName);
			removeElem(friendData.sent, successData.friendName);
			if (friendData.friends.includes(successData.friendName) === false) {
				friendData.friends.push(successData.friendName);
			}
		}
	});
	
	function removeElem(arr: string[], elem: string) {
		const index = arr.indexOf(elem);
		if (index > -1) {
			arr.splice(elem, 1);
		}
	}
</script>

<!-- <button onclick={() => {friendData.pending.push("ahah"); friendData.pending = friendData.pending; console.log("friendData.pending:"); console.log(friendData.pending);} }>click me</button> -->

<Pending class="mb-3" socket={socket} pending={friendData.pending}/>

<Friends class="mt-3 mb-3" me={data.me} url={data.url} socket={socket} friends={friendData.friends} />


<Sent socket={socket} sent={friendData.sent} />


<AddFriends form={form} socket={socket}/>
