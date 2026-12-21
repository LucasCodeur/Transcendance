import {
  sourceSchema,
  citationSchema,
  callNumberSchema,
  repositoryReferenceSchema,
  type RepositoryReference,
  type CallNumber,
  type Source,
  type Citation,
} from "#lib/schemas/gedcom/gedcomSchemas.js";

import { getNotes } from "#lib/server/gedcom/notes/notes.js";
import { utilsGedcom } from "#lib/server/gedcom/utilsGedcom.js";
import type { ASTNode } from "@domorium/validator";

import { mapDate } from "#lib/server/db/gedcom/addToDb.js";
import { parseNote } from "#lib/server/gedcom/notes/notes.js";
import { db } from "#lib/server/db/client.js";
import { addRelationsNotes } from "#lib/server/gedcom/notes/notes.js";
import { getRepository } from "#lib/server/gedcom/repositories.js";
import { geneaDB } from "#lib/server/db/gedcom/gedcom.js";

import type { ImportResult } from "#lib/../routes/(app)/import/+page.server.js";

type SourceDB = Scalars<Models.genealogy_Source>;
type CitationDB = Scalars<Models.genealogy_Citation>;
type SourceRepoDB = Scalars<Models.genealogy_SourceRepository>;
type CallNumberDB = Scalars<Models.genealogy_CallNumber>;
type CitationTextDB = Scalars<Models.genealogy_CitationText>;
type GeneaDB = typeof db.orm.genealogy;

export function parseSource(
  nodes: ASTNode,
  sources: Source[],
): ImportResult<void> {
  const source: Source = {
    id: "",
    gedcomId: nodes.tokens.POINTER?.value,
    title: null,
    author: null,
    abbreviation: null,
    publication: null,
    text: null,

    mimeType: null,
    language: null,

    repositories: [],

    notes: [],
    noteIds: [],
  };

  for (let node of nodes.children) {
    let value;
    if (node.tokens.VALUE) value = node.tokens.VALUE.value;
    else value = null;

    let tag = node.tokens?.TAG?.value;

    let pointer = node.tokens.POINTER?.value;
    let xref = node.tokens.XREF?.value;

    let gedcomId: string = "";
    if (xref) gedcomId = xref;
    else if (pointer) gedcomId = pointer;

    let res;

    switch (tag) {
      case "TITL":
        source.title = parseMultiline(node);
        break;
      case "AUTH":
        source.author = parseMultiline(node);
        break;
      case "ABBR":
        source.abbreviation = parseMultiline(node);
        break;
      case "PUBL":
        source.publication = parseMultiline(node);
        break;
      case "TEXT":
        source.text = parseMultiline(node);
        break;
      case "REPO":
        if (gedcomId) {
          res = parseRepo(node.children, gedcomId);
          if (res.success) source.repositories.push(res.data);
          else return res;
        }

        break;
      case "NOTE":
        res = parseNote(node.children, value, gedcomId);
        if (res?.success) {
          if (typeof res.data === "string") source.noteIds.push(res.data);
          else source.notes.push(res.data);
        } else return res;

        break;
    }
  }

  let errors = validateSource(source);
  if (errors != undefined && errors.length > 0) {
    return {
      success: false,
      kind: "Problem in source",
      errors: [
        {
          code: "ERRORS_source",
          message: errors,
        },
      ],
    };
  } else sources.push(source);
  return { success: true, data: undefined };
}

function validateSource(source: Source) {
  const validSource = sourceSchema.safeParse(source);
  if (!validSource.success) {
    return validSource.error.issues.map((issue) => issue.message);
  }
}

function parseRepo(
  nodes: ASTNode[],
  id: string,
): ImportResult<RepositoryReference> {
  let repo: RepositoryReference = {
    id: null,
    repositoryGedcomId: id,

    callNumbers: [],
    notes: [],
    noteIds: [],
  };

  for (let node of nodes) {
    let value;
    if (node.tokens.VALUE) value = node.tokens.VALUE.value;
    else value = null;

    let tag = node.tokens?.TAG?.value;

    let pointer = node.tokens.POINTER?.value;
    let xref = node.tokens.XREF?.value;

    let gedcomId: string = "";
    if (xref) gedcomId = xref;
    else if (pointer) gedcomId = pointer;

    let res;

    switch (tag) {
      case "CALN":
        if (value) {
          res = parseCallNumber(node.children, value);
          if (res.success) repo.callNumbers.push(res.data);
          else return res;
        }
        break;
      case "NOTE":
        res = parseNote(node.children, value, gedcomId);
        if (res?.success) {
          if (typeof res.data === "string") repo.noteIds.push(res.data);
          else repo.notes.push(res.data);
        }
        break;
    }
  }

  const errors = validateRepo(repo);

  if (errors && errors.length > 0) {
    return {
      success: false,
      kind: "Problem in repository reference",
      errors: [
        {
          code: "ERRORS_REPOSITORY_REFERENCE",
          message: errors,
        },
      ],
    };
  }

  return { success: true, data: repo };
}

function parseCallNumber(
  nodes: ASTNode[],
  value: string,
): ImportResult<CallNumber> {
  const callNumber: CallNumber = {
    id: null,
    value: value,
    mediaType: null,
    mediaPhrase: null,
  };

  for (const node of nodes) {
    if (node.tokens?.TAG?.value !== "MEDI") continue;

    callNumber.mediaType = node.tokens?.VALUE?.value ?? null;

    for (const child of node.children ?? []) {
      if (child.tokens?.TAG?.value === "PHRASE") {
        callNumber.mediaPhrase = child.tokens?.VALUE?.value ?? null;
      }
    }
  }

  const errors = validateCallNumber(callNumber);

  if (errors && errors.length > 0) {
    return {
      success: false,
      kind: "Problem in call number",
      errors: [
        {
          code: "ERRORS_CALL_NUMBER",
          message: errors,
        },
      ],
    };
  }

  return { success: true, data: callNumber };
}

function parseMultiline(node: ASTNode): string {
  let text = node.tokens?.VALUE?.value ?? "";

  for (const child of node.children ?? []) {
    const tag = child.tokens?.TAG?.value;
    const value = child.tokens?.VALUE?.value ?? "";

    if (tag === "CONT") text += "\n" + value;
    if (tag === "CONC") text += value;
  }

  return text;
}

function validateCallNumber(callNumber: CallNumber) {
  const validCallNumber = callNumberSchema.safeParse(callNumber);

  if (!validCallNumber.success) {
    return validCallNumber.error.issues.map((issue) => issue.message);
  }
  return undefined;
}

function validateRepo(repo: RepositoryReference) {
  const validRepo = repositoryReferenceSchema.safeParse(repo);

  if (!validRepo.success) {
    return validRepo.error.issues.map((issue) => issue.message);
  }
}

export async function addSource(
  genea: GeneaDB,
  source: Source,
  treeId: string,
): Promise<SourceDB> {
  let newSource;
  try {
    newSource = await genea.Source.create({
      treeId: treeId,
      gedcomId: source.gedcomId,

      title: source.title,
      author: source.author,
      abbreviation: source.abbreviation,
      publication: source.publication,
      text: source.text,
      mimeType: source.mimeType,
      language: source.language,
    });
    await addRelationsNotes(
      genea,
      source.notes,
      source.noteIds,
      "source",
      treeId,
      newSource.id,
    );
    source.id = newSource.id;
    await addRepoRelations(genea, treeId, source);
  } catch (error) {
    console.error(error);
    throw error;
  }

  return newSource;
}

export async function addRepoRelations(
  genea: GeneaDB,
  treeId: string,
  source: Source,
) {
  for (let repo of source.repositories) {
    const repoDB = await genea.Repository.where({
      treeId: treeId,
      gedcomId: repo.repositoryGedcomId,
    }).first();

    if (repoDB === null) continue;

    const sourceRepo = await genea.SourceRepository.create({
      sourceId: source.id,
      repositoryId: repoDB.id,
    });

    for (let callNumber of repo.callNumbers) {
      const callNumberDB = await genea.CallNumber.create({
        value: callNumber.value,
        mediaType: callNumber.mediaType,
        mediaPhrase: callNumber.mediaPhrase,
        sourceRepositoryId: sourceRepo.id,
      });
    }
    await addRelationsNotes(
      genea,
      repo.notes,
      repo.noteIds,
      "sourceRepo",
      treeId,
      sourceRepo.id,
    );
  }
}

export function parseCitation(
  node: ASTNode,
  gedcomId: string,
): ImportResult<Citation> {
  const citation: Citation = {
    id: null,
    sourceGedcomId: gedcomId,

    page: null,
    quality: null,
    date: null,
    texts: [],
    eventType: null,
    role: null,

    notes: [],
    noteIds: [],
  };

  for (const child of node.children ?? []) {
    const tag = child.tokens?.TAG?.value;
    const value = child.tokens?.VALUE?.value ?? null;

    switch (tag) {
      case "PAGE":
        citation.page = parseMultiline(child);
        break;

      case "QUAY":
        if (value !== null) {
          citation.quality = Number(value);
        }
        break;

      case "EVEN":
        citation.eventType = value;

        for (const detail of child.children ?? []) {
          if (detail.tokens?.TAG?.value === "ROLE") {
            citation.role = detail.tokens?.VALUE?.value ?? null;
          }
        }
        break;

      case "DATA":
        for (const detail of child.children ?? []) {
          const detailTag = detail.tokens?.TAG?.value;
          const detailValue = detail.tokens?.VALUE?.value ?? null;

          switch (detailTag) {
            case "DATE":
              if (detailValue)
                citation.date = utilsGedcom.fillDate(detailValue);
              break;

            case "TEXT":
              citation.texts.push(parseMultiline(detail));
              break;
          }
        }
        break;

      case "NOTE": {
        const gedcomId =
          child.tokens?.XREF?.value ?? child.tokens?.POINTER?.value ?? "";

        const res = parseNote(child.children, value, gedcomId);

        if (!res.success) return res;

        if (typeof res.data === "string") {
          citation.noteIds.push(res.data);
        } else {
          citation.notes.push(res.data);
        }

        break;
      }
    }
  }

  const errors = validateCitation(citation);

  if (errors && errors.length > 0) {
    return {
      success: false,
      kind: "Problem in citation",
      errors: [
        {
          code: "ERRORS_CITATION",
          message: errors,
        },
      ],
    };
  }

  return { success: true, data: citation };
}

function validateCitation(citation: Citation) {
  const validCitation = citationSchema.safeParse(citation);

  if (!validCitation.success) {
    return validCitation.error.issues.map((issue) => issue.message);
  }

  return null;
}

type CitationType = {
  kind: "event" | "person" | "family";
  id: string;
};

export async function addCitation(
  genea: GeneaDB,
  treeId: string,
  citation: Citation,
  owner: CitationType,
) {
  console.log("BEGIN ADD CITATION", owner);
  const sourceDB = await genea.Source.where({
    treeId,
    gedcomId: citation.sourceGedcomId,
  }).first();

  console.log("SOURCE DB: ", sourceDB);

  if (sourceDB === null) {
    throw new Error(`Source not found: ${citation.sourceGedcomId}`);
  }

  console.log("after throw");

  const newCitation = await genea.Citation.create({
    sourceId: sourceDB.id,

    eventId: owner.kind === "event" ? owner.id : null,
    personId: owner.kind === "person" ? owner.id : null,
    partnershipId: owner.kind === "family" ? owner.id : null,

    page: citation.page,
    quality: citation.quality,
    ...(citation.date
      ? { date: (date) => date.create(mapDate(citation.date!)) }
      : {}),
    eventType: citation.eventType,
    role: citation.role,
  });

  console.log("NEW CITATION: ", newCitation);

  for (const text of citation.texts) {
    await genea.CitationText.create({
      text,
      citationId: newCitation.id,
    });
  }

  await addRelationsNotes(
    genea,
    citation.notes,
    citation.noteIds,
    "citation",
    treeId,
    newCitation.id,
  );

  return newCitation;
}

export async function addCitationRelations(
  genea: GeneaDB,
  treeId: string,
  citations: Citation[],
  owner: CitationType,
) {
  for (const citation of citations ?? []) {
    await addCitation(genea, treeId, citation, owner);
  }
}

export async function getCitations(
  genea: GeneaDB,
  treeId: string,
  citations?: CitationDB[] | null,
): Promise<Citation[]> {
  return Promise.all(
    (citations ?? []).map((citation) => mapCitation(genea, treeId, citation)),
  );
}

export async function mapCitation(
  genea: GeneaDB,
  treeId: string,
  citation: CitationDB,
): Promise<Citation> {
  const notes = await getNotes(genea, treeId, citation.notes);

  console.log("MAP CITATION: citation: ", citation);
  return {
    id: citation.id,
    sourceGedcomId: citation.source?.gedcomId ?? null,
    source: await getSource(genea, treeId, citation.source),
    page: citation.page,
    quality: citation.quality,
    date: geneaDB.getDate(citation.date),
    eventType: citation.eventType,
    role: citation.role,

    texts: citation.texts?.map((text: CitationTextDB) => text.text) ?? [],

    notes: notes ?? [],
    noteIds: citation.noteIds ?? [],
  };
}

async function getSource(
  genea: GeneaDB,
  treeId: string,
  source?: SourceDB | null,
) {
  if (!source) return null;

  console.log("GET SOURCE: ", source);
  return {
    id: source.id,
    gedcomId: source.gedcomId,
    title: source.title,
    author: source.author,
    abbreviation: source.abbreviation,
    publication: source.publication,
    text: source.text,
    mimeType: source.mimeType,
    language: source.language,

    notes: (await getNotes(genea, treeId, source.notes)) ?? [],
    noteIds: [],

    repositories: await Promise.all(
      (source.repositories ?? []).map(async (repo: SourceRepoDB) => ({
        id: repo.id,
        repositoryGedcomId: repo.repository?.gedcomId ?? null,
        repository: await getRepository(genea, treeId, repo.repository),
        callNumbers:
          repo.callNumbers?.map((callNumber: CallNumberDB) => ({
            id: callNumber.id,
            value: callNumber.value,
            mediaType: callNumber.mediaType,
            mediaPhrase: callNumber.mediaPhrase,
          })) ?? [],

        notes: (await getNotes(genea, treeId, repo.notes)) ?? [],
        noteIds: [],
      })),
    ),
    repoIds: [],
  };
}
