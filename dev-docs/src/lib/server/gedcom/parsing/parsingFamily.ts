import { db } from "#prisma";
import { familySchema } from "#lib/schemas/gedcom/gedcomSchemas.ts";
import { parseEvent } from "#lib/server/gedcom/parsing/parsingUtils.ts";
import { parseNote } from "#lib/server/gedcom/notes/notes.ts";

import type { Family } from "#lib/schemas/gedcom/gedcomSchemas.ts";
import type { ASTNode } from "@domorium/validator";

let genea = db.orm.genealogy;

export async function parseFamily(node: ASTNode, families: Family[]) {
  console.log("PARSING FAMILY");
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
        else family.notes.push(res.data);
      }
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
