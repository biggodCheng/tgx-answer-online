import { ts } from 'tsrpc';

/**
 * MsgFriendRequest - Real-time notification for incoming friend requests
 */
export const MsgFriendRequest = ts.type({
    friendshipId: ts.union(ts.number(), ts.string()),
    fromUserId: ts.union(ts.number(), ts.string()),
    fromNickname: ts.string(),
    fromLevel: ts.number(),
    fromScore: ts.number(),
    createdAt: ts.date
});
