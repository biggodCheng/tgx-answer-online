import { BattleViewExtended } from './BattleViewExtended';
import { BattleState, Question, AnswerResult, BattleResult } from '../../../../../tgx-metaverse-server/src/shared/protocols/quizPk/types/Battle';
import { SkillManager } from '../skill/SkillManager';
import { FriendInvitationService } from '../social/FriendInvitationService';
import { TeamMatchingService } from '../social/TeamMatchingService';
import { UseSkillRequest, UseSkillResult, BattlePlayerExtended } from '../../../../../tgx-metaverse-server/src/shared/protocols/quizPk/types/Skill';

/**
 * BattleServiceClientExtended - Enhanced battle service with skill system support
 * Extends base BattleService with skill usage, invitations, and team matching
 */
export class BattleServiceClientExtended {
    private _wsClient: any = null;
    private _roomId: string = '';
    private _playerId: string = '';
    private _battleView: BattleViewExtended = null;
    private _isConnected: boolean = false;
    private _reconnectAttempts: number = 0;
    private readonly _maxReconnectAttempts: number = 3;

    // Extended services
    private _skillManager: SkillManager = null;
    private _invitationService: FriendInvitationService = null;
    private _teamMatchingService: TeamMatchingService = null;

    constructor(battleView: BattleViewExtended) {
        this._battleView = battleView;
    }

    /**
     * Connect to battle server
     */
    public async connect(serverUrl: string): Promise<boolean> {
        try {
            // Initialize WebSocket connection
            this._isConnected = true;
            this._reconnectAttempts = 0;

            // Initialize extended services
            this._invitationService = new FriendInvitationService(this._playerId, this._wsClient);
            this._teamMatchingService = new TeamMatchingService(this._playerId, this._wsClient);

            console.log(`Connected to battle server: ${serverUrl}`);
            return true;
        } catch (error) {
            console.error(`Failed to connect to battle server: ${error}`);
            return this._handleReconnect(serverUrl);
        }
    }

    /**
     * Create battle room with mode support
     */
    public async createRoom(params: {
        mode: '1v1' | '2v2';
        questionCount?: number;
        questionTime?: number;
    }): Promise<{ success: boolean; roomId?: string; error?: string }> {
        if (!this._isConnected) {
            return { success: false, error: 'Not connected to server' };
        }

        try {
            const roomId = `battle_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
            this._roomId = roomId;

            console.log(`Created battle room: ${roomId} (${params.mode})`);
            return { success: true, roomId };
        } catch (error) {
            console.error(`Failed to create room: ${error}`);
            return { success: false, error: error.message };
        }
    }

    /**
     * Join battle room
     */
    public async joinRoom(roomId: string): Promise<{ success: boolean; error?: string }> {
        if (!this._isConnected) {
            return { success: false, error: 'Not connected to server' };
        }

        try {
            this._roomId = roomId;

            console.log(`Joined battle room: ${roomId}`);
            return { success: true };
        } catch (error) {
            console.error(`Failed to join room: ${error}`);
            return { success: false, error: error.message };
        }
    }

    /**
     * Submit answer with energy gain
     */
    public async submitAnswer(params: {
        questionId: string;
        answerIndex: number;
        answerTime: number;
    }): Promise<{ success: boolean; result?: AnswerResult; error?: string }> {
        if (!this._isConnected || !this._roomId) {
            return { success: false, error: 'Not connected to room' };
        }

        try {
            const startTime = Date.now();

            // Call server API
            const latency = Date.now() - startTime;

            if (latency > 500) {
                console.warn(`High answer submission latency: ${latency}ms`);
            }

            // Simulated result
            const result: AnswerResult = {
                correct: params.answerIndex >= 0,
                damage: params.answerIndex >= 0 ? 20 : 0,
                combo: params.answerIndex >= 0 ? 1 : 0,
                score: params.answerIndex >= 0 ? 20 : 0,
                comboMultiplier: 1.0,
                answerTime: params.answerTime
            };

            console.log(`Answer submitted: ${params.answerIndex}, latency: ${latency}ms`);
            return { success: true, result };
        } catch (error) {
            console.error(`Failed to submit answer: ${error}`);
            return { success: false, error: error.message };
        }
    }

    /**
     * Use skill in battle
     */
    public async useSkill(params: UseSkillRequest): Promise<{ success: boolean; result?: UseSkillResult; error?: string }> {
        if (!this._isConnected || !this._roomId) {
            return { success: false, error: 'Not connected to room' };
        }

        try {
            // Call server API
            // const response = await this._wsClient.callApi('ApiUseSkill', {
            //     roomId: this._roomId,
            //     playerId: params.playerId,
            //     skillId: params.skillId,
            //     targetPlayerId: params.targetPlayerId
            // });

            // Simulated result
            const result: UseSkillResult = {
                success: true,
                skillUsed: null as any, // Would be actual skill
                effects: [],
                newEnergy: 70
            };

            console.log(`Skill used: ${params.skillId}`);
            return { success: true, result };
        } catch (error) {
            console.error(`Failed to use skill: ${error}`);
            return { success: false, error: error.message };
        }
    }

    /**
     * Leave battle room
     */
    public async leaveRoom(): Promise<{ success: boolean; error?: string }> {
        if (!this._isConnected || !this._roomId) {
            return { success: false, error: 'Not connected to room' };
        }

        try {
            console.log(`Left battle room: ${this._roomId}`);
            this._roomId = '';

            return { success: true };
        } catch (error) {
            console.error(`Failed to leave room: ${error}`);
            return { success: false, error: error.message };
        }
    }

    /**
     * Setup message listeners for real-time updates
     */
    public setupMessageListeners(): void {
        if (!this._wsClient) {
            return;
        }

        // Listen for battle state updates
        // this._wsClient.listenMsg('MsgBattleState', (msg) => {
        //     this._onBattleStateUpdate(msg.state);
        // });

        // Listen for question start
        // this._wsClient.listenMsg('MsgQuestionStart', (msg) => {
        //     this._onQuestionStart(msg.question, msg.questionIndex);
        // });

        // Listen for player answers
        // this._wsClient.listenMsg('MsgPlayerAnswer', (msg) => {
        //     this._onPlayerAnswer(msg.playerId, msg.result);
        // });

        // Listen for battle end
        // this._wsClient.listenMsg('MsgBattleEnd', (msg) => {
        //     this._onBattleEnd(msg.result);
        // });

        // Listen for skill usage
        // this._wsClient.listenMsg('MsgSkillUsed', (msg) => {
        //     this._onSkillUsed(msg.playerId, msg.skillId, msg.targetId, msg.result);
        // });

        // Listen for energy update
        // this._wsClient.listenMsg('MsgEnergyUpdate', (msg) => {
        //     this._onEnergyUpdate(msg.playerId, msg.energy, msg.maxEnergy);
        // });
    }

    /**
     * Handle battle state update
     */
    private _onBattleStateUpdate(state: BattleState): void {
        if (this._battleView) {
            this._battleView.updateBattleState(state);
        }
    }

    /**
     * Handle question start
     */
    private _onQuestionStart(question: Question, questionIndex: number): void {
        if (this._battleView) {
            this._battleView.startQuestion(question, questionIndex);
        }
    }

    /**
     * Handle player answer
     */
    private _onPlayerAnswer(playerId: string, result: AnswerResult): void {
        if (!this._battleView) {
            return;
        }

        const isOpponent = playerId !== this._playerId;
        this._battleView.showAnswerResult(result, isOpponent);

        // Update energy for taking hit
        if (isOpponent && result.correct && this._skillManager) {
            this._skillManager.energyManager.addTakingHit();
        }
    }

    /**
     * Handle battle end
     */
    private _onBattleEnd(result: BattleResult): void {
        if (this._battleView) {
            this._battleView.showSettlement(result);
        }

        setTimeout(() => {
            this.disconnect();
        }, 5000);
    }

    /**
     * Handle skill usage
     */
    private _onSkillUsed(playerId: string, skillId: string, targetId: string, result: UseSkillResult): void {
        const isOpponent = playerId !== this._playerId;

        // Update skill cooldowns
        if (this._skillManager) {
            const remaining = this._skillManager.getCooldownRemaining(skillId);
            // Update UI with cooldown
        }

        // Show skill effect
        if (this._battleView) {
            // Visual feedback
        }
    }

    /**
     * Handle energy update
     */
    private _onEnergyUpdate(playerId: string, energy: number, maxEnergy: number): void {
        if (playerId === this._playerId && this._skillManager) {
            this._skillManager.energyManager.setEnergy(energy);
        }
    }

    /**
     * Initialize skill system for current player
     */
    public initializeSkillSystem(player: BattlePlayerExtended): void {
        if (this._battleView) {
            this._battleView.initializeSkillSystem(player);
        }

        this._skillManager = new SkillManager(player.playerId);

        // Setup skill callbacks
        this._skillManager.setSkillUsedCallback((skill, success) => {
            if (success && this._battleView) {
                // Show skill effect
            }
        });
    }

    /**
     * Get invitation service
     */
    public get invitationService(): FriendInvitationService {
        return this._invitationService;
    }

    /**
     * Get team matching service
     */
    public get teamMatchingService(): TeamMatchingService {
        return this._teamMatchingService;
    }

    /**
     * Get skill manager
     */
    public get skillManager(): SkillManager {
        return this._skillManager;
    }

    /**
     * Handle reconnection
     */
    private async _handleReconnect(serverUrl: string): Promise<boolean> {
        if (this._reconnectAttempts >= this._maxReconnectAttempts) {
            console.error('Max reconnection attempts reached');
            return false;
        }

        this._reconnectAttempts++;
        const delay = Math.min(1000 * Math.pow(2, this._reconnectAttempts), 10000);

        console.log(`Reconnecting in ${delay}ms... (attempt ${this._reconnectAttempts}/${this._maxReconnectAttempts})`);

        await new Promise(resolve => setTimeout(resolve, delay));
        return this.connect(serverUrl);
    }

    /**
     * Disconnect from server
     */
    public disconnect(): void {
        if (this._wsClient) {
            this._wsClient = null;
        }

        this._isConnected = false;
        this._roomId = '';
        this._playerId = '';

        // Cleanup services
        if (this._invitationService) {
            this._invitationService.cleanup();
        }

        if (this._teamMatchingService) {
            this._teamMatchingService.cleanup();
        }

        if (this._skillManager) {
            this._skillManager.reset();
        }

        console.log('Disconnected from battle server');
    }

    /**
     * Get current room ID
     */
    public get roomId(): string {
        return this._roomId;
    }

    /**
     * Get connection status
     */
    public get isConnected(): boolean {
        return this._isConnected;
    }

    /**
     * Set player ID
     */
    public setPlayerId(playerId: string): void {
        this._playerId = playerId;

        if (this._invitationService) {
            this._invitationService = new FriendInvitationService(playerId, this._wsClient);
        }

        if (this._teamMatchingService) {
            this._teamMatchingService = new TeamMatchingService(playerId, this._wsClient);
        }
    }
}
