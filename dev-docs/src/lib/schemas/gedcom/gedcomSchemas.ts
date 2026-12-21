import * as z from "zod";

const optionalText = z.string().max(200);

export const noteSchema = z.object({
  id: z.string().nullish(),
  gedcomId: z.string().nullish(),

  text: z.string().nullish(),
  mimeType: optionalText.nullish(),
  language: optionalText.nullish(),

  isShared: z.boolean().default(false),
});

export type Note = z.infer<typeof noteSchema>;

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

export const gedcomFileSchema = z
  .file()
  .min(1)
  .refine((file) => file.name.toLowerCase().endsWith(".ged"), {
    error: "Expected a GEDCOM (.ged) file",
  });

export const callNumberSchema = z.object({
  id: z.string().nullish(),

  value: z.string().min(1),
  mediaType: optionalText.nullish(),
  mediaPhrase: optionalText.nullish(),
});

export type CallNumber = z.infer<typeof callNumberSchema>;

export const mediaFileSchema = z.object({
  id: z.string().optional(),

  path: z.string().min(1),
  format: z.string().min(1),
  title: optionalText.nullish(),

  mediaType: optionalText.nullish(),
  mediaPhrase: optionalText.nullish(),
});

export type MediaFile = z.infer<typeof mediaFileSchema>;

export const mediaSchema = z.object({
  id: z.string().optional(),
  gedcomId: z.string().min(1).nullish(),

  files: z.array(mediaFileSchema).min(1),

  notes: z.array(noteSchema).default([]),
  noteIds: z.array(z.string()).default([]),
});

export type Media = z.infer<typeof mediaSchema>;

export const repositorySchema = z.object({
  id: z.string().nullish(),
  gedcomId: z.string().nullish(),

  name: optionalText.nullish(),
  address: addressSchema.nullish(),

  phones: z.array(z.string()).default([]),
  emails: z.array(z.string()).default([]),
  websites: z.array(z.string()).default([]),
  faxes: z.array(z.string()).default([]),

  notes: z.array(noteSchema).default([]),
  noteIds: z.array(z.string()).default([]),
});

export type Repository = z.infer<typeof repositorySchema>;

export const repositoryReferenceSchema = z.object({
  id: z.string().nullish(),

  repositoryGedcomId: z.string().min(1).nullish(),
  repository: repositorySchema.nullish(),

  callNumbers: z.array(callNumberSchema).default([]),

  notes: z.array(noteSchema).default([]),
  noteIds: z.array(z.string()).default([]),
});

export type RepositoryReference = z.infer<typeof repositoryReferenceSchema>;

export const sourceSchema = z.object({
  id: z.string().optional(),
  gedcomId: z.string().min(1).nullish(),

  title: optionalText.nullish(),
  author: optionalText.nullish(),
  abbreviation: optionalText.nullish(),
  publication: optionalText.nullish(),
  text: optionalText.nullish(),

  mimeType: optionalText.nullish(),
  language: optionalText.nullish(),

  repositories: z.array(repositoryReferenceSchema).default([]),

  notes: z.array(noteSchema).default([]),
  noteIds: z.array(z.string()).default([]),
});

export type Source = z.infer<typeof sourceSchema>;

export const citationSchema = z.object({
  id: z.string().nullish(),
  sourceGedcomId: z.string().min(1).nullish(),

  source: sourceSchema.nullish(),
  page: optionalText.nullish(),
  quality: z.number().int().min(0).max(3).nullish(),
  date: geneaDateSchema.nullish(),
  texts: z.array(z.string()).default([]),
  eventType: optionalText.nullish(),
  role: optionalText.nullish(),
  description: optionalText.nullish(),

  notes: z.array(noteSchema).default([]),
  noteIds: z.array(z.string()).default([]),
});

export type Citation = z.infer<typeof citationSchema>;

const eventSchema = z.object({
  value: optionalText.nullish(),
  date: geneaDateSchema.nullish(),
  place: optionalText.nullish(),
  address: addressSchema.nullish(),

  citations: z.array(citationSchema).default([]),

  notes: z.array(noteSchema).default([]).nullish(),
  noteIds: z.array(z.string()).default([]).nullish(),

  media: z.array(mediaSchema).default([]),
  objectIds: z.array(z.string()).default([]),
});

export type Event = z.infer<typeof eventSchema>;

const nameSchema = z.object({
  fullname: optionalText.nullish(),
  givenname: optionalText.nullish(),
  surname: optionalText.nullish(),
  nickname: optionalText.nullish(),
  marriedname: optionalText.nullish(),
  maidenname: optionalText.nullish(),
});

export type Names = z.infer<typeof nameSchema>;

export const personSchema = z.object({
  gender: z.enum(["M", "F"]).nullish(),

  names: nameSchema.nullish(),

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

  citations: z.array(citationSchema).default([]),

  notes: z.array(noteSchema).default([]).nullish(),
  noteIds: z.array(z.string()).default([]),

  media: z.array(mediaSchema).default([]),
  objectIds: z.array(z.string()).default([]),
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

  citations: z.array(citationSchema).default([]),

  notes: z.array(noteSchema).default([]).nullish(),
  noteIds: z.array(z.string()).default([]),

  media: z.array(mediaSchema).default([]),
  objectIds: z.array(z.string()).default([]),
});

export type Family = z.infer<typeof familySchema>;

export const submitterSchema = z.object({
  id: z.string().min(1).nullish(),
  gedcomId: z.string().min(1).nullish(),

  names: nameSchema.nullish(),
  address: addressSchema.nullish(),

  phones: z.array(z.string()).default([]),
  emails: z.array(z.string()).default([]),
  websites: z.array(z.string()).default([]),
  faxes: z.array(z.string()).default([]),

  notes: z.array(noteSchema).default([]),
  noteIds: z.array(z.string()).default([]),
});

export type Submitter = z.infer<typeof submitterSchema>;

export const corporationSchema = z.object({
  id: z.string().min(1).nullish(),

  name: optionalText.nullish(),
  address: addressSchema.nullish(),
  phones: z.array(z.string()).default([]),
  emails: z.array(z.string()).default([]),
  websites: z.array(z.string()).default([]),
  faxes: z.array(z.string()).default([]),
});

export type Corporation = z.infer<typeof corporationSchema>;

export const treeHeaderSourceSchema = z.object({
  id: z.string().min(1).nullish(),

  version: optionalText.nullish(),
  name: optionalText.nullish(),

  corporation: corporationSchema.nullish(),
});

export type TreeHeaderSource = z.infer<typeof treeHeaderSourceSchema>;

export const treeHeaderSchema = z.object({
  id: z.string().min(1).nullish(),
  submitterGedcomId: z.string().min(1).nullish(),

  address: addressSchema.nullish(),

  treeHeaderSource: treeHeaderSourceSchema.nullish(),

  destination: optionalText.nullish(),

  date: geneaDateSchema.nullish(),
  time: optionalText.nullish(),

  fillname: optionalText.nullish(),

  gedcomVersion: optionalText.nullish(),
  gedcomForm: optionalText.nullish(),
  charset: optionalText.nullish(),

  copyright: optionalText.nullish(),
  restriction: optionalText.nullish(),
  language: optionalText.nullish(),

  place: optionalText.nullish(),

  notes: z.array(noteSchema).default([]),
  noteIds: z.array(z.string()).default([]),
});

export type TreeHeader = z.infer<typeof treeHeaderSchema>;
