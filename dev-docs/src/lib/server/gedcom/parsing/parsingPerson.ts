import { utilsGedcom } from "#lib/server/gedcom/utilsGedcom";
import { db } from "#prisma";
import { personSchema } from "#lib/schemas/gedcom/gedcomSchemas.ts";
import { parseEvent } from "#lib/server/gedcom/parsing/parsingUtils.ts";

import type { Person } from "#lib/schemas/gedcom/gedcomSchemas.ts";
import type { ASTNode } from "@domorium/validator";

let genea = db.orm.genealogy;

export function parseIndividual(node: ASTNode, persons: Person[]) {
  let person: Person = {
    id: node.tokens.POINTER?.value,
    birth: {},
    death: {},
    burial: {},
    familyAsSpouseIds: [],
    familyAsChildIds: [],
    occupations: [],
    educations: [],
    religions: [],
    nationalities: [],
    residences: [],
    notes: [],
    objectIds: [],
    deceased: false,
  };

  parsePerson(node.children, person);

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
function parsePerson(nodes: ASTNode[], person: Person) {
  for (let node of nodes) {
    let value;
    if (node.tokens.VALUE) value = node.tokens.VALUE.value;
    else value = null;
    let tag = node.tokens?.TAG?.value;

    switch (tag) {
      case "NAME":
        parseName(node, person);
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
        console.log(person.occupations);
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
    }
  }
  return;
}

function parseName(nodeName: ASTNode, person: Person) {
  const fullName = nodeName.tokens?.VALUE?.value.replaceAll("/", "");
  if (fullName) {
    person.fullname = fullName;
  }

  const children = nodeName.children ?? [];

  for (const node of children) {
    const tag = node.tokens?.TAG?.value;
    const value = node.tokens?.VALUE?.value;

    if (!value) continue;

    if (tag === "GIVN") {
      person.givenname = value;
    } else if (tag === "SURN") {
      person.surname = value;
    } else if (tag === "NICK") {
      person.nickname = value;
    }

    if ((!person.givenname || !person.surname) && fullName) {
      let parts: string[] = fullName.split(" ");
      person.givenname = parts[0];
      person.surname = parts[1];
    }
  }
}

export function validateIndividual(persons: Person[], person: Person) {
  const validPerson = personSchema.safeParse(person);
  if (!validPerson.success) {
    console.log("validPerson: ", validPerson, "person: ", person);
    return validPerson.error.issues.map((issue) => issue.message);
  }

  persons.push(validPerson.data);
}

export async function parseSubmitter(node: ASTNode) {
  let surname: string = "";

  for (let record of node.children) {
    let value = record.tokens?.VALUE?.value;
    let tag = record.tokens?.TAG?.value;

    if (tag === "NAME") {
      let parts: string[] = value.split(" ");
      if (parts.length === 2) surname = parts[1];
      else if (parts.length === 1) surname = parts[0];
      break;
    }
  }

  const name: string = surname + " Family";

  const tree = await genea.Tree.create({
    name: name,
  });

  return {
    success: true,
    data: tree.id,
  };
}
