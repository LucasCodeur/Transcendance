import { db } from "../client.js";
import { addNote, addRelationsNotes } from "#lib/server/gedcom/notes/notes.js";
import {
  type GeneaDate,
  type Event,
  type Address,
  type Repository,
  type Note,
  type Source,
} from "#lib/schemas/gedcom/gedcomSchemas.js";

import { addRepository } from "#lib/server/gedcom/repositories.js";
import { addSource, addCitationRelations } from "#lib/server/gedcom/sources.js";

import { type Person, type Family } from "#lib/schemas/gedcom/gedcomSchemas.js";
import type { Scalars } from "@prisma/orm-postgres/components";

type DateDB = Scalars<Models.genealogy_Date>;
type AddressDB = Scalars<Models.genealogy_Address>;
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
    notes: Note[],
    treeId: string,
  ) {
    console.log("ADDDB ALL");
    try {
      for (let note of notes) await addNote(genea, note, treeId);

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

          await addCitationRelations(genea, treeId, family.citations, {
            kind: "family",
            id: partnership.id,
          });
        }
      }
    } catch (error) {
      console.error(error);
    }
    console.log("ADD DB END");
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
  let newPerson;
  try {
    newPerson = await genea.Person.create({
      treeId: treeId,
      gedcomId: person.gedcomId,

      fullName: person.fullname,
      givenName: person.givenname,
      surName: person.surname,
      nickName: person.nickname,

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
      date: (date) => date.create(mapDate(event.date!)),
    }),

    ...(event.address != null && {
      address: (address) => address.create(mapAddress(event.address!)),
    }),
  };
}
