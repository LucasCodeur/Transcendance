import { redirect } from "@sveltejs/kit";
import { db } from "#lib/server/db/client.ts";
import type { Tree } from "#lib/server/tree/types.ts";
import { geneaDB } from "#lib/server/db/gedcom/gedcom.ts";

export async function load({ locals, params, url }) {
  if (!locals.user)
    redirect(303, `/login?redirectTo=${encodeURIComponent(url.pathname)}`);

  const tree: Tree = await geneaDB.getTree(params.treeId);

  return {
    tree: tree,
  };
}
