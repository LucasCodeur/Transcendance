import {
  repositorySchema,
  type Repository,
} from "#lib/schemas/gedcom/gedcomSchemas.ts";

import type { ASTNode } from "@domorium/validator";

import { parseAddress } from "#lib/server/gedcom/parsing/parsingUtils.js";

// TODO: to conform with my prisma schema.
// 0 @R1@ REPO
// 1 NAME Archives de Paris
// // 1 PHON +33 1 53 72 41 23
// 1 WWW https://archives.paris.fr

//NOTE:
//  NAME  Nom du dépôt
//  ADDR  Adresse complète
//  ADR1 Première ligne de l’adresse
//  ADR2  Deuxième ligne de l’adresse
//  CITY  Ville
//  STAE  État, région ou département
//  POST  Code postal
//  CTRY  Pays
//  PHON  Téléphone
//  EMAIL  Adresse électronique
//  WWW  Site internet
//  NOTE  Remarque
//  DATA  Informations complémentaires

/**
 * @brief REPO refers to the repository where a source is stored: archives, library, city hall, court, etc.
 * @param
 * @param
 * @return
 *
 */
export function parseRepository(nodes: ASTNode, repositories: Repository[]) {
  const repository: Repository = {
    id: "",
    gedcomId: nodes.tokens.POINTER?.value,
    name: undefined,
    address: {
      value: "",
      city: "",
      state: "",
      postalCode: "",
      country: "",
    },
    website: "",
    phone: "",
    sourceIds: [],
  };

  for (let node of nodes.children) {
    let value = node.tokens?.VALUE?.value;
    let tag = node.tokens?.TAG?.value;

    if (value === undefined || value === null) continue;
    switch (tag) {
      case "NAME":
        repository.name = value;
        break;
      case "ADDR":
        repository.address = parseAddress(node.children, value);
        break;
      case "WWW":
        repository.website = value;
        break;
      case "PHON":
        repository.phone = value;
        break;
    }
  }

  let errors: String = validateRepository(repository);
  if (errors != undefined && errors.length > 0) {
    return {
      success: false,
      kind: "Problem in repository",
      errors: [
        {
          code: "ERRORS_REPOSITORY",
          message: errors,
        },
      ],
    };
  } else repositories.push(repository);
}

function validateRepository(repository: Repository) {
  const validRepository = repositorySchema.safeParse(repository);
  if (!validRepository.success) {
    return validRepository.error.issues.map((issue) => issue.message);
  }
}
