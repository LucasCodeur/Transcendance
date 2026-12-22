import { db } from "../client.js";
import { addNote } from "#lib/server/gedcom/notes/notes.js";
import {
  type Repository,
  type Note,
  type Source,
  type Submitter,
  type TreeHeader,
} from "#lib/schemas/gedcom/gedcomSchemas.js";

import { addRepository } from "#lib/server/gedcom/repositories.js";
import { addPartnership } from "#lib/server/gedcom/parsing/parsingFamily.js";
import { addSubmitter, addTreeHeader } from "#lib/server/gedcom/header.js";
import { addSource } from "#lib/server/gedcom/sources.js";
import { addPerson } from "#lib/server/gedcom/persons.js";

import { type Person, type Family } from "#lib/schemas/gedcom/gedcomSchemas.js";

type GeneaDB = typeof db.orm.genealogy;

export namespace addDB {
  export async function all(
    genea: GeneaDB,
    persons: Person[],
    families: Family[],
    repositories: Repository[],
    sources: Source[],
    submitters: Submitter[],
    treeHeader: TreeHeader,
    notes: Note[],
    treeId: string,
  ) {
    console.log("ADDDB ALL");
    try {
      for (let note of notes) await addNote(genea, note, treeId);

      const submitterIds = new Map<string, string>();

      for (let submitter of submitters) {
        const newSubmitter = await addSubmitter(genea, submitter, treeId);

        if (submitter.gedcomId) {
          submitterIds.set(submitter.gedcomId, newSubmitter.id);
        }
      }

      if (treeHeader) {
        await addTreeHeader(genea, treeHeader, treeId, submitterIds);
      }

      for (let repo of repositories) await addRepository(genea, repo, treeId);

      for (let source of sources) await addSource(genea, source, treeId);

      for (let person of persons) await addPerson(genea, person, treeId);

      for (let family of families) {
        let partnership = await genea.Partnership.where({
          gedcomId: family.gedcomId,
          treeId: treeId,
        })
          .select("id", "gedcomId")
          .first();

        if (partnership == null) {
          partnership = await addPartnership(genea, treeId, family);
          if (!partnership) return;
        }
      }
    } catch (error) {
      console.error(error);
      throw error;
    }
    return {
      success: true,
      data: undefined,
    };
  }
}
