import { FriendInvitation } from '../../../../../tgx-metaverse-server/src/shared/protocols/quizPk/types/Skill';
import { BattleRoom } from '../../../../../tgx-metaverse-server/src/shared/protocols/quizPk/types/Battle';

/**
 * FriendInvitationService - Manages friend invitations for private battles
 * Handles 30s timeout, accept/reject, and notification system
 */
export class FriendInvitationService {
    private _pendingInvitations: Map<string, FriendInvitation>;
    private _sentInvitations: Map<string, FriendInvitation>;
    private _invitationTimeouts: Map<string, NodeJS.Timeout>;
    private _wsClient: any; // WebSocket client (TSRPC)
    private _playerId: string;

    constructor(playerId: string, wsClient: any = null) {
        this._playerId = playerId;
        this._wsClient = wsClient;
        this._pendingInvitations = new Map();
        this._sentInvitations = new Map();
        this._invitationTimeouts = new Map();

        this._setupMessageListeners();
    }

    /**
     * Setup message listeners for invitations
     */
    private _setupMessageListeners(): void {
        if (!this._wsClient) {
            return;
        }

        // Listen for incoming invitations
        // this._wsClient.listenMsg('MsgFriendInvitation', (msg) => {
        //     this._onInvitationReceived(msg.invitation);
        // });

        // Listen for invitation responses
        // this._wsClient.listenMsg('MsgInvitationResponse', (msg) => {
        //     this._onInvitationResponse(msg.invitationId, msg.accepted);
        // });

        // Listen for invitation timeout
        // this._wsClient.listenMsg('MsgInvitationTimeout', (msg) => {
        //     this._onInvitationTimeout(msg.invitationId);
        // });
    }

    /**
     * Send invitation to friend
     */
    public async sendInvitation(friendId: string, friendNickname: string, mode: '1v1' | '2v2'): Promise<{ success: boolean; invitation?: FriendInvitation; error?: string }> {
        try {
            const invitationId = `inv_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
            const now = new Date();
            const expiresAt = new Date(now.getTime() + 30000); // 30s timeout

            const invitation: FriendInvitation = {
                invitationId,
                fromPlayerId: this._playerId,
                toPlayerId: friendId,
                fromNickname: '', // Would be set from player data
                toNickname: friendNickname,
                createdAt: now,
                expiresAt,
                battleMode: mode,
                status: 'pending'
            };

            // Send to server
            // const response = await this._wsClient.callApi('ApiSendFriendInvitation', {
            //     invitation
            // });

            // Simulated success
            this._sentInvitations.set(invitationId, invitation);
            this._startInvitationTimer(invitationId, expiresAt);

            console.log(`Invitation sent to ${friendNickname} for ${mode} battle`);
            return { success: true, invitation };

        } catch (error) {
            console.error(`Failed to send invitation: ${error}`);
            return { success: false, error: error.message };
        }
    }

    /**
     * Accept invitation
     */
    public async acceptInvitation(invitationId: string): Promise<{ success: boolean; room?: BattleRoom; error?: string }> {
        try {
            const invitation = this._pendingInvitations.get(invitationId);
            if (!invitation) {
                return { success: false, error: 'Invitation not found' };
            }

            if (invitation.status !== 'pending') {
                return { success: false, error: 'Invitation already processed' };
            }

            // Send accept to server
            // const response = await this._wsClient.callApi('ApiAcceptFriendInvitation', {
            //     invitationId
            // });

            // Update local status
            invitation.status = 'accepted';
            this._clearInvitationTimer(invitationId);

            // Create/join battle room
            // This would be handled by BattleService
            const roomId = `battle_${Date.now()}`;

            console.log(`Invitation ${invitationId} accepted`);
            return { success: true, room: { roomId } as BattleRoom };

        } catch (error) {
            console.error(`Failed to accept invitation: ${error}`);
            return { success: false, error: error.message };
        }
    }

    /**
     * Reject invitation
     */
    public async rejectInvitation(invitationId: string): Promise<{ success: boolean; error?: string }> {
        try {
            const invitation = this._pendingInvitations.get(invitationId);
            if (!invitation) {
                return { success: false, error: 'Invitation not found' };
            }

            // Send reject to server
            // await this._wsClient.callApi('ApiRejectFriendInvitation', {
            //     invitationId
            // });

            // Update local status
            invitation.status = 'rejected';
            this._clearInvitationTimer(invitationId);
            this._pendingInvitations.delete(invitationId);

            console.log(`Invitation ${invitationId} rejected`);
            return { success: true };

        } catch (error) {
            console.error(`Failed to reject invitation: ${error}`);
            return { success: false, error: error.message };
        }
    }

    /**
     * Cancel sent invitation
     */
    public async cancelInvitation(invitationId: string): Promise<{ success: boolean; error?: string }> {
        try {
            const invitation = this._sentInvitations.get(invitationId);
            if (!invitation) {
                return { success: false, error: 'Invitation not found' };
            }

            // Send cancel to server
            // await this._wsClient.callApi('ApiCancelFriendInvitation', {
            //     invitationId
            // });

            // Update local status
            invitation.status = 'rejected';
            this._clearInvitationTimer(invitationId);
            this._sentInvitations.delete(invitationId);

            console.log(`Invitation ${invitationId} cancelled`);
            return { success: true };

        } catch (error) {
            console.error(`Failed to cancel invitation: ${error}`);
            return { success: false, error: error.message };
        }
    }

    /**
     * Handle incoming invitation
     */
    private _onInvitationReceived(invitation: FriendInvitation): void {
        if (invitation.toPlayerId !== this._playerId) {
            return;
        }

        this._pendingInvitations.set(invitation.invitationId, invitation);
        this._startInvitationTimer(invitation.invitationId, invitation.expiresAt);

        console.log(`Received invitation from ${invitation.fromNickname} for ${invitation.battleMode} battle`);

        // Emit event for UI to show invitation dialog
        this._emitInvitationEvent('invitationReceived', invitation);
    }

    /**
     * Handle invitation response
     */
    private _onInvitationResponse(invitationId: string, accepted: boolean): void {
        const invitation = this._sentInvitations.get(invitationId);
        if (!invitation) {
            return;
        }

        invitation.status = accepted ? 'accepted' : 'rejected';
        this._clearInvitationTimer(invitationId);

        if (accepted) {
            this._sentInvitations.delete(invitationId);
        }

        this._emitInvitationEvent(accepted ? 'invitationAccepted' : 'invitationRejected', invitation);
    }

    /**
     * Handle invitation timeout
     */
    private _onInvitationTimeout(invitationId: string): void {
        // Check sent invitations
        let invitation = this._sentInvitations.get(invitationId);
        if (invitation) {
            invitation.status = 'expired';
            this._sentInvitations.delete(invitationId);
            this._emitInvitationEvent('invitationExpired', invitation);
            return;
        }

        // Check pending invitations
        invitation = this._pendingInvitations.get(invitationId);
        if (invitation) {
            invitation.status = 'expired';
            this._pendingInvitations.delete(invitationId);
            this._emitInvitationEvent('invitationExpired', invitation);
        }
    }

    /**
     * Start invitation timer for 30s timeout
     */
    private _startInvitationTimer(invitationId: string, expiresAt: Date): void {
        const timeout = expiresAt.getTime() - Date.now();

        const timeoutHandle = setTimeout(() => {
            this._onInvitationTimeout(invitationId);
        }, timeout);

        this._invitationTimeouts.set(invitationId, timeoutHandle);
    }

    /**
     * Clear invitation timer
     */
    private _clearInvitationTimer(invitationId: string): void {
        const timeoutHandle = this._invitationTimeouts.get(invitationId);
        if (timeoutHandle) {
            clearTimeout(timeoutHandle);
            this._invitationTimeouts.delete(invitationId);
        }
    }

    /**
     * Emit invitation event for UI listeners
     */
    private _emitInvitationEvent(eventType: string, data: any): void {
        // This would integrate with your event system
        // Example: EventDispatcher.emit(eventType, data);
        console.log(`Invitation event: ${eventType}`, data);
    }

    /**
     * Get pending invitations
     */
    public getPendingInvitations(): FriendInvitation[] {
        return Array.from(this._pendingInvitations.values());
    }

    /**
     * Get sent invitations
     */
    public getSentInvitations(): FriendInvitation[] {
        return Array.from(this._sentInvitations.values());
    }

    /**
     * Get invitation by ID
     */
    public getInvitation(invitationId: string): FriendInvitation | null {
        return this._pendingInvitations.get(invitationId) ||
               this._sentInvitations.get(invitationId) ||
               null;
    }

    /**
     * Check if has pending invitations
     */
    public hasPendingInvitations(): boolean {
        return this._pendingInvitations.size > 0;
    }

    /**
     * Clean up all invitations and timers
     */
    public cleanup(): void {
        for (const timeoutHandle of this._invitationTimeouts.values()) {
            clearTimeout(timeoutHandle);
        }
        this._pendingInvitations.clear();
        this._sentInvitations.clear();
        this._invitationTimeouts.clear();
    }

    /**
     * Get time remaining for invitation
     */
    public getInvitationTimeRemaining(invitationId: string): number {
        const invitation = this.getInvitation(invitationId);
        if (!invitation || invitation.status !== 'pending') {
            return 0;
        }

        return Math.max(0, invitation.expiresAt.getTime() - Date.now());
    }
}
