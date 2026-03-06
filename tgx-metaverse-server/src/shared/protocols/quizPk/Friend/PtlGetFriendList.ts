import { ts } from 'tsrpc';

/**
 * PtlGetFriendList - Protocol for retrieving friend list
 * Supports up to 100 friends with online/offline status
 */

export interface FriendInfo {
    userId: number | string;
    nickname: string;
    avatar?: string;
    level: number;
    score: number;
    isOnline: boolean;
    lastSeenAt?: Date;
    friendshipId: number | string;
    status: 'pending' | 'accepted';
}

export const ReqGetFriendList = ts.type({
    limit: ts.optional(ts.number()),
    offset: ts.optional(ts.number())
});

export const ResGetFriendList = ts.type({
    success: ts.boolean,
    friends: ts.optional(ts.array(ts.type<FriendInfo>())),
    total: ts.optional(ts.number()),
    error: ts.optional(ts.string())
});

export const ApiGetFriendList = {
    typeName: 'ApiGetFriendList',
    req: ReqGetFriendList,
    res: ResGetFriendList
};
