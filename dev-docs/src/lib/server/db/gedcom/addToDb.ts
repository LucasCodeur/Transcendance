import { db } from "../client.ts";
import {
  addNote,
  mapNote,
  mapNotes,
  addRelationsNotes,
} from "#lib/server/gedcom/notes/notes.ts";
import {
  personSchema,
  familySchema,
  type GeneaDate,
  type Event,
  type Address,
  type Note,
} from "#lib/schemas/gedcom/gedcomSchemas.ts";

import type { Tree, TreeHeader } from "#lib/server/tree/types.ts";
import { type Person, type Family } from "#lib/schemas/gedcom/gedcomSchemas.ts";
import type { Scalars } from "@prisma/orm-postgres/components";

type Date = Scalars<Models.genealogy_Date>;
type AddressDB = Scalars<Models.genealogy_Address>;
type PersonDB = Scalars<Models.genealogy_Person>;
type PartnershipDB = Scalars<Models.genealogy_Partnership>;
type EventDB = Scalars<Models.genealogy_Event>;
type NoteDB = Scalars<Models.genealogy_Note>;
type GeneaDB = typeof db.orm.genealogy;

type EventType = EventDB["type"];

export namespace addDB {
  export async function all(
    genea: GeneaDB,
    persons: Person[],
    families: Family[],
    notes: Note[],
    treeId: string,
  ) {
    console.log("ADDDB ALL: NOTES: ", notes);
    try {
      for (let note of notes) await addNote(genea, note, treeId);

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
          console.log("add relations notes: family.notes", family.notes);
          await addRelationsNotes(
            genea,
            family.notes,
            family.noteIds,
            "family",
            treeId,
            partnership.id,
          );
          if (partnership && partnership.id)
            await addRelations(genea, family, treeId, partnership.id);
          else return;
        }
      }
    } catch (error) {
      console.error(error);
    }
    return {
      success: true,
      data: undefined,
    };
  }
}

export async function addRelations(
  genea: GeneaDB,
  family: Family,
  treeId: string,
  partnershipId: string,
) {
  if (family.husbandGedcomId != undefined) {
    const person = await genea.Person.where({
      treeId: treeId,
      gedcomId: family.husbandGedcomId,
    }).first();

    if (person != null) {
      const partnerLink = await genea.PartnerLink.create({
        personId: person?.id,
        partnershipId: partnershipId,
        personGedcomId: family.husbandGedcomId,
        type: "HUSB",
      });
    }
  }

  if (family.wifeGedcomId != undefined) {
    const person = await genea.Person.where({
      treeId: treeId,
      gedcomId: family.wifeGedcomId,
    }).first();

    if (person != null) {
      const partnerLink = await genea.PartnerLink.create({
        personId: person?.id,
        personGedcomId: family.wifeGedcomId,
        partnershipId: partnershipId,
        type: "WIFE",
      });
    }
  }

  for (let i = 0; i < family.childGedcomIds.length; i++) {
    if (family.childGedcomIds[i] != undefined) {
      const person = await genea.Person.where({
        treeId: treeId,
        gedcomId: family.childGedcomIds[i],
      }).first();

      if (person != null) {
        const childLink = await genea.ChildLink.create({
          personId: person?.id,
          personGedcomId: family.childGedcomIds[i],
          partnershipId: partnershipId,
        });
      }
    }
  }
}

export async function addPartnership(
  genea: GeneaDB,
  treeId: string,
  family: Family,
): PartnershipDB {
  const events: EventDB[] = [];

  console.log("ADD PARTNERSHIP: FAMILY", family);
  if (family.marriage) events.push(mapEvent(family.marriage, "MARR"));

  if (family.divorce) events.push(mapEvent(family.divorce, "DIV"));

  return await genea.Partnership.create({
    treeId: treeId,
    gedcomId: family.gedcomId,

    ...(events.length > 0 && {
      events: (event) => event.create(events),
    }),
  });
}

export async function addPerson(
  genea: GeneaDB,
  person: Person,
  treeId: string,
) {
  const events: EventDB[] = [];
  const notes: NoteDB[] = [];

  if (person.birth) events.push(mapEvent(person.birth, "BIRT"));
  if (person.death) events.push(mapEvent(person.death, "DEAT"));
  if (person.burial) events.push(mapEvent(person.burial, "BURI"));
  for (let occu of person.occupations) events.push(mapEvent(occu, "OCCU"));
  for (let educ of person.educations) events.push(mapEvent(educ, "EDUC"));
  for (let reli of person.religions) events.push(mapEvent(reli, "RELI"));
  for (let nati of person.nationalities) events.push(mapEvent(nati, "NATI"));
  for (let resi of person.residences) events.push(mapEvent(resi, "RESI"));

  console.log("ADD PERSON: events: bleach", events);

  // console.log("ADD PERSON: events: prout: ", events);
  let newPerson;
  // .include("childLinks", (childLinks) =>
  //             childLinks.select(
  //               "id",
  //               "personId",
  //               "partnershipId",
  //               "personGedcomId",
  //             ),
  //           ),
  try {
    newPerson = await genea.Person.include("events", (events) =>
      events.include("notes"),
    ).create({
      treeId: treeId,
      gedcomId: person.gedcomId,

      fullName: person.fullname,
      givenName: person.givenname,
      surName: person.surname,
      nickName: person.nickname,

      gender: person.gender,

      deceased: person.deceased,

      events: (event: EventDB) => event.create(events),
    });
    console.log("ADD RELATIONS NOTES BEFORE: ", newPerson.id);

    await addRelationsNotes(
      genea,
      person.notes,
      person.noteIds,
      "person",
      treeId,
      newPerson.id,
    );
  } catch (error) {
    console.error(error);
  }
  const test = await genea.Person.where({
    id: newPerson.id,
  })
    .include("events")
    .first();

  console.log("pinguin: ", newPerson);
  for (let event of newPerson.events) {
    console.log("event: patate: ", event.id);
    if (event.notes || event.noteIds)
      await addRelationsNotes(
        genea,
        event.notes,
        event.noteIds,
        "event",
        treeId,
        event.id,
      );
  }

  return newPerson;
}

function mapDate(date: GeneaDate) {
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

function mapEvent(event: Event, type: string): EventDB {
  return {
    type: type,
    place: event.place,
    value: event.value,

    ...(event.date != null && {
      date: (date) => date.create(mapDate(event.date!)),
    }),

    ...(event.address != null && {
      address: (address) => address.create(mapAddress(event.address!)),
    }),
  };
}

function mapAddress(address: Address) {
  return {
    value: address.value ?? null,
    city: address.city ?? null,
    state: address.state ?? null,
    post: address.postalCode ?? null,
    country: address.country ?? null,
  };
}
