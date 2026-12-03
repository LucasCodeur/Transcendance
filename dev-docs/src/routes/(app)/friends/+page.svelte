<script lang="ts">
	import Friends from "./friends.svelte"
	import AddFriends from "./addFriends.svelte"
	import Pending from "./pending.svelte"
	import Sent from "./sent.svelte"
	import { type FriendData } from "./types"

	import { io } from 'socket.io-client';


	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	import { setContext } from "svelte";
	const	socket = io();
	setContext('friendSocket', socket);

	// A PROBLEM HERE, if it goes not through
	// websocket, forced to refresh to have updated data
	// to solve this, replace $state by $derived,
	// but then it is impossible to update 
	// friendData with websocket or button,
	// or it does not get rendered...
	// no clue how to solve this 
	let friendData: FriendData = $state(data);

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
			arr.splice(index, 1);
		}
	}
</script>


<Pending pending={friendData.pending}/>

{#if data.me && data.url}
<Friends me={data.me} url={data.url} friends={friendData.friends} />
{/if}

<Sent sent={friendData.sent} />

<AddFriends form={form}/>
