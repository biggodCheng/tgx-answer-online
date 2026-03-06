import { ts } from 'tsrpc';

/**
 * PtlSendMessage - Protocol for sending chat messages to friends
 * Supports text messages and emoji
 */

export interface ChatMessage {
    messageId: number | string;
    friendshipId: number | string;
    senderId: number | string;
    senderNickname: string;
    content: string;
    messageType: 'text' | 'emoji';
    createdAt: Date;
    isRead: boolean;
}

export const ReqSendMessage = ts.type({
    friendshipId: ts.union(ts.number(), ts.string()),
    content: ts.string(),
    messageType: ts.optional(ts.union(ts.literal('text'), ts.literal('emoji')))
});

export const ResSendMessage = ts.type({
    success: ts.boolean,
    message: ts.optional(ts.type<ChatMessage>()),
    error: ts.optional(ts.string())
});

export const ApiSendMessage = {
    typeName: 'ApiSendMessage',
    req: ReqSendMessage,
    res: ResSendMessage
};
