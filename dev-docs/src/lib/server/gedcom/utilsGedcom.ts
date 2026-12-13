import { GedcomDocument } from "@domorium/validator";
import { db } from "#prisma";
import { geneaDateSchema } from "#lib/schemas/gedcom/gedcomSchemas.ts";
import pkg from "read-gedcom";
import { parseDate, type ValueDate, type ValuePartDate } from "read-gedcom";

import type { ASTNode } from "@domorium/validator";
import type { Person, GeneaDate } from "#lib/schemas/gedcom/gedcomSchemas.ts";
import type { Tree } from "#lib/server/tree/types.ts";

export const genea = db.orm.genealogy;
export namespace utilsGedcom {
  export function fillDate(value: string): GeneaDate | null {
    const parsedDate = parseDate(value);
    if (!parsedDate) return null;

    let calendar;
    let qualifier: GeneaDate["qualifier"] = "EXACT";
    let start: ValuePartDate | null = null;
    let end: ValuePartDate | null = null;
    let type;

    if (parsedDate.isDatePunctual) {
      start = parsedDate.date;
      if (parsedDate.isDateInterpreted) qualifier = "INT";
      else if (parsedDate.isDateApproximated) {
        type = parsedDate.approximationKind;
        if (type.isAbout) qualifier = "ABT";
        else if (type.isEstimated) qualifier = "EST";
        else if (type.isCalculated) qualifier = "CAL";
      }
    } else if (parsedDate.isDateRange) {
      if ("dateAfter" in parsedDate) start = parsedDate.dateAfter;
      if ("dateBefore" in parsedDate) end = parsedDate.dateBefore;
      if (start && end) qualifier = "BET";
      else if (start) qualifier = "AFT";
      else qualifier = "BEF";
    } else if (parsedDate.isDatePeriod) {
      if ("dateFrom" in parsedDate) start = parsedDate.dateFrom;
      if ("dateTo" in parsedDate) end = parsedDate.dateTo;
      if (start) qualifier = "FROM";
      else qualifier = "TO";
    } else qualifier = undefined;

    if (start) calendar = start.calendar;
    else if (end) calendar = end.calendar;
    let typeCalendar: string;
    if (calendar?.isHebrew) typeCalendar = "HEBREW";
    else if (calendar?.isJulian) typeCalendar = "JULIAN";
    else if (calendar?.isFrenchRepublican) typeCalendar = "FRENCH_REPUBLICAN";
    else if (calendar?.isUnknown) typeCalendar = "UNKNOWN";
    else typeCalendar = "GREGORIAN";

    return {
      raw: value,
      qualifier: qualifier,
      calendar: typeCalendar,

      startDay: start && "day" in start ? start.day : null,
      startMonth: start && "month" in start ? start.month : null,
      startYear: start ? start.year.value : null,

      endDay: end && "day" in end ? end.day : null,
      endMonth: end && "month" in end ? end.month : null,
      endYear: end ? end.year.value : null,

      phrase: parsedDate.hasPhrase ? parsedDate.phrase : null,
    };
  }

  export function printGedcomTree(document: GedcomDocument) {
    for (const record of document.getNodes()) {
      printNode(record);
    }
  }

  export function printNode(node: ASTNode) {
    const tag: string | undefined = getTag(node);
    const value: string | undefined = getValue(node);
    const level: string | undefined = getLevel(node);
    const xref: string | undefined = getXref(node);
    const pointer: string | undefined = getPointer(node);
    console.log(
      "---------------------------------------------------------------------",
    );
    console.log("TAG: ", tag);
    console.log("VALUE:", value);
    console.log("LEVEL:", level);
    console.log("XREF:", xref);
    console.log("POINTER:", pointer);
    console.log(
      "---------------------------------------------------------------------",
    );
    let i = 0;
    while (1) {
      const nodeChildren: ASTNode | undefined = getNode(node, i);
      if (nodeChildren) printNode(nodeChildren);
      else break;
      i++;
    }
  }

  export function getPointer(node: ASTNode): string | undefined {
    return node.tokens.POINTER?.value;
  }

  export function getNode(node: ASTNode, i: number): ASTNode | undefined {
    return node.children[i];
  }

  export function getTag(node: ASTNode): string | undefined {
    return node.tokens?.TAG?.value;
  }

  export function getValue(node: ASTNode): string | undefined {
    return node.tokens?.VALUE?.value;
  }

  export function getLevel(node: ASTNode): string | undefined {
    return node.tokens?.LEVEL?.value;
  }

  export function getXref(node: ASTNode): string | undefined {
    return node.tokens.XREF?.value;
  }

  export async function printByPerson(person) {
    const partnershipId = person.childLinks[0].partnershipId;

    const partnership = await genea.Partnership.where({
      id: partnershipId,
    })
      .include("partnerLinks")
      .include("childLinks")
      .first();

    for (let link of partnership?.partnerLinks) {
      const person = await genea.Person.where({
        id: link.personId,
      }).first();
    }

    for (let link of partnership?.childLinks) {
      const person = await genea.Person.where({
        id: link.personId,
      }).first();
    }
  }

  export async function printTrees() {
    const trees = await genea.Tree.select("name")
      .include("persons", (persons) =>
        persons
          .select(
            "id",
            "gedcomId",

            "gender",

            "givenName",
            "surName",
            "fullName",
            "nickName",
            "maidenName",
            "marriedName",

            "birthDate",
            "birthPlace",

            "deceased",
            "deathDate",
            "deathPlace",
          )
          .include("partnerLinks", (partnerLinks) =>
            partnerLinks.select(
              "id",
              "personId",
              "partnershipId",
              "personGedcomId",
              "type",
            ),
          )
          .include("childLinks", (childLinks) =>
            childLinks.select(
              "id",
              "personId",
              "partnershipId",
              "personGedcomId",
            ),
          ),
      )
      .all();

    for (const tree of trees) {
      await utilsGedcom.printTree(tree);
    }
  }

  export async function printTree(tree: Tree) {
    console.log("================================");
    console.log("Family tree: ", tree.name);
    console.log("================================");

    const persons = tree.persons ?? [];

    console.log("Number of persons: ", persons.length);

    for (const person of persons) {
      await printPerson(person, tree.id);
    }
  }

  export async function printPerson(person: Person, treeId: String) {
    console.log("--------------------------------");
    console.log("Person");
    console.log("--------------------------------");

    console.log("Id: ", person.gedcomId);

    console.log("Gender: ", person.gender);

    console.log("Full name: ", person.fullName);
    console.log("Given name: ", person.givenName);
    console.log("Surname: ", person.surName);
    console.log("Nickname: ", person.nickName);
    console.log("Married name: ", person.marriedName);

    console.log("Birth date: ", person.birthDate);
    console.log("Birth place: ", person.birthPlace);

    console.log("Dead: ", person.deceased === true ? "Yes" : "No");

    console.log("Death date: ", person.deathDate);
    console.log("Death place: ", person.deathPlace);

    const record = await genea.Person.where({
      treeId: treeId,
      gedcomId: person.gedcomId,
      fullName: person.fullname,
      givenName: person.givenname,
      surName: person.surname,
      rsonnelles,
    })
      .select("id")
      .first();

    console.log("Partner relations: ");
    await printRelations(record.id, person.partnerLinks ?? []);

    console.log("Child relations: ");
    await printChildRelations(record.id, person.childLinks ?? []);
  }

  export async function printRelations(
    personId: String,
    partnerLinks: PartnerLink[],
  ) {
    if (partnerLinks === undefined) return;
    for (const partnerLink of partnerLinks) {
      console.log("--------------------------------");
      console.log("Partnership");
      console.log("--------------------------------");

      console.log("Partnership id: ", partnerLink.partnershipId);
      console.log("Relation type: ", partnerLink.type);

      const partnership = await genea.Partnership.where({
        id: partnerLink.partnershipId,
      })
        .include("partnerLinks", (partnerLinks) =>
          partnerLinks.select("personId", "type"),
        )
        .include("childLinks", (childLinks) => childLinks.select("personId"))
        .first();

      if (!partnership) {
        console.log("Partnership not found");
        continue;
      }

      for (let link of partnership.partnerLinks) {
        const partner = await genea.Person.where({
          id: link.personId,
        }).first();

        if (partner && link.personId != personId) {
          console.log("Partner: ", partner.givenName, partner.surName);
        }
      }

      for (let link of partnership.childLinks) {
        const child = await genea.Person.where({
          id: link.personId,
        }).first();

        if (child) {
          console.log("Child: ", child.givenName, child.surName);
        }
      }
    }
  }

  export async function printChildRelations(
    personId: Person,
    childLinks: ChildLink[],
  ) {
    if (childLinks === undefined) return;
    for (const childLink of childLinks) {
      const child = await genea.Person.where({
        id: childLink.personId,
      }).first();

      if (child && child.id != personId) {
        console.log("Child: ", child.givenName, child.surName);
      }
    }
  }
}
