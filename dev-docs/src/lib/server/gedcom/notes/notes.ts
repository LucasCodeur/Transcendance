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
  console.log("PARSING NOTE BEGIN");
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
  let notesZod: Note[] = [];

  if (notes === null || notes === undefined) return null;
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
          personId: id,
        });
      }
    }
  } else if (type === "family") {
    for (let note of notes) {
      const newNote = await genea.Note.create({
        treeId: treeId,
        gedcomId: note.gedcomId,
        text: note.text,
        mimeType: note.mimeType,
        language: note.language,
        isShared: note.isShared,
      });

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
    if (notes) {
      for (let note of notes) {
        const newNote = await genea.Note.create({
          treeId: treeId,
          gedcomId: note.gedcomId,
          text: note.text,
          mimeType: note.mimeType,
          language: note.language,
          isShared: note.isShared,
        });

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
  } else if (type === "repo") {
    if (notes) {
      for (let note of notes) {
        const newNote = await genea.Note.create({
          treeId: treeId,
          gedcomId: note.gedcomId,
          text: note.text,
          mimeType: note.mimeType,
          language: note.language,
          isShared: note.isShared,
        });

        const noteLink = await genea.NoteLink.create({
          repoId: id,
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
          repoId: id,
        });
      }
    }
  } else if (type === "source") {
    if (notes) {
      for (let note of notes) {
        const newNote = await genea.Note.create({
          treeId: treeId,
          gedcomId: note.gedcomId,
          text: note.text,
          mimeType: note.mimeType,
          language: note.language,
          isShared: note.isShared,
        });

        const noteLink = await genea.NoteLink.create({
          sourceId: id,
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
          sourceId: id,
        });
      }
    }
  } else if (type === "sourceRepo") {
    if (notes) {
      for (let note of notes) {
        const newNote = await genea.Note.create({
          treeId: treeId,
          gedcomId: note.gedcomId,
          text: note.text,
          mimeType: note.mimeType,
          language: note.language,
          isShared: note.isShared,
        });

        const noteLink = await genea.NoteLink.create({
          sourceRepoId: id,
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
          sourceRepoId: id,
        });
      }
    }
  } else if (type === "citation") {
    if (notes) {
      for (let note of notes) {
        const newNote = await genea.Note.create({
          treeId: treeId,
          gedcomId: note.gedcomId,
          text: note.text,
          mimeType: note.mimeType,
          language: note.language,
          isShared: note.isShared,
        });

        const noteLink = await genea.NoteLink.create({
          citationId: id,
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
          citationId: id,
        });
      }
    }
  } else if (type === "submitter") {
    if (notes) {
      for (let note of notes) {
        const newNote = await genea.Note.create({
          treeId: treeId,
          gedcomId: note.gedcomId,
          text: note.text,
          mimeType: note.mimeType,
          language: note.language,
          isShared: note.isShared,
        });

        const noteLink = await genea.NoteLink.create({
          submitterId: id,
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
          submitterId: id,
        });
      }
    }
  } else if (type === "treeHeader") {
    if (notes) {
      for (let note of notes) {
        const newNote = await genea.Note.create({
          treeId: treeId,
          gedcomId: note.gedcomId,
          text: note.text,
          mimeType: note.mimeType,
          language: note.language,
          isShared: note.isShared,
        });

        const noteLink = await genea.NoteLink.create({
          treeHeaderId: id,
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
          treeHeaderId: id,
        });
      }
    }
  }
}
