import * as z from "zod";

const optionalText = z.string().trim().max(200);

const addressSchema = z.object({
  value: optionalText,
  city: optionalText,
  state: optionalText,
  postalCode: optionalText,
  country: optionalText,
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
    .optional(),

  calendar: z.enum(["GREGORIAN"]),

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
  date: geneaDateSchema.optional(),
  place: optionalText.optional(),
  address: addressSchema.optional(),

  note: optionalText.optional(),
  sourceIds: z.array(z.string()).default([]).optional(),
});

export type Event = z.infer<typeof eventSchema>;

export const personSchema = z.object({
  gender: z.enum(["M", "F", "U"]).optional(),

  fullname: optionalText.optional(),
  givenname: optionalText.optional(),
  surname: optionalText.optional(),
  nickname: optionalText.optional(),
  marriedname: optionalText.optional(),

  birth: eventSchema.optional(),
  death: eventSchema.optional(),
  burial: eventSchema.optional(),

  occupations: z.array(optionalText).default([]),
  education: z.array(optionalText).default([]),
  nationality: optionalText.optional(),
  religion: optionalText.optional(),
  deceased: z.boolean().optional(),

  id: z.string().min(1).optional(),
  gedcomId: z.string().min(1).optional(),

  familyAsSpouseIds: z.array(z.string()).default([]).optional(),
  familyAsChildIds: z.array(z.string()).default([]).optional(),

  notes: z.array(optionalText).default([]).optional(),
  sources: z.array(sourceReferenceSchema).default([]).optional(),
  objectIds: z.array(z.string()).default([]).optional(),
});

export type Person = z.infer<typeof personSchema>;

export const familySchema = z.object({
  id: z.string().optional(),

  gedcomId: z.string().optional(),

  husbandId: z.string().optional(),
  husbandGedcomId: z.string().optional(),

  wifeId: z.string().optional(),
  wifeGedcomId: z.string().optional(),

  childIds: z.array(z.string()).default([]),
  childGedcomIds: z.array(z.string()).default([]),

  marriage: eventSchema.optional(),
  divorce: eventSchema.optional(),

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
