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

	let friendData = $derived(data);

</script>


<Pending class="mb-3" socket={socket} pending={friendData.pending}/>

<Friends class="mt-3 mb-3" me={data.me} url={data.url} socket={socket} friends={friendData.friends} />


<Sent socket={socket} sent={friendData.sent} />


<AddFriends form={form} socket={socket}/>
