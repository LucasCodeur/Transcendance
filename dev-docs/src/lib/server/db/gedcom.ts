import { db } from "./client.ts";
import {
  personSchema,
  familySchema,
} from "#lib/schemas/gedcom/gedcomSchemas.ts";

import type { Tree, TreeHeader } from "#lib/server/tree/types.ts";
import { type Person, type Family } from "#lib/schemas/gedcom/gedcomSchemas.ts";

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
    // const date = await genea.Date.create({
    //   raw: person.birth.date?;
    // });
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

  let genea = db.orm.genealogy;

  export async function getTreeByGeneration(
    personId: String,
    generation: number,
  ) {
    let resPersons = new Map<string, Person>();
    let resFamilies = new Map<string, Family>();

    let currentPersons: Person[] = [];
    let nextPersons: Person[] = [];

    const person = await genea.Person.where({
      id: personId,
    }).first();
    if (person === null) return;

    const personMapped: Person = mapPerson(person);

    currentPersons.push(personMapped);
    resPersons.set(personMapped.id, personMapped);

    let i = 0;
    while (i < generation) {
      for (let person of currentPersons) {
        const res: Tree | null = await getFamiliesByPerson(person.id);

        if (res?.persons != undefined) {
          for (let person of res.persons) {
            if (!resPersons.has(person.id)) {
              resPersons.set(person.id, person);
              nextPersons.push(person);
            }
          }
        }
        if (res?.families != undefined) {
          for (let family of res.families) {
            if (!resFamilies.has(family.id)) {
              resFamilies.set(family.id, family);
            }
          }
        }
      }
      currentPersons = nextPersons;
      nextPersons = [];
      i++;
    }

    let tree: Tree = {
      header: { id: "", name: "", writePerm: false },
      persons: resPersons,
      families: resFamilies,
    };

    return tree;
  }

  export async function getFamiliesByPerson(
    personId: string,
  ): Promise<Tree | null> {
    const person = await genea.Person.where({
      id: personId,
    })
      .include("partnerLinks")
      .include("childLinks")
      .first();

    if (!person) return null;

    let resultPersons: Person[] = [];
    let resultFamilies: Family[] = [];

    if (person.partnerLinks) {
      for (let link of person.partnerLinks) {
        const res = await getFamilyByPerson(link.partnershipId);
        if (!res) return null;

        const { family, persons } = res;
        if (persons != undefined) resultPersons.push(...persons);
        if (family != undefined) resultFamilies.push(family);
      }
    }

    if (person.childLinks) {
      for (let link of person.childLinks) {
        const res = await getFamilyByPerson(link.partnershipId);
        if (!res) return null;

        const { family, persons } = res;
        resultPersons.push(...persons);
        resultFamilies.push(family);
      }
    }

    let tree: Tree = {
      header: { id: "", name: "", writePerm: false },
      persons: resultPersons,
      families: resultFamilies,
    };

    return tree;
  }

  export async function getFamilyByPerson(
    partnershipId: string,
  ): Promise<{ family: Family; persons: Person[] } | null> {
    if (!partnershipId) return null;

    const partnership = await genea.Partnership.where({
      id: partnershipId,
    })
      .include("partnerLinks")
      .include("childLinks")
      .first();

    if (!partnership) return null;

    const family: Family = {
      id: partnership.id,
      childIds: [],
      childGedcomIds: [],
      sourceIds: [],
      notes: [],
    };

    const persons: Person[] = [];

    for (const link of partnership.partnerLinks) {
      const parent = await genea.Person.where({
        id: link.personId,
      }).first();

      if (!parent) continue;

      persons.push(mapPerson(parent));

      if (link.role === "HUSB") {
        family.husbandId = parent.id;
        family.husbandGedcomId = parent.gedcomId ?? undefined;
      }

      if (link.role === "WIFE") {
        family.wifeId = parent.id;
        family.wifeGedcomId = parent.gedcomId ?? undefined;
      }
    }

    for (const link of partnership.childLinks) {
      const child = await genea.Person.where({
        id: link.personId,
      }).first();

      if (!child) continue;

      persons.push(mapPerson(child));

      family.childIds.push(child.id);

      if (child.gedcomId) family.childGedcomIds.push(child.gedcomId);
    }

    return { family, persons };
  }

  export function mapPerson(person): Person {
    const result: Person = {
      id: person.id,
      occupations: [],
      education: [],
      deceased: false,
    };

    if (person.gedcomId) result.gedcomId = person.gedcomId;

    if (person.gender) result.gender = person.gender;

    if (person.fullName) result.fullname = person.fullName;

    if (person.givenName) result.givenname = person.givenName;

    if (person.surName) result.surname = person.surName;

    if (person.nickName) result.nickname = person.nickName;

    if (person.marriedName) result.marriedname = person.marriedName;

    if (person.deceased) result.deceased = person.deceased;

    if (person.birthDate || person.birthPlace) {
      result.birth = {};

      if (person.birthDate) result.birth.date = person.birthDate;
      if (person.birthPlace) result.birth.place = person.birthPlace;
    }

    if (person.deathDate || person.deathPlace) {
      result.death = {};

      if (person.deathDate) result.death.date = person.deathDate;
      if (person.deathPlace) result.death.place = person.deathPlace;
    }

    return personSchema.parse(result);
  }

  export function mapFamily(partnership): Family {
    const family: Family = {
      id: partnership.id,
      childIds: [],
      childGedcomIds: [],
      sourceIds: [],
      notes: [],
    };

    if (partnership.gedcomId) family.gedcomId = partnership.gedcomId;

    for (const link of partnership.partnerLinks) {
      if (link.role === "HUSB") family.husbandId = link.personId;

      if (link.role === "WIFE") family.wifeId = link.personId;
    }

    for (const link of partnership.childLinks) {
      family.childIds.push(link.personId);
    }

    if (partnership.marriageDate || partnership.marriagePlace) {
      family.marriage = {
        date: partnership.marriageDate ?? undefined,
        place: partnership.marriagePlace ?? undefined,
      };
    }

    if (partnership.divorceDate || partnership.divorcePlace) {
      family.divorce = {
        date: partnership.divorceDate ?? undefined,
        place: partnership.divorcePlace ?? undefined,
      };
    }

    return familySchema.parse(family);
  }
}
