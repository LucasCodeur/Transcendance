<script lang="ts" module>
	export type FamilyData = {
		id?: string;
		gedcomId?: string | null;
		marriageDate?: string | null;
		marriagePlace?: string | null;
		divorceDate?: string | null;
		divorcePlace?: string | null;
	};

	type Source = Record<string, unknown>;

	function readText(source: Source, ...paths: string[]): string | null {
		for (const path of paths) {
			let value: unknown = source;
			for (const key of path.split('.')) {
				value = value && typeof value === 'object' ? (value as Source)[key] : undefined;
			}
			if (value !== undefined && value !== null && value !== '') return String(value);
		}
		return null;
	}

	export function toFamilyData(input: object): FamilyData {
		const source = input as Source;
		return {
			id: readText(source, 'id') ?? undefined,
			gedcomId: readText(source, 'gedcomId'),
			marriageDate: readText(source, 'marriageDate', 'marriage.date'),
			marriagePlace: readText(source, 'marriagePlace', 'marriage.place'),
			divorceDate: readText(source, 'divorceDate', 'divorce.date'),
			divorcePlace: readText(source, 'divorcePlace', 'divorce.place')
		};
	}
</script>

<script lang="ts">
	import { Button } from '#lib/components/ui/button';
	import { Input } from '#lib/components/ui/input';
	import { Label } from '#lib/components/ui/label';
	import { Checkbox } from '#lib/components/ui/checkbox';

	type Props = {
		family: object;
		onsave?: (family: FamilyData) => void;
		oncancel?: () => void;
	};

	let { family: input, onsave, oncancel }: Props = $props();

	const family = $derived(toFamilyData(input));

	function toDateInput(value?: string | null): string {
		const match = value?.match(/^\d{4}-\d{2}-\d{2}/);
		return match ? match[0] : '';
	}

	function initial() {
		return {
			marriageDate: toDateInput(family.marriageDate),
			marriagePlace: family.marriagePlace ?? '',
			divorced: Boolean(family.divorceDate != null || family.divorcePlace != null),
			divorceDate: toDateInput(family.divorceDate),
			divorcePlace: family.divorcePlace ?? ''
		};
	}

	let form = $state(initial());

	const id = $props.id();

	function text(value: string): string | null {
		const trimmed = value.trim();
		return trimmed === '' ? null : trimmed;
	}

	function toTimestamp(value: string): string | null {
		return value === '' ? null : new Date(`${value}T00:00:00Z`).toISOString();
	}

	function save(event: SubmitEvent): void {
		event.preventDefault();
		onsave?.({
			...family,
			marriageDate: toTimestamp(form.marriageDate),
			marriagePlace: text(form.marriagePlace),
			divorceDate: form.divorced ? toTimestamp(form.divorceDate) : null,
			divorcePlace: form.divorced ? text(form.divorcePlace) : null
		});
	}

	function cancel(): void {
		form = initial();
		oncancel?.();
	}
</script>

<form class="grid gap-6" onsubmit={save}>
	{#if family.gedcomId}
		<div class="grid gap-1.5 sm:w-1/2">
			<Label for="{id}-gedcomId">GEDCOM ID</Label>
			<Input id="{id}-gedcomId" value={family.gedcomId} readonly disabled />
		</div>
	{/if}

	<section class="grid gap-3">
		<h3 class="text-sm font-medium">Marriage</h3>
		<div class="grid gap-3 sm:grid-cols-2">
			<div class="grid gap-1.5">
				<Label for="{id}-marriageDate">Date</Label>
				<Input id="{id}-marriageDate" type="date" bind:value={form.marriageDate} />
			</div>
			<div class="grid gap-1.5">
				<Label for="{id}-marriagePlace">Place</Label>
				<Input id="{id}-marriagePlace" bind:value={form.marriagePlace} />
			</div>
		</div>
	</section>

	<section class="grid gap-3">
		<div class="flex items-center gap-2">
			<Checkbox id="{id}-divorced" bind:checked={form.divorced} />
			<Label for="{id}-divorced">Divorced</Label>
		</div>
		{#if form.divorced}
			<div class="grid gap-3 sm:grid-cols-2">
				<div class="grid gap-1.5">
					<Label for="{id}-divorceDate">Divorce date</Label>
					<Input id="{id}-divorceDate" type="date" bind:value={form.divorceDate} />
				</div>
				<div class="grid gap-1.5">
					<Label for="{id}-divorcePlace">Divorce place</Label>
					<Input id="{id}-divorcePlace" bind:value={form.divorcePlace} />
				</div>
			</div>
		{/if}
	</section>

	<div class="flex justify-end gap-2">
		<Button type="button" variant="outline" onclick={cancel}>Cancel</Button>
		<Button type="submit">Save</Button>
	</div>
</form>
