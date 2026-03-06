import { ts } from 'tsrpc';
import { ChatMessage } from './PtlSendMessage';

/**
 * PtlGetMessageHistory - Protocol for retrieving chat message history
 */

export const ReqGetMessageHistory = ts.type({
    friendshipId: ts.union(ts.number(), ts.string()),
    limit: ts.optional(ts.number()),
    offset: ts.optional(ts.number()),
    beforeMessageId: ts.optional(ts.union(ts.number(), ts.string()))
});

export const ResGetMessageHistory = ts.type({
    success: ts.boolean,
    messages: ts.optional(ts.array(ts.type<ChatMessage>())),
    total: ts.optional(ts.number()),
    hasMore: ts.optional(ts.boolean()),
    error: ts.optional(ts.string())
});

export const ApiGetMessageHistory = {
    typeName: 'ApiGetMessageHistory',
    req: ReqGetMessageHistory,
    res: ResGetMessageHistory
};
