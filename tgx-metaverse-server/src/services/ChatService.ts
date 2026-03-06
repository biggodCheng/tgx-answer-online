import { db } from '../database/db';
import { FriendMessage, FriendMessageSendReq, FriendMessageSendRes, FriendMessageHistoryReq, FriendMessageHistoryRes } from '../shared/protocols/quizPk/types/Friend';

/**
 * ChatService - Manages real-time chat between friends
 * Handles text messages and emoji with WebSocket events
 */
export class ChatService {
    private static instance: ChatService;
    private wsServer: any; // WebSocket server instance

    private constructor() {}

    public static getInstance(): ChatService {
        if (!ChatService.instance) {
            ChatService.instance = new ChatService();
        }
        return ChatService.instance;
    }

    /**
     * Set WebSocket server for real-time message broadcasting
     */
    public setWebSocketServer(wsServer: any): void {
        this.wsServer = wsServer;
    }

    /**
     * Send chat message
     */
    async sendMessage(params: FriendMessageSendReq): Promise<FriendMessageSendRes> {
        try {
            const { friendshipId, senderId, content } = params;

            // Validate content
            if (!content || content.trim().length === 0) {
                return { success: false, error: 'Message content cannot be empty' };
            }

            if (content.length > 500) {
                return { success: false, error: 'Message too long (max 500 characters)' };
            }

            // Check if friendship exists and is accepted
            const friendship = await db.query(
                `SELECT id, user1_id, user2_id, status FROM friendships WHERE id = ?`,
                [friendshipId]
            );

            if (!friendship.length) {
                return { success: false, error: 'Friendship not found' };
            }

            const f = friendship[0];
            if (f.status !== 'accepted') {
                return { success: false, error: 'Not friends with this user' };
            }

            // Verify sender is part of friendship
            if (f.user1_id !== senderId && f.user2_id !== senderId) {
                return { success: false, error: 'Not authorized to send messages in this conversation' };
            }

            // Get sender nickname
            const senderResult = await db.query(
                'SELECT username FROM users WHERE id = ?',
                [senderId]
            );

            if (!senderResult.length) {
                return { success: false, error: 'Sender not found' };
            }

            const senderNickname = senderResult[0].username;

            // Insert message
            const result = await db.query(
                `INSERT INTO friend_messages (friendship_id, sender_id, content)
                VALUES (?, ?, ?)`,
                [friendshipId, senderId, content.trim()]
            );

            const message: FriendMessage = {
                id: result.insertId,
                friendshipId,
                senderId,
                content: content.trim(),
                createdAt: new Date()
            };

            // Broadcast message to both users via WebSocket
            this._broadcastMessage({
                messageId: message.id,
                friendshipId,
                senderId,
                senderNickname,
                content: message.content,
                messageType: 'text',
                createdAt: message.createdAt,
                isRead: false
            });

            return { success: true, message };

        } catch (error) {
            console.error('Error sending message:', error);
            return { success: false, error: 'Failed to send message' };
        }
    }

    /**
     * Get message history
     */
    async getMessageHistory(params: FriendMessageHistoryReq): Promise<FriendMessageHistoryRes> {
        try {
            const { friendshipId, limit = 50, offset = 0 } = params;

            // Check if friendship exists
            const friendship = await db.query(
                'SELECT id FROM friendships WHERE id = ?',
                [friendshipId]
            );

            if (!friendship.length) {
                return { success: false, error: 'Friendship not found' };
            }

            // Get total count
            const countResult = await db.query(
                'SELECT COUNT(*) as total FROM friend_messages WHERE friendship_id = ?',
                [friendshipId]
            );

            const total = countResult[0].total;

            // Get messages with sender info
            const messagesResult = await db.query(
                `SELECT
                    fm.id,
                    fm.friendship_id as friendshipId,
                    fm.sender_id as senderId,
                    u.username as senderNickname,
                    fm.content,
                    fm.created_at as createdAt,
                    CASE
                        WHEN fm.content LIKE '[emoji:%]' THEN 'emoji'
                        ELSE 'text'
                    END as messageType
                FROM friend_messages fm
                JOIN users u ON fm.sender_id = u.id
                WHERE fm.friendship_id = ?
                ORDER BY fm.created_at DESC
                LIMIT ? OFFSET ?`,
                [friendshipId, limit, offset]
            );

            const messages = messagesResult.reverse().map(m => ({
                messageId: m.id,
                friendshipId: m.friendshipId,
                senderId: m.senderId,
                senderNickname: m.senderNickname,
                content: m.content,
                messageType: m.messageType,
                createdAt: m.createdAt,
                isRead: true // Assume read if fetching history
            }));

            const hasMore = (offset + limit) < total;

            return {
                success: true,
                messages,
                total,
                hasMore
            };

        } catch (error) {
            console.error('Error getting message history:', error);
            return { success: false, error: 'Failed to get message history' };
        }
    }

    /**
     * Mark messages as read
     */
    async markMessagesAsRead(params: { friendshipId: number; userId: number }): Promise<{ success: boolean; error?: string }> {
        try {
            const { friendshipId, userId } = params;

            // Mark messages from other user as read
            await db.query(
                `UPDATE friend_messages SET is_read = 1
                WHERE friendship_id = ? AND sender_id != ?`,
                [friendshipId, userId]
            );

            return { success: true };

        } catch (error) {
            console.error('Error marking messages as read:', error);
            return { success: false, error: 'Failed to mark messages as read' };
        }
    }

    /**
     * Get unread message count
     */
    async getUnreadCount(userId: number): Promise<{ success: boolean; count?: number; error?: string }> {
        try {
            const result = await db.query(
                `SELECT COUNT(*) as count FROM friend_messages fm
                JOIN friendships f ON fm.friendship_id = f.id
                WHERE (f.user1_id = ? OR f.user2_id = ?)
                AND fm.sender_id != ?
                AND fm.is_read = 0`,
                [userId, userId, userId]
            );

            return { success: true, count: result[0].count };

        } catch (error) {
            console.error('Error getting unread count:', error);
            return { success: false, error: 'Failed to get unread count' };
        }
    }

    /**
     * Get recent conversations
     */
    async getRecentConversations(userId: number, limit: number = 10): Promise<{
        success: boolean;
        conversations?: any[];
        error?: string;
    }> {
        try {
            const conversations = await db.query(
                `SELECT
                    f.id as friendshipId,
                    CASE
                        WHEN f.user1_id = ? THEN u2.id
                        ELSE u1.id
                    END as otherUserId,
                    CASE
                        WHEN f.user1_id = ? THEN u2.username
                        ELSE u1.username
                    END as otherNickname,
                    fm.content as lastMessage,
                    fm.created_at as lastMessageAt,
                    (SELECT COUNT(*) FROM friend_messages WHERE friendship_id = f.id AND sender_id != ? AND is_read = 0) as unreadCount
                FROM friendships f
                JOIN users u1 ON f.user1_id = u1.id
                JOIN users u2 ON f.user2_id = u2.id
                LEFT JOIN friend_messages fm ON f.id = fm.friendship_id
                WHERE (f.user1_id = ? OR f.user2_id = ?) AND f.status = 'accepted'
                AND fm.id = (
                    SELECT id FROM friend_messages
                    WHERE friendship_id = f.id
                    ORDER BY created_at DESC
                    LIMIT 1
                )
                ORDER BY fm.created_at DESC
                LIMIT ?`,
                [userId, userId, userId, userId, userId, limit]
            );

            return { success: true, conversations };

        } catch (error) {
            console.error('Error getting recent conversations:', error);
            return { success: false, error: 'Failed to get recent conversations' };
        }
    }

    /**
     * Broadcast message via WebSocket
     */
    private _broadcastMessage(message: any): void {
        if (!this.wsServer) {
            console.warn('WebSocket server not set up, message not broadcasted');
            return;
        }

        // Emit message to both users in the friendship
        // Implementation depends on your WebSocket library
        // Example with Socket.IO:
        // this.wsServer.to(`friendship_${message.friendshipId}`).emit('MsgFriendMessage', message);

        // Example with raw WebSocket:
        // this.wsServer.clients.forEach(client => {
        //     if (client.userId && client.friendships?.includes(message.friendshipId)) {
        //         client.send(JSON.stringify({
        //             type: 'MsgFriendMessage',
        //             data: message
        //         }));
        //     }
        // });

        console.log('Broadcasting message:', message);
    }
}

// Export singleton instance
export const chatService = ChatService.getInstance();
