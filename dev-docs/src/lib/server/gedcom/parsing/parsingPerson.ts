import { db } from "#prisma";
import { personSchema } from "#lib/schemas/gedcom/gedcomSchemas.js";
import { parseEvent } from "#lib/server/gedcom/parsing/parsingUtils.js";
import { parseName } from "#lib/server/gedcom/utilsGedcom.js";
import { parseNote } from "#lib/server/gedcom/notes/notes.js";
import { parseCitation } from "#lib/server/gedcom/sources.js";

import type { Person } from "#lib/schemas/gedcom/gedcomSchemas.ts";
import type { ASTNode } from "@domorium/validator";

type GeneaDB = typeof db.orm.genealogy;

let genea = db.orm.genealogy;

export function parseIndividual(
  node: ASTNode,
  persons: Person[],
  value: string,
) {
  console.log("PARSE INDIVIDUAL BEGIN");
  const person: Person = parsePerson(node.children, value);

  let errors = validateIndividual(persons, person);
  if (errors != undefined && errors.length > 0)
    return {
      success: false,
      kind: "Person was wrong",
      errors: [
        {
          code: "ERRORS_PERSON",
          message: errors,
        },
      ],
    };
  console.log("PARSE INDIVIDUAL END");
  return {
    success: true,
    data: undefined,
  };
}

/**
 * @brief Parses information about a person. A person is an individual with information such as first name, last name, birthday, etc.
 * @param
 * @param
 * @return
 */
function parsePerson(nodes: ASTNode[], gedcomId: string): Person {
  console.log("parse person begin");
  const person: Person = {
    gender: null,

    names: null,

    birth: null,
    death: null,
    burial: null,

    occupations: [],
    educations: [],
    nationalities: [],
    residences: [],
    religions: [],

    deceased: null,

    id: null,
    gedcomId: gedcomId,

    familyAsSpouseIds: [],
    familyAsChildIds: [],

    citations: [],

    notes: [],
    noteIds: [],

    media: [],
    objectIds: [],
  };

  for (let node of nodes) {
    let value;
    if (node.tokens.VALUE) value = node.tokens.VALUE.value;
    else value = null;

    let tag = node.tokens?.TAG?.value;

    let pointer = node.tokens.POINTER?.value;
    let xref = node.tokens.XREF?.value;

    let gedcomId;
    let res;

    if (xref) gedcomId = xref;
    else gedcomId = pointer;

    switch (tag) {
      case "NAME":
        person.names = parseName(node);
        break;
      case "SEX":
        if (value === undefined) person.gender = null;
        else {
          if (value === "M") person.gender = "M";
          else person.gender = "F";
        }
        break;
      case "BIRT":
        person.birth = parseEvent(node.children, value);
        break;
      case "DEAT":
        person.deceased = true;
        person.death = parseEvent(node.children, value);
        break;
      case "BURI":
        person.burial = parseEvent(node.children, value);
        break;
      case "OCCU":
        person.occupations.push(parseEvent(node.children, value));
        break;
      case "EDUC":
        person.educations.push(parseEvent(node.children, value));
        break;
      case "RELI":
        person.religions.push(parseEvent(node.children, value));
        break;
      case "NATI":
        person.nationalities.push(parseEvent(node.children, value));
        break;
      case "RESI":
        person.residences.push(parseEvent(node.children, value));
        break;
      case "FAMS":
        if (node.tokens?.XREF?.value) {
          if (person.familyAsSpouseIds == null) person.familyAsSpouseIds = [];
          person.familyAsSpouseIds.push(node.tokens.XREF.value);
        }
        break;
      case "FAMC":
        if (node.tokens?.XREF?.value) {
          if (person.familyAsChildIds == null) person.familyAsChildIds = [];
          person.familyAsChildIds?.push(node.tokens.XREF.value);
        }
        break;
      case "NOTE":
        res = parseNote(node.children, value, gedcomId!);
        if (res?.success) {
          if (typeof res.data === "string") person.noteIds.push(res.data);
          else person.notes?.push(res.data);
        }
        break;
      case "SOUR": {
        const res = parseCitation(node, gedcomId!);
        if (!res.success) return res;
        person.citations.push(res.data);
        break;
      }
    }
  }
  console.log("person: ", person);
  return person;
}

export function validateIndividual(persons: Person[], person: Person) {
  const validPerson = personSchema.safeParse(person);
  if (!validPerson.success) {
    return validPerson.error.issues.map((issue) => issue.message);
  }

  persons.push(validPerson.data);
}
