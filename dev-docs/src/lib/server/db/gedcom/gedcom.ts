import {
  personSchema,
  familySchema,
  type GeneaDate,
  type Event,
  type Address,
  type Person,
  type Family,
  type Note,
  Repository,
} from "#lib/schemas/gedcom/gedcomSchemas.ts";

import { getNotes } from "#lib/server/gedcom/notes/notes.ts";
import { getCitations } from "#lib/server/gedcom/sources.js";
import { db } from "#lib/server/db/client.js";

import type { Tree, TreeHeader } from "#lib/server/tree/types.ts";
import type { Scalars } from "@prisma/orm-postgres/components";

type DateDB = Scalars<Models.genealogy_Date>;
type AddressDB = Scalars<Models.genealogy_Address>;
type PartnerLinkDB = Scalars<Models.genealogy_PartnerLink>;
type ChildLinkDB = Scalars<Models.genealogy_ChildLink>;
type EventDB = Scalars<Models.genealogy_Event>;
type EventType = EventDB["type"];
type PersonDB = Scalars<Models.genealogy_Person>;
type PartnershipDB = Scalars<Models.genealogy_Partnership>;
type CitationDB = Scalars<Models.genealogy_Citation>;
type SourceDB = Scalars<Models.genealogy_Source>;
type SourceRepoDB = Scalars<Models.genealogy_SourceRepository>;
type RepositoryDB = Scalars<Models.genealogy_Repository>;
type GeneaDB = typeof db.orm.genealogy;

export namespace geneaDB {
  export async function getTreeByGeneration(
    genea: any,
    personId: string,
    generation: number,
    header: TreeHeader,
  ): Promise<Tree | null> {
    let resPersons = new Map<string, Person>();
    let resFamilies = new Map<string, Family>();

    let currentPersons: Person[] = [];
    let nextPersons: Person[] = [];

    const person = await genea.Person.where({
      id: personId,
    })
      .include("events", (event: EventDB) =>
        event
          .include("date")
          .include("address")
          .include("notes")
          .include("citations", (citation: CitationDB) =>
            citation
              .include("source", (source: SourceDB) =>
                source
                  .include("notes")
                  .include("repositories", (repo: SourceRepoDB) =>
                    repo
                      .include("repository", (repository: RepositoryDB) =>
                        repository.include("address").include("notes"),
                      )
                      .include("callNumbers")
                      .include("notes"),
                  ),
              )
              .include("date")
              .include("texts")
              .include("notes"),
          ),
      )
      .include("partnerLinks")
      .include("childLinks")
      .include("notes")
      .include("citations", (citation: CitationDB) =>
        citation
          .include("source", (source: SourceDB) =>
            source
              .include("notes")
              .include("repositories", (repo: SourceRepoDB) =>
                repo
                  .include("repository", (repository: RepositoryDB) =>
                    repository.include("address").include("notes"),
                  )
                  .include("callNumbers")
                  .include("notes"),
              ),
          )
          .include("date")
          .include("texts")
          .include("notes"),
      )
      .first();

    if (!person) return null;

    const personMapped = await getPerson(genea, person.treeId, person);

    if (!personMapped.id) return null;

    currentPersons.push(personMapped);
    resPersons.set(personMapped.id, personMapped);

    let i = 0;

    while (i < generation && currentPersons.length > 0) {
      for (const person of currentPersons) {
        console.log("before get families: goku");
        const res = await getFamiliesByPerson(genea, person.id);

        if (res?.persons != null) {
          for (const person of res.persons) {
            if (person.id && !resPersons.has(person.id)) {
              resPersons.set(person.id, person);
              nextPersons.push(person);
            }
          }
        }

        if (res?.families != null) {
          for (const family of res.families) {
            if (family.id && !resFamilies.has(family.id)) {
              resFamilies.set(family.id, family);
            }
          }
        }
      }

      currentPersons = nextPersons;
      nextPersons = [];
      i++;
    }

    return {
      header,
      persons: [...resPersons.values()],
      families: [...resFamilies.values()],
    };
  }

  export async function getFamiliesByPerson(
    genea: any,
    personId: string | null | undefined,
  ): Promise<Tree | null> {
    if (!personId) return null;

    const person = await genea.Person.where({
      id: personId,
    })
      .include("partnerLinks")
      .include("childLinks")
      .first();

    if (!person) return null;

    let resultPersons: Person[] = [];
    let resultFamilies: Family[] = [];

    console.log("partnerLinks: ", person);
    for (const link of person.partnerLinks ?? []) {
      console.log("Before getFamilyByperson: carotte");
      const res = await getFamilyByPerson(genea, link.partnershipId);

      if (!res) continue;

      resultPersons.push(...res.persons);
      resultFamilies.push(res.family);
    }

    for (const link of person.childLinks ?? []) {
      console.log("Before getFamilyByperson: kakarot");
      const res = await getFamilyByPerson(genea, link.partnershipId);

      if (!res) continue;

      resultPersons.push(...res.persons);
      resultFamilies.push(res.family);
    }

    return {
      header: {
        id: "",
        name: "",
        writePerm: false,
      },
      persons: resultPersons,
      families: resultFamilies,
    };
  }

  export async function getFamilyByPerson(
    genea: GeneaDB,
    partnershipId: string,
  ): Promise<{ family: Family; persons: Person[] } | null> {
    if (!partnershipId) return null;

    const partnership = await genea.Partnership.where({
      id: partnershipId,
    })
      .include("partnerLinks")
      .include("childLinks")
      .include("notes")
      .include("events", (event: EventDB) =>
        event
          .include("date")
          .include("address")
          .include("notes")
          .include("citations", (citation: CitationDB) =>
            citation
              .include("source", (source: SourceDB) =>
                source
                  .include("notes")
                  .include("repositories", (repo: SourceRepoDB) =>
                    repo
                      .include("repository", (repository: RepositoryDB) =>
                        repository.include("address").include("notes"),
                      )
                      .include("callNumbers")
                      .include("notes"),
                  ),
              )
              .include("date")
              .include("texts")
              .include("notes"),
          ),
      )
      .include("citations", (citation: CitationDB) =>
        citation
          .include("source", (source: SourceDB) =>
            source
              .include("notes")
              .include("repositories", (repo: SourceRepoDB) =>
                repo
                  .include("repository", (repository: RepositoryDB) =>
                    repository.include("address").include("notes"),
                  )
                  .include("callNumbers")
                  .include("notes"),
              ),
          )
          .include("date")
          .include("texts")
          .include("notes"),
      )
      .first();

    if (!partnership) return null;

    const family = await getFamily(genea, partnership.treeId, partnership);
    const persons: Person[] = [];

    for (const link of partnership.partnerLinks ?? []) {
      const parent = await genea.Person.where({
        id: link.personId,
      })
        .include("events", (event: EventDB) =>
          event
            .include("date")
            .include("address")
            .include("notes")
            .include("citations", (citation: CitationDB) =>
              citation
                .include("source", (source: SourceDB) =>
                  source
                    .include("notes")
                    .include("repositories", (repo: SourceRepoDB) =>
                      repo
                        .include("repository", (repository: RepositoryDB) =>
                          repository.include("address").include("notes"),
                        )
                        .include("callNumbers")
                        .include("notes"),
                    ),
                )
                .include("date")
                .include("texts")
                .include("notes"),
            ),
        )
        .include("partnerLinks")
        .include("childLinks")
        .include("notes")
        .include("citations", (citation: CitationDB) =>
          citation
            .include("source", (source: SourceDB) =>
              source
                .include("notes")
                .include("repositories", (repo: SourceRepoDB) =>
                  repo
                    .include("repository", (repository: RepositoryDB) =>
                      repository.include("address").include("notes"),
                    )
                    .include("callNumbers")
                    .include("notes"),
                ),
            )
            .include("date")
            .include("texts")
            .include("notes"),
        )
        .first();

      if (!parent) continue;

      persons.push(await getPerson(genea, parent.treeId, parent));

      if (link.type === "HUSB") {
        family.husbandGedcomId = parent.gedcomId;
      }

      if (link.type === "WIFE") {
        family.wifeGedcomId = parent.gedcomId;
      }
    }

    for (const link of partnership.childLinks ?? []) {
      const child = await genea.Person.where({
        id: link.personId,
      })
        .include("events", (event: EventDB) =>
          event
            .include("date")
            .include("address")
            .include("notes")
            .include("citations", (citation: CitationDB) =>
              citation
                .include("source", (source: SourceDB) =>
                  source
                    .include("notes")
                    .include("repositories", (repo: SourceRepoDB) =>
                      repo
                        .include("repository", (repository: RepositoryDB) =>
                          repository.include("address").include("notes"),
                        )
                        .include("callNumbers")
                        .include("notes"),
                    ),
                )
                .include("date")
                .include("texts")
                .include("notes"),
            ),
        )
        .include("partnerLinks")
        .include("childLinks")
        .include("notes")
        .include("citations", (citation: CitationDB) =>
          citation
            .include("source", (source: SourceDB) =>
              source
                .include("notes")
                .include("repositories", (repo: SourceRepoDB) =>
                  repo
                    .include("repository", (repository: RepositoryDB) =>
                      repository.include("address").include("notes"),
                    )
                    .include("callNumbers")
                    .include("notes"),
                ),
            )
            .include("date")
            .include("texts")
            .include("notes"),
        )
        .first();

      if (!child) continue;

      persons.push(await getPerson(genea, child.treeId, child));

      if (child.gedcomId) {
        family.childGedcomIds.push(child.gedcomId);
      }
    }

    return { family, persons };
  }

  export function getDate(date?: DateDB | null): GeneaDate | undefined {
    if (!date) return undefined;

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

  function getAddress(address?: AddressDB | null): Address | undefined {
    if (!address) return undefined;

    return {
      value: address.value,
      city: address.city,
      state: address.state,
      postalCode: address.post,
      country: address.country,
    };
  }

  async function mapEvent(
    genea: GeneaDB,
    treeId: string,
    event: EventDB,
  ): Promise<Event> {
    const notes: Note[] | null = await getNotes(genea, treeId, event.notes);
    return {
      value: event.value,
      place: event.place,
      date: getDate(event.date),
      address: getAddress(event.address),

      citations: await getCitations(genea, treeId, event.citations),

      notes: notes,
      noteIds: event.noteIds ?? [],

      media: event.media ?? [],
      objectIds: event.objectIds ?? [],
    };
  }

  async function getEvent(
    genea: GeneaDB,
    treeId: string,
    events: EventDB[] | undefined,
    type: EventType,
  ): Promise<Event | undefined> {
    const event = events?.find((event) => event.type === type);

    if (!event) return undefined;

    return mapEvent(genea, treeId, event);
  }

  async function getEvents(
    genea: GeneaDB,
    treeId: string,
    events: EventDB[] | undefined,
    type: EventType,
  ): Promise<Event[]> {
    const filteredEvents = events?.filter((event) => event.type === type) ?? [];
    return Promise.all(
      filteredEvents.map((event) => mapEvent(genea, treeId, event)),
    );
  }

  export async function getPerson(
    genea: GeneaDB,
    treeId: string,
    person: PersonDB,
  ): Promise<Person> {
    let notes: Note[] | null = await getNotes(genea, treeId, person.notes);
    console.log("Get person : pistache: ", notes);
    return {
      id: person.id,
      gedcomId: person.gedcomId,

      fullname: person.fullName,
      surname: person.surName,
      givenname: person.givenName,
      nickname: person.nickName,
      marriedname: person.marriedName,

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

  export async function getFamily(
    genea: GeneaDB,
    treeId: string,
    partnership: PartnershipDB,
  ): Promise<Family> {
    console.log("FAMILY potiron");
    const notes: Note[] | null = await getNotes(
      genea,
      treeId,
      partnership.notes,
    );
    const family: Family = {
      id: partnership.id,
      gedcomId: partnership.gedcomId,

      childIds: [],
      childGedcomIds: [],

      marriage: await getEvent(genea, treeId, partnership.events, "MARR"),
      divorce: await getEvent(genea, treeId, partnership.events, "DIV"),

      citations: await getCitations(genea, treeId, partnership.citations),

      notes: notes,
      noteIds: [],

      media: [],
      objectIds: [],
    };

    for (const link of partnership.partnerLinks ?? []) {
      if (link.type === "HUSB") {
        family.husbandId = link.personId;
      }

      if (link.type === "WIFE") {
        family.wifeId = link.personId;
      }
    }

    for (const link of partnership.childLinks ?? []) {
      family.childIds.push(link.personId);
    }

    return family;
  }

  export function dateOrNull(value?: string): Date | null {
    if (!value) return null;

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return null;

    return date;
  }
}
