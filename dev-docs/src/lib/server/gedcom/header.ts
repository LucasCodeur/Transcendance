import type { ASTNode } from "@domorium/validator";

export async function parseSubmitter(node: ASTNode) {
  let surname: string = "";

  for (let record of node.children) {
    let value = record.tokens?.VALUE?.value;
    let tag = record.tokens?.TAG?.value;

    if (tag === "NAME") {
      let parts: string[] = value.split(" ");
      if (parts.length === 2) surname = parts[1];
      else if (parts.length === 1) surname = parts[0];
      break;
    }
  }

  return {
    success: true,
    data: tree.id,
  };
}
