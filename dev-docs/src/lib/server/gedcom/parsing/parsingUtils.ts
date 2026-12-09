import { utilsGedcom } from "#lib/server/gedcom/utilsGedcom";

import type { ASTNode } from "@domorium/validator";
import type { Address, Event } from "#lib/schemas/gedcom/gedcomSchemas.ts";

// 1 ADDR 18 Boulevard Sérurier
// 2 CITY Paris
// 2 STAE Île-de-France
// 2 POST 75019
// 2 CTRY France
export function parseAddress(nodes: ASTNode[], textAddress: string): Address {
  const address: Address = {
    address: textAddress,
    city: "",
    state: "",
    postalCode: "",
    country: "",
  };

  for (const node of nodes) {
    const tag = node.tokens?.TAG?.value;
    const value = node.tokens?.VALUE?.value;

    if (!value) continue;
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
    }
  }
  return address;
}

export function parseEvent(nodes: ASTNode[]) {
  const event: Event = {};

  for (const node of nodes) {
    const tag = node.tokens?.TAG?.value;
    const value = node.tokens?.VALUE?.value;

    if (!value) continue;

    if (tag === "DATE") {
      event.date = utilsGedcom.formatDate(value);
    } else if (tag === "PLAC") {
      event.place = value;
    } else if (tag === "ADDR") {
      event.address = value;
    }
  }

  return event;
}
