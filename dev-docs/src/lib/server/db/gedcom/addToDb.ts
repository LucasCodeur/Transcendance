import { db } from "./client.ts";
import {
  personSchema,
  familySchema,
  type GeneaDate,
  type Event,
  type Address,
} from "#lib/schemas/gedcom/gedcomSchemas.ts";

import type { Tree, TreeHeader } from "#lib/server/tree/types.ts";
import { type Person, type Family } from "#lib/schemas/gedcom/gedcomSchemas.ts";
import type { Scalars } from "@prisma/orm-postgres/components";

type Date = Scalars<Models.genealogy_Date>;
type AddressDB = Scalars<Models.genealogy_Address>;
type PersonDB = Scalars<Models.genealogy_Person>;
type PartnershipDB = Scalars<Models.genealogy_Partnership>;
type EventDB = Scalars<Models.genealogy_Event>;

type EventType = EventDB["type"];

export namespace addDB {
  export async function all(
    genea: any,
    persons: Person[],
    families: Family[],
    treeId: string,
  ) {
    for (let person of persons) {
      await addPerson(genea, person, treeId);
    }

    for (let family of families) {
      let partnership = await genea.Partnership.where({
        gedcomId: family.gedcomId,
        treeId: treeId,
      })
        .select("id", "gedcomId")
        .first();

      if (partnership == null) {
        partnership = await addPartnership(genea, treeId, family);
        await addRelations(genea, family, treeId, partnership.id);
      }
    }

    return {
      success: true,
      data: undefined,
    };
  }
}

export async function addRelations(
  genea: any,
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
  genea: any,
  treeId: string,
  family: Family,
): PartnershipDB {
  const events: EventDB[] = [];

  if (family.marriage) events.push(mapEvent("MARR", family.marriage));

  if (family.divorce) events.push(mapEvent("DIV", family.divorce));

  return await genea.Partnership.create({
    treeId,
    gedcomId: family.gedcomId,

    events: {
      create: events,
    },
  });
}

export async function addPerson(genea: any, person: Person, treeId: string) {
  const events: EventDB[] = [];

  if (person.birth) events.push(mapEvent("BIRT", person.birth));
  if (person.death) events.push(mapEvent("DEAT", person.death));
  if (person.burial) events.push(mapEvent("BURI", person.burial));
  for (let occu of person.occupations) events.push(mapEvent("OCCU", occu));
  for (let educ of person.educations) events.push(mapEvent("EDUC", educ));
  for (let reli of person.religions) events.push(mapEvent("RELI", reli));
  for (let nati of person.nationalies) events.push(mapEvent("NATI", nati));

  const newPerson = await genea.Person.create({
    treeId: treeId,
    gedcomId: person.id,

    fullName: person.fullname,
    givenName: person.givenname,
    surName: person.surname,
    nickName: person.nickname,

    gender: person.gender ?? null,

    deceased: person.deceased ?? false,

    events: {
      create: events,
    },
  });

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

function mapEvent(type: EventType, event: Event) {
  return {
    type,
    place: event.place,

    date: event.date ? { create: [mapDate(event.date)] } : undefined,
  };
}
