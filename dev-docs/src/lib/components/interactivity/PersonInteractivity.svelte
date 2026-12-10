<script lang="ts" module>
	export type PersonData = {
		id?: string;
		gedcomId?: string | null;
		gender?: string | null;
		fullName?: string | null;
		givenName?: string | null;
		surName?: string | null;
		nickName?: string | null;
		maidenName?: string | null;
		marriedName?: string | null;
		birthDate?: string | null;
		birthPlace?: string | null;
		deceased?: boolean | null;
		deathDate?: string | null;
		deathPlace?: string | null;
		occupation?: string | null;
		occuDate?: string | null;
		occuDeath?: string | null;
		resiDate?: string | null;
		resiPlace?: string | null;
		resiAddress?: string | null;
		resiCity?: string | null;
		resiPost?: string | null;
		resiCountry?: string | null;
	};

	type Source = Record<string, unknown>;

	function read(source: Source, ...paths: string[]): unknown {
		for (const path of paths) {
			let value: unknown = source;
			for (const key of path.split('.')) {
				value = value && typeof value === 'object' ? (value as Source)[key] : undefined;
			}
			if (Array.isArray(value)) value = value[0];
			if (value !== undefined && value !== null && value !== '') return value;
		}
		return null;
	}

	function readText(source: Source, ...paths: string[]): string | null {
		const value = read(source, ...paths);
		return value === null ? null : String(value);
	}

	export function toPersonData(input: object): PersonData {
		const source = input as Source;
		return {
			id: readText(source, 'id') ?? undefined,
			gedcomId: readText(source, 'gedcomId'),
			gender: readText(source, 'gender'),
			fullName: readText(source, 'fullName', 'fullname'),
			givenName: readText(source, 'givenName', 'givenname'),
			surName: readText(source, 'surName', 'surname'),
			nickName: readText(source, 'nickName', 'nickname'),
			maidenName: readText(source, 'maidenName', 'maidenname'),
			marriedName: readText(source, 'marriedName', 'marriedname'),
			birthDate: readText(source, 'birthDate', 'birth.date'),
			birthPlace: readText(source, 'birthPlace', 'birth.place'),
			deceased: (read(source, 'deceased') as boolean | null) ?? (read(source, 'deathDate', 'death') !== null),
			deathDate: readText(source, 'deathDate', 'death.date'),
			deathPlace: readText(source, 'deathPlace', 'death.place'),
			occupation: readText(source, 'occupation', 'occupations'),
			occuDate: readText(source, 'occuDate'),
			occuDeath: readText(source, 'occuDeath'),
			resiDate: readText(source, 'resiDate'),
			resiPlace: readText(source, 'resiPlace'),
			resiAddress: readText(source, 'resiAddress'),
			resiCity: readText(source, 'resiCity'),
			resiPost: readText(source, 'resiPost'),
			resiCountry: readText(source, 'resiCountry')
		};
	}
</script>

<script lang="ts">
	import { Button } from '#lib/components/ui/button';
	import { Input } from '#lib/components/ui/input';
	import { Label } from '#lib/components/ui/label';
	import { Checkbox } from '#lib/components/ui/checkbox';
	import * as Select from '#lib/components/ui/select';

	type Props = {
		person: object;
		onsave?: (person: PersonData) => void;
		oncancel?: () => void;
	};

	let { person: input, onsave, oncancel }: Props = $props();

	const person = $derived(toPersonData(input));

	type TextKey =
		| 'fullName'
		| 'givenName'
		| 'surName'
		| 'nickName'
		| 'maidenName'
		| 'marriedName'
		| 'birthPlace'
		| 'deathPlace'
		| 'occupation'
		| 'occuDate'
		| 'occuDeath'
		| 'resiDate'
		| 'resiPlace'
		| 'resiAddress'
		| 'resiCity'
		| 'resiPost'
		| 'resiCountry';

	const genders = [
		{ value: 'M', label: 'Male' },
		{ value: 'F', label: 'Female' },
		{ value: 'U', label: 'Unknown' }
	];

	function toDateInput(value?: string | null): string {
		const match = value?.match(/^\d{4}-\d{2}-\d{2}/);
		return match ? match[0] : '';
	}

	function initial() {
		return {
			gender: person.gender ?? 'U',
			fullName: person.fullName ?? '',
			givenName: person.givenName ?? '',
			surName: person.surName ?? '',
			nickName: person.nickName ?? '',
			maidenName: person.maidenName ?? '',
			marriedName: person.marriedName ?? '',
			birthDate: toDateInput(person.birthDate),
			birthPlace: person.birthPlace ?? '',
			deceased: person.deceased ?? false,
			deathDate: toDateInput(person.deathDate),
			deathPlace: person.deathPlace ?? '',
			occupation: person.occupation ?? '',
			occuDate: person.occuDate ?? '',
			occuDeath: person.occuDeath ?? '',
			resiDate: person.resiDate ?? '',
			resiPlace: person.resiPlace ?? '',
			resiAddress: person.resiAddress ?? '',
			resiCity: person.resiCity ?? '',
			resiPost: person.resiPost ?? '',
			resiCountry: person.resiCountry ?? ''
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
			...person,
			gender: form.gender,
			fullName: text(form.fullName),
			givenName: text(form.givenName),
			surName: text(form.surName),
			nickName: text(form.nickName),
			maidenName: text(form.maidenName),
			marriedName: text(form.marriedName),
			birthDate: toTimestamp(form.birthDate),
			birthPlace: text(form.birthPlace),
			deceased: form.deceased,
			deathDate: form.deceased ? toTimestamp(form.deathDate) : null,
			deathPlace: form.deceased ? text(form.deathPlace) : null,
			occupation: text(form.occupation),
			occuDate: text(form.occuDate),
			occuDeath: text(form.occuDeath),
			resiDate: text(form.resiDate),
			resiPlace: text(form.resiPlace),
			resiAddress: text(form.resiAddress),
			resiCity: text(form.resiCity),
			resiPost: text(form.resiPost),
			resiCountry: text(form.resiCountry)
		});
	}

	function cancel(): void {
		form = initial();
		oncancel?.();
	}
</script>

{#snippet field(key: TextKey, label: string)}
	<div class="grid gap-1.5">
		<Label for="{id}-{key}">{label}</Label>
		<Input id="{id}-{key}" bind:value={form[key]} />
	</div>
{/snippet}

{#snippet date(key: 'birthDate' | 'deathDate', label: string)}
	<div class="grid gap-1.5">
		<Label for="{id}-{key}">{label}</Label>
		<Input id="{id}-{key}" type="date" bind:value={form[key]} />
	</div>
{/snippet}

<form class="grid gap-6" onsubmit={save}>
	<section class="grid gap-3">
		<h3 class="text-sm font-medium">Identity</h3>
		<div class="grid gap-3 sm:grid-cols-2">
			{@render field('givenName', 'Given name(s)')}
			{@render field('surName', 'Surname')}
			{@render field('fullName', 'Full name')}
			{@render field('nickName', 'Nickname')}
			{@render field('maidenName', 'Maiden name')}
			{@render field('marriedName', 'Married name')}

			<div class="grid gap-1.5">
				<Label for="{id}-gender">Gender</Label>
				<Select.Root type="single" bind:value={form.gender}>
					<Select.Trigger id="{id}-gender" class="w-full">
						{genders.find((gender) => gender.value === form.gender)?.label ?? 'Unknown'}
					</Select.Trigger>
					<Select.Content>
						{#each genders as gender (gender.value)}
							<Select.Item value={gender.value} label={gender.label} />
						{/each}
					</Select.Content>
				</Select.Root>
			</div>

			{#if person.gedcomId}
				<div class="grid gap-1.5">
					<Label for="{id}-gedcomId">GEDCOM ID</Label>
					<Input id="{id}-gedcomId" value={person.gedcomId} readonly disabled />
				</div>
			{/if}
		</div>
	</section>

	<section class="grid gap-3">
		<h3 class="text-sm font-medium">Birth</h3>
		<div class="grid gap-3 sm:grid-cols-2">
			{@render date('birthDate', 'Date')}
			{@render field('birthPlace', 'Place')}
		</div>
	</section>

	<section class="grid gap-3">
		<div class="flex items-center gap-2">
			<Checkbox id="{id}-deceased" bind:checked={form.deceased} />
			<Label for="{id}-deceased">Deceased</Label>
		</div>
		{#if form.deceased}
			<div class="grid gap-3 sm:grid-cols-2">
				{@render date('deathDate', 'Date of death')}
				{@render field('deathPlace', 'Place of death')}
			</div>
		{/if}
	</section>

	<section class="grid gap-3">
		<h3 class="text-sm font-medium">Occupation</h3>
		<div class="grid gap-3 sm:grid-cols-3">
			{@render field('occupation', 'Occupation')}
			{@render field('occuDate', 'Start')}
			{@render field('occuDeath', 'End')}
		</div>
	</section>

	<section class="grid gap-3">
		<h3 class="text-sm font-medium">Residence</h3>
		<div class="grid gap-3 sm:grid-cols-2">
			{@render field('resiDate', 'Date')}
			{@render field('resiPlace', 'Place')}
			{@render field('resiAddress', 'Address')}
			{@render field('resiCity', 'City')}
			{@render field('resiPost', 'Postal code')}
			{@render field('resiCountry', 'Country')}
		</div>
	</section>

	<div class="flex justify-end gap-2">
		<Button type="button" variant="outline" onclick={cancel}>Cancel</Button>
		<Button type="submit">Save</Button>
	</div>
</form>
