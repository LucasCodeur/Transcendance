import { db } from "#prisma";
import { familySchema } from "#lib/schemas/gedcom/gedcomSchemas.ts";

import type { Family } from "#lib/schemas/gedcom/gedcomSchemas.ts";
import type { ASTNode } from "@domorium/validator";

let genea = db.orm.genealogy;

export async function parseFamily(
  node: ASTNode,
  families: Family[],
  gedcomId: string,
) {
  let nodes: ASTNode[] = node.children;

  const family: Family = {
    id: "",
    gedcomId: node.tokens.POINTER?.value,
    husbandId: undefined,
    wifeId: undefined,
    childIds: [],
    childGedcomIds: [],
    marriage: undefined,
    divorce: undefined,
    sourceIds: [],
    notes: [],
  };

  for (let node of nodes) {
    let value = node.tokens.XREF?.value;
    let tag = node.tokens?.TAG?.value;

    if (tag === "HUSB") family.husbandGedcomId = value;
    else if (tag === "WIFE") family.wifeGedcomId = value;
    else if (tag === "CHIL") {
      family.childGedcomIds.push(value);
    }
  }

  let errors: String = validateFamily(family);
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
