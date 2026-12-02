<script lang="ts">
	import CalendarIcon from '@lucide/svelte/icons/calendar';
	import PencilIcon from '@lucide/svelte/icons/pencil';
	import { getInitials } from '#lib/initials.ts';
	import { mediaUrl } from '#lib/media.ts';
	import * as Avatar from '#lib/components/ui/avatar/index.ts';
	import { Button } from '#lib/components/ui/button/index.ts';
	import * as Card from '#lib/components/ui/card/index.ts';
	import { formatHandle, } from '#lib/handle.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	let profile = $derived(data.profile);
	const initials = $derived(getInitials(profile.displayName));
	const memberSince = $derived(
		new Intl.DateTimeFormat('en', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(profile.createdAt)
	);
	const description = $derived(data.profile.bio ? data.profile.bio.slice(0, 160) : `${profile.displayName} is a member of Genealogy.`)
</script>

<svelte:head>
	<title>{formatHandle(profile)} · Genealogy</title>
	<meta name="description" content={description} />
</svelte:head>

<div class="mx-auto flex w-full max-w-2xl flex-col gap-6">
	<Card.Root>
		<Card.Content class="flex flex-col gap-6 sm:flex-row sm:items-start">
			<Avatar.Root class="size-24 shrink-0">
				<Avatar.Image src={profile.avatarId ? mediaUrl(profile.avatarId) : undefined} alt="" />
				<Avatar.Fallback class="text-2xl">{initials}</Avatar.Fallback>
			</Avatar.Root>
			
			<div class="flex min-w-0 flex-1 flex-col gap-3">
				<div class="flex flex-wrap items-start justify-between gap-3">
					<div class="flex min-w-0 flex-col gap-1">
						<h1 class="text-2xl font-semibold tracking-tight break-words">{profile.displayName}<span class="font-normal text-muted-foreground">#{profile.tag}</h1>
						<p class="flex items-center gap-1.5 text-sm text-muted-foreground">
							<CalendarIcon class="size-4" aria-hidden="true" />
							Member since {memberSince}
						</p>
					</div>
					<div class="flex flex-wrap gap-2">
						{#if data.isOwnProfile}
							<Button href="/account" variant="outline" size="sm">
								<PencilIcon aria-hidden="true" />Edit profile
							</Button>
						{/if}
					</div>
				</div>
				
				<section aria-labelledby="about-heading" class="flex flex-col gap-1">
					<h2 id="about-heading" class="text-sm font-medium">About</h2>
					{#if profile.bio}
						<p class="text-sm break-words whitespace-pre-line">{profile.bio}</p>
					{:else}
						<p class="text-sm text-muted-foreground">No bio yet.</p>
					{/if}
				</section>
			</div>
		</Card.Content>
	</Card.Root>
</div>
