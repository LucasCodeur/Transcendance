import { db } from "#prisma";
import { personSchema } from "#lib/schemas/gedcom/gedcomSchemas.js";
import {
  parseName,
  getEvent,
  getEvents,
  mapEvent,
  parseEvent,
} from "#lib/server/gedcom/utilsGedcom.js";
import {
  parseNote,
  addRelationsNotes,
  getNotes,
} from "#lib/server/gedcom/notes/notes.js";
import {
  getCitations,
  parseCitation,
  addCitationRelations,
} from "#lib/server/gedcom/sources.js";

import type { Person, Event, Note } from "#lib/schemas/gedcom/gedcomSchemas.ts";
import type { ASTNode } from "@domorium/validator";
// import type { Models } from "../../../prisma/contract.d.js";
// import type { Scalars } from "@prisma/orm-postgres/components/runtime";

type NoteDB = Scalars<Models.genealogy_Note>;
type EventDB = Scalars<Models.genealogy_Event>;
type PersonDB = Scalars<Models.genealogy_Person>;
type GeneaDB = typeof db.orm.genealogy;
type EventType = EventDB["type"];

export function parseIndividual(
  node: ASTNode,
  persons: Person[],
  value: string,
) {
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

  return person;
}

export function validateIndividual(persons: Person[], person: Person) {
  const validPerson = personSchema.safeParse(person);
  if (!validPerson.success) {
    return validPerson.error.issues.map((issue) => issue.message);
  }

  persons.push(validPerson.data);
}

export async function addPerson(
  genea: GeneaDB,
  person: Person,
  treeId: string,
) {
  let newPerson;
  try {
    newPerson = await genea.Person.create({
      treeId: treeId,
      gedcomId: person.gedcomId,

      fullName: person.names?.fullname,
      givenName: person.names?.givenname,
      surName: person.names?.surname,
      nickName: person.names?.nickname,
      maidenName: person.names?.maidenname,
      marriedName: person.names?.marriedname,

      gender: person.gender,

      deceased: person.deceased,
    });

    await addRelationsNotes(
      genea,
      person.notes ?? [],
      person.noteIds ?? [],
      "person",
      treeId,
      newPerson.id,
    );
    type eventSourced = { key: string; value: Event }[];

    let events: eventSourced = [];
    const notes: NoteDB[] = [];

    if (person.birth) events.push({ key: "BIRT", value: person.birth });
    if (person.death) events.push({ key: "DEAT", value: person.death });
    if (person.burial) events.push({ key: "BURI", value: person.burial });
    for (let occu of person.occupations)
      events.push({ key: "OCCU", value: occu });
    for (let educ of person.educations)
      events.push({ key: "EDUC", value: educ });
    for (let reli of person.religions)
      events.push({ key: "RELI", value: reli });
    for (let nati of person.nationalities)
      events.push({ key: "NATI", value: nati });
    for (let resi of person.residences)
      events.push({ key: "RESI", value: resi });

    for (let event of events) {
      if (event.value === undefined || event.value === null) continue;
      const createdEvent = await genea.Event.create({
        ...mapEvent(event.value, event.key as EventType),
        personId: newPerson.id,
      });

      await addRelationsNotes(
        genea,
        event.value.notes ?? [],
        event.value.noteIds ?? [],
        "event",
        treeId,
        createdEvent.id,
      );

      await addCitationRelations(genea, treeId, event.value.citations, {
        kind: "event",
        id: createdEvent.id,
      });
    }

    await addCitationRelations(genea, treeId, person.citations, {
      kind: "person",
      id: newPerson.id,
    });
  } catch (error) {
    console.error(error);
  }
  return newPerson;
}

export async function getPerson(
  genea: GeneaDB,
  treeId: string,
  person: PersonDB,
): Promise<Person> {
  let notes: Note[] | null = await getNotes(genea, treeId, person.notes);

  return {
    id: person.id,
    gedcomId: person.gedcomId,

    names: {
      fullname: person.fullName,
      surname: person.surName,
      givenname: person.givenName,
      nickname: person.nickName,
      marriedname: person.marriedName,
    },

    gender: person.gender,
    deceased: person.deceased,

    birth: await getEvent(genea, treeId, person.events, "BIRT"),
    death: await getEvent(genea, treeId, person.events, "DEAT"),
    burial: await getEvent(genea, treeId, person.events, "BURI"),

    occupations: await getEvents(genea, treeId, person.events, "OCCU"),
    educations: await getEvents(genea, treeId, person.events, "EDUC"),
    nationalities: await getEvents(genea, treeId, person.events, "NATI"),
    religions: await getEvents(genea, treeId, person.events, "RELI"),
    residences: await getEvents(genea, treeId, person.events, "RESI"),

    familyAsSpouseIds:
      person.partnerLinks?.map((link: PartnerLinkDB) => link.partnershipId) ??
      [],

    familyAsChildIds:
      person.childLinks?.map((link: ChildLinkDB) => link.partnershipId) ?? [],

    citations: await getCitations(genea, treeId, person.citations),
    noteIds: person.noteIds ?? [],
    notes: notes,
    media: person.media ?? [],
    objectIds: [],
  };
}
