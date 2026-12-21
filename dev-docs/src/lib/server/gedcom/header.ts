import { parseName } from "#lib/server/gedcom/utilsGedcom.js";
import { parseNote } from "#lib/server/gedcom/notes/notes.js";
import { parseAddress } from "#lib/server/gedcom/parsing/parsingUtils.js";
import { mapAddress } from "#lib/server/db/gedcom/addToDb.js";
import type { ASTNode } from "@domorium/validator";
import {
  submitterSchema,
  type Submitter,
  type Address,
  type TreeHeader,
} from "#lib/schemas/gedcom/gedcomSchemas.js";

import { addRelationsNotes, getNotes } from "#lib/server/gedcom/notes/notes.ts";

import type { ImportResult } from "#lib/../routes/(app)/import/+page.server.js";

type AddressDB = Scalars<Models.genealogy_Address>;
type SubmitterDB = Scalars<Models.genealogy_Submitter>;
type TreeHeaderDB = Scalars<Models.genealogy_TreeHeader>;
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
    let value;
    if (node.tokens.VALUE) value = node.tokens.VALUE.value;
    else value = null;

    let tag = node.tokens?.TAG?.value;

    let pointer = node.tokens.POINTER?.value;
    let xref = node.tokens.XREF?.value;

    let gedcomId;
    let res;

    if (xref) gedcomId = xref;
    else gedcomId = pointer;

    switch (tag) {
      case "NAME":
        submitter.names = parseName(node);
        break;
      case "ADDR":
        submitter.address = parseAddress(node.children, value);
        break;
      case "WWW":
        submitter.websites.push(value!);
        break;
      case "PHON":
        submitter.phones.push(value!);
        break;
      case "EMAIL":
        submitter.emails.push(value!);
        break;
      case "FAX":
        submitter.faxes.push(value!);
        break;
      case "NOTE":
        res = parseNote(node.children, value, gedcomId!);
        if (res?.success) {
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
  console.log("validSubmitter: ", validSubmitter);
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
      address: (address: AddressDB) =>
        address.create(mapAddress(submitter.address!)),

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

export async function getSubmitter(
  genea: GeneaDB,
  treeId: string,
  submitter?: SubmitterDB | null,
): Promise<Submitter | null> {
  const notes = await getNotes(genea, treeId, submitter.notes);

  return {
    id: submitter.id,
    gedcomId: submitter.gedcomId,

    names: submitter.names,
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

export async function parseTreeHeader(
  nodes: ASTNode,
  gedcomId: string,
): ImportResult<TreeHeader> {
  console.log("SUBMITTER BEGIN");
  const treeHeader: TreeHeader = {
    id: null,
    gedcomId: gedcomId,

    address: null,
    source: null,
    destination: null,
    date: null,
    time: null,
    fillname: null,

    gedcomVersion: null,
    gedcomForm: null,
    charset: null,

    copyright: null,
    restriction: null,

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

    let gedcomId;
    let res;

    if (xref) gedcomId = xref;
    else gedcomId = pointer;

    switch (tag) {
      case "ADDR":
        treeHeader.address = parseAddress(node.children, value);
        break;
      case "WWW":
        submitter.websites.push(value!);
        break;
      case "PHON":
        submitter.phones.push(value!);
        break;
      case "EMAIL":
        submitter.emails.push(value!);
        break;
      case "FAX":
        submitter.faxes.push(value!);
        break;
      case "NOTE":
        res = parseNote(node.children, value, gedcomId!);
        if (res?.success) {
          if (typeof res.data === "string") submitter.noteIds.push(res.data);
          else submitter.notes.push(res.data);
        } else return res;
        break;
    }
  }

  let errors = validateTreeHeader(submitter);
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

function validateTreeHeader(submitter: TreeHeader) {
  const validTreeHeader = submitterSchema.safeParse(submitter);
  console.log("validTreeHeader: ", validTreeHeader);
  if (!validTreeHeader.success) {
    return validTreeHeader.error.issues.map((issue) => issue.message);
  }
}
