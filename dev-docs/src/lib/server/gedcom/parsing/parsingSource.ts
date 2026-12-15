import {
  RepositoryReference,
  sourceSchema,
  type CallNumber,
  type Source,
} from "#lib/schemas/gedcom/gedcomSchemas.ts";

import type { ASTNode } from "@domorium/validator";

import {
  parseAddress,
  parseNote,
} from "#lib/server/gedcom/parsing/parsingUtils.js";

/**
 * @brief SOUR refers to a document that used as proof.
 * @param
 * @param
 * @return
 *
 */
export function parseSource(nodes: ASTNode, sources: Source[]) {
  const source: Source = {
    id: "",
    gedcomId: nodes.tokens.POINTER?.value,

    title: null,
    author: "",
    abbreviation: "",
    publication: "",
    text: "",

    mimeType: "",
    language: "",

    repositories: [],
    notes: [],
    objectIds: [],
  };

  for (let node of nodes.children) {
    let value = node.tokens?.VALUE?.value;
    let tag = node.tokens?.TAG?.value;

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
      case "REPO":
        if (value) {
          source.repositories.push(parseRepo(node.children, value));
        }
    }
  }

  let errors = validateSource(source);
  if (errors != undefined && errors.length > 0) {
    return {
      success: false,
      kind: "Problem in source",
      errors: [
        {
          code: "ERRORS_SOURCE",
          message: errors,
        },
      ],
    };
  } else sources.push(source);
}

function parseRepo(nodes: ASTNode[], id: string): RepositoryReference {
  let repo: RepositoryReference = {
    repositoryId: id,
    callNumbers: [],
    notes: [],
  };

  for (let node of nodes) {
    let value = node.tokens?.VALUE?.value;
    let tag = node.tokens?.TAG?.value;

    switch (tag) {
      case "CALN":
        if (value) repo.callNumbers.push(parseCallNumber(node.children, value));
        break;
      case "NOTE":
        if (value) repo.notes.push(parseNote(node.children, value));
    }
  }
  return repo;
}

function parseCallNumber(nodes: ASTNode[], value: string): CallNumber {
  let callNumber: CallNumber = {
    value: value,
    mediaType: null,
    mediaPhrase: null,
  };
  for (let node of nodes) {
    let value = node.tokens?.VALUE?.value;
    let tag = node.tokens?.TAG?.value;

    if (tag === "MEDI") {
      callNumber.mediaType = value;
      if (node.children) {
        value = node.children[0].tokens?.VALUE?.value;
        tag = node.children[0].tokens?.TAG?.value;
        if (tag === "PHRASE") callNumber.mediaPhrase = value;
      }
    }
  }

  return callNumber;
}

function validateSource(source: Source) {
  const validsource = sourceSchema.Safeparse(source);
  if (!validsource.success) {
    return validsource.error.issues.map((issue) => issue.message);
  }
}
