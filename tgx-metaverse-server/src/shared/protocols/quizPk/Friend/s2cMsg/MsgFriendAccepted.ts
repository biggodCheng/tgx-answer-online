import { ts } from 'tsrpc';

/**
 * MsgFriendAccepted - Real-time notification when friend request is accepted
 */
export const MsgFriendAccepted = ts.type({
    friendshipId: ts.union(ts.number(), ts.string()),
    userId: ts.union(ts.number(), ts.string()),
    nickname: ts.string(),
    level: ts.number(),
    score: ts.number(),
    acceptedAt: ts.date
});
