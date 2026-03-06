import { tgxUIController } from "../../core_tgx/tgx";
import { GameUILayers } from "../../scripts/GameUILayers";
import { _decorator, Node, Label, Button, Sprite } from "cc";
const { ccclass, property } = _decorator;

/**
 * Player profile data structure
 */
export interface PlayerProfileData {
    userId: number | string;
    nickname: string;
    avatar?: string;
    level: number;
    score: number;
    // Stats
    totalMatches: number;
    wins: number;
    losses: number;
    winRate: number;
    currentStreak: number;
    maxStreak: number;
    // Rank info
    rank?: number;
    seasonRank?: number;
    // Friendship status
    isFriend: boolean;
    friendshipStatus?: 'none' | 'pending' | 'accepted' | 'blocked';
    friendshipId?: number | string;
    // Timestamps
    createdAt: Date;
    lastActiveAt?: Date;
}

/**
 * ProfileUI - Manages player profile display
 * Shows stats, matches, win rate, streak
 */
export class ProfileUI extends tgxUIController {
    private _currentProfile: PlayerProfileData = null;
    private _currentUserId: number | string = null;

    // UI Elements
    private _nicknameLabel: Label = null;
    private _levelLabel: Label = null;
    private _scoreLabel: Label = null;
    private _totalMatchesLabel: Label = null;
    private _winsLabel: Label = null;
    private _lossesLabel: Label = null;
    private _winRateLabel: Label = null;
    private _currentStreakLabel: Label = null;
    private _maxStreakLabel: Label = null;
    private _rankLabel: Label = null;
    private _avatarSprite: Sprite = null;

    // Buttons
    private _addFriendButton: Button = null;
    private _sendMessageButton: Button = null;
    private _inviteButton: Button = null;
    private _closeButton: Button = null;

    // Callbacks
    public onAddFriend: (userId: number | string) => void = null;
    public onSendMessage: (userId: number | string) => void = null;
    public onInviteToBattle: (userId: number | string) => void = null;

    constructor() {
        super('module_quiz_social/profile', GameUILayers.POPUP, null);
    }

    protected onCreated(): void {
        this._setupUI();
        this._setupEventListeners();
    }

    private _setupUI(): void {
        // Find all UI elements
        this._nicknameLabel = this.node.getChildByPath('lblNickname')?.getComponent(Label);
        this._levelLabel = this.node.getChildByPath('lblLevel')?.getComponent(Label);
        this._scoreLabel = this.node.getChildByPath('lblScore')?.getComponent(Label);
        this._totalMatchesLabel = this.node.getChildByPath('lblTotalMatches')?.getComponent(Label);
        this._winsLabel = this.node.getChildByPath('lblWins')?.getComponent(Label);
        this._lossesLabel = this.node.getChildByPath('lblLosses')?.getComponent(Label);
        this._winRateLabel = this.node.getChildByPath('lblWinRate')?.getComponent(Label);
        this._currentStreakLabel = this.node.getChildByPath('lblCurrentStreak')?.getComponent(Label);
        this._maxStreakLabel = this.node.getChildByPath('lblMaxStreak')?.getComponent(Label);
        this._rankLabel = this.node.getChildByPath('lblRank')?.getComponent(Label);
        this._avatarSprite = this.node.getChildByPath('avatar')?.getComponent(Sprite);

        // Find buttons
        this._addFriendButton = this.node.getChildByPath('btnAddFriend')?.getComponent(Button);
        this._sendMessageButton = this.node.getChildByPath('btnSendMessage')?.getComponent(Button);
        this._inviteButton = this.node.getChildByPath('btnInvite')?.getComponent(Button);
        this._closeButton = this.node.getChildByPath('btnClose')?.getComponent(Button);
    }

    private _setupEventListeners(): void {
        // Add friend button
        if (this._addFriendButton) {
            this.onButtonEvent(this._addFriendButton, () => this._onAddFriendClicked());
        }

        // Send message button
        if (this._sendMessageButton) {
            this.onButtonEvent(this._sendMessageButton, () => this._onSendMessageClicked());
        }

        // Invite to battle button
        if (this._inviteButton) {
            this.onButtonEvent(this._inviteButton, () => this._onInviteClicked());
        }

        // Close button
        if (this._closeButton) {
            this.onButtonEvent(this._closeButton, () => this.hide());
        }
    }

    /**
     * Set current user ID
     */
    public setCurrentUser(userId: number | string): void {
        this._currentUserId = userId;
    }

    /**
     * Load and display player profile
     */
    public async loadProfile(targetUserId?: number | string, targetNickname?: string): Promise<void> {
        try {
            // const response = await this._wsClient.callApi('ApiGetPlayerProfile', {
            //     userId: targetUserId,
            //     nickname: targetNickname
            // });

            // if (response.success) {
            //     this._currentProfile = response.profile;
            //     this._updateProfileDisplay();
            // }

            // Simulated for development
            this._updateProfileDisplay();

        } catch (error) {
            console.error('Failed to load player profile:', error);
        }
    }

    /**
     * Update profile display with data
     */
    private _updateProfileDisplay(): void {
        if (!this._currentProfile) {
            return;
        }

        const profile = this._currentProfile;

        // Update basic info
        if (this._nicknameLabel) {
            this._nicknameLabel.string = profile.nickname;
        }

        if (this._levelLabel) {
            this._levelLabel.string = `Level ${profile.level}`;
        }

        if (this._scoreLabel) {
            this._scoreLabel.string = `${profile.score} pts`;
        }

        // Update match stats
        if (this._totalMatchesLabel) {
            this._totalMatchesLabel.string = `${profile.totalMatches}`;
        }

        if (this._winsLabel) {
            this._winsLabel.string = `${profile.wins}`;
        }

        if (this._lossesLabel) {
            this._lossesLabel.string = `${profile.losses}`;
        }

        if (this._winRateLabel) {
            this._winRateLabel.string = `${profile.winRate}%`;
        }

        // Update streak info
        if (this._currentStreakLabel) {
            this._currentStreakLabel.string = `${profile.currentStreak}`;
        }

        if (this._maxStreakLabel) {
            this._maxStreakLabel.string = `${profile.maxStreak}`;
        }

        // Update rank
        if (this._rankLabel) {
            if (profile.rank) {
                this._rankLabel.string = `#${profile.rank}`;
            } else {
                this._rankLabel.string = 'Unranked';
            }
        }

        // Update button states based on friendship status
        this._updateButtonStates();
    }

    /**
     * Update button states based on friendship status
     */
    private _updateButtonStates(): void {
        if (!this._currentProfile) {
            return;
        }

        const profile = this._currentProfile;
        const isOwnProfile = profile.userId === this._currentUserId;

        // Hide all action buttons for own profile
        if (isOwnProfile) {
            this._setButtonActive(this._addFriendButton, false);
            this._setButtonActive(this._sendMessageButton, false);
            this._setButtonActive(this._inviteButton, false);
            return;
        }

        // Update based on friendship status
        switch (profile.friendshipStatus) {
            case 'none':
                this._setButtonActive(this._addFriendButton, true);
                this._setButtonActive(this._sendMessageButton, false);
                this._setButtonActive(this._inviteButton, false);
                this._updateButtonText(this._addFriendButton, 'Add Friend');
                break;

            case 'pending':
                this._setButtonActive(this._addFriendButton, true);
                this._setButtonActive(this._sendMessageButton, false);
                this._setButtonActive(this._inviteButton, false);
                this._updateButtonText(this._addFriendButton, 'Request Sent');
                break;

            case 'accepted':
                this._setButtonActive(this._addFriendButton, false);
                this._setButtonActive(this._sendMessageButton, true);
                this._setButtonActive(this._inviteButton, true);
                break;

            case 'blocked':
                this._setButtonActive(this._addFriendButton, false);
                this._setButtonActive(this._sendMessageButton, false);
                this._setButtonActive(this._inviteButton, false);
                break;
        }
    }

    /**
     * Set button active state
     */
    private _setButtonActive(button: Button, active: boolean): void {
        if (button) {
            button.node.active = active;
            button.interactable = active;
        }
    }

    /**
     * Update button text
     */
    private _updateButtonText(button: Button, text: string): void {
        if (button) {
            const label = button.node.getComponentInChildren(Label);
            if (label) {
                label.string = text;
            }
        }
    }

    /**
     * Handle add friend button click
     */
    private _onAddFriendClicked(): void {
        if (!this._currentProfile || !this.onAddFriend) {
            return;
        }

        if (this._currentProfile.friendshipStatus === 'pending') {
            // Cancel request or show "request sent" message
            console.log('Friend request already sent');
            return;
        }

        this.onAddFriend(this._currentProfile.userId);
    }

    /**
     * Handle send message button click
     */
    private _onSendMessageClicked(): void {
        if (!this._currentProfile || !this.onSendMessage) {
            return;
        }

        this.onSendMessage(this._currentProfile.userId);
    }

    /**
     * Handle invite to battle button click
     */
    private _onInviteClicked(): void {
        if (!this._currentProfile || !this.onInviteToBattle) {
            return;
        }

        this.onInviteToBattle(this._currentProfile.userId);
    }

    /**
     * Get current profile data
     */
    public getCurrentProfile(): PlayerProfileData | null {
        return this._currentProfile;
    }

    /**
     * Update profile in real-time (e.g., after match)
     */
    public updateProfileData(updates: Partial<PlayerProfileData>): void {
        if (!this._currentProfile) {
            return;
        }

        this._currentProfile = { ...this._currentProfile, ...updates };
        this._updateProfileDisplay();
    }

    protected onDispose(): void {
        this._currentProfile = null;
        this.onAddFriend = null;
        this.onSendMessage = null;
        this.onInviteToBattle = null;
        super.onDispose();
    }
}
