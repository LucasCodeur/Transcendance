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

	// A PROBLEM HERE, if it goes not through
	// websocket, forced to refresh to have updated data
	// to solve this, replace $state by $derived,
	// but then it is impossible to update 
	// friendData with websocket or button,
	// or it does not get rendered...
	// no clue how to solve this 
	let friendData = $state(data);

	socket.on("pending_friend_request_success", (successData) => {
		if (friendData.pending.includes(successData.newFriend) === false) {
			friendData.pending.push(successData.newFriend);
		}
	})

	socket.on("friend_accept_deny_success", (successData) => {
		console.log("friend_accept_deny_success");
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

	socket.on("friend_remove_success", (successData) => {
		removeElem(friendData.pending, successData.friendName);
		removeElem(friendData.sent, successData.friendName);
		removeElem(friendData.friends, successData.friendName);
	});
	
	function removeElem(arr: string[], elem: string) {
		const index = arr.indexOf(elem);
		if (index > -1) {
			arr.splice(elem, 1);
		}
	}
</script>


<Pending class="mb-3" socket={socket} pending={friendData.pending}/>

<Friends class="mt-3 mb-3" me={data.me} url={data.url} socket={socket} friends={friendData.friends} />

<Sent socket={socket} sent={friendData.sent} />

<AddFriends form={form} socket={socket}/>
