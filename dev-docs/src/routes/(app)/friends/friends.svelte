<script lang="ts">
	import { Input } from '#lib/components/ui/input/index.ts';
	import { enhance } from '$app/forms';
	import * as Card from '#lib/components/ui/card/index.js';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import Cross from '@lucide/svelte/icons/x';
	import * as Avatar from "#lib/components/ui/avatar/index.ts";
	import * as Bubble from "#lib/components/ui/bubble/index.ts";
 	import * as Message from "#lib/components/ui/message/index.ts";
	import { Button } from "#lib/components/ui/button/index.ts";
	import { sendMessageScheme } from "#lib/schemas/friend.ts";
	import { z } from "zod" ;
    import type { Socket } from 'socket.io-client';

	interface Messages {
		sender: string;
		receiver: string;
		date: string;
		content: string;
	}

	type MyProps = {
		me: string;
		friends: string[];
		url: string;
	}

	let { me, friends, url }: MyProps = $props();
	import { getContext } from 'svelte';
	const socket: Socket = getContext('friendSocket');

	let hidden=$state("hidden");
	let friendChat=$state("");
	let chat: HTMLElement | null;
	let chat_content: string = $state("");

	let		messages_data: Messages[] = $state([]);
	let		splitted_messages: Messages[][] = $state([]);
	let		align:"end" | "start" | undefined = $state(undefined);

	let clientErrors = $state({});
	let websocketErrors = $state({});
	// is any ok there ?
	let errors = $derived<Record<string, string[] | undefined>>({
		...websocketErrors,
		...clientErrors,
	})

	function toggle_chat_hidden() {
		if (hidden === "hidden")
			hidden = "";
		else
			hidden = "hidden";
	}

	function hide_chat(name:string) {
		friendChat="";
		hidden="hidden";
	}

	function show_chat(name:string) {
		friendChat = name;
		hidden="";
	}

	$effect( () => {
		if (chat)
			chat.scrollTo(0, chat.scrollHeight);
	});


	// function which split message per sender group
	// for displaying purposes
	function split_messages(messages_data: Messages[]) {
		if (messages_data.length === 0)
			return ;
		splitted_messages = [];
		let tmp_messages_block = [];
		tmp_messages_block.push(messages_data[0]);
		let last_sender = messages_data[0].sender;
		for (let i = 1; i < messages_data.length; i++) {
			if (messages_data[i].sender === last_sender) {
				tmp_messages_block.push(messages_data[i]);
			}
			else {
				splitted_messages.push(tmp_messages_block);
				tmp_messages_block = [messages_data[i]];
				last_sender = messages_data[i].sender;
			}
		}
		if (tmp_messages_block.length > 0)
			splitted_messages.push(tmp_messages_block);
	}

	socket.on("new_message_success", (successData:Messages) => {
		console.log("received event 'new_message_success'");
		websocketErrors = {};
		if (successData.sender === friendChat || successData.receiver === friendChat) {
			if (chat) {
				chat.scrollTo(0, chat.scrollHeight);
			}
			messages_data.push(successData);
			split_messages(messages_data);
		}
	});

	socket.on("new_message_error", (errorData) => {
		websocketErrors = errorData;
	})

	function align_to_empty() {
		align = "start";
	}
	function align_to_end(){
		align = "end";
	}

	async function handleMessages(friend: string) {
		const options: RequestInit = {
			method:"POST",
			credentials: "same-origin",
			headers: {
				"Content-type": "application/json",
			},
			body: JSON.stringify({from:me, to:friend}),
		};
		messages_data = [];
		splitted_messages = [];
		const messages_response = await fetch(url + "/getMessages", options);
		messages_data = await messages_response.json();

		split_messages(messages_data);

		show_chat(friend);
		if (chat) {
			console.log("we will scroll to end of chat");
			chat.scrollTo(0, chat.scrollHeight);
		}
		socket.on(friendChat, (data) => {
			console.log(`received a message from ${friendChat}`);
		});
	}

	/*
	async function getMessages<T>(): Promise<T> {
		const options  = {
			method:"POST",
			credentials: "same-origin",
			headers: {
				"Content-type": "application/json",
			},
			body: JSON.stringify({from:me, to:friend}),
		};

		const response = await fetch(url + "/getMessages", options);
		return await response.json() as T;
	}
	*/
</script>

<Card.Root class="mt-4">
	<Card.Header>
		<Card.Title><h2>Friends</h2></Card.Title>
		<Card.Description>Here you will see your current friends</Card.Description>
	</Card.Header>

	{#if friends.length === 0}
		<Card.Content class="flex flex-col gap-4">
			<ul class="flex flex-col divide-y">
				<li class="flex flex-wrap items-center gap-3 py-3">
					You currently have no friend.
				</li>
			</ul>
		</Card.Content>
	{/if}

	
	{#each friends as friend}
		<Card.Content class="flex flex-col gap-4">
			<ul class="flex flex-col divide-y">
				<li class="flex flex-wrap items-center gap-3 py-3">
				<Button 
				class="w-80/100" 
				variant="outline"
				onclick={async () => {
					errors = {};
					handleMessages(friend);
				}}>
					{friend}
				</Button>

				<form
				method="POST"
				action="?/removeFriend"
				use:enhance={ ({ formData, cancel }) => {
					socket.emit("friend_remove", Object.fromEntries(formData))
					cancel();
					return ;
				}}
				>
					<Button 
					type="submit"
					variant="outline" 
					class="text-red-500"
					> 
						remove
					</Button>
					<input class="hidden" name="friendName" value={friend} />
				</form>
				</li>
			</ul>
		</Card.Content>
	{/each}
</Card.Root>


<div class="border {hidden} fixed right-3 bottom-3 size-60/100 max-w-150 min-h-100">
<Card.Root class="border  flex justify-between flex-col pl-2 pr-2 h-100/100 ">
	<Card.Header>
		<Card.Title class="flex flex-wrap items-center align-middle  justify-between">
			<ul class="flex flex-col divide-y">
				chat with: {friendChat}
			</ul>
			<div>
				<Button onclick={toggle_chat_hidden}>
					<Cross />
				</Button>
			</div>
		</Card.Title>
	</Card.Header>

	<Card.Root class="border-blue-500 h-90/100">
		<div bind:this={chat} class="p-2 mt-0 mb-0 rounded-xl overflow-auto">

				{#if splitted_messages.length === 0}
					<div class="text-center">
						no message yet !
					</div>
				{:else}
		        <div class="flex w-full flex-col gap-6 py-12">
		                {#each splitted_messages as messages_block}
		                        {#if messages_block[0].sender === me}
		                                {align_to_end()}
		                        {:else}
		                                {align_to_empty()}
		                        {/if}
		                        <Message.Root align={align}>
		                        <Message.Avatar>
		                                <Avatar.Root>
		                                        <Avatar.Fallback>{messages_block[0].sender[0].toUpperCase()}</Avatar.Fallback>
		                                </Avatar.Root>
		                        </Message.Avatar>
		                        <Message.Content>
		                        {#each messages_block as message}
		                                <Bubble.Root variant="muted">
		                                        <Bubble.Content>{message.content}</Bubble.Content>
		                                </Bubble.Root>
		                        {/each}
		
		                        </Message.Content>
		                        </Message.Root>
		                {/each}
		        </div>
				{/if}
		</div>
	</Card.Root>

    {#if errors.content}
		<p class="text-red-600 m-3">Erros: {errors.content}</p>
	{/if}
	<form class="flex justify-between"
		method="POST"
		action="/AHAH"
		use:enhance={({formData, cancel}) => {
			const parsed = sendMessageScheme.safeParse(Object.fromEntries(formData));
			if (!parsed.success) {
				clientErrors = z.flattenError(parsed.error).fieldErrors;
				cancel();
				return ;
			}
	        socket.emit("send_message", {to:friendChat, content:chat_content});
			cancel();
			chat_content="";
			clientErrors={};
			return;
		}}
	>
			<input class="hidden" name="to" bind:value={friendChat} />
	        <Input name="content" bind:value={chat_content} class="rounded-xl w-80/100 bg-taupe-50" type="text" />
	        <Button
	        variant="outline"
	        type="submit">
	                send
	        </Button>
	</form>
</Card.Root>
</div>
