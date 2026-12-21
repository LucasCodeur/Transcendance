import { utilsGedcom } from "#lib/server/gedcom/utilsGedcom.js";
import { parseNote } from "#lib/server/gedcom/notes/notes.js";
import { parseCitation } from "#lib/server/gedcom/sources.js";

import type { ASTNode } from "@domorium/validator";
import type { Address, Event } from "#lib/schemas/gedcom/gedcomSchemas.ts";

export function parseAddress(
  nodes: ASTNode[],
  textAddress: string | null,
): Address {
  const address: Address = {
    value: textAddress,
    city: "",
    state: "",
    postalCode: "",
    country: "",
  };

  for (const node of nodes) {
    const tag = node.tokens?.TAG?.value;
    const value = node.tokens?.VALUE?.value;

    switch (tag) {
      case "CITY":
        address.city = value;
        break;
      case "STAE":
        address.state = value;
        break;
      case "POST":
        address.postalCode = value;
        break;
      case "CTRY":
        address.country = value;
        break;
      case "CONT":
        address.value = address.value + "\n" + value;
        break;
      case "CONC":
        if (value != null && value != undefined)
          address.value = address.value + value;
        break;
      default:
        break;
    }
  }
  return address;
}

export function parseEvent(nodes: ASTNode[], value: string | null) {
  const event: Event = {
    value: value,
    place: null,
    date: null,
    address: null,

    citations: [],

    notes: [],
    noteIds: [],

    media: [],
    objectIds: [],
  };

  for (const node of nodes) {
    let value;
    if (node.tokens.VALUE) value = node.tokens.VALUE.value;
    else value = null;

    let tag = node.tokens?.TAG?.value;

    let pointer = node.tokens.POINTER?.value;
    let xref = node.tokens.XREF?.value;

    let gedcomId;
    if (pointer === undefined && xref) gedcomId = xref;
    else gedcomId = pointer;

    let res;

    if (tag === "DATE") {
      event.date = utilsGedcom.fillDate(value!);
    } else if (tag === "PLAC") {
      event.place = value;
    } else if (tag === "ADDR") {
      event.address = parseAddress(node.children, value);
    } else if (tag === "NOTE") {
      res = parseNote(node.children, value, gedcomId!);
      if (res?.success) {
        if (typeof res.data === "string") event.noteIds?.push(res.data);
        else event.notes?.push(res.data);
      }
    } else if (tag === "SOUR") {
      const res = parseCitation(node, gedcomId!);
      if (!res.success) return res;
      event.citations.push(res.data);
    }
  }

  return event;
}
