import { ts } from 'tsrpc';

/**
 * PtlRemoveFriend - Protocol for removing friends
 */

export const ReqRemoveFriend = ts.type({
    friendshipId: ts.union(ts.number(), ts.string())
});

export const ResRemoveFriend = ts.type({
    success: ts.boolean,
    error: ts.optional(ts.string())
});

export const ApiRemoveFriend = {
    typeName: 'ApiRemoveFriend',
    req: ReqRemoveFriend,
    res: ResRemoveFriend
};
