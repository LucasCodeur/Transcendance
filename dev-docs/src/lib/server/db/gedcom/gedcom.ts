import { db } from "#lib/server/db/client.js";

import { getPerson } from "#lib/server/gedcom/import/persons.js";
import { getFamily } from "#lib/server/gedcom/import/families.js";

import type { Tree, TreeHeader } from "#lib/server/tree/types.ts";

import type { Models } from "../../../prisma/contract.d.js";
import type { Scalars } from "@prisma/orm-postgres/components/runtime";

import { type Person, type Family } from "#lib/schemas/gedcom/gedcomSchemas.js";

type EventDB = Scalars<Models.genealogy_Event>;
type CitationDB = Scalars<Models.genealogy_Citation>;
type SourceDB = Scalars<Models.genealogy_Source>;
type SourceRepoDB = Scalars<Models.genealogy_SourceRepository>;
type RepositoryDB = Scalars<Models.genealogy_Repository>;
type GeneaDB = typeof db.orm.genealogy;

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

  for (const link of person.partnerLinks ?? []) {
    const res = await getFamilyByPerson(genea, link.partnershipId);

    if (!res) continue;

    resultPersons.push(...res.persons);
    resultFamilies.push(res.family);
  }

  for (const link of person.childLinks ?? []) {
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
