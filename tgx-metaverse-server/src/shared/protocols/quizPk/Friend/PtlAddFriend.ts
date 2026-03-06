import { ts } from 'tsrpc';

/**
 * PtlAddFriend - Protocol for sending friend requests
 */

export const ReqAddFriend = ts.type({
    targetUserId: ts.union(ts.number(), ts.string()),
    targetNickname: ts.optional(ts.string())
});

export const ResAddFriend = ts.type({
    success: ts.boolean,
    friendshipId: ts.optional(ts.union(ts.number(), ts.string())),
    error: ts.optional(ts.string())
});

export const ApiAddFriend = {
    typeName: 'ApiAddFriend',
    req: ReqAddFriend,
    res: ResAddFriend
};
