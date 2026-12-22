import { db } from "#lib/server/db/client.js";
import { parseDate, type ValuePartDate } from "read-gedcom";
import { parseNote, getNotes } from "#lib/server/gedcom/import/notes.js";
import {
  parseCitation,
  getCitations,
} from "#lib/server/gedcom/import/sources.js";

import type { ASTNode } from "@domorium/validator";
import {
  type Names,
  type GeneaDate,
  type Event,
  type Note,
  type Address,
} from "#lib/schemas/gedcom/gedcomSchemas.js";

// import type { Models } from "../../../prisma/contract.d.js";
// import type { Scalars } from "@prisma/orm-postgres/components/runtime";

type GeneaDB = typeof db.orm.genealogy;
type EventDB = Scalars<Models.genealogy_Event>;

type EventType = EventDB["type"];

export function parseName(nodeName: ASTNode): Names {
  const names: Names = {
    fullname: null,
    givenname: null,
    surname: null,
    nickname: null,
    marriedname: null,
  };

  const fullName = nodeName.tokens?.VALUE?.value.replaceAll("/", "");
  if (fullName) {
    names.fullname = fullName;
  }

  const children = nodeName.children ?? [];

  for (const node of children) {
    const tag = node.tokens?.TAG?.value;
    const value = node.tokens?.VALUE?.value;

    if (!value) continue;

    if (tag === "GIVN") {
      names.givenname = value;
    } else if (tag === "SURN") {
      names.surname = value;
    } else if (tag === "NICK") {
      names.nickname = value;
    }

    if ((!names.givenname || !names.surname) && fullName) {
      let parts: string[] = fullName.split(" ");
      names.givenname = parts[0];
      names.surname = parts[1];
    }
  }

  return names;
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
      event.date = fillDate(value!);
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

export async function getEvents(
  genea: GeneaDB,
  treeId: string,
  events: EventDB[] | undefined,
  type: EventType,
): Promise<Event[]> {
  const filteredEvents = events?.filter((event) => event.type === type) ?? [];
  return Promise.all(
    filteredEvents.map((event) => mapEventFromDB(genea, treeId, event)),
  );
}
export async function getEvent(
  genea: GeneaDB,
  treeId: string,
  events: EventDB[] | undefined,
  type: EventType,
): Promise<Event | undefined> {
  const event = events?.find((event) => event.type === type);

  if (!event) return undefined;

  return mapEventFromDB(genea, treeId, event);
}

async function mapEventFromDB(
  genea: GeneaDB,
  treeId: string,
  event: EventDB,
): Promise<Event> {
  const notes: Note[] = await getNotes(genea, treeId, event.notes);
  return {
    value: event.value,
    place: event.place,
    date: getDate(event.date),
    address: getAddress(event.address),

    citations: await getCitations(genea, treeId, event.citations),

    notes: notes,
    noteIds: event.noteIds ?? [],

    media: event.media ?? [],
  };
}

export function mapEvent(event: Event, type: EventType) {
  return {
    type: type,
    place: event.place,
    value: event.value,

    ...(event.date != null && {
      date: (date) => date.create(mapDate(event.date!)),
    }),

    ...(event.address != null && {
      address: (address) => address.create(mapAddress(event.address!)),
    }),
  };
}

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

export function mapAddress(address: Address) {
  return {
    value: address.value ?? null,
    city: address.city ?? null,
    state: address.state ?? null,
    post: address.postalCode ?? null,
    country: address.country ?? null,
  };
}

export function getAddress(address): Address | null {
  if (!address) return null;

  return {
    value: address.value,
    city: address.city,
    state: address.state,
    postalCode: address.post,
    country: address.country,
  };
}

export function fillDate(value: string): GeneaDate | null {
  const parsedDate = parseDate(value);
  if (!parsedDate) return null;

  let calendar;
  let qualifier: GeneaDate["qualifier"] = "EXACT";
  let start: ValuePartDate | null = null;
  let end: ValuePartDate | null = null;
  let type;

  if (parsedDate.isDatePunctual) {
    start = parsedDate.date;
    if (parsedDate.isDateInterpreted) qualifier = "INT";
    else if (parsedDate.isDateApproximated) {
      type = parsedDate.approximationKind;
      if (type.isAbout) qualifier = "ABT";
      else if (type.isEstimated) qualifier = "EST";
      else if (type.isCalculated) qualifier = "CAL";
    }
  } else if (parsedDate.isDateRange) {
    if ("dateAfter" in parsedDate) start = parsedDate.dateAfter;
    if ("dateBefore" in parsedDate) end = parsedDate.dateBefore;
    if (start && end) qualifier = "BET";
    else if (start) qualifier = "AFT";
    else qualifier = "BEF";
  } else if (parsedDate.isDatePeriod) {
    if ("dateFrom" in parsedDate) start = parsedDate.dateFrom;
    if ("dateTo" in parsedDate) end = parsedDate.dateTo;
    if (start && end) qualifier = "FROM_TO";
    else if (start) qualifier = "FROM";
    else if (end) qualifier = "TO";
  } else qualifier = undefined;

  if (start) calendar = start.calendar;
  else if (end) calendar = end.calendar;
  let typeCalendar: string;
  if (calendar?.isHebrew) typeCalendar = "HEBREW";
  else if (calendar?.isJulian) typeCalendar = "JULIAN";
  else if (calendar?.isFrenchRepublican) typeCalendar = "FRENCH_REPUBLICAN";
  else if (calendar?.isUnknown) typeCalendar = "UNKNOWN";
  else typeCalendar = "GREGORIAN";

  return {
    raw: value,
    qualifier: qualifier,
    calendar: typeCalendar,

    startDay: start && "day" in start ? start.day : null,
    startMonth: start && "month" in start ? start.month : null,
    startYear: start ? start.year.value : null,

    endDay: end && "day" in end ? end.day : null,
    endMonth: end && "month" in end ? end.month : null,
    endYear: end ? end.year.value : null,

    phrase: parsedDate.hasPhrase ? parsedDate.phrase : null,
  };
}

export function mapDate(date: GeneaDate) {
  return {
    raw: date.raw,
    qualifier: date.qualifier,
    calendar: date.calendar,

    startDay: date.startDay ?? null,
    startMonth: date.startMonth ?? null,
    startYear: date.startYear ?? null,

    endDay: date.endDay ?? null,
    endMonth: date.endMonth ?? null,
    endYear: date.endYear ?? null,

    phrase: date.phrase ?? null,
  };
}

export function getDate(date): GeneaDate | null {
  if (!date) return null;

  return {
    raw: date.raw,
    qualifier: date.qualifier,
    calendar: date.calendar,

    startDay: date.startDay ?? null,
    startMonth: date.startMonth ?? null,
    startYear: date.startYear ?? null,

    endDay: date.endDay ?? null,
    endMonth: date.endMonth ?? null,
    endYear: date.endYear ?? null,

    phrase: date.phrase ?? null,
  };
}

export function dateOrNull(value?: string): Date | null {
  if (!value) return null;

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return null;

  return date;
}

export function parseMultiline(node: ASTNode): string {
  let text = node.tokens?.VALUE?.value ?? "";

  for (const child of node.children ?? []) {
    const tag = child.tokens?.TAG?.value;
    const value = child.tokens?.VALUE?.value ?? "";

    if (tag === "CONT") text += "\n" + value;
    if (tag === "CONC") text += value;
  }

  return text;
}
