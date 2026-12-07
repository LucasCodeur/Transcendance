<script lang="ts">
  import type { PageProps } from './$types';
  import { enhance } from '$app/forms';
  import type { PageData, ActionData } from '.$types';
  import { Input } from '#lib/components/ui/input/index.ts';
  import { Button } from '#lib/components/ui/button'
  import SelectOrga from "./SelectOrga.svelte";

  let files = $state<FileList | null>(null);
  let uploading = $state(false);
  let { data, form }: { form: ActionData } = $props();

  let clientErrors = $state<Record<string, string[] | undefined>>({});
  const errors = $derived<Record<string, string[] | undefined>>({
      ...(form?.errors ?? {}),
      ...clientErrors
  });

const MAX_GED_REQUEST_BYTES = 20000000;

</script>

{console.log("Data:")}
{console.log(data.orgaData)}
<div class="flex-column my-auto mx-auto">
	<div class="flex justify-around my-auto">
	<!-- <label for="file">Upload file:</label> -->

		<form 
		  method="POST" 
		  action="?/upload" 
		  enctype="multipart/form-data"
		  class="flex flex-col gap-3"
		  use:enhance={() => {
			uploading = true;

			return async ({ update }) => {
				await update();
				uploading = false;
		  	};
			}}
		>
			<Input type="file" name="file" bind:files class="mr-10" multiple/>
			<SelectOrga orgasData={data.orgaData}/>
			<Button type="submit" disabled={!files?.length || uploading}>
      			{uploading ? 'Uploading...' : 'Upload file'}
    		</Button>
		</form>
	</div>
	{#if files && files.length > 0}
		<div class="mt-2 align-center">
			{#each Array.from(files) as file}
				<div>
					<li>
						<span class="font-bold">{file.name}: </span>
						<span class="{file.size <= MAX_GED_REQUEST_BYTES
							? 'text-green-500'
							: 'text-red-500'}">
							{file.size / 1000 } MB
						</span>
						<span> / {MAX_GED_REQUEST_BYTES / 1000000} MB</span>
					</li>
				</div>
			{/each}
		</div>
	{/if}
</div>
{#if errors.file?.length}
  <ul>
  {#each errors.file as error}
    <li  role="alert" class="mt-4 rounded bg-red-50 px-3 py-2 text-sm text-red-800">{error}</li>
  {/each}
  </ul>
{/if}
