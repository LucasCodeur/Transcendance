import { z } from "zod";

export const treeNameScheme = z
	.string()
	.trim()
	.regex(/^[a-zA-Z0-9_]+$/, 'Name must only contains A to Z, a to z, 0 to 9, and \'_\'')
	.min(2, 'Username must be at least 2 characters')
	.max(50, 'Username cannot exceed 50 characters');

export const newTreeScheme = z
	.object({
		newTreeName: treeNameScheme, 
	});
