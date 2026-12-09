<script lang="ts">
	import './layout.css';
	import favicon from '#lib/assets/favicon.svg';
	import TreeDeciduousIcon from '@lucide/svelte/icons/tree-deciduous';
	import { ModeWatcher } from 'mode-watcher';
	import UserMenu from '#lib/components/UserMenu.svelte';
	import ThemeToggle from '#lib/components/ThemeToggle.svelte';
	import SettingsButton from '#lib/components/SettingsButton.svelte';
	import { Button } from '#lib/components/ui/button/index.ts';
	import * as DropdownMenu from '#lib/components/ui/dropdown-menu/index.ts';
	import type { LayoutProps } from './$types';

	let { children, data }: LayoutProps = $props();

	let selectedOrga = $state(data.organizations[0]);
	function switchOrga(orga: string)
	{
		selectedOrga = orga;
	}

</script>

<ModeWatcher />

<svelte:head>
	<link rel="icon" href={favicon} />
</svelte:head>

<!-- keyboard user -->
<a
	href="#main"
	class="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-background focus:px-3 focus:py-2 focus:text-sm focus:font-medium focus:ring-3 focus:ring-ring/50"
>
	Skip to main content
</a>
<div class="flex h-dvh flex-col overflow-hidden">
	<header class="z-40 shrink-0 border-b bg-background">
		<div class="mx-auto flex h-14 w-full items-center justify-between gap-4 px-4">
			<a 
				href="/"
				class="flex items-center gap-2 rounded-md font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
			>
				<TreeDeciduousIcon class="size-5" aria-hidden="true" />
				Genealogy
			</a>
			<div class="flex items-center gap-2">
				{#if data.user}
					<UserMenu user={data.user} />

					<DropdownMenu.Root> 
					<DropdownMenu.Trigger
						class="rounded-full outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
						{#snippet child({ props })}
							{#if selectedOrga}
								<Button {...props} variant="link">
									{selectedOrga.name}
								</Button>
							{:else}
								<Button {...props} variant="link"> <!--href="/organizations"-->
									Select organization
								</Button>
							{/if}
						{/snippet}
					</DropdownMenu.Trigger>
					<DropdownMenu.Content align="end" class="w-56">
					<DropdownMenu.Label class="flex w-[100%] items-center justify-between p-1"> 
						<span>My organisations</span>
						<SettingsButton href="/organizations" iconSize="size-4" />
					</DropdownMenu.Label>
					{#each data.organizations as orga}
						<DropdownMenu.Item>
						<button
						class="flex w-full items-center justify-between"
						onclick={() => switchOrga(orga)}>
							{ orga.name }
							{#if orga.id === selectedOrga.id }
                        	<span class="text-green-500">[selected]</span>
							{/if}
						<span>-></span>
						</button>
						</DropdownMenu.Item>
						<DropdownMenu.Separator />
					{/each}
					</DropdownMenu.Content>
					</DropdownMenu.Root>
					<!-- <Button href="/organizations" size="sm">Organizations</Button> -->

					<Button href="/friends" size="sm">Friends</Button>
					<Button href="/organizations" size="sm">Organizations</Button>
				{:else}
					<nav aria-label="Authentication" class="flex items-center gap-2">
						<Button href="/login" variant="ghost" size="sm">Log in</Button>
						<Button href="/register" size="sm">Sign up</Button>
						<!-- We can / should remove both line below ? -->
						<!-- <Button href="/organizations" size="sm">Organizations</Button> -->
						<!-- <Button href="/friends" size="sm">Friends</Button> -->
					</nav>
				{/if}
				<ThemeToggle />
			</div>
		</div>
	</header>

	<!-- <main id="main" tabindex="-1" class="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden outline-none"> -->
	<main id="main" tabindex="-1" class="mx-auto w-full max-w-5xl flex-1 px-4 py-10 outline-none">
		{@render children()}
	</main>
</div>
