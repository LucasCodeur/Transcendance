import type { ASTNode } from "@domorium/validator";
import type { Note } from "#lib/schemas/gedcom/gedcomSchemas.ts";

type NoteLink = Scalars<Models.genealogy_NoteLink>;
type NoteDB = Scalars<Models.genealogy_Note>;
type GeneaDB = typeof db.orm.genealogy;

export function parseNote(
  nodes: ASTNode[],
  value: string | null,
  gedcomId: string | null,
) {
  if (gedcomId && gedcomId[0] === "@" && value === null) {
    return {
      success: true,
      data: gedcomId,
    };
  }

  let isShared = false;
  if (gedcomId && gedcomId[0] === "@" && value !== null) isShared = true;

  if (value === null || value === undefined) value = "";

  const note: Note = {
    id: undefined,
    gedcomId: gedcomId,

    text: value,
    mimeType: null,
    language: null,

    isShared: isShared,
  };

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

export function mapNote(note: Note, treeId: string): NoteDB {
  return {
    treeId: treeId,
    gedcomId: note.gedcomId,
    text: note.text,
    mimeType: note.mimeType,
    language: note.language,
    isShared: note.isShared,
  };
}

export async function getNote(
  genea: GeneaDB,
  link: NoteLink,
  treeId: string,
): Promise<Note> {
  console.log("GET NOTE: link: ", link, "treeId: ", treeId);
  const note = await genea.Note.where({
    treeId: treeId,
    id: link.id,
  }).first();

  return {
    id: note.id,
    gedcomId: note.gedcomId,

    text: note.text,
    mimeType: note.mimeType,
    language: note.language,
    isShared: note.isShared,
  };
}

export async function getNotes(
  genea: GeneaDB,
  treeId: string,
  notes: NoteLink[],
): Promise<Note[] | null> {
  if (notes === null) return null;
  let notesZod: Note[] = [];
  console.log("GET NOTE note links: ", notes);
  for (let link of notes) {
    notesZod.push(await getNote(genea, link, treeId));
  }

  console.log("GET NOTES: ", notesZod);
  return notesZod;
}

export async function addRelationsNotes(
  genea: GeneaDB,
  notes: Note[],
  notesIds: string[],
  type: string,
  treeId: string,
  personId: string,
) {
  console.log(
    "ADD RELATIONS NOTES Tree ID: ",
    treeId,
    "notes: ",
    notes,
    "type: ",
    type,
    "personId: ",
    personId,
  );
  if (type === "person") {
    for (let note of notes) {
      console.log("add relations notes: note: ", note);
      const newNote = await genea.Note.create({
        treeId: treeId,
        gedcomId: note.gedcomId,
        text: note.text,
        mimeType: note.mimeType,
        language: note.language,
        isShared: note.isShared,
      });
      console.log("ADD RELATIONS: new note: ", newNote);
      const noteLink = await genea.NoteLink.create({
        personId: personId,
        noteId: newNote.id,
      });
      console.log("ADD RELATIONS: new noteLink: ", noteLink);
    }

    for (let id of notesIds) {
      const note = await genea.Note.where({
        gedcomId: id,
        treeId: treeId,
      }).first();
      console.log("ADD RELATIONS: note: ", note);
      if (note === null) return;
      const noteLink = await genea.NoteLink.create({
        noteId: note.id,
        personId: personId,
      });
      console.log("ADD RELATIONS: noteLink: ", noteLink);
    }
  }
}
