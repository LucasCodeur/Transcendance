import { db } from "../client.js";
import { addNote, addRelationsNotes } from "#lib/server/gedcom/notes/notes.js";
import {
  submitterSchema,
  treeHeaderSchema,
  type GeneaDate,
  type Event,
  type Address,
  type Repository,
  type Note,
  type Source,
  type Submitter,
  type Corporation,
  type TreeHeaderSource,
  type TreeHeader,
} from "#lib/schemas/gedcom/gedcomSchemas.js";

import { addRepository } from "#lib/server/gedcom/repositories.js";
import { addPartnership } from "#lib/server/gedcom/parsing/parsingFamily.js";
import { addSubmitter, addTreeHeader } from "#lib/server/gedcom/header.js";
import { addSource, addCitationRelations } from "#lib/server/gedcom/sources.js";

import { type Person, type Family } from "#lib/schemas/gedcom/gedcomSchemas.js";
import type { Scalars } from "@prisma/orm-postgres/components";

type AddressDB = Scalars<Models.genealogy_Address>;
type DateDB = Scalars<Models.genealogy_Date>;
type PartnershipDB = Scalars<Models.genealogy_Partnership>;
type EventDB = Scalars<Models.genealogy_Event>;
type NoteDB = Scalars<Models.genealogy_Note>;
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
    console.log("ADD DB END");
    return {
      success: true,
      data: undefined,
    };
  }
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
        ...mapEvent(event.value, event.key),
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

export function mapDate(date: GeneaDate): DateDB {
  return {
    raw: date.raw,
    qualifier: date.qualifier,
    calendar: date.calendar,

    startDay: date.startDay ?? null,
    startMonth: date.startMonth ?? null,
    startYear: date.startYear ?? null,

    endDay: date.endDay ?? null,
    endMonth: date.endMonth ?? null,
    endYear: date.endYear ?? null,

    phrase: date.phrase ?? null,
  };
}

export function mapAddress(address: Address): AddressDB {
  return {
    value: address.value ?? null,
    city: address.city ?? null,
    state: address.state ?? null,
    post: address.postalCode ?? null,
    country: address.country ?? null,
  };
}

export function mapEvent(event: Event, type: string): EventDB {
  return {
    type: type,
    place: event.place,
    value: event.value,

    ...(event.date != null && {
      date: (date: DateDB) => date.create(mapDate(event.date!)),
    }),

    ...(event.address != null && {
      address: (address: AddressDB) =>
        address.create(mapAddress(event.address!)),
    }),
  };
}
