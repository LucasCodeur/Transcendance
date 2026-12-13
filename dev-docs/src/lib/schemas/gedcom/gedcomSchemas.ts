import * as z from "zod";

const optionalText = z.string().trim().max(200);

const addressSchema = z.object({
  value: optionalText.nullish(),
  city: optionalText.nullish(),
  state: optionalText.nullish(),
  postalCode: optionalText.nullish(),
  country: optionalText.nullish(),
});

export type Address = z.infer<typeof addressSchema>;

export const geneaDateSchema = z.object({
  raw: z.string().min(1),

  qualifier: z
    .enum([
      "EXACT",
      "ABT",
      "CAL",
      "EST",
      "BEF",
      "AFT",
      "BET",
      "FROM",
      "TO",
      "FROM_TO",
      "INT",
      "PHRASE",
    ])
    .default("EXACT")
    .nullish(),

  calendar: z.string().trim().max(200),

  startDay: z.number().int().min(1).max(31).nullish(),
  startMonth: z.number().int().min(1).max(12).nullish(),
  startYear: z.number().int().nullish(),

  endDay: z.number().int().min(1).max(31).nullish(),
  endMonth: z.number().int().min(1).max(12).nullish(),
  endYear: z.number().int().nullish(),

  phrase: z.string().nullish(),
});

export type GeneaDate = z.infer<typeof geneaDateSchema>;

const sourceReferenceSchema = z.object({
  gedcomId: z.string().min(1),

  page: optionalText,
});

const eventSchema = z.object({
  value: optionalText.nullish(),
  date: geneaDateSchema.nullish(),
  place: optionalText.nullish(),
  address: addressSchema.nullish(),

  note: optionalText.nullish(),
  sourceIds: z.array(z.string()).default([]).nullish(),
});

export type Event = z.infer<typeof eventSchema>;

export const personSchema = z.object({
  gender: z.enum(["M", "F"]).nullish(),

  fullname: optionalText.nullish(),
  givenname: optionalText.nullish(),
  surname: optionalText.nullish(),
  nickname: optionalText.nullish(),
  marriedname: optionalText.nullish(),

  birth: eventSchema.nullish(),
  death: eventSchema.nullish(),
  burial: eventSchema.nullish(),

  occupations: z.array(eventSchema).default([]),
  educations: z.array(eventSchema).default([]),
  nationalities: z.array(eventSchema).default([]),
  residences: z.array(eventSchema).default([]),
  religions: z.array(eventSchema).default([]),
  deceased: z.boolean().nullish(),

  id: z.string().min(1).nullish(),
  gedcomId: z.string().min(1).nullish(),

  familyAsSpouseIds: z.array(z.string()).default([]).nullish(),
  familyAsChildIds: z.array(z.string()).default([]).nullish(),

  notes: z.array(optionalText).default([]).nullish(),
  sources: z.array(sourceReferenceSchema).default([]).nullish(),
  objectIds: z.array(z.string()).default([]).nullish(),
});

export type Person = z.infer<typeof personSchema>;

export const familySchema = z.object({
  id: z.string().nullish(),

  gedcomId: z.string().nullish(),

  husbandId: z.string().nullish(),
  husbandGedcomId: z.string().nullish(),

  wifeId: z.string().nullish(),
  wifeGedcomId: z.string().nullish(),

  childIds: z.array(z.string()).default([]),
  childGedcomIds: z.array(z.string()).default([]),

  marriage: eventSchema.nullish(),
  divorce: eventSchema.nullish(),

  sourceIds: z.array(z.string()).default([]),
  notes: z.array(z.string()).default([]),
});

export type Family = z.infer<typeof familySchema>;

export const gedcomFileSchema = z
  .file()
  .min(1)
  .refine((file) => file.name.toLowerCase().endsWith(".ged"), {
    error: "Expected a GEDCOM (.ged) file",
  });

export const repositorySchema = z.object({
  id: z.string().nullish(),
  gedcomId: z.string().nullish(),

  name: optionalText.nullish(),
  address: addressSchema.nullish(),

  website: optionalText.nullish(),
  phone: optionalText.nullish(),

  sourceIds: z.array(z.string().min(1)).default([]),
});

export type Repository = z.infer<typeof repositorySchema>;
