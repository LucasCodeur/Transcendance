import { GedcomDocument } from "@domorium/validator";
import { parseIndividual } from "#lib/server/gedcom/import/persons.js";
import { parseRepository } from "#lib/server/gedcom/import/repositories.js";
import { parseSource } from "#lib/server/gedcom/import/sources.js";
import { parseFamily } from "#lib/server/gedcom/import/families.js";
import {
  parseTreeHeader,
  getTreeHeader,
  getSubmitters,
  parseSubmitter,
} from "#lib/server/gedcom/import/header.js";
import { parseNote } from "#lib/server/gedcom/import/notes.js";
import { getTreeByGeneration } from "#lib/server/db/gedcom/gedcom.js";
import { addDB } from "#lib/server/db/gedcom/addToDb.js";
import { db } from "#prisma";

import type {
  Person,
  Family,
  Note,
  Source,
  Repository,
  Submitter,
  TreeHeader,
} from "#lib/schemas/gedcom/gedcomSchemas.ts";
import type { ASTNode, GedcomError } from "@domorium/validator";
import type { ImportResult } from "#lib/../routes/import/+page.server.js";
import type { ImportGed } from "#lib/schemas/import.js";
import type { LocalsUser } from "#lib/localsUser.js";
import {
  tryCreateNewOrga,
  tryCreateTree,
} from "#lib/server/db/organizations.js";
import { ImportGedErrors } from "../../../../routes/(app)/import/types";

export async function importGedcomFile(caller: LocalsUser, parsed: ImportGed) {
  const gedcomFile: FormDataEntryValue | null = parsed.file;
  const fileName = gedcomFile.name;

  const gedcomString: string | null = await gedcomFile.text();

  if (gedcomString && gedcomString?.length > 0) {
    const document: GedcomDocument = new GedcomDocument().createDocument(
      gedcomString,
    );

    const gedcomErrors: string[] | undefined = validateGedcomFile(document);
    if (gedcomErrors.length > 0) {
      return {
        success: false,
        kind: "validation",
        errors: [
          {
            code: "ERRORS GEDCOM FILE",
            message: gedcomErrors,
          },
        ],
      };
    } else {
      const res: ImportResult = await parseAST(
        caller,
        document.getNodes(),
        parsed,
        fileName.split(".")[0],
      );
      if (!res.success) return res;
    }
  }
}

async function parseAST(
  caller: LocalsUser,
  nodes: ASTNode[],
  parsed: ImportGed,
  fileName: string,
) {
  let res: ImportResult;
  let i = 0;
  let max = nodes.length;

  let persons: Person[] = [];
  let families: Family[] = [];
  let repositories: Repository[] = [];
  let sources: Source[] = [];
  let notes: Note[] = [];
  let submitters: Submitter[] = [];
  let treeHeader: TreeHeader;

  while (i < max) {
    let value;
    if (nodes[i].tokens.VALUE) value = nodes[i]?.tokens?.VALUE?.value;
    else value = null;

    let tag = nodes[i].tokens?.TAG?.value;

    let pointer = nodes[i].tokens.POINTER?.value;
    let xref = nodes[i].tokens.XREF?.value;

    let gedcomId;
    let res: ImportResult;

    if (xref) gedcomId = xref;
    else gedcomId = pointer;

    switch (tag) {
      case "HEAD":
        res = parseTreeHeader(nodes[i]);
        if (res.success) treeHeader = res.data;
        else return res;
        break;
      case "SUBM":
        res = parseSubmitter(nodes[i], gedcomId!);
        if (res.success) submitters.push(res.data);
        else return res;
        break;
      case "INDI":
        res = parseIndividual(nodes[i], gedcomId!);
        if (res.success) persons.push(res.data);
        else return res;
        break;
      case "FAM":
        res = parseFamily(nodes[i]);
        if (res.success) families.push(res.data);
        else return res;
        break;
      case "REPO":
        res = parseRepository(nodes[i]);
        if (res.success) repositories.push(res.data);
        else return res;
        break;
      case "SOUR":
        res = parseSource(nodes[i], sources);
        if (res.success) sources.push(res.data);
        else return res;
        break;
      case "NOTE":
        res = parseNote(nodes[i].children, value!, gedcomId!);
        if (res.success) notes.push(res.data);
        else return res;
        break;
    }
    if (res && !res.success) {
      return res;
    }
    i++;
  }

  let treeId = "";

  await db.transaction(async (tx) => {
    if (parsed.orgaOption === "new") {
      const respOrga = await tryCreateNewOrga(tx, caller.id, parsed.orgaName);
      if (respOrga.status === false) {
        throw new ImportGedErrors({ orgaName: respOrga.message });
      }

      const respTree = await tryCreateTree(
        tx,
        caller.id,
        parsed.orgaName,
        parsed.newTreeName,
      );
      if (respTree.status === false || !respTree.data) {
        throw new ImportGedErrors({ newTreeName: respTree.message });
      }
      treeId = respTree.data.id;
    } else {
      // parsed.orgaOption === "existing"
      const resp = await tryCreateTree(
        tx,
        caller.id,
        parsed.orgaName,
        parsed.newTreeName,
      );
      if (resp.status === false || !resp.data) {
        throw new ImportGedErrors({ orgaName: resp.message });
      }
      treeId = resp.data.id;
    }
    let genea = tx.orm.genealogy;

    res = await addDB(
      genea,
      persons,
      families,
      repositories,
      sources,
      submitters,
      treeHeader,
      notes,
      treeId,
    );
    if (res && !res.success) return res;
  });
}

function validateGedcomFile(document: GedcomDocument): string[] {
  const errors: GedcomError[] = document.getErrors();

  const filesErrors = errors
    .filter((error) => error.level === "error")
    .map(
      (error) =>
        `Problem inside fill: ${error.message}` +
        ` begin line: ` +
        `${JSON.stringify(error.range.start)}` +
        ` finish line: ` +
        `${JSON.stringify(error.range.end)}`,
    );

  return filesErrors;
}
