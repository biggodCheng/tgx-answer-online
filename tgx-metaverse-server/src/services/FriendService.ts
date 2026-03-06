import { db } from '../database/db';
import { FriendInfo, FriendListReq, FriendListRes, FriendRequestReq, FriendRequestRes, FriendAcceptReq, FriendAcceptRes } from '../shared/protocols/quizPk/types/Friend';

/**
 * FriendService - Manages friend relationships and requests
 * Handles add/remove/accept friends with up to 100 friends per user
 */
export class FriendService {
    private static instance: FriendService;

    private constructor() {}

    public static getInstance(): FriendService {
        if (!FriendService.instance) {
            FriendService.instance = new FriendService();
        }
        return FriendService.instance;
    }

    /**
     * Send friend request
     */
    async sendFriendRequest(params: FriendRequestReq): Promise<FriendRequestRes> {
        try {
            const { fromUserId, toUserId } = params;

            // Check if trying to add self
            if (fromUserId === toUserId) {
                return { success: false, error: 'Cannot add yourself as friend' };
            }

            // Check if users exist
            const [fromUser, toUser] = await Promise.all([
                db.query('SELECT id FROM users WHERE id = ?', [fromUserId]),
                db.query('SELECT id FROM users WHERE id = ?', [toUserId])
            ]);

            if (!fromUser.length || !toUser.length) {
                return { success: false, error: 'User not found' };
            }

            // Check if friendship already exists
            const existing = await db.query(
                `SELECT id, status FROM friendships
                WHERE user1_id = LEAST(?, ?) AND user2_id = GREATEST(?, ?)`,
                [fromUserId, toUserId, fromUserId, toUserId]
            );

            if (existing.length > 0) {
                const friendship = existing[0];
                if (friendship.status === 'accepted') {
                    return { success: false, error: 'Already friends' };
                } else if (friendship.status === 'pending') {
                    return { success: false, error: 'Friend request already pending' };
                } else if (friendship.status === 'blocked') {
                    return { success: false, error: 'Friend relationship blocked' };
                }
            }

            // Check friend count limit (100)
            const friendCount = await db.query(
                `SELECT COUNT(*) as count FROM friendships
                WHERE (user1_id = ? OR user2_id = ?) AND status = 'accepted'`,
                [fromUserId, fromUserId]
            );

            if (friendCount[0].count >= 100) {
                return { success: false, error: 'Friend limit reached (max 100 friends)' };
            }

            // Create friendship request
            const result = await db.query(
                `INSERT INTO friendships (user1_id, user2_id, status)
                VALUES (LEAST(?, ?), GREATEST(?, ?), 'pending')`,
                [fromUserId, toUserId, fromUserId, toUserId]
            );

            const friendship = {
                id: result.insertId,
                user1Id: Math.min(fromUserId, toUserId),
                user2Id: Math.max(fromUserId, toUserId),
                status: 'pending' as const,
                createdAt: new Date()
            };

            return { success: true, friendship };

        } catch (error) {
            console.error('Error sending friend request:', error);
            return { success: false, error: 'Failed to send friend request' };
        }
    }

    /**
     * Accept friend request
     */
    async acceptFriendRequest(params: FriendAcceptReq): Promise<FriendAcceptRes> {
        try {
            const { friendshipId, userId } = params;

            // Check if friendship exists and pending
            const friendship = await db.query(
                `SELECT id, user1_id, user2_id, status FROM friendships WHERE id = ?`,
                [friendshipId]
            );

            if (!friendship.length) {
                return { success: false, error: 'Friend request not found' };
            }

            const f = friendship[0];
            if (f.status !== 'pending') {
                return { success: false, error: 'Friend request already processed' };
            }

            // Check if user is part of this friendship
            if (f.user1_id !== userId && f.user2_id !== userId) {
                return { success: false, error: 'Not authorized to accept this request' };
            }

            // Check friend count limit
            const friendCount = await db.query(
                `SELECT COUNT(*) as count FROM friendships
                WHERE (user1_id = ? OR user2_id = ?) AND status = 'accepted'`,
                [userId, userId]
            );

            if (friendCount[0].count >= 100) {
                return { success: false, error: 'Friend limit reached (max 100 friends)' };
            }

            // Accept friendship
            await db.query(
                `UPDATE friendships SET status = 'accepted', updated_at = NOW() WHERE id = ?`,
                [friendshipId]
            );

            const updatedFriendship = {
                id: f.id,
                user1Id: f.user1_id,
                user2Id: f.user2_id,
                status: 'accepted' as const,
                createdAt: f.created_at
            };

            return { success: true, friendship: updatedFriendship };

        } catch (error) {
            console.error('Error accepting friend request:', error);
            return { success: false, error: 'Failed to accept friend request' };
        }
    }

    /**
     * Remove friend
     */
    async removeFriend(params: { friendshipId: number; userId: number }): Promise<{ success: boolean; error?: string }> {
        try {
            const { friendshipId, userId } = params;

            // Check if friendship exists and user is part of it
            const friendship = await db.query(
                `SELECT id, user1_id, user2_id FROM friendships WHERE id = ?`,
                [friendshipId]
            );

            if (!friendship.length) {
                return { success: false, error: 'Friendship not found' };
            }

            const f = friendship[0];
            if (f.user1_id !== userId && f.user2_id !== userId) {
                return { success: false, error: 'Not authorized to remove this friend' };
            }

            // Delete friendship
            await db.query('DELETE FROM friendships WHERE id = ?', [friendshipId]);

            return { success: true };

        } catch (error) {
            console.error('Error removing friend:', error);
            return { success: false, error: 'Failed to remove friend' };
        }
    }

    /**
     * Get friend list with online status
     */
    async getFriendList(params: FriendListReq): Promise<FriendListRes> {
        try {
            const { userId, limit = 100, offset = 0 } = params;

            // Get total count
            const countResult = await db.query(
                `SELECT COUNT(*) as total FROM friendships
                WHERE (user1_id = ? OR user2_id = ?) AND status = 'accepted'`,
                [userId, userId]
            );

            const total = countResult[0].total;

            // Get friendships with user info
            const friendships = await db.query(
                `SELECT
                    f.id as friendshipId,
                    f.user1_id,
                    f.user2_id,
                    f.created_at,
                    u.id as userId,
                    u.username as nickname,
                    u.level,
                    u.score,
                    u.last_seen as lastSeenAt,
                    CASE
                        WHEN u.last_seen >= DATE_SUB(NOW(), INTERVAL 5 MINUTE) THEN 1
                        ELSE 0
                    END as isOnline
                FROM friendships f
                JOIN users u ON (u.id = CASE WHEN f.user1_id = ? THEN f.user2_id ELSE f.user1_id END)
                WHERE (f.user1_id = ? OR f.user2_id = ?) AND f.status = 'accepted'
                ORDER BY isOnline DESC, u.last_seen DESC
                LIMIT ? OFFSET ?`,
                [userId, userId, userId, limit, offset]
            );

            const friends: FriendInfo[] = friendships.map(f => ({
                userId: f.userId,
                nickname: f.nickname,
                level: f.level,
                score: f.score,
                isOnline: Boolean(f.isOnline),
                lastSeenAt: f.lastSeenAt,
                friendshipId: f.friendshipId,
                status: 'accepted'
            }));

            return {
                success: true,
                friends,
                total
            };

        } catch (error) {
            console.error('Error getting friend list:', error);
            return { success: false, error: 'Failed to get friend list' };
        }
    }

    /**
     * Search for friends by user ID or nickname
     */
    async searchFriends(params: { userId: number; query: string; searchType?: 'id' | 'nickname' }): Promise<{
        success: boolean;
        results?: any[];
        error?: string;
    }> {
        try {
            const { userId, query, searchType = 'nickname' } = params;

            let whereClause = '';
            let queryParams: any[] = [];

            if (searchType === 'id') {
                whereClause = 'u.id = ?';
                queryParams = [parseInt(query) || 0];
            } else {
                whereClause = 'u.username LIKE ?';
                queryParams = [`%${query}%`];
            }

            // Search users
            const users = await db.query(
                `SELECT
                    u.id as userId,
                    u.username as nickname,
                    u.level,
                    u.score,
                    u.last_seen as lastSeenAt,
                    CASE
                        WHEN u.last_seen >= DATE_SUB(NOW(), INTERVAL 5 MINUTE) THEN 1
                        ELSE 0
                    END as isOnline,
                    CASE
                        WHEN f.id IS NOT NULL THEN 1
                        ELSE 0
                    END as isFriend,
                    f.status as friendshipStatus,
                    f.id as friendshipId
                FROM users u
                LEFT JOIN friendships f ON (
                    f.user1_id = LEAST(u.id, ?) AND
                    f.user2_id = GREATEST(u.id, ?)
                )
                WHERE ${whereClause} AND u.id != ?
                LIMIT 20`,
                [userId, userId, ...queryParams, userId]
            );

            const results = users.map(u => ({
                userId: u.userId,
                nickname: u.nickname,
                level: u.level,
                score: u.score,
                isOnline: Boolean(u.isOnline),
                isFriend: Boolean(u.isFriend),
                canSendRequest: !u.isFriend && u.friendshipStatus !== 'blocked',
                friendshipId: u.friendshipId,
                friendshipStatus: u.friendshipStatus || 'none'
            }));

            return { success: true, results };

        } catch (error) {
            console.error('Error searching friends:', error);
            return { success: false, error: 'Failed to search friends' };
        }
    }

    /**
     * Get player profile with stats
     */
    async getPlayerProfile(params: { targetUserId?: number; requesterUserId?: number }): Promise<{
        success: boolean;
        profile?: any;
        error?: string;
    }> {
        try {
            const { targetUserId, requesterUserId } = params;
            const userId = targetUserId || requesterUserId;

            if (!userId) {
                return { success: false, error: 'User ID required' };
            }

            // Get user info
            const userResult = await db.query(
                `SELECT id, username, level, score, created_at FROM users WHERE id = ?`,
                [userId]
            );

            if (!userResult.length) {
                return { success: false, error: 'User not found' };
            }

            const user = userResult[0];

            // Get match stats
            const statsResult = await db.query(
                `SELECT
                    COUNT(*) as totalMatches,
                    SUM(CASE WHEN winner_id = ? THEN 1 ELSE 0 END) as wins,
                    SUM(CASE WHEN winner_id != ? AND winner_id IS NOT NULL THEN 1 ELSE 0 END) as losses
                FROM matches
                WHERE player1_id = ? OR player2_id = ?`,
                [userId, userId, userId, userId]
            );

            const stats = statsResult[0];
            const totalMatches = stats.totalMatches || 0;
            const wins = stats.wins || 0;
            const losses = stats.losses || 0;
            const winRate = totalMatches > 0 ? Math.round((wins / totalMatches) * 100) : 0;

            // Get current streak from users table
            const streakResult = await db.query(
                `SELECT win_streak as currentStreak FROM users WHERE id = ?`,
                [userId]
            );

            // Get max streak
            const maxStreakResult = await db.query(
                `SELECT MAX(win_streak) as maxStreak FROM users WHERE id = ?`,
                [userId]
            );

            // Check friendship status
            let friendshipStatus: 'none' | 'pending' | 'accepted' | 'blocked' = 'none';
            let friendshipId = null;

            if (requesterUserId && requesterUserId !== userId) {
                const friendshipResult = await db.query(
                    `SELECT id, status FROM friendships
                    WHERE user1_id = LEAST(?, ?) AND user2_id = GREATEST(?, ?)`,
                    [requesterUserId, userId, requesterUserId, userId]
                );

                if (friendshipResult.length > 0) {
                    friendshipStatus = friendshipResult[0].status;
                    friendshipId = friendshipResult[0].id;
                }
            }

            const profile = {
                userId: user.id,
                nickname: user.username,
                level: user.level,
                score: user.score,
                totalMatches,
                wins,
                losses,
                winRate,
                currentStreak: streakResult[0]?.currentStreak || 0,
                maxStreak: maxStreakResult[0]?.maxStreak || 0,
                isFriend: friendshipStatus === 'accepted',
                friendshipStatus,
                friendshipId,
                createdAt: user.created_at
            };

            return { success: true, profile };

        } catch (error) {
            console.error('Error getting player profile:', error);
            return { success: false, error: 'Failed to get player profile' };
        }
    }
}

// Export singleton instance
export const friendService = FriendService.getInstance();
