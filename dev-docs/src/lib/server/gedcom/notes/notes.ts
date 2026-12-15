import type { ASTNode } from "@domorium/validator";

export function parseNote(nodes: ASTNode[], value: string) {
  let note: string = value;

  for (const node of nodes) {
    let tag = node.tokens?.TAG?.value;
    let value;
    if (node.tokens.VALUE) value = node.tokens.VALUE.value;
    else value = null;

    if (tag === "NOTE") {
      note += value;
      for (let subnode of node.children) {
        tag = subnode.tokens?.TAG?.value;
        value = node.tokens?.VALUE?.value;
        if (tag === "CONT") note = note + "\n" + value;
        else if (tag === "CONC") note = note + value;
      }
    }
  }
  return note;
}
