export type FriendData = {
	me: undefined | string,
	pending: string[],
	friends: string[],
	sent: string[],
	url: string | undefined;
}

export type FriendDetails = {
	pending: string[],
	friends: string[],
	sent: string[],
}
