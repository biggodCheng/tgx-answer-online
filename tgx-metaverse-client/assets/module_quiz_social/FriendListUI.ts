import { tgxUIController } from "../../core_tgx/tgx";
import { GameUILayers } from "../../scripts/GameUILayers";
import { _decorator, Node, ScrollView, Label, Button, Prefab, instantiate } from "cc";
const { ccclass, property } = _decorator;

/**
 * Friend item data structure
 */
export interface FriendItemData {
    userId: number | string;
    nickname: string;
    avatar?: string;
    level: number;
    score: number;
    isOnline: boolean;
    lastSeenAt?: Date;
    friendshipId: number | string;
    status: 'pending' | 'accepted';
}

/**
 * FriendListUI - Manages the friend list interface
 * Shows up to 100 friends with online/offline status
 */
export class FriendListUI extends tgxUIController {
    private _friends: FriendItemData[] = [];
    private _selectedFriendId: number | string = null;
    private _scrollView: ScrollView = null;
    private _contentNode: Node = null;
    private _friendItemPrefab: Prefab = null;
    private _onlineCount: number = 0;
    private _currentUserId: number | string = null;

    // Callbacks
    public onFriendSelected: (friend: FriendItemData) => void = null;
    public onAddFriendClicked: () => void = null;
    public onProfileClicked: (friend: FriendItemData) => void = null;

    constructor() {
        super('module_quiz_social/friend_list', GameUILayers.POPUP, null);
    }

    protected onCreated(): void {
        this._setupUI();
        this._setupEventListeners();
    }

    private _setupUI(): void {
        // Find scroll view
        this._scrollView = this.node.getChildByPath('scrollView')?.getComponent(ScrollView);
        if (this._scrollView) {
            this._contentNode = this._scrollView.content;
        }

        // Initialize empty state
        this._updateEmptyState();
    }

    private _setupEventListeners(): void {
        // Add friend button
        const addFriendBtn = this.node.getChildByPath('btnAddFriend');
        if (addFriendBtn) {
            this.onButtonEvent(addFriendBtn, () => {
                if (this.onAddFriendClicked) {
                    this.onAddFriendClicked();
                }
            });
        }

        // Close button
        const closeBtn = this.node.getChildByPath('btnClose');
        if (closeBtn) {
            this.onButtonEvent(closeBtn, () => this.hide());
        }
    }

    /**
     * Set current user ID
     */
    public setCurrentUser(userId: number | string): void {
        this._currentUserId = userId;
    }

    /**
     * Load friend list from server
     */
    public async loadFriendList(): Promise<void> {
        try {
            // Call API to get friend list
            // const response = await this._wsClient.callApi('ApiGetFriendList', {
            //     limit: 100,
            //     offset: 0
            // });

            // Simulated data for development
            const mockData: FriendItemData[] = [];

            this._friends = mockData;
            this._updateFriendList();
            this._updateOnlineCount();

        } catch (error) {
            console.error('Failed to load friend list:', error);
        }
    }

    /**
     * Update friend list display
     */
    private _updateFriendList(): void {
        if (!this._contentNode) {
            return;
        }

        // Clear existing items
        this._contentNode.removeAllChildren();

        // Sort friends: online first, then by last seen
        const sortedFriends = [...this._friends].sort((a, b) => {
            if (a.isOnline && !b.isOnline) return -1;
            if (!a.isOnline && b.isOnline) return 1;
            if (a.isOnline && b.isOnline) {
                return (b.score || 0) - (a.score || 0);
            }
            const aTime = a.lastSeenAt ? a.lastSeenAt.getTime() : 0;
            const bTime = b.lastSeenAt ? b.lastSeenAt.getTime() : 0;
            return bTime - aTime;
        });

        // Create friend items
        sortedFriends.forEach(friend => {
            this._createFriendItem(friend);
        });

        this._updateEmptyState();
    }

    /**
     * Create friend item in list
     */
    private _createFriendItem(friend: FriendItemData): void {
        if (!this._contentNode) {
            return;
        }

        const itemNode = new Node(`Friend_${friend.userId}`);
        itemNode.addComponent('FriendItemComponent');

        // Set user data
        itemNode['friendData'] = friend;

        // Setup item UI (simplified)
        this._setupFriendItem(itemNode, friend);

        this._contentNode.addChild(itemNode);
    }

    /**
     * Setup friend item UI elements
     */
    private _setupFriendItem(itemNode: Node, friend: FriendItemData): void {
        // Create label for nickname
        const nicknameLabel = new Node('Nickname');
        const labelComp = nicknameLabel.addComponent(Label);
        labelComp.string = friend.nickname;
        itemNode.addChild(nicknameLabel);

        // Online status indicator
        if (friend.isOnline) {
            const onlineIndicator = new Node('OnlineStatus');
            // Add visual indicator for online status
            itemNode.addChild(onlineIndicator);
        }

        // Level and score display
        const levelLabel = new Node('Level');
        const levelComp = levelLabel.addComponent(Label);
        levelComp.string = `Lv.${friend.level}`;
        itemNode.addChild(levelLabel);

        // Click handler
        const clickHandler = () => {
            this._onFriendItemClicked(friend);
        };

        // Add button component for click handling
        const btn = itemNode.addComponent(Button);
        if (btn) {
            this.onButtonEvent(btn, clickHandler);
        }
    }

    /**
     * Handle friend item click
     */
    private _onFriendItemClicked(friend: FriendItemData): void {
        this._selectedFriendId = friend.userId;

        if (this.onFriendSelected) {
            this.onFriendSelected(friend);
        }
    }

    /**
     * Update online count display
     */
    private _updateOnlineCount(): void {
        this._onlineCount = this._friends.filter(f => f.isOnline).length;

        const countLabel = this.node.getChildByPath('lblOnlineCount');
        if (countLabel) {
            const label = countLabel.getComponent(Label);
            if (label) {
                label.string = `${this._onlineCount}/${this._friends.length} Online`;
            }
        }
    }

    /**
     * Update empty state display
     */
    private _updateEmptyState(): void {
        const emptyNode = this.node.getChildByPath('emptyState');
        const scrollNode = this.node.getChildByPath('scrollView');

        if (emptyNode && scrollNode) {
            const isEmpty = this._friends.length === 0;
            emptyNode.active = isEmpty;
            scrollNode.active = !isEmpty;
        }
    }

    /**
     * Update friend online status (real-time)
     */
    public updateFriendStatus(userId: number | string, isOnline: boolean): void {
        const friend = this._friends.find(f => f.userId === userId);
        if (friend) {
            friend.isOnline = isOnline;
            if (!isOnline) {
                friend.lastSeenAt = new Date();
            }
            this._updateFriendList();
            this._updateOnlineCount();
        }
    }

    /**
     * Add new friend to list
     */
    public addFriend(friend: FriendItemData): void {
        if (!this._friends.find(f => f.userId === friend.userId)) {
            this._friends.push(friend);
            this._updateFriendList();
            this._updateOnlineCount();
        }
    }

    /**
     * Remove friend from list
     */
    public removeFriend(userId: number | string): void {
        const index = this._friends.findIndex(f => f.userId === userId);
        if (index !== -1) {
            this._friends.splice(index, 1);
            this._updateFriendList();
            this._updateOnlineCount();
        }
    }

    /**
     * Get selected friend
     */
    public getSelectedFriend(): FriendItemData | null {
        return this._friends.find(f => f.userId === this._selectedFriendId) || null;
    }

    protected onDispose(): void {
        this._friends = [];
        this._selectedFriendId = null;
        this.onFriendSelected = null;
        this.onAddFriendClicked = null;
        this.onProfileClicked = null;
        super.onDispose();
    }
}
