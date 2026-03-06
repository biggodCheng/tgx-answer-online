import { ts } from 'tsrpc';

/**
 * PtlAcceptFriend - Protocol for accepting friend requests
 */

export const ReqAcceptFriend = ts.type({
    friendshipId: ts.union(ts.number(), ts.string())
});

export const ResAcceptFriend = ts.type({
    success: ts.boolean,
    error: ts.optional(ts.string())
});

export const ApiAcceptFriend = {
    typeName: 'ApiAcceptFriend',
    req: ReqAcceptFriend,
    res: ResAcceptFriend
};
