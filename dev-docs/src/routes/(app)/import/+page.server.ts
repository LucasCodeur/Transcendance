import { importGedcomFile } from "#lib/server/gedcom/parsing/parsingGedcomFile.ts";
import { fail, error } from "@sveltejs/kit";
import { gedcomFileSchema } from "#lib/schemas/gedcom/gedcomSchemas.ts";

import type { Actions } from "./$types";
import type { GedcomError } from "@domorium/validator";

const MAX_GED_REQUEST_BYTES = 2 * 1024 * 1024 + 64 * 1024;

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

    const res = gedcomFileSchema.safeParse(gedcomFile);
    if (!res.success) {
      let messages: string[] = res.error.issues.map((issue) => issue.message);
      return fail(400, {
        errors: {
          file: messages,
        },
      });
    }

    let gedcomErrors: ImportResult<void> = await importGedcomFile(gedcomFile);
    if (gedcomErrors) {
      const messages: string[] = [];
      for (let error of gedcomErrors.errors) messages.push(error.message);
      return fail(400, {
        errors: {
          file: messages,
        },
      });
    }

    return { success: true };
  },
};
