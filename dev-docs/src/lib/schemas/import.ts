import { z } from "zod";

import { orgaNameScheme } from "./orga";
import { treeNameScheme } from "./trees";
import { gedcomFileSchema } from "./gedcom/gedcomSchemas";

const allowedOrgaOptions = ["new", "existing"] as const;
const allowedOrgaOptionsScheme = z.enum(allowedOrgaOptions, "must be either 'new' or 'existing'");
//export type Role = "owner" | "editor" | "contributor" | "viewer" | undefined;


export const importGedScheme = z
		.object({
			file: gedcomFileSchema,
			newTreeName: treeNameScheme,
			orgaName: orgaNameScheme,
			orgaOption: allowedOrgaOptionsScheme,
		});


export type ImportGed = z.infer<typeof importGedScheme>;
