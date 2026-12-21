import { GedcomDocument } from "@domorium/validator";
import { db } from "#prisma";
import { geneaDateSchema } from "#lib/schemas/gedcom/gedcomSchemas.ts";
import pkg from "read-gedcom";
import { parseDate, type ValueDate, type ValuePartDate } from "read-gedcom";

import type { ASTNode } from "@domorium/validator";
import type {
  Names,
  Person,
  GeneaDate,
} from "#lib/schemas/gedcom/gedcomSchemas.ts";
import type { Tree } from "#lib/server/tree/types.ts";

export const genea = db.orm.genealogy;
export namespace utilsGedcom {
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
      if (start) qualifier = "FROM";
      else qualifier = "TO";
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

  export function getPointer(node: ASTNode): string | undefined {
    return node.tokens.POINTER?.value;
  }

  export function getNode(node: ASTNode, i: number): ASTNode | undefined {
    return node.children[i];
  }

  export function getTag(node: ASTNode): string | undefined {
    return node.tokens?.TAG?.value;
  }

  export function getValue(node: ASTNode): string | undefined {
    return node.tokens?.VALUE?.value;
  }

  export function getLevel(node: ASTNode): string | undefined {
    return node.tokens?.LEVEL?.value;
  }

  export function getXref(node: ASTNode): string | undefined {
    return node.tokens.XREF?.value;
  }
}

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
