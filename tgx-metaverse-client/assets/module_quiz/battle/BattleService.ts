import { _decorator, Component, Node } from 'cc';
import { BattleView } from './BattleView';
import { BattleState, Question, AnswerResult, BattleResult } from '../../../tgx-metaverse-server/src/shared/protocols/quizPk/types/Battle';

/**
 * BattleService Client - Handles communication with server battle API
 * Manages real-time battle state synchronization
 */
export class BattleServiceClient {
    private _wsClient: any = null; // WebSocket client (type would be based on TSRPC client)
    private _roomId: string = '';
    private _playerId: string = '';
    private _battleView: BattleView = null;
    private _isConnected: boolean = false;
    private _reconnectAttempts: number = 0;
    private readonly _maxReconnectAttempts: number = 3;

    constructor(battleView: BattleView) {
        this._battleView = battleView;
    }

    /**
     * Connect to battle server
     */
    public async connect(serverUrl: string): Promise<boolean> {
        try {
            // Initialize WebSocket connection (simplified - would use actual TSRPC client)
            // this._wsClient = new WsClient(serviceProto, { server: serverUrl, ... });

            this._isConnected = true;
            this._reconnectAttempts = 0;

            console.log(`Connected to battle server: ${serverUrl}`);
            return true;
        } catch (error) {
            console.error(`Failed to connect to battle server: ${error}`);
            return this._handleReconnect(serverUrl);
        }
    }

    /**
     * Create battle room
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
            // Call server API (simplified)
            // const response = await this._wsClient.callApi('ApiCreateBattleRoom', { ...params });

            // Simulated response
            const roomId = `battle_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
            this._roomId = roomId;

            console.log(`Created battle room: ${roomId}`);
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
            // Call server API (simplified)
            // const response = await this._wsClient.callApi('ApiJoinBattleRoom', { roomId });

            this._roomId = roomId;

            console.log(`Joined battle room: ${roomId}`);
            return { success: true };
        } catch (error) {
            console.error(`Failed to join room: ${error}`);
            return { success: false, error: error.message };
        }
    }

    /**
     * Submit answer to server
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

            // Call server API (simplified)
            // const response = await this._wsClient.callApi('ApiSubmitAnswer', {
            //     roomId: this._roomId,
            //     questionId: params.questionId,
            //     answerIndex: params.answerIndex,
            //     answerTime: params.answerTime
            // });

            // Simulated response with latency check
            const latency = Date.now() - startTime;

            if (latency > 500) {
                console.warn(`High answer submission latency: ${latency}ms`);
            }

            // Simulated result
            const result: AnswerResult = {
                correct: params.answerIndex >= 0, // Simplified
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
     * Leave battle room
     */
    public async leaveRoom(): Promise<{ success: boolean; error?: string }> {
        if (!this._isConnected || !this._roomId) {
            return { success: false, error: 'Not connected to room' };
        }

        try {
            // Call server API (simplified)
            // await this._wsClient.callApi('ApiLeaveBattleRoom', { roomId: this._roomId });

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

        // Listen for player join/leave
        // this._wsClient.listenMsg('MsgPlayerJoin', (msg) => {
        //     this._onPlayerJoin(msg.player);
        // });

        // this._wsClient.listenMsg('MsgPlayerLeave', (msg) => {
        //     this._onPlayerLeave(msg.playerId);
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
    }

    /**
     * Handle battle end
     */
    private _onBattleEnd(result: BattleResult): void {
        if (this._battleView) {
            this._battleView.showSettlement(result);
        }

        // Cleanup after delay
        setTimeout(() => {
            this.disconnect();
        }, 5000);
    }

    /**
     * Handle player join
     */
    private _onPlayerJoin(player: any): void {
        console.log(`Player joined: ${player.nickname}`);
        // Update UI to show new player
    }

    /**
     * Handle player leave
     */
    private _onPlayerLeave(playerId: string): void {
        console.log(`Player left: ${playerId}`);
        // Update UI to remove player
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
            // this._wsClient.disconnect();
            this._wsClient = null;
        }

        this._isConnected = false;
        this._roomId = '';
        this._playerId = '';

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
    }
}
