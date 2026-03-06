import { ts } from 'tsrpc';

/**
 * MsgFriendMessage - Real-time notification for new chat messages
 */
export const MsgFriendMessage = ts.type({
    messageId: ts.union(ts.number(), ts.string()),
    friendshipId: ts.union(ts.number(), ts.string()),
    senderId: ts.union(ts.number(), ts.string()),
    senderNickname: ts.string(),
    content: ts.string(),
    messageType: ts.union(ts.literal('text'), ts.literal('emoji')),
    createdAt: ts.date,
    isRead: ts.boolean
});
