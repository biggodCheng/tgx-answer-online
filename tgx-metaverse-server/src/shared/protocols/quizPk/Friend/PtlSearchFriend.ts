import { ts } from 'tsrpc';

/**
 * PtlSearchFriend - Protocol for searching friends by user ID or nickname
 */

export interface SearchResult {
    userId: number | string;
    nickname: string;
    avatar?: string;
    level: number;
    score: number;
    isOnline: boolean;
    isFriend: boolean;
    canSendRequest: boolean;
}

export const ReqSearchFriend = ts.type({
    query: ts.string(), // User ID or nickname
    searchType: ts.optional(ts.union(ts.literal('id'), ts.literal('nickname')))
});

export const ResSearchFriend = ts.type({
    success: ts.boolean,
    results: ts.optional(ts.array(ts.type<SearchResult>())),
    error: ts.optional(ts.string())
});

export const ApiSearchFriend = {
    typeName: 'ApiSearchFriend',
    req: ReqSearchFriend,
    res: ResSearchFriend
};
