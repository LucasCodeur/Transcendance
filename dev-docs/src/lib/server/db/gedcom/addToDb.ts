import { db } from "../client.ts";
import {
  addNote,
  mapNote,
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
    try {
      console.log("ADD DB ALL PERSONS: ", persons);
      for (let note of notes) await addNote(genea, note, treeId);
      console.log("ADD DB ALL after add notes");

      for (let person of persons) await addPerson(genea, person, treeId);
      console.log("ADD DB ALL after add person");

      for (let family of families) {
        let partnership = await genea.Partnership.where({
          gedcomId: family.gedcomId,
          treeId: treeId,
        })
          .select("id", "gedcomId")
          .first();

        if (partnership == null) {
          partnership = await addPartnership(genea, treeId, family);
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

  if (family.marriage) events.push(mapEvent(family.marriage, "MARR"));

  if (family.divorce) events.push(mapEvent(family.divorce, "DIV"));

  return await genea.Partnership.create({
    treeId,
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

  let newPerson;

  try {
    newPerson = await genea.Person.create({
      treeId: treeId,
      gedcomId: person.id,

      fullName: person.fullname,
      givenName: person.givenname,
      surName: person.surname,
      nickName: person.nickname,

      gender: person.gender,

      deceased: person.deceased,

      events: (event: EventDB) => event.create(events),
    });
    await addRelationsNotes(
      genea,
      person.notes,
      person.noteIds,
      "person",
      treeId,
      newPerson.id,
    );
    const testPerson = await genea.Person.where({
      id: newPerson.id,
      treeId: newPerson.treeId,
    })
      .include("notes")
      .first();
    console.log("TEST PERSON: ", testPerson);
  } catch (error) {
    console.error(error);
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

function mapEvent(event: Event, type: string) {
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
