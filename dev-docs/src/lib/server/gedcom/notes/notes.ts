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
  console.log("PARSE NOTE BEGIN");
  if (gedcomId && gedcomId[0] === "@" && value === null && nodes.length === 0) {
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

  console.log("Parse Note value: ", value);
  console.log("Parse Note note: ", note);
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

  console.log("note: ", note);
  console.log("PARSE NOTE END");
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
  console.log("ADD NOTE: ", note);
  if (note && (note.text === undefined || note.text === null)) note.text = "";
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

export function mapNotes(notes: Note[], treeId: string): NoteDB[] {
  let notesDB: NoteDB[] = [];

  for (let note of notes) {
    notesDB.push(mapNote(note, treeId));
  }

  return notesDB;
}

export async function getNote(
  genea: GeneaDB,
  link: NoteLink,
  treeId: string,
): Promise<Note> {
  const note = await genea.Note.where({
    treeId: treeId,
    id: link.noteId,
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
  if (notes === null || notes === undefined) return null;

  let notesZod: Note[] = [];

  console.log("notes: ", notes);
  for (let link of notes) {
    notesZod.push(await getNote(genea, link, treeId));
  }

  return notesZod;
}

export async function addRelationsNotes(
  genea: GeneaDB,
  notes: Note[],
  notesIds: string[],
  type: string,
  treeId: string,
  id: string,
) {
  if (type === "person") {
    if (notes) {
      for (let note of notes) {
        console.log("RELATION ADD NOTE: ", note);
        const newNote = await genea.Note.create({
          treeId: treeId,
          gedcomId: note.gedcomId,
          text: note.text,
          mimeType: note.mimeType,
          language: note.language,
          isShared: note.isShared,
        });

        const noteLink = await genea.NoteLink.create({
          personId: id,
          noteId: newNote.id,
        });
        console.log("RELATION ADD NOTE LINK: ", noteLink);
      }
    }
    if (notesIds) {
      for (let noteId of notesIds) {
        const note = await genea.Note.where({
          gedcomId: noteId,
          treeId: treeId,
        }).first();
        if (note === null) return;

        console.log("RELATION ADD NOTE FIND NOTE : ", note);
        console.log("RELATION ADD NOTE id: ", id);
        const noteLink = await genea.NoteLink.create({
          noteId: note.id,
          personId: id,
        });
        console.log("RELATION ADD NOTE LINK: ", noteLink);
      }
    }
  } else if (type === "family") {
    console.log("RELATION ADD FAMILY");
    console.log("add relations notes: banane", notes);
    for (let note of notes) {
      console.log("RELATION ADD NOTE: ", note);
      const newNote = await genea.Note.create({
        treeId: treeId,
        gedcomId: note.gedcomId,
        text: note.text,
        mimeType: note.mimeType,
        language: note.language,
        isShared: note.isShared,
      });

      console.log("RELATION ADD NOTE : newnnote", newNote);
      console.log("ADD RELATION NOTE : PARTNERSHIPID: ", id);
      const noteLink = await genea.NoteLink.create({
        partnershipId: id,
        noteId: newNote.id,
      });
    }

    for (let noteId of notesIds) {
      const note = await genea.Note.where({
        gedcomId: noteId,
        treeId: treeId,
      }).first();
      if (note === null) return;

      const noteLink = await genea.NoteLink.create({
        noteId: note.id,
        partnershipId: id,
      });
    }
  } else if (type === "event") {
    console.log("RELATION ADD EVENT");
    console.log("add relations notes: menthe", notes);
    if (notes) {
      for (let note of notes) {
        console.log("RELATION ADD NOTE: ", note);
        const newNote = await genea.Note.create({
          treeId: treeId,
          gedcomId: note.gedcomId,
          text: note.text,
          mimeType: note.mimeType,
          language: note.language,
          isShared: note.isShared,
        });

        console.log("RELATION ADD NOTE : newnnote", newNote);
        console.log("ADD RELATION NOTE : PARTNERSHIPID: ", id);
        const noteLink = await genea.NoteLink.create({
          eventId: id,
          noteId: newNote.id,
        });
      }
    }

    if (notesIds) {
      for (let noteId of notesIds) {
        const note = await genea.Note.where({
          gedcomId: noteId,
          treeId: treeId,
        }).first();
        if (note === null) return;

        const noteLink = await genea.NoteLink.create({
          noteId: note.id,
          eventId: id,
        });
      }
    }
  }
}
