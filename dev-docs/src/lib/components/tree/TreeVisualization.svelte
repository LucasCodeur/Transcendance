<script lang="ts">
type Props = {
	interactive: boolean;
	treeId: string;
}

let { interactive = false, treeId }: Props = $props();

</script>

<p>I will preview tree with: { treeId }</p>

{#if interactive === true }
	<p>[INTERACTIVE]</p>
{:else}
	<p>[NOT INTERACTIVE]</p>
{/if}
