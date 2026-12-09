export type ExtentdedMessage = {
	content: string;
	timestamp: string;
	sender?: string;
	receiver?: string;
}

export type FriendDetails = {
	pending: string[],
	friends: string[],
	sent: string[],
}
