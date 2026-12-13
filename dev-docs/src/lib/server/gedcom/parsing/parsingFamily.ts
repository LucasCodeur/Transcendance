import { db } from "#prisma";
import { familySchema } from "#lib/schemas/gedcom/gedcomSchemas.ts";
import { parseEvent } from "#lib/server/gedcom/parsing/parsingUtils.ts";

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
    sourceIds: [],
    notes: [],
  };

  for (let node of nodes) {
    let value;
    if (node.tokens.XREF) value = node.tokens.XREF?.value;
    else value = null;

    let tag = node.tokens?.TAG?.value;

    if (tag === "HUSB") family.husbandGedcomId = value;
    else if (tag === "WIFE") family.wifeGedcomId = value;
    else if (tag === "CHIL") {
      if (value != null && value != undefined)
        family.childGedcomIds.push(value);
    } else if (tag === "DIV") {
      family.divorce = parseEvent(node.children, value);
    } else if (tag === "MARR") {
      family.marriage = parseEvent(node.children, value);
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
