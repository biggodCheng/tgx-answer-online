import { ts } from 'tsrpc';
import { FriendInvitation } from '../../types/Skill';

/**
 * PtlSendFriendInvitation - Protocol for sending battle invitations to friends
 * Handles 30s timeout and invitation tracking
 */

export const ReqSendFriendInvitation = ts.type({
    toPlayerId: ts.string,
    battleMode: ts.union(ts.literal('1v1'), ts.literal('2v2'))
});

export const ResSendFriendInvitation = ts.type({
    success: ts.boolean,
    invitation: ts.optional(ts.type({
        invitationId: ts.string,
        fromPlayerId: ts.string,
        toPlayerId: ts.string,
        fromNickname: ts.string,
        toNickname: ts.string,
        createdAt: ts.date,
        expiresAt: ts.date,
        battleMode: ts.union(ts.literal('1v1'), ts.literal('2v2')),
        status: ts.union(ts.literal('pending'), ts.literal('accepted'), ts.literal('rejected'), ts.literal('expired'))
    })),
    error: ts.optional(ts.string)
});

export const ApiSendFriendInvitation = {
    typeName: 'ApiSendFriendInvitation',
    req: ReqSendFriendInvitation,
    res: ResSendFriendInvitation
};
