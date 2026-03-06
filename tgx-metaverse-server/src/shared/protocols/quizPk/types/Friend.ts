export interface Friendship {
    id: number;
    user1Id: number;
    user2Id: number;
    status: 'pending' | 'accepted' | 'blocked';
    createdAt: Date;
}

export interface FriendMessage {
    id: number;
    friendshipId: number;
    senderId: number;
    content: string;
    createdAt: Date;
}

export interface FriendRequestReq {
    fromUserId: number;
    toUserId: number;
}

export interface FriendRequestRes {
    success: boolean;
    friendship?: Friendship;
    error?: string;
}

export interface FriendAcceptReq {
    friendshipId: number;
    userId: number;
}

export interface FriendAcceptRes {
    success: boolean;
    friendship?: Friendship;
    error?: string;
}

export interface FriendListReq {
    userId: number;
}

export interface FriendListRes {
    success: boolean;
    friends?: Friendship[];
    error?: string;
}

export interface FriendMessageSendReq {
    friendshipId: number;
    senderId: number;
    content: string;
}

export interface FriendMessageSendRes {
    success: boolean;
    message?: FriendMessage;
    error?: string;
}

export interface FriendMessageHistoryReq {
    friendshipId: number;
    limit?: number;
    offset?: number;
}

export interface FriendMessageHistoryRes {
    success: boolean;
    messages?: FriendMessage[];
    total?: number;
    error?: string;
}
