import { utilsGedcom } from "#lib/server/gedcom/utilsGedcom";

import type { ASTNode } from "@domorium/validator";
import type { Address, Event } from "#lib/schemas/gedcom/gedcomSchemas.ts";

// 1 ADDR 18 Boulevard Sérurier
// 2 CITY Paris
// 2 STAE Île-de-France
// 2 POST 75019
// 2 CTRY France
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
    sourceIds: [],
  };

  for (const node of nodes) {
    const tag = node.tokens?.TAG?.value;
    let value;
    if (node.tokens.VALUE) value = node.tokens.VALUE.value;
    else value = null;

    if (tag === "DATE") {
      event.date = utilsGedcom.fillDate(value);
    } else if (tag === "PLAC") {
      event.place = value;
    } else if (tag === "ADDR") {
      event.address = parseAddress(node.children, value);
    }
  }

  return event;
}
