import { TreeHeaders } from "./types.ts";
import { db } from "#lib/server/db/client.ts";
import { geneaDB } from "#lib/server/db/gedcom/gedcom.ts";

export async function getAvailableTrees(
  userId: string,
  orgaId: string,
): Tree[] {
  const orgaTreesHeaders = await db.orm.genealogy.Tree.where({
    organizationId: orgaId,
  })
    .include("persons")
    .all();

  const availableTrees: Tree[] = await Promise.all(
    orgaTreesHeaders.map((header) =>
      geneaDB.getTreeByGeneration(header.persons[0].id, 3, header),
    ),
  );

  return availableTrees;
}
