export function formatHandle(user: { displayName: string; tag: string }): string {
	return `${user.displayName}#${user.tag}`;
}

export function profileUrl(user: { displayName: string; tag: string }): string {
	return `/users/${encodeURIComponent(formatHandle(user))}`;
}
