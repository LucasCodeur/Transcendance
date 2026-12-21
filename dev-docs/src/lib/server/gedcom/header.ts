import { parseName } from "#lib/server/gedcom/utilsGedcom.js";
import { parseNote } from "#lib/server/gedcom/notes/notes.js";
import { parseAddress } from "#lib/server/gedcom/parsing/parsingUtils.js";
import { mapAddress } from "#lib/server/db/gedcom/addToDb.js";
import { mapDate } from "#lib/server/db/gedcom/addToDb.js";
import { geneaDB } from "#lib/server/db/gedcom/gedcom.js";
import { utilsGedcom } from "#lib/server/gedcom/utilsGedcom.js";
import type { ASTNode } from "@domorium/validator";
import {
  submitterSchema,
  treeHeaderSchema,
  corporationSchema,
  type Submitter,
  type Corporation,
  type TreeHeader,
  type TreeHeaderSource,
} from "#lib/schemas/gedcom/gedcomSchemas.js";

import { addRelationsNotes, getNotes } from "#lib/server/gedcom/notes/notes.ts";

import type { ImportResult } from "#lib/../routes/(app)/import/+page.server.js";

type AddressDB = Scalars<Models.genealogy_Address>;
type SubmitterDB = Scalars<Models.genealogy_Submitter>;
type TreeHeaderDB = Scalars<Models.genealogy_TreeHeader>;
type CorporationDB = Scalars<Models.genealogy_Corporation>;
type TreeHeaderSourceDB = Scalars<Models.genealogy_TreeHeaderSource>;
type DateDB = Scalars<Models.genealogy_Date>;
type GeneaDB = typeof db.orm.genealogy;

export async function parseSubmitter(
  nodes: ASTNode,
  gedcomId: string,
): ImportResult<Submitter> {
  console.log("SUBMITTER BEGIN");

  const submitter: Submitter = {
    id: null,
    gedcomId: gedcomId,

    names: null,
    address: null,

    phones: [],
    emails: [],
    websites: [],
    faxes: [],

    notes: [],
    noteIds: [],
  };

  for (let node of nodes.children) {
    let value = node.tokens.VALUE?.value ?? null;
    let tag = node.tokens.TAG?.value;

    let pointer = node.tokens.POINTER?.value;
    let xref = node.tokens.XREF?.value;

    let noteId = xref ?? pointer;
    let res;

    switch (tag) {
      case "NAME":
        submitter.names = parseName(node);
        break;

      case "ADDR":
        submitter.address = parseAddress(node.children, value);
        break;

      case "PHON":
        if (value) submitter.phones.push(value);
        break;

      case "EMAIL":
        if (value) submitter.emails.push(value);
        break;

      case "WWW":
        if (value) submitter.websites.push(value);
        break;

      case "FAX":
        if (value) submitter.faxes.push(value);
        break;

      case "NOTE":
        res = parseNote(node.children, value, noteId!);

        if (res.success) {
          if (typeof res.data === "string") submitter.noteIds.push(res.data);
          else submitter.notes.push(res.data);
        } else return res;

        break;
    }
  }

  let errors = validateSubmitter(submitter);

  if (errors != undefined && errors.length > 0) {
    return {
      success: false,
      kind: "Problem in submitter",
      errors: [
        {
          code: "ERRORS_SUBMITTER",
          message: errors,
        },
      ],
    };
  }

  console.log("submitter: ", submitter);
  console.log("SUBMITTER END");

  return {
    success: true,
    data: submitter,
  };
}

function validateSubmitter(submitter: Submitter) {
  const validSubmitter = submitterSchema.safeParse(submitter);

  if (!validSubmitter.success) {
    return validSubmitter.error.issues.map((issue) => issue.message);
  }
}

export async function addSubmitter(
  genea: GeneaDB,
  submitter: Submitter,
  treeId: string,
) {
  let newSubmitter;

  try {
    newSubmitter = await genea.Submitter.create({
      treeId: treeId,
      gedcomId: submitter.gedcomId,

      fullname: submitter.names?.fullname,
      givenname: submitter.names?.givenname,
      surname: submitter.names?.surname,

      address: submitter.address
        ? (address: AddressDB) => address.create(mapAddress(submitter.address!))
        : undefined,

      websites: submitter.websites,
      phones: submitter.phones,
      faxes: submitter.faxes,
      emails: submitter.emails,
    });

    await addRelationsNotes(
      genea,
      submitter.notes,
      submitter.noteIds,
      "submitter",
      treeId,
      newSubmitter.id,
    );
  } catch (error) {
    console.error(error);
    throw error;
  }

  return newSubmitter;
}

export async function addTreeHeader(
  genea: GeneaDB,
  treeHeader: TreeHeader,
  treeId: string,
  submitterIds: Map<string, string>,
) {
  let submitterId = null;
  let treeHeaderSourceId = null;

  if (treeHeader.submitterGedcomId) {
    submitterId = submitterIds.get(treeHeader.submitterGedcomId) ?? null;

    if (!submitterId) {
      throw new Error(`Submitter not found: ${treeHeader.submitterGedcomId}`);
    }
  }

  if (treeHeader.treeHeaderSource) {
    const newTreeHeaderSource = await addTreeHeaderSource(
      genea,
      treeHeader.treeHeaderSource,
    );

    treeHeaderSourceId = newTreeHeaderSource.id;
  }

  let newTreeHeader;

  try {
    console.log("treeHeader: ", treeHeader);
    newTreeHeader = await genea.TreeHeader.create({
      treeId: treeId,
      gedcomId: treeHeader.gedcomId,

      treeHeaderSourceId: treeHeaderSourceId,
      submitterId: submitterId,

      destination: treeHeader.destination,

      ...(treeHeader.date != null && {
        date: (date: DateDB) => date.create(mapDate(treeHeader.date!)),
      }),

      ...(treeHeader.address != null && {
        address: (address: AddressDB) =>
          address.create(mapAddress(treeHeader.address!)),
      }),

      time: treeHeader.time,

      fillname: treeHeader.fillname,

      gedcomVersion: treeHeader.gedcomVersion,
      gedcomForm: treeHeader.gedcomForm,
      charset: treeHeader.charset,

      copyright: treeHeader.copyright,

      restriction: treeHeader.restriction,

      language: treeHeader.language,
      place: treeHeader.place,
    });

    await addRelationsNotes(
      genea,
      treeHeader.notes,
      treeHeader.noteIds,
      "treeHeader",
      treeId,
      newTreeHeader.id,
    );
  } catch (error) {
    console.error(error);
    throw error;
  }

  return newTreeHeader;
}

export async function addCorporation(genea: GeneaDB, corporation: Corporation) {
  let newCorporation;

  try {
    newCorporation = await genea.Corporation.create({
      name: corporation.name,

      address: corporation.address
        ? (address: AddressDB) =>
            address.create(mapAddress(corporation.address!))
        : undefined,

      phones: corporation.phones,
      emails: corporation.emails,
      websites: corporation.websites,
      faxes: corporation.faxes,
    });
  } catch (error) {
    console.error(error);
    throw error;
  }

  return newCorporation;
}

export async function addTreeHeaderSource(
  genea: GeneaDB,
  treeHeaderSource: TreeHeaderSource,
) {
  let corporationId = null;

  if (treeHeaderSource.corporation) {
    const newCorporation = await addCorporation(
      genea,
      treeHeaderSource.corporation,
    );

    corporationId = newCorporation.id;
  }

  let newTreeHeaderSource;

  try {
    newTreeHeaderSource = await genea.TreeHeaderSource.create({
      name: treeHeaderSource.name,
      version: treeHeaderSource.version,

      corporationId: corporationId,
    });
  } catch (error) {
    console.error(error);
    throw error;
  }

  return newTreeHeaderSource;
}

export async function getSubmitter(
  genea: GeneaDB,
  treeId: string,
  submitter?: SubmitterDB | null,
): Promise<Submitter | null> {
  const notes = await getNotes(genea, treeId, submitter.notes);

  console.log("submitter: ", submitter);
  return {
    id: submitter.id,
    gedcomId: submitter.gedcomId,

    names:
      submitter.fullname || submitter.givenname || submitter.surname
        ? {
            fullname: submitter.fullname,
            givenname: submitter.givenname,
            surname: submitter.surname,
          }
        : null,
    address: submitter.address
      ? {
          value: submitter.address.value,
          city: submitter.address.city,
          state: submitter.address.state,
          postalCode: submitter.address.post,
          country: submitter.address.country,
        }
      : null,
    phones: submitter.phones ?? [],
    emails: submitter.emails ?? [],
    websites: submitter.websites ?? [],
    faxes: submitter.faxes ?? [],

    notes: notes ?? [],
    noteIds: [],
  };
}

export async function getSubmitters(
  genea: GeneaDB,
  treeId: string,
): Promise<Submitter[]> {
  const submitters = await genea.Submitter.where({
    treeId: treeId,
  })
    .include("address")
    .include("notes")
    .all();

  let resSubmitters: Submitter[] = [];

  for (let submitter of submitters) {
    const res = await getSubmitter(genea, treeId, submitter);

    if (res) resSubmitters.push(res);
  }

  return resSubmitters;
}

export async function parseTreeHeader(
  nodes: ASTNode,
): ImportResult<TreeHeader> {
  console.log("TREE HEADER BEGIN");

  const treeHeader: TreeHeader = {
    id: null,

    submitterGedcomId: null,
    address: null,
    treeHeaderSource: null,

    destination: null,

    date: null,
    time: null,

    fillname: null,

    gedcomVersion: null,
    gedcomForm: null,
    charset: null,

    copyright: null,
    restriction: null,
    language: null,
    place: null,

    notes: [],
    noteIds: [],
  };

  for (let node of nodes.children) {
    let value;
    if (node.tokens.VALUE) value = node.tokens.VALUE.value;
    else value = null;

    let tag = node.tokens?.TAG?.value;

    let pointer = node.tokens.POINTER?.value;
    let xref = node.tokens.XREF?.value;

    let gedcomId: string = "";
    if (xref) gedcomId = xref;
    else if (pointer) gedcomId = pointer;

    let res: ImportResult;
    switch (tag) {
      case "SOUR":
        treeHeader.treeHeaderSource = parseTreeHeaderSource(node, value);
        break;

      case "DEST":
        treeHeader.destination = value;
        break;

      case "SUBM":
        treeHeader.submitterGedcomId = gedcomId;
        break;

      case "FILE":
        treeHeader.fillname = value;
        break;

      case "DATE":
        treeHeader.date = utilsGedcom.fillDate(value!);

        for (let child of node.children) {
          let value = child.tokens.VALUE?.value ?? null;
          let tag = child.tokens.TAG?.value;

          switch (tag) {
            case "TIME":
              treeHeader.time = value;
              break;
          }
        }
        break;

      case "GEDC":
        for (let child of node.children) {
          let value = child.tokens.VALUE?.value ?? null;
          let tag = child.tokens.TAG?.value;

          switch (tag) {
            case "VERS":
              treeHeader.gedcomVersion = value;
              break;

            case "FORM":
              treeHeader.gedcomForm = value;
              break;
          }
        }
        break;

      case "CHAR":
        treeHeader.charset = value;
        break;

      case "LANG":
        treeHeader.language = value;
        break;

      case "COPR":
        treeHeader.copyright = value;
        break;

      case "PLAC":
        for (let child of node.children) {
          let value = child.tokens.VALUE?.value ?? null;
          let tag = child.tokens.TAG?.value;

          switch (tag) {
            case "FORM":
              treeHeader.place = value;
              break;
          }
        }
        break;

      case "NOTE":
        res = parseNote(node.children, value, gedcomId);

        if (res.success) {
          if (typeof res.data === "string") treeHeader.noteIds.push(res.data);
          else treeHeader.notes.push(res.data);
        } else return res;

        break;
    }
  }

  let errors = validateTreeHeader(treeHeader);

  if (errors != undefined && errors.length > 0) {
    console.log("ERRORS: ", errors);
    return {
      success: false,
      kind: "Problem in tree header",
      errors: [
        {
          code: "ERRORS_TREE_HEADER",
          message: errors,
        },
      ],
    };
  }

  console.log("treeHeader: ", treeHeader);
  console.log("TREE HEADER END");

  return {
    success: true,
    data: treeHeader,
  };
}

function validateTreeHeader(treeHeader: TreeHeader) {
  const validTreeHeader = treeHeaderSchema.safeParse(treeHeader);

  console.log("validTreeHeader: ", validTreeHeader);

  if (!validTreeHeader.success) {
    return validTreeHeader.error.issues.map((issue) => issue.message);
  }
}

export function parseCorporation(
  nodes: ASTNode,
  value: string | null,
): Corporation {
  const corporation: Corporation = {
    id: null,

    name: value,
    address: null,

    phones: [],
    emails: [],
    websites: [],
    faxes: [],
  };

  for (let node of nodes.children) {
    let value = node.tokens.VALUE?.value ?? null;
    let tag = node.tokens.TAG?.value;

    switch (tag) {
      case "ADDR":
        corporation.address = parseAddress(node.children, value);
        break;

      case "PHON":
        if (value) corporation.phones.push(value);
        break;

      case "EMAIL":
        if (value) corporation.emails.push(value);
        break;

      case "WWW":
        if (value) corporation.websites.push(value);
        break;

      case "FAX":
        if (value) corporation.faxes.push(value);
        break;
    }
  }

  return corporation;
}

export function parseTreeHeaderSource(
  nodes: ASTNode,
  value: string | null,
): TreeHeaderSource {
  const treeHeaderSource: TreeHeaderSource = {
    id: null,

    name: value,
    version: null,

    corporation: null,
  };

  for (let node of nodes.children) {
    let value = node.tokens.VALUE?.value ?? null;
    let tag = node.tokens.TAG?.value;

    switch (tag) {
      case "NAME":
        treeHeaderSource.name = value;
        break;

      case "VERS":
        treeHeaderSource.version = value;
        break;

      case "CORP":
        treeHeaderSource.corporation = parseCorporation(node, value);
        break;
    }
  }

  return treeHeaderSource;
}

export async function getTreeHeader(
  genea: GeneaDB,
  treeId: string,
  treeHeader?: TreeHeaderDB | null,
): Promise<TreeHeader | null> {
  if (!treeHeader) return null;

  const notes = await getNotes(genea, treeId, treeHeader.notes);
  console.log("TREE HEADER: ", treeHeader);
  return {
    id: treeHeader.id,
    gedcomId: treeHeader.gedcomId,

    submitterGedcomId: treeHeader.submitter?.gedcomId ?? null,

    address: geneaDB.getAddress(treeHeader.address),

    treeHeaderSource: getTreeHeaderSource(treeHeader.treeHeaderSource),

    destination: treeHeader.destination,

    date: geneaDB.getDate(treeHeader.date),
    time: treeHeader.time,

    fillname: treeHeader.fillname,

    gedcomVersion: treeHeader.gedcomVersion,
    gedcomForm: treeHeader.gedcomForm,
    charset: treeHeader.charset,

    copyright: treeHeader.copyright,
    restriction: null,
    language: treeHeader.language,
    place: treeHeader.place,

    notes: notes ?? [],
    noteIds: [],
  };
}

export function getCorporation(
  corporation?: CorporationDB | null,
): Corporation | null {
  if (!corporation) return null;

  return {
    id: corporation.id,

    name: corporation.name,

    address: corporation.address
      ? {
          value: corporation.address.value,
          city: corporation.address.city,
          state: corporation.address.state,
          postalCode: corporation.address.post,
          country: corporation.address.country,
        }
      : null,

    phones: corporation.phones ?? [],
    emails: corporation.emails ?? [],
    websites: corporation.websites ?? [],
    faxes: corporation.faxes ?? [],
  };
}

export function getTreeHeaderSource(
  treeHeaderSource?: TreeHeaderSourceDB | null,
): TreeHeaderSource | null {
  if (!treeHeaderSource) return null;

  return {
    id: treeHeaderSource.id,

    name: treeHeaderSource.name,
    version: treeHeaderSource.version,

    corporation: getCorporation(treeHeaderSource.corporation),
  };
}
