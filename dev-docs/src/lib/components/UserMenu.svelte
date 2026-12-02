<script lang="ts">
	import { enhance } from "$app/forms";
	import LogOutIcon from '@lucide/svelte/icons/log-out';
	import ShieldIcon from '@lucide/svelte/icons/shield';
	import UserRoundIcon from '@lucide/svelte/icons/user-round';
	import SettingsIcon from '@lucide/svelte/icons/settings';
	import { mediaUrl } from '#lib/media.ts';
	import { getInitials } from '#lib/initials.ts';
	import { formatHandle, profileUrl } from '#lib/handle.ts';
	import * as Avatar from '#lib/components/ui/avatar/index.ts';
	import * as DropdownMenu from '#lib/components/ui/dropdown-menu/index.ts';

	type Props = {
		user: {
			displayName: string;
			tag: string;
			email: string;
			avatarId: string | null;
			id: string;
		};
	};

	let { user }: Props = $props();

	const initials = $derived(getInitials(user.displayName));
</script>

<DropdownMenu.Root> 
	<DropdownMenu.Trigger
		class="rounded-full outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
	>
		<Avatar.Root aria-hidden="true">
			<!-- Keep Image mounted: an empty src resets the root status so the fallback shows again. -->
			<Avatar.Image src={user.avatarId ? mediaUrl(user.avatarId) : undefined} alt="" />
			<Avatar.Fallback>{initials}</Avatar.Fallback>
		</Avatar.Root>
		<span class="sr-only">Open user menu</span>
	</DropdownMenu.Trigger>

	<DropdownMenu.Content align="end" class="w-56">
		<DropdownMenu.Label class="flex flex-col gap-0.5"> 
			<span class="truncate text-sm font-medium text-foreground">{formatHandle(user)}</span>
			<span class="truncate font-normal">{user.email}</span>
		</DropdownMenu.Label>
		<DropdownMenu.Separator />
		<DropdownMenu.Item>
			{#snippet child({ props })}
				<a href={profileUrl(user)} {...props}><UserRoundIcon aria-hidden="true" />Profile</a>
			{/snippet}
		</DropdownMenu.Item>
		<DropdownMenu.Item>
			{#snippet child({ props })}
				<a href="/account" {...props}><SettingsIcon aria-hidden="true" />Account</a>
			{/snippet}
		</DropdownMenu.Item>
		<DropdownMenu.Item>
			{#snippet child({ props })}
				<a href="/account/security" {...props}><ShieldIcon aria-hidden="true" />Security</a>
			{/snippet}
		</DropdownMenu.Item>
		<DropdownMenu.Separator />
		<!-- Logout is a POST, never a link: a GET /logout could be triggered by another site. -->
		<form method="POST" action="/logout" use:enhance>
			<DropdownMenu.Item variant="destructive" class="w-full">
				{#snippet child({ props  })}
					<button type="submit" {...props}>
						<LogOutIcon aria-hidden="true" />Log out
					</button>
				{/snippet}
			</DropdownMenu.Item>
		</form>
	</DropdownMenu.Content>
</DropdownMenu.Root>
