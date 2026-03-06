import { tgxUIController } from "../../core_tgx/tgx";
import { GameUILayers } from "../../scripts/GameUILayers";
import { _decorator, Node, ScrollView, Label, Button, EditBox } from "cc";
const { ccclass, property } = _decorator;

/**
 * Chat message data structure
 */
export interface ChatMessageData {
    messageId: number | string;
    friendshipId: number | string;
    senderId: number | string;
    senderNickname: string;
    content: string;
    messageType: 'text' | 'emoji';
    createdAt: Date;
    isRead: boolean;
}

/**
 * Chat conversation data
 */
export interface ChatConversation {
    friendshipId: number | string;
    otherUserId: number | string;
    otherNickname: string;
    lastMessage?: string;
    lastMessageAt?: Date;
    unreadCount: number;
}

/**
 * ChatUI - Manages real-time chat interface
 * Supports text messages and emoji
 */
export class ChatUI extends tgxUIController {
    private _currentConversation: ChatConversation = null;
    private _messages: ChatMessageData[] = [];
    private _scrollView: ScrollView = null;
    private _contentNode: Node = null;
    private _inputField: EditBox = null;
    private _sendButton: Button = null;
    private _emojiButton: Button = null;
    private _currentUserId: number | string = null;
    private _isTyping: boolean = false;
    private _typingTimer: number = null;

    // Callbacks
    public onMessageSent: (message: ChatMessageData) => void = null;
    public onConversationSelected: (conversation: ChatConversation) => void = null;
    public onBackClicked: () => void = null;

    // Emoji list
    private readonly _emojis = ['😀', '😂', '😍', '🤔', '😎', '👍', '👎', '❤️', '🔥', '⭐'];

    constructor() {
        super('module_quiz_social/chat', GameUILayers.POPUP, null);
    }

    protected onCreated(): void {
        this._setupUI();
        this._setupEventListeners();
        this._setupWebSocketListeners();
    }

    private _setupUI(): void {
        // Find scroll view for messages
        this._scrollView = this.node.getChildByPath('scrollViewMessages')?.getComponent(ScrollView);
        if (this._scrollView) {
            this._contentNode = this._scrollView.content;
        }

        // Find input field
        this._inputField = this.node.getChildByPath('inputMessage')?.getComponent(EditBox);

        // Find send button
        this._sendButton = this.node.getChildByPath('btnSend')?.getComponent(Button);

        // Find emoji button
        this._emojiButton = this.node.getChildByPath('btnEmoji')?.getComponent(Button);

        // Initialize empty state
        this._updateEmptyState();
    }

    private _setupEventListeners(): void {
        // Send button
        if (this._sendButton) {
            this.onButtonEvent(this._sendButton, () => this._sendMessage());
        }

        // Emoji button
        if (this._emojiButton) {
            this.onButtonEvent(this._emojiButton, () => this._showEmojiPicker());
        }

        // Input field events
        if (this._inputField) {
            this._inputField.node.on(EditBox.EventType.TEXT_CHANGED, () => this._onInputChanged());
            this._inputField.node.on(EditBox.EventType.EDITING_DID_END, () => this._onInputEnded());
        }

        // Back button
        const backBtn = this.node.getChildByPath('btnBack');
        if (backBtn) {
            this.onButtonEvent(backBtn, () => {
                if (this.onBackClicked) {
                    this.onBackClicked();
                } else {
                    this.hide();
                }
            });
        }

        // Close button
        const closeBtn = this.node.getChildByPath('btnClose');
        if (closeBtn) {
            this.onButtonEvent(closeBtn, () => this.hide());
        }
    }

    private _setupWebSocketListeners(): void {
        // Listen for incoming messages
        // this.on('MsgFriendMessage', (data) => {
        //     this._onMessageReceived(data);
        // });

        // Listen for typing indicators
        // this.on('MsgFriendTyping', (data) => {
        //     this._onTypingIndicator(data);
        // });
    }

    /**
     * Set current user ID
     */
    public setCurrentUser(userId: number | string): void {
        this._currentUserId = userId;
    }

    /**
     * Open conversation with friend
     */
    public async openConversation(conversation: ChatConversation): Promise<void> {
        this._currentConversation = conversation;
        this._messages = [];

        // Update UI header
        this._updateConversationHeader();

        // Load message history
        await this._loadMessageHistory();

        // Mark messages as read
        await this._markAsRead();
    }

    /**
     * Update conversation header
     */
    private _updateConversationHeader(): void {
        if (!this._currentConversation) {
            return;
        }

        const nicknameLabel = this.node.getChildByPath('lblNickname');
        if (nicknameLabel) {
            const label = nicknameLabel.getComponent(Label);
            if (label) {
                label.string = this._currentConversation.otherNickname;
            }
        }
    }

    /**
     * Load message history from server
     */
    private async _loadMessageHistory(): Promise<void> {
        if (!this._currentConversation) {
            return;
        }

        try {
            // const response = await this._wsClient.callApi('ApiGetMessageHistory', {
            //     friendshipId: this._currentConversation.friendshipId,
            //     limit: 50,
            //     offset: 0
            // });

            // if (response.success) {
            //     this._messages = response.messages;
            //     this._updateMessageList();
            // }

            // Simulated empty for development
            this._updateMessageList();

        } catch (error) {
            console.error('Failed to load message history:', error);
        }
    }

    /**
     * Update message list display
     */
    private _updateMessageList(): void {
        if (!this._contentNode) {
            return;
        }

        // Clear existing messages
        this._contentNode.removeAllChildren();

        // Create message items
        this._messages.forEach(message => {
            this._createMessageItem(message);
        });

        // Scroll to bottom
        this._scrollToBottom();

        this._updateEmptyState();
    }

    /**
     * Create message item in chat
     */
    private _createMessageItem(message: ChatMessageData): void {
        if (!this._contentNode) {
            return;
        }

        const isSelf = message.senderId === this._currentUserId;
        const itemNode = new Node(`Message_${message.messageId}`);

        // Set message data
        itemNode['messageData'] = message;

        // Setup message UI
        this._setupMessageItem(itemNode, message, isSelf);

        this._contentNode.addChild(itemNode);
    }

    /**
     * Setup message item UI
     */
    private _setupMessageItem(itemNode: Node, message: ChatMessageData, isSelf: boolean): void {
        // Message bubble
        const bubbleNode = new Node('Bubble');
        itemNode.addChild(bubbleNode);

        // Message content
        const contentLabel = new Node('Content');
        const labelComp = contentLabel.addComponent(Label);
        labelComp.string = message.content;
        labelComp.overflow = Label.Overflow.SHRINK;
        contentLabel.addComponent(Label);
        bubbleNode.addChild(contentLabel);

        // Position based on sender
        if (isSelf) {
            // Right align for self
            // Set position to right side
        } else {
            // Left align for other
            // Add sender nickname
            const senderLabel = new Node('Sender');
            const senderComp = senderLabel.addComponent(Label);
            senderComp.string = message.senderNickname;
            itemNode.addChild(senderLabel);
        }

        // Timestamp
        const timeLabel = new Node('Time');
        const timeComp = timeLabel.addComponent(Label);
        const timeStr = this._formatTime(message.createdAt);
        timeComp.string = timeStr;
        itemNode.addChild(timeLabel);

        // Handle emoji display
        if (message.messageType === 'emoji') {
            labelComp.fontSize = 48;
        }
    }

    /**
     * Send text or emoji message
     */
    private async _sendMessage(): void {
        if (!this._inputField || !this._currentConversation) {
            return;
        }

        const content = this._inputField.string.trim();
        if (!content) {
            return;
        }

        const messageType = this._isEmoji(content) ? 'emoji' : 'text';

        try {
            // const response = await this._wsClient.callApi('ApiSendMessage', {
            //     friendshipId: this._currentConversation.friendshipId,
            //     content: content,
            //     messageType: messageType
            // });

            // if (response.success) {
            //     this._messages.push(response.message);
            //     this._updateMessageList();
            //
            //     if (this.onMessageSent) {
            //         this.onMessageSent(response.message);
            //     }
            // }

            // Clear input
            this._inputField.string = '';

            // Stop typing indicator
            this._sendTypingIndicator(false);

        } catch (error) {
            console.error('Failed to send message:', error);
        }
    }

    /**
     * Show emoji picker
     */
    private _showEmojiPicker(): void {
        // Create emoji picker UI
        // This would show a popup with emoji options
        console.log('Show emoji picker:', this._emojis);

        // For now, just log emojis
        // In production, create a proper emoji picker UI
    }

    /**
     * Handle input changed (typing indicator)
     */
    private _onInputChanged(): void {
        if (!this._isTyping) {
            this._isTyping = true;
            this._sendTypingIndicator(true);
        }

        // Reset typing timer
        if (this._typingTimer) {
            clearTimeout(this._typingTimer);
        }

        this._typingTimer = setTimeout(() => {
            this._isTyping = false;
            this._sendTypingIndicator(false);
        }, 2000) as any;
    }

    /**
     * Handle input ended
     */
    private _onInputEnded(): void {
        // Auto-send on enter (optional)
        // this._sendMessage();
    }

    /**
     * Send typing indicator
     */
    private _sendTypingIndicator(isTyping: boolean): void {
        if (!this._currentConversation) {
            return;
        }

        // Emit typing indicator via WebSocket
        // this._wsClient.sendMsg('MsgFriendTyping', {
        //     friendshipId: this._currentConversation.friendshipId,
        //     userId: this._currentUserId,
        //     isTyping: isTyping
        // });
    }

    /**
     * Handle message received (real-time)
     */
    private _onMessageReceived(data: ChatMessageData): void {
        if (!this._currentConversation || data.friendshipId !== this._currentConversation.friendshipId) {
            return;
        }

        this._messages.push(data);
        this._updateMessageList();
    }

    /**
     * Handle typing indicator received
     */
    private _onTypingIndicator(data: any): void {
        if (!this._currentConversation || data.friendshipId !== this._currentConversation.friendshipId) {
            return;
        }

        if (data.userId !== this._currentConversation.otherUserId) {
            return;
        }

        // Show/hide typing indicator
        const typingNode = this.node.getChildByPath('typingIndicator');
        if (typingNode) {
            typingNode.active = data.isTyping;
        }
    }

    /**
     * Mark messages as read
     */
    private async _markAsRead(): Promise<void> {
        if (!this._currentConversation) {
            return;
        }

        try {
            // await this._wsClient.callApi('ApiMarkMessagesRead', {
            //     friendshipId: this._currentConversation.friendshipId,
            //     userId: this._currentUserId
            // });
        } catch (error) {
            console.error('Failed to mark messages as read:', error);
        }
    }

    /**
     * Scroll to bottom of message list
     */
    private _scrollToBottom(): void {
        if (this._scrollView) {
            // Scroll to bottom
            this._scrollView.scrollToBottom(0.1);
        }
    }

    /**
     * Update empty state display
     */
    private _updateEmptyState(): void {
        const emptyNode = this.node.getChildByPath('emptyState');
        const scrollNode = this.node.getChildByPath('scrollViewMessages');

        if (emptyNode && scrollNode) {
            const isEmpty = this._messages.length === 0;
            emptyNode.active = isEmpty;
            scrollNode.active = !isEmpty;
        }
    }

    /**
     * Check if content is emoji
     */
    private _isEmoji(content: string): boolean {
        return /^[\u{1F600}-\u{1F64F}\u{1F300}-\u{1F5FF}\u{1F680}-\u{1F6FF}\u{1F1E0}-\u{1F1FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]+$/u.test(content);
    }

    /**
     * Format timestamp
     */
    private _formatTime(date: Date): string {
        const now = new Date();
        const diff = now.getTime() - date.getTime();

        if (diff < 60000) { // Less than 1 minute
            return 'Just now';
        } else if (diff < 3600000) { // Less than 1 hour
            return `${Math.floor(diff / 60000)}m ago`;
        } else if (diff < 86400000) { // Less than 1 day
            return `${Math.floor(diff / 3600000)}h ago`;
        } else {
            return date.toLocaleDateString();
        }
    }

    protected onDispose(): void {
        if (this._typingTimer) {
            clearTimeout(this._typingTimer);
        }

        this._messages = [];
        this._currentConversation = null;
        this.onMessageSent = null;
        this.onConversationSelected = null;
        this.onBackClicked = null;

        super.onDispose();
    }
}
