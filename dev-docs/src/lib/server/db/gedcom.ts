import { db } from "./client.ts";

import type { Person, Family } from "#lib/schemas/gedcom/gedcomSchemas.ts";

type TreeData = {
  persons: Person[];
  families: Family[];
};

export namespace geneaDB {
  export const genea = db.orm.genealogy;

  export async function addToDB(
    persons: Person,
    families: Family[],
    treeId: String,
  ) {
    for (let person of persons) {
      await addPerson(person, treeId);
    }

    for (let family of families) {
      console.log("ADDTODB: FAMILY gedcom id: ", family.gedcomId);
      let partnerShip = await genea.Partnership.where({
        gedcomId: family.gedcomId,
        treeId: treeId,
      })
        .select("id", "gedcomId")
        .first();

      if (partnerShip == null) {
        console.log("FAMILY ID: ", family.id);
        partnerShip = await genea.Partnership.create({
          treeId: treeId,
          gedcomId: family.gedcomId,
        });
        console.log("ADDTODB: partnership: ", partnerShip);

        await addRelations(family, treeId, partnerShip.id);
      }
    }

    return {
      success: true,
      data: undefined,
    };
  }

  export async function addPerson(person: Person, treeId: string) {
    const newPerson = await genea.Person.create({
      gedcomId: person.id,
      fullName: person.fullname,
      givenName: person.givenname,
      surName: person.surname,

      gender: person.gender ?? null,

      birthDate: dateOrNull(person.birth?.date),
      birthPlace: person.birth?.place ?? null,
      birthAdress: person.birth?.address ?? null,

      deceased: person.deceased ?? false,

      deathDate: dateOrNull(person.death?.date),
      deathPlace: person.death?.place ?? null,

      treeId: treeId,
    });

    return newPerson;
  }

  export async function addRelations(
    family: Family,
    treeId: String,
    partnershipId: String,
  ) {
    if (family.husbandId != undefined) {
      const person = await genea.Person.where({
        treeId: treeId,
        gedcomId: family.husbandId,
      }).first();

      if (person != null) {
        const partnerLink = await genea.PartnerLink.create({
          personId: person?.id,
          partnershipId: partnershipId,
          type: "HUSB",
        });
      }
    }
    if (family.wifeId != undefined) {
      const person = await genea.Person.where({
        treeId: treeId,
        gedcomId: family.wifeId,
      }).first();

      if (person != null) {
        const partnerLink = await genea.PartnerLink.create({
          personId: person?.id,
          gedcomId: family.wifeId,
          partnershipId: partnershipId,
          type: "WIFE",
        });
      }
    }

    for (let i = 0; i < family.childIds.length; i++) {
      if (family.childIds[i] != undefined) {
        const person = await genea.Person.where({
          treeId: treeId,
          gedcomId: family.childIds[i],
        }).first();

        if (person != null) {
          const childLink = await genea.ChildLink.create({
            personId: person?.id,
            gedcomId: family.childIds[i],
            partnershipId: partnershipId,
          });
        }
      }
    }
  }

  export function dateOrNull(value?: string): Date | null {
    if (!value) return null;

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return null;

    return date;
  }

  export async function getTreeFromDb(treeId: String): TreeData {
    let treeRender: TreeData = {};

    treeRender.persons = await getPersons(treeId);
    treeRender.families = await getFamilies(treeId);

    return treeRender;
  }

  export async function getPersons(treeId: string): Person[] {
    let persons: Person[] = [];

    const personsFromDB = await genea.Person.where({
      treeId: treeId,
    })
      .select(
        "id",
        "gedcomId",
        "givenName",
        "surName",
        "fullName",
        "gender",
        "birthDate",
        "birthPlace",
        "birthAdress",
        "deceased",
        "deathDate",
        "deathPlace",
      )
      .all();

    for (let person of personsFromDB)
      persons.push(await getPersonFromDb(person));

    return persons;
  }

  export async function getFamilies(treeId: string): Family[] {
    let families: Family[] = [];

    const partnerships = await genea.Partnership.where({
      treeId: treeId,
    })
      .include("partnerLinks", (partnerLinks) =>
        partnerLinks.select("id", "personId", "partnershipId", "type"),
      )
      .include("childLinks", (childLinks) =>
        childLinks.select("id", "personId", "partnershipId", "gedcomId"),
      )
      .select("id", "gedcomId")
      .all();

    console.log("PARTNERSHIPS: ", partnerships);
    for (let partnership of partnerships) {
      let family: Family = {
        id: partnership.id,
        gedcomId: partnership.gedcomId,
        husbandId: "",
        wifeId: "",
        childIds: [],
        marriage: {},
        divorce: {},
        sourceIds: [],
        notes: [],
      };
      console.log(partnership.partnerLinks);
      for (let link of partnership.partnerLinks) {
        if (link.type === "HUSB") {
          family.husbandId = link.personId;
        } else if (link.type === "WIFE") {
          family.wifeId = link.personId;
        }
      }
      for (let link of partnership.childLinks) {
        family.childIds.push(link.personId);
      }
      families.push(family);
    }
    return families;
  }

  export async function getPersonFromDb(person) {
    let res: Person = {
      id: person.id,
      gedcomId: person.gedcomId,
      birth: {},
      death: {},
      burial: {},
      familyAsSpouseIds: [],
      familyAsChildIds: [],
      occupations: [],
      education: [],
      notes: [],
      objectIds: [],
    };

    res.fullname = person.fullName;
    res.surname = person.surName;
    res.givenname = person.givenName;

    res.birth.date = person.birthDate;
    res.birth.place = person.birthPlace;
    res.birth.address = person.birthAdress;

    res.death.address = person.deathDate;
    res.death.place = person.deathDate;

    return res;
  }
}
