import {
  repositorySchema,
  type Repository,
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

type RepoDB = Scalars<Models.genealogy_Repository>;
type GeneaDB = typeof db.orm.genealogy;

/**
 * @brief REPO refers to the repository where a source is stored: archives, library, city hall, court, etc.
 * @param
 * @param
 * @return
 *
 */
export function parseRepository(nodes: ASTNode, repositories: Repository[]) {
  const repository: Repository = {
    id: "",
    gedcomId: nodes.tokens.POINTER?.value,
    name: null,
    address: {
      value: "",
      city: "",
      state: "",
      postalCode: "",
      country: "",
    },
    websites: [],
    phones: [],
    emails: [],
    faxes: [],

    notes: [],
    noteIds: [],
  };

  console.log("PARSING REPOSITORY");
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

    if (value === undefined || value === null) continue;
    switch (tag) {
      case "NAME":
        repository.name = value;
        break;
      case "ADDR":
        repository.address = parseAddress(node.children, value);
        break;
      case "WWW":
        repository.websites.push(value);
        break;
      case "PHON":
        repository.phones.push(value);
        break;
      case "EMAIL":
        repository.emails.push(value);
        break;
      case "FAX":
        repository.faxes.push(value);
        break;
      case "NOTE":
        res = parseNote(node.children, value, gedcomId);
        if (res?.success) {
          if (typeof res.data === "string") repository.noteIds.push(res.data);
          else repository.notes.push(res.data);
        }
        break;
    }
  }

  let errors = validateRepository(repository);
  if (errors != undefined && errors.length > 0) {
    return {
      success: false,
      kind: "Problem in repository",
      errors: [
        {
          code: "ERRORS_REPOSITORY",
          message: errors,
        },
      ],
    };
  } else repositories.push(repository);
}

function validateRepository(repository: Repository) {
  const validRepository = repositorySchema.safeParse(repository);
  if (!validRepository.success) {
    return validRepository.error.issues.map((issue) => issue.message);
  }
}

export async function addRepository(
  genea: GeneaDB,
  repo: Repository,
  treeId: string,
): Promise<RepoDB> {
  let newRepo;
  try {
    newRepo = await genea.Repository.create({
      treeId: treeId,
      gedcomId: repo.gedcomId,

      name: repo.name,
      address: (address) => address.create(mapAddress(repo.address!)),
      websites: repo.websites,
      phones: repo.phones,
      faxes: repo.faxes,
      emails: repo.emails,
    });
    await addRelationsNotes(
      genea,
      repo.notes,
      repo.noteIds,
      "repo",
      treeId,
      newRepo.id,
    );
  } catch (error) {
    console.error(error);
  }

  return newRepo;
}
