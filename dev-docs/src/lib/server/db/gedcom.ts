import { db } from "./client.ts";
import type { Tree, TreeHeader } from "#lib/server/tree/types.ts";

import {
  type Person,
  type Family,
  Repository,
} from "#lib/schemas/gedcom/gedcomSchemas.ts";

export namespace geneaDB {
  export async function addToDB(
    genea: any,
    persons: Person,
    families: Family[],
    treeId: String,
  ) {
    for (let person of persons) {
      await addPerson(genea, person, treeId);
    }

    for (let family of families) {
      let partnerShip = await genea.Partnership.where({
        gedcomId: family.gedcomId,
        treeId: treeId,
      })
        .select("id", "gedcomId")
        .first();

      if (partnerShip == null) {
        partnerShip = await genea.Partnership.create({
          treeId: treeId,
          gedcomId: family.gedcomId,

          marriageDate: family.marriage?.date,
          marriagePlace: family.marriage?.place,

          divorceDate: family.divorce?.date,
          divorcePlace: family.divorce?.place,
        });

        await addRelations(genea, family, treeId, partnerShip.id);
      }
    }

    return {
      success: true,
      data: undefined,
    };
  }

  export async function addPerson(genea: any, person: Person, treeId: string) {
    const newPerson = await genea.Person.create({
      gedcomId: person.id,
      fullName: person.fullname,
      givenName: person.givenname,
      surName: person.surname,
      nickName: person.nickname,

      gender: person.gender ?? null,

      birthDate: dateOrNull(person.birth?.date),
      birthPlace: person.birth?.place ?? null,

      deceased: person.deceased ?? false,

      deathDate: dateOrNull(person.death?.date),
      deathPlace: person.death?.place,

      treeId: treeId,
    });

    return newPerson;
  }

  // export async function addRepository(
  //   genea: any,
  //   repository: Repository,
  //   treeId: string,
  //   repositoryId: string,
  // ) {}

  export async function addRelations(
    genea: any,
    family: Family,
    treeId: String,
    partnershipId: String,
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

  export function dateOrNull(value?: string): Date | null {
    if (!value) return null;

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return null;

    return date;
  }

  export async function getTree(treeId: String): Tree {
    let treeDB = await db.orm.genealogy.Tree.where({ id: treeId }).first();
    let treeData: Tree = { header: {} };

    treeData.header.id = treeDB.id;
    treeData.header.name = treeDB.name;
    treeData.persons = await getPersons(treeId);
    treeData.families = await getFamilies(treeId);

    return treeData;
  }

  export async function getPersons(treeId: string): Person[] {
    let persons: Person[] = [];

    const personsFromDB = await db.orm.genealogy.Person.where({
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

        "deceased",

        "deathDate",
        "deathPlace",
      )
      .all();

    for (let person of personsFromDB) persons.push(await getPerson(person));

    return persons;
  }

  export async function getFamilies(treeId: string): Family[] {
    let families: Family[] = [];

    const partnerships = await db.orm.genealogy.Partnership.where({
      treeId: treeId,
    })
      .include("partnerLinks", (partnerLinks) =>
        partnerLinks.select(
          "id",
          "personId",
          "partnershipId",
          "type",
          "personGedcomId",
        ),
      )
      .include("childLinks", (childLinks) =>
        childLinks.select("id", "personId", "partnershipId", "personGedcomId"),
      )
      .select(
        "id",
        "gedcomId",

        "marriageDate",
        "marriagePlace",

        "divorceDate",
        "divorcePlace",
      )
      .all();

    for (let partnership of partnerships) {
      let family: Family = {
        id: partnership.id,

        gedcomId: partnership.gedcomId,

        husbandId: "",
        husbandGedcomId: "",

        wifeId: "",
        wifeGedcomId: "",

        childIds: [],
        childGedcomIds: [],

        marriage: {
          date: partnership.marriageDate,
          place: partnership.marriagePlace,
        },
        divorce: {
          date: partnership.divorceDate,
          place: partnership.divorcePlace,
        },

        sourceIds: [],
        notes: [],
      };
      for (let link of partnership.partnerLinks) {
        if (link.type === "HUSB") {
          family.husbandId = link.personId;
          family.husbandGedcomId = link.personGedcomId;
        } else if (link.type === "WIFE") {
          family.wifeId = link.personId;
          family.wifeGedcomId = link.personGedcomId;
        }
      }
      for (let link of partnership.childLinks) {
        family.childIds.push(link.personId);
        family.childGedcomIds.push(link.personGedcomId);
      }
      families.push(family);
    }
    return families;
  }

  export async function getPerson(person) {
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

    res.death.date = person.deathDate;
    res.death.place = person.deathPlace;

    return res;
  }
}
