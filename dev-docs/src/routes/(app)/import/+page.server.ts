import { importGedcomFile } from "#lib/server/gedcom/parsing/parsingGedcomFile.ts";
import { fail, error } from "@sveltejs/kit";
import { gedcomFileSchema } from "#lib/schemas/gedcom/gedcomSchemas.ts";

import type { Actions } from "./$types";
import type { GedcomError } from "@domorium/validator";
import { getOrgasDataFromUserId } from "#lib/server/db/organizations.ts";
import { importGedScheme } from "#lib/schemas/import.js";
import { z } from "zod";
import { ImportGedErrors } from "./types";

export async function load({ locals }) {
  const data = {
    orgaData: [],
  };
  if (!locals.user) return data;
  const resp = await getOrgasDataFromUserId(null, locals.user.id);
  data.orgaData = resp;
  return data;
}

const MAX_GED_REQUEST_BYTES = 20000000;

export type ImportError = {
  code: string;
  message: string;
  field?: string;
};

export type ImportResult<T> =
  | {
      success: true;
      data: T;
    }
  | {
      success: false;
      kind: "validation" | "input" | "database" | "unexpected";
      errors: ImportError[];
    };

export const actions: Actions = {
  upload: async ({ request, locals }) => {
    if (!locals.user) error(401);

    if (
      Number(request.headers.get("content-length") ?? 0) > MAX_GED_REQUEST_BYTES
    ) {
      return fail(413, {
        action: "gedcom file",
        errors: { file: ["Gedcom file is too large"] },
      });
    }

    const data: FormData = await request.formData();

    const gedcomFile: FormDataEntryValue | null = data.get("file");
    const treeName = data.get("newTreeName");
    const orgaName = data.get("orgaName");
    const orgaOption = data.get("orgaOption");

    const constructedData = {
      file: gedcomFile,
      newTreeName: treeName,
      orgaName: orgaName,
      orgaOption: orgaOption,
    };

    const parsed = importGedScheme.safeParse(constructedData);
    if (!parsed.success) {
      return fail(400, { errors: z.flattenError(parsed.error).fieldErrors });
    }

    try {
      let gedcomErrors: ImportResult<void> = await importGedcomFile(
        locals.user,
        parsed.data,
      );
      if (!gedcomErrors.success) {
        const messages: string[] = [];
        for (let error of gedcomErrors.errors) messages.push(error.message);
        return fail(400, {
          errors: {
            file: messages,
          },
        });
      }
    } catch (e) {
      if (e instanceof ImportGedErrors) {
        return fail(400, {
          errors: {
            file: e.file,
            orgaName: e.orgaName,
            newTreeName: e.newTreeName,
          },
        });
      } else {
        return fail(400, {
          errors: { file: "something wrong happened, try again later" },
        });
      }
    }

    return { success: true };
  },
};
