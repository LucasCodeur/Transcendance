import { parseName } from "#lib/server/gedcom/utilsGedcom.js";
import { parseNote } from "#lib/server/gedcom/notes/notes.js";
import { parseAddress } from "#lib/server/gedcom/parsing/parsingUtils.js";

import type { ASTNode } from "@domorium/validator";
import {
  submitterSchema,
  type Submitter,
} from "#lib/schemas/gedcom/gedcomSchemas.js";

import type { ImportResult } from "#lib/../routes/(app)/import/+page.server.js";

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
