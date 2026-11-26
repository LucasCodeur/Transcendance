<script lang="ts">
	import SettingsIcon from '@lucide/svelte/icons/settings';
	import { Button } from '#lib/components/ui/button/index.ts';

	type Props = {
		href: string;
		iconSize?: string;
	};

	let { href, iconSize="size-5" }: Props = $props();
</script>

<Button variant="ghost" size="icon" href={href}>
	<SettingsIcon class={iconSize} aria-hidden="true" />
	<span class="sr-only">Settings</span>
</Button>
