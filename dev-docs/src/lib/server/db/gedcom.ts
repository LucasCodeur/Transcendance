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
    family: Family,
    treeId: String,
  ) {
    for (let person of persons) {
      await addPerson(person, treeId);
    }

    let partnerShip = await genea.Partnership.where({
      id: family.id,
      treeId: treeId,
    }).first();

    if (partnerShip == null) {
      console.log("family id : ", family.id);
      partnerShip = await genea.Partnership.create({
        treeId: treeId,
      });
    }

    await addRelations(family, treeId, partnerShip.id);

    return {
      success: true,
      data: undefined,
    };
  }

  export async function addPerson(person: Person, treeId: string) {
    console.log("PERSON ID : ", person.id);
    const newPerson = await genea.Person.create({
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
        id: family.husbandId,
      }).first();

      if (person != null) {
        const partnerLink = await genea.PartnerLink.create({
          personId: person?.id,
          id: family.husbandId,
          partnershipId: partnershipId,
          type: "HUSB",
        });
      }
    }
    if (family.wifeId != undefined) {
      const person = await genea.Person.where({
        treeId: treeId,
        id: family.wifeId,
      }).first();
      if (person != null) {
        const partnerLink = await genea.PartnerLink.create({
          personId: person?.id,
          id: family.wifeId,
          partnershipId: partnershipId,
          type: "WIFE",
        });
      }
    }

    for (let i = 0; i < family.childIds.length; i++) {
      if (family.childIds[i] != undefined) {
        const person = await genea.Person.where({
          treeId: treeId,
          id: family.childIds[i],
        }).first();

        if (person != null) {
          const childLink = await genea.ChildLink.create({
            personId: person?.id,
            id: family.childIds[i],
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
    const tree = await genea.Tree.select("name")
      .include("persons", (persons) =>
        persons
          .select(
            "id",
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
          .include("partnerLinks", (partnerLinks) =>
            partnerLinks.select("id", "personId", "partnershipId", "type"),
          )
          .include("childLinks", (childLinks) =>
            childLinks.select("id", "personId", "partnershipId", "id"),
          ),
      )
      .first();

    let treeRender: TreeData = {};

    for (let person of tree.persons)
      treeRender.persons.push(await getPersonFromDb(person));
    treeRender.families = await getFamilies(treeId);

    return treeRender;
  }

  export async function getFamilies(treeId: string): Family[] {
    let families: Family[] = [];

    const partnerships = await genea.Partnership.where({
      treeId: treeId,
    }).all();

    for (let partnership of partnerships) {
      let family: Family = {};

      for (let link of partnership.partnerlinks) {
        if (link.type === "HUSB") {
          family.husbandId = link.personId;
        } else if (link.type === "WIFE") {
          family.wifeId = link.personId;
        }
      }
      for (let link of partnership.childlinks) {
        family.childIds.push(link.personId);
      }
      families.push(family);
    }
    return families;
  }

  export async function getPersonFromDb(person) {
    let res: Person = {
      id: "",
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

    res.id = person.id;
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
