import { db } from "#prisma";
import { familySchema } from "#lib/schemas/gedcom/gedcomSchemas.js";
import {
  parseNote,
  addRelationsNotes,
  getNotes,
} from "#lib/server/gedcom/notes/notes.js";

import {
  parseCitation,
  addCitationRelations,
  getCitations,
} from "#lib/server/gedcom/sources.js";
import {
  mapEvent,
  parseEvent,
  getEvent,
} from "#lib/server/gedcom/utilsGedcom.js";

import type { Family, Event, Note } from "#lib/schemas/gedcom/gedcomSchemas.ts";
import type { ASTNode } from "@domorium/validator";
// import type { Models } from "../../../prisma/contract.d.js";
// import type { Scalars } from "@prisma/orm-postgres/components/runtime";

type GeneaDB = typeof db.orm.genealogy;

type PartnershipDB = Scalars<Models.genealogy_Partnership>;
type EventDB = Scalars<Models.genealogy_Event>;
type EventType = EventDB["type"];

export function parseFamily(node: ASTNode, families: Family[]) {
  let nodes: ASTNode[] = node.children;

  const family: Family = {
    id: "",
    gedcomId: node.tokens.POINTER?.value,
    husbandGedcomId: null,
    husbandId: null,

    wifeId: null,
    wifeGedcomId: null,

    childIds: [],
    childGedcomIds: [],
    marriage: null,
    divorce: null,
    citations: [],

    notes: [],
    noteIds: [],

    media: [],
    objectIds: [],
  };

  for (let node of nodes) {
    let value;
    if (node.tokens.VALUE) value = node.tokens.VALUE.value;
    else value = null;

    let tag = node.tokens?.TAG?.value;

    let pointer = node.tokens.POINTER?.value;
    let xref = node.tokens.XREF?.value;

    let gedcomId: string = "";
    if (xref) gedcomId = xref;
    else if (pointer) gedcomId = pointer;

    let res;
    if (tag === "HUSB") {
      family.husbandGedcomId = gedcomId;
    } else if (tag === "WIFE") {
      family.wifeGedcomId = gedcomId;
    } else if (tag === "CHIL") {
      family.childGedcomIds.push(gedcomId);
    } else if (tag === "DIV") {
      family.divorce = parseEvent(node.children, value);
    } else if (tag === "MARR") {
      family.marriage = parseEvent(node.children, value);
    } else if (tag === "NOTE") {
      res = parseNote(node.children, value, gedcomId);
      if (res?.success) {
        if (typeof res.data === "string") family.noteIds.push(res.data);
        else family.notes?.push(res.data);
      }
    } else if (tag === "SOUR") {
      const res = parseCitation(node, gedcomId);
      if (!res.success) return res;
      family.citations.push(res.data);
    }
  }

  let errors = validateFamily(family);
  if (errors != undefined && errors.length > 0) {
    return {
      success: false,
      kind: "Problem in relation",
      errors: [
        {
          code: "ERRORS_RELATIONS",
          message: errors,
        },
      ],
    };
  } else families.push(family);
}

function validateFamily(family: Family) {
  const validFamily = familySchema.safeParse(family);
  if (!validFamily.success)
    return validFamily.error.issues.map((issue) => issue.message);
}

export async function addPartnership(
  genea: GeneaDB,
  treeId: string,
  family: Family,
): Promise<PartnershipDB> {
  const partnership = await genea.Partnership.create({
    treeId,
    gedcomId: family.gedcomId,
  });

  if (family.marriage) {
    await addFamilyEvent(
      genea,
      treeId,
      partnership.id,
      family.marriage,
      "MARR",
    );
  }

  if (family.divorce) {
    await addFamilyEvent(genea, treeId, partnership.id, family.divorce, "DIV");
  }

  await addRelationsNotes(
    genea,
    family.notes ?? [],
    family.noteIds ?? [],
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

  return partnership;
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

async function addFamilyEvent(
  genea: GeneaDB,
  treeId: string,
  partnershipId: string,
  event: Event,
  type: string,
) {
  const createdEvent = await genea.Event.create({
    ...mapEvent(event, type as EventType),
    partnershipId,
  });

  await addRelationsNotes(
    genea,
    event.notes ?? [],
    event.noteIds ?? [],
    "event",
    treeId,
    createdEvent.id,
  );

  await addCitationRelations(genea, treeId, event.citations, {
    kind: "event",
    id: createdEvent.id,
  });

  return createdEvent;
}

export async function getFamily(
  genea: GeneaDB,
  treeId: string,
  partnership: PartnershipDB,
): Promise<Family> {
  const notes: Note[] | null = await getNotes(genea, treeId, partnership.notes);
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
