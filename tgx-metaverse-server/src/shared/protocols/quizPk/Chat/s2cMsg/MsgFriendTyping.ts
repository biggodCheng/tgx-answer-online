import { ts } from 'tsrpc';

/**
 * MsgFriendTyping - Real-time notification when friend is typing
 */
export const MsgFriendTyping = ts.type({
    friendshipId: ts.union(ts.number(), ts.string()),
    userId: ts.union(ts.number(), ts.string()),
    isTyping: ts.boolean
});
