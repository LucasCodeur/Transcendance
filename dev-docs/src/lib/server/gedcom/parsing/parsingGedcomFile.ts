import { GedcomDocument } from "@domorium/validator";
import { parseIndividual } from "#lib/server/gedcom/parsing/parsingPerson.ts";
import { parseRepository } from "#lib/server/gedcom/parsing/parsingRepository.ts";
import { parseFamily } from "#lib/server/gedcom/parsing/parsingFamily.ts";
import { geneaDB } from "#lib/server/db/gedcom.ts";
import { db } from "#prisma";

import type {
  Person,
  Family,
  // Repository,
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

  while (i < max) {
    let tag = nodes[i].tokens.TAG?.value;
    let value = nodes[i].tokens.VALUE?.value;
    switch (tag) {
      default: // following line is strange no ? can 'res' be null ? why not just 'res && ...' (jules)
        if (res != undefined && !res.success) return res;
        break;
      // case "SUBM":
      //   console.log("SUBM CASE tag : ", tag, " VALUE: ", value);
      //   res = await parseSubmitter(nodes[i]);
      // treeId = res.data;
      // break;
      case "INDI":
        res = await parseIndividual(nodes[i], persons);
        break;
      case "FAM":
        res = await parseFamily(nodes[i], families, value);
        break;
      case "REPO":
        res = await parseRepository(nodes[i], repositories);
        break;
    }
    if (res && !res.success) {
      return res;
    }
    i++;
  }

  let treeId = "";

  await db.transaction(async (tx) => {
    console.log("begin of transaction");
    if (parsed.orgaOption === "new") {
      console.log("before try createNewOrga");
      const respOrga = await tryCreateNewOrga(tx, caller.id, parsed.orgaName);
      if (respOrga.status === false) {
        throw new ImportGedErrors({ orgaName: respOrga.message });
      }

      console.log("before try create tree");
      const respTree = await tryCreateTree(
        tx,
        caller.id,
        parsed.orgaName,
        parsed.newTreeName,
      );
      if (respTree.status === false || !respTree.data) {
        throw new ImportGedErrors({ newTreeName: respTree.message });
      }
      console.log("after try create tree");
      treeId = respTree.data.id;
    } else {
      // parsed.orgaOption === "existing"
      console.log("before try create tree (no creation of orga");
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

    console.log("before geneaDB.addToDB");
    res = await geneaDB.addToDB(genea, persons, families, treeId);
    console.log("after geneaDB.addToDB");
    if (res && !res.success) return res;
  });

  await testDbToZod(persons, treeId);
}

async function testDbToZod(persons: Person[], treeId: string) {
  // console.log("persons: ", persons);
  let genea = db.orm.genealogy;
  const person = await genea.Person.where({
    fullName: "Lucas D'adamo",
  })
    .include("partnerLinks")
    .include("childLinks")
    .first();
  // console.log("ZOD PERSON: ", zodPerson);
  const hdr: TreeHeader = await genea.Tree.where({ id: treeId }).first();
  let treeData = await geneaDB.getTreeByGeneration(person.id, 2, hdr);
  // console.log("TREE DATA: ", treeData);
  console.log("TREE DATA persons: ", treeData.persons);
  console.log("TREE DATA families: ", treeData.families);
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

// ----------------------------------------------------------------------------------------------------------------------------------- //
// WARN: Figure out whether I need this information if yes:
// TODO: to conform with my prisma schema.
// 0 HEAD
// 1 SOUR SIMPLE-APP
// 2 NAME Simple GEDCOM Test
// 2 VERS 1.0
// 1 GEDC
// 2 VERS 5.5.1
// 2 FORM LINEAGE-LINKED
// 1 CHAR UTF-8
// 1 SUBM @U1@
/**
 * @brief Parses general information about a GEDCOM file.
 * @param
 * @param
 * @return
 */
// parseHeader()
// ----------------------------------------------------------------------------------------------------------------------------------- //

// TODO: to conform with my prisma schema.
// 0 @F1@ FAM // POINTER //WARN: Maybe to save inside db.
// 1 HUSB @I1@ // conjoint 1
// 1 WIFE @I2@ // conjoin 2
// 1 CHIL @I3@ // children
// 1 MARR // mariage
// 2 DATE 12 JUL 2005 // marriage date
// 2 PLAC Paris, France // marriage place
/**
 * @brief Parses information about a family and its relations. A family records relations and individuals.
 * @param
 * @param
 * @return
 *
 */
// parseFamily()

// ----------------------------------------------------------------------------------------------------------------------------------- //

// TODO: to conform with my prisma schema.
// 0 @S1@ SOUR // GEDCOM IDs source
// 1 TITL Registre des naissances de Paris // full title's source
// 1 ABBR Naissances Paris // Short version of the title. (Abrevation)
// 1 AUTH Archives de Paris // Identifies the author, organization, or authority responsible for the source.
// 1 REPO @R1@a // Indicate where the source is kept.
// 2 CALN COTE-1234 // references that indicate where to find the source physically inside the depot.
// DATA complementary infomration about the source.
// PAGE usually used when a source is linked at an accurate information.
// TEXT excerpt from a document
// NOTE add a remark about a the source

/**
 * @brief Parses information about a source. A source says where information comes from.
 * @param
 * @param
 * @return
 *
 */
// parseSource()

// ----------------------------------------------------------------------------------------------------------------------------------- //

// TODO: to conform with my prisma schema.
// 0 @U1@ SUBM
// 1 NAME Test User
// 1 ADDR 1 Test Street
// 2 CITY Paris
// 2 CTRY France
// 1 PHON +33 6 12 34 56 78
// 1 EMAIL test@example.com

// NOTE:
//  NAME  Nom du déclarant ou de l’organisme
//  ADDR  Adresse
//  ADR1  Première ligne de l’adresse
//  ADR2  Deuxième ligne de l’adresse
//  CITY  Ville
//  STAE  Région ou État
//  POST  Code postal
//  CTRY  Pays
//  PHON  Téléphone
//  EMAIL  Adresse électronique
//  FAX  Numéro de fax
//  LANG  Langue
//  NOTE  Remarque

// ----------------------------------------------------------------------------------------------------------------------------------- //
//
/**
 * @brief SUBM the person or organization that created or transmitted the file. Normally you find SUBM in HEAD.
 * @param
 * @param
 * @return
 *
 */
// parseSubmitter()
