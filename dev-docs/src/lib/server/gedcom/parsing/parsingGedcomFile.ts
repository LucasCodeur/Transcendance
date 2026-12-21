import { GedcomDocument } from "@domorium/validator";
import { parseIndividual } from "#lib/server/gedcom/parsing/parsingPerson.js";
import { parseRepository } from "#lib/server/gedcom/repositories.js";
import { parseSource } from "#lib/server/gedcom/sources.js";
import { parseFamily } from "#lib/server/gedcom/parsing/parsingFamily.js";
import {
  parseTreeHeader,
  getTreeHeader,
  getSubmitters,
  parseSubmitter,
} from "#lib/server/gedcom/header.js";
import { parseNote } from "#lib/server/gedcom/notes/notes.js";
import { geneaDB } from "#lib/server/db/gedcom/gedcom.js";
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
import type { ImportResult } from "#lib/../routes/import/+page.server.ts";
import type { ImportGed } from "#lib/schemas/import.js";
import type { LocalsUser } from "#lib/localsUser.js";
import {
  getOrgaIdFrom,
  getUserStatusInOrga,
  tryCreateNewOrga,
  tryCreateTree,
} from "#lib/server/db/organizations.ts";
import type { PostgresClient } from "@prisma/orm-postgres/runtime";
import type { Contract } from "#prisma/contract.d.ts";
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
      const res: ImportResult = parseAST(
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

  console.log("PARSING AST");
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
        res = await parseTreeHeader(nodes[i]);
        if (res.success) treeHeader = res.data;
        else return res;
        break;
      case "SUBM":
        res = await parseSubmitter(nodes[i], gedcomId!);
        if (res.success) submitters.push(res.data);
        else return res;
        break;
      case "INDI":
        res = await parseIndividual(nodes[i], persons, gedcomId!);
        break;
      case "FAM":
        res = await parseFamily(nodes[i], families);
        break;
      case "REPO":
        res = await parseRepository(nodes[i], repositories);
        break;
      case "SOUR":
        res = await parseSource(nodes[i], sources);
        break;
      case "NOTE":
        res = await parseNote(nodes[i].children, value!, gedcomId!);
        if (res.success) notes.push(res.data);
        break;
    }
    if (res && !res.success) {
      console.log("res: ", res);
      return res;
    }
    i++;
  }

  let treeId = "";

  console.log("repositories: ", repositories);
  await db.transaction(async (tx) => {
    console.log("INSIDE TRANSACTION");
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

    res = await addDB.all(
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

  await testDbToZod(persons, treeId);
}

async function testDbToZod(persons: Person[], treeId: string) {
  try {
    console.log("TEST DB TO ZOD BEGIN");

    let genea = db.orm.genealogy;
    // const person = await genea.Person.where({
    //   fullName: persons[0].fullname,
    //   gedcomId: persons[0].gedcomId,
    // })
    //   .include("partnerLinks")
    //   .include("childLinks")
    //   .include("notes")
    //   .include("events")
    //   .first();
    console.log("TEST DB TO ZOD AFTER PERSON");
    // console.log("persons: ", persons);
    // console.log("ZOD PERSON: ", zodPerson);
    // console.log("person: ", person);
    const treeHeaderDB = await genea.TreeHeader.where({
      treeId: treeId,
    })
      .include("date")
      .include("submitter")
      .include("treeHeaderSource", (source) =>
        source.include("corporation", (corporation) =>
          corporation.include("address"),
        ),
      )
      .include("notes")
      .first();

    const treeHeader = await getTreeHeader(genea, treeId, treeHeaderDB);
    const submitters = await getSubmitters(genea, treeId);
    console.log("TREE HEADER: ", treeHeader);
    console.log("TREE SUBMITTER: ", submitters);
    // const hdr: TreeHeader = await genea.Tree.where({ id: treeId }).first();
    // let treeData = await geneaDB.getTreeByGeneration(genea, person.id, 3, hdr);
    // console.log("TREE DATA: ", treeData);
    //console.log(JSON.stringify(obj, null, 2));
    // console.log(
    //   "TREE DATA persons: ",
    //   JSON.stringify(treeData.persons, null, 2),
    // );
    // console.log(
    //   "TREE DATA families: ",
    //   JSON.stringify(treeData.families, null, 2),
    // );
    //
    // console.log(
    //   "TREE DATA families marriage : ",
    //   JSON.stringify(treeData.families[0].marriage, null, 2),
    // );
    // await utilsGedcom.printTrees();
    // for (let family of treeData.families) {
    //   console.log("TREE DATA families marriage: ", family.marriage);
    //   console.log("TREE DATA families divorce: ", family.divorce);
    // }
    // for (let person of treeData.persons) {
    //   console.log("TREE DATE persons name", person.fullName);
    //   console.log("TREE DATE persons birth", person.birth);
    //   console.log("TREE DATE persons death", person.death);
    //   console.log("TREE DATE persons burial", person.burial);
    // }
    // await utilsGedcom.printByPerson(person);
    // let test = await utilsGedcom.getFamilyByPerson(person);
    // console.log("test: ", test);
    // const tree = await geneaDB.getTreeByGeneration(person.id, 20);
    // console.log("tree: ", tree);
  } catch (error) {
    console.error(error);
  }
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
