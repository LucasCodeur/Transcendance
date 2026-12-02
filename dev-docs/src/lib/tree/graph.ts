import type {
	TreeIndex,
	TreeNode,
	TreeLink
} from './types';

import { getLinks } from './links';

import { toPersonNode, getParentNodes, getChildNodes } from './nodes';

export function buildGraphData(index: TreeIndex, focused: Person, depth: number): graphData
{
	const parentNodes: TreeNode[] = getParentNodes(focused, index, depth);
	const childNodes: TreeNode[] = getChildNodes(focused, index, depth);
	const focusedNode: PersonNode = toPersonNode(focused, 0);	

	const nodeMap: Map<string, TreeNode> = new Map<string, TreeNode>();
	for (const node of [ focusedNode, ...parentNodes, ...childNodes ])
	{
		if (!nodeMap.has(node.id))
			nodeMap.set(node.id, node);
	}

	return {
		nodes: [ ...nodeMap.values() ],
		links: getLinks(nodeMap)
	};
}
