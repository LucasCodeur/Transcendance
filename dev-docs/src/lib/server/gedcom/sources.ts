import {
  sourceSchema,
  callNumberSchema,
  repositoryReferenceSchema,
  type RepositoryReference,
  type CallNumber,
  type Source,
} from "#lib/schemas/gedcom/gedcomSchemas.ts";

import type { ASTNode } from "@domorium/validator";

import { parseAddress } from "#lib/server/gedcom/parsing/parsingUtils.js";
import { parseNote } from "#lib/server/gedcom/notes/notes.ts";
import { db } from "#lib/server/db/client.js";
import { mapAddress } from "#lib/server/db/gedcom/addToDb.js";
import {
  addNote,
  mapNote,
  mapNotes,
  addRelationsNotes,
} from "#lib/server/gedcom/notes/notes.ts";

import type { ImportResult } from "#lib/../routes/(app)/import/+page.server.ts";

type RepoDB = Scalars<Models.genealogy_Source>;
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
    repoIds: [],

    notes: [],
    noteIds: [],
  };

  console.log("PARSING source");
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
        source.title = value;
        break;
      case "AUTH":
        source.author = value;
        break;
      case "ABBR":
        source.abbreviation = value;
        break;
      case "PUBL":
        source.publication = value;
        break;
      case "TEXT":
        source.text = value;
        break;
      case "REPO":
        console.log("gedcomId: ", gedcomId, "value: ", value);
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
        }
        break;
    }
  }

  let errors = validateSource(source);
  console.log("source errors: ", errors);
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
  console.log("final source: ", JSON.stringify(source, null, 2));
}

function validateSource(source: Source) {
  const validSource = sourceSchema.safeParse(source);
  console.log("validSource: ", validSource);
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

  console.log("Parse repo");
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

  console.log("repo: ", repo);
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

  console.log("parsecallnumber: begin");

  for (const node of nodes) {
    console.log("inside if parse call number");

    callNumber.mediaType = node.tokens?.VALUE?.value ?? null;

    for (const child of node.children ?? []) {
      console.log("inside if child parse call number");
      if (child.tokens?.TAG?.value === "PHRASE") {
        callNumber.mediaPhrase = child.tokens?.VALUE?.value ?? null;
      }
    }
  }

  console.log("before errors");
  const errors = validateCallNumber(callNumber);

  console.log("errors: ", errors);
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

function validateCallNumber(callNumber: CallNumber) {
  console.log("VALIDATE CALL NUMBER");
  const validCallNumber = callNumberSchema.safeParse(callNumber);

  if (!validCallNumber.success) {
    console.log("not valid call number");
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

// export async function addSource(
//   genea: GeneaDB,
//   repo: Source,
//   treeId: string,
// ): Promise<RepoDB> {
//   let newRepo;
//   try {
//     newRepo = await genea.Source.create({
//       treeId: treeId,
//       gedcomId: repo.gedcomId,
//
//       name: repo.name,
//       address: (address) => address.create(mapAddress(repo.address!)),
//       websites: repo.websites,
//       phones: repo.phones,
//       faxes: repo.faxes,
//       emails: repo.emails,
//     });
//     await addRelationsNotes(
//       genea,
//       repo.notes,
//       repo.noteIds,
//       "repo",
//       treeId,
//       newRepo.id,
//     );
//   } catch (error) {
//     console.error(error);
//   }
//
//   return newRepo;
// }
