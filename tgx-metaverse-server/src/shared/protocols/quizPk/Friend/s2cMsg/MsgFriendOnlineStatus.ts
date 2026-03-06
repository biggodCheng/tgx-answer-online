import { ts } from 'tsrpc';

/**
 * MsgFriendOnlineStatus - Real-time notification when friend comes online/goes offline
 */
export const MsgFriendOnlineStatus = ts.type({
    userId: ts.union(ts.number(), ts.string()),
    nickname: ts.string(),
    isOnline: ts.boolean,
    lastSeenAt: ts.optional(ts.date())
});
