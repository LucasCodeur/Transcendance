import { db } from "#prisma";
import { familySchema } from "#lib/schemas/gedcom/gedcomSchemas.ts";
import { parseEvent } from "#lib/server/gedcom/parsing/parsingUtils.ts";
import { parseNote } from "#lib/server/gedcom/notes/notes.ts";

import type { Family } from "#lib/schemas/gedcom/gedcomSchemas.ts";
import type { ASTNode } from "@domorium/validator";

let genea = db.orm.genealogy;

export async function parseFamily(node: ASTNode, families: Family[]) {
  let nodes: ASTNode[] = node.children;

  const family: Family = {
    id: "",
    gedcomId: node.tokens.POINTER?.value,
    husbandId: null,
    wifeId: null,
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

    let gedcomId: string | undefined = "";
    if (pointer === undefined && xref) gedcomId = xref;
    else gedcomId = pointer;

    let res;
    console.log("value: ", value);
    if (tag === "HUSB") {
      console.log(
        "tag: ",
        tag,
        "value: ",
        value,
        "pointer: ",
        pointer,
        "xref: ",
        xref,
      );
      family.husbandGedcomId = value;
    } else if (tag === "WIFE") {
      console.log(
        "tag: ",
        tag,
        "value: ",
        value,
        "pointer: ",
        pointer,
        "xref: ",
        xref,
      );
      family.wifeGedcomId = value;
    } else if (tag === "CHIL") {
      if (value != null && value != undefined)
        family.childGedcomIds.push(value);
    } else if (tag === "DIV") {
      family.divorce = parseEvent(node.children, value);
    } else if (tag === "MARR") {
      family.marriage = parseEvent(node.children, value);
    } else if (tag === "NOTE") {
      res = parseNote(node.children, value, gedcomId);
      console.log("res: data : ", res.data);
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
