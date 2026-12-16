import type { ASTNode } from "@domorium/validator";
import type { Note } from "#lib/schemas/gedcom/gedcomSchemas.ts";

type NoteDB = Scalars<Models.genealogy_Note>;
type GeneaDB = typeof db.orm.genealogy;

export function parseNote(
  nodes: ASTNode[],
  value: string | null,
  gedcomId: string | null,
) {
  console.log("Parse note value: ", value);
  console.log("Parse note gedcomId: ", gedcomId);

  if (gedcomId && gedcomId[0] === "@" && value === null) {
    return {
      success: true,
      data: gedcomId,
    };
  }

  const note: Note = {
    id: undefined,
    gedcomId: gedcomId,

    text: value,
    mimeType: null,
    language: null,

    isShared: false,
  };

  if (gedcomId && gedcomId[0] === "@" && value !== null) note.isShared = true;

  for (const node of nodes) {
    let tag = node.tokens?.TAG?.value;

    let subvalue;
    if (node.tokens.VALUE) subvalue = node.tokens.VALUE.value;
    else subvalue = "";

    if (tag === "CONT") note.text = note.text + "\n" + subvalue;
    else if (tag === "CONC") note.text = note.text + subvalue;
    else if (tag === "MIME") note.mimeType = value;
    else if (tag === "LANG") note.language = value;
  }

  return {
    success: true,
    data: note,
  };
}

export async function addNote(
  genea: GeneaDB,
  note: Note,
  treeId: string,
): NoteDB {
  let newNote = await genea.Note.create({
    treeId: treeId,
    gedcomId: note.gedcomId,
    text: note.text,
    mimeType: note.mimeType,
    language: note.language,
    isShared: note.isShared,
  });

  return newNote;
}
