import { TeamFormation, TeamStats, BattlePlayerExtended } from '../../../../../tgx-metaverse-server/src/shared/protocols/quizPk/types/Skill';
import { BattleRoom } from '../../../../../tgx-metaverse-server/src/shared/protocols/quizPk/types/Battle';

/**
 * Player in matchmaking queue
 */
interface QueuedPlayer {
    playerId: string;
    nickname: string;
    rating: number;
    joinTime: number;
    preferredMode: '1v1' | '2v2';
}

/**
 * Team Matching Service - Handles 2v2 team formation and balancing
 * Matches players based on rating and forms balanced teams
 */
export class TeamMatchingService {
    private _matchmakingQueue: QueuedPlayer[];
    private _wsClient: any; // WebSocket client (TSRPC)
    private _playerId: string;
    private _currentTeam: TeamFormation | null;
    private _isMatching: boolean;
    private _matchTimeout: NodeJS.Timeout | null;
    private readonly MATCH_TIMEOUT_MS = 60000; // 60 seconds

    constructor(playerId: string, wsClient: any = null) {
        this._playerId = playerId;
        this._wsClient = wsClient;
        this._matchmakingQueue = [];
        this._currentTeam = null;
        this._isMatching = false;
        this._matchTimeout = null;

        this._setupMessageListeners();
    }

    /**
     * Setup message listeners for matchmaking
     */
    private _setupMessageListeners(): void {
        if (!this._wsClient) {
            return;
        }

        // Listen for match found
        // this._wsClient.listenMsg('MsgMatchFound', (msg) => {
        //     this._onMatchFound(msg.teams);
        // });

        // Listen for queue update
        // this._wsClient.listenMsg('MsgQueueUpdate', (msg) => {
        //     this._onQueueUpdate(msg.queueSize);
        // });

        // Listen for match timeout
        // this._wsClient.listenMsg('MsgMatchTimeout', () => {
        //     this._onMatchTimeout();
        // });
    }

    /**
     * Join matchmaking queue for 2v2
     */
    public async joinMatchmaking(): Promise<{ success: boolean; error?: string }> {
        if (this._isMatching) {
            return { success: false, error: 'Already in matchmaking queue' };
        }

        try {
            // Join queue via server
            // const response = await this._wsClient.callApi('ApiJoinMatchmaking', {
            //     mode: '2v2',
            //     playerId: this._playerId
            // });

            // Simulated success
            this._isMatching = true;
            this._startMatchTimeout();

            console.log(`Player ${this._playerId} joined 2v2 matchmaking queue`);
            return { success: true };

        } catch (error) {
            console.error(`Failed to join matchmaking: ${error}`);
            return { success: false, error: error.message };
        }
    }

    /**
     * Leave matchmaking queue
     */
    public async leaveMatchmaking(): Promise<{ success: boolean; error?: string }> {
        if (!this._isMatching) {
            return { success: false, error: 'Not in matchmaking queue' };
        }

        try {
            // Leave queue via server
            // await this._wsClient.callApi('ApiLeaveMatchmaking', {
            //     playerId: this._playerId
            // });

            this._isMatching = false;
            this._clearMatchTimeout();

            console.log(`Player ${this._playerId} left matchmaking queue`);
            return { success: true };

        } catch (error) {
            console.error(`Failed to leave matchmaking: ${error}`);
            return { success: false, error: error.message };
        }
    }

    /**
     * Form teams from queued players (server-side logic)
     */
    public formTeams(queue: QueuedPlayer[]): TeamFormation[] {
        if (queue.length < 4) {
            return [];
        }

        // Sort by rating for balanced matching
        const sortedQueue = [...queue].sort((a, b) => a.rating - b.rating);

        // Form teams using snake draft pattern
        const team1Players = [sortedQueue[0], sortedQueue[3]];
        const team2Players = [sortedQueue[1], sortedQueue[2]];

        const team1 = this._createTeam(team1Players);
        const team2 = this._createTeam(team2Players);

        return [team1, team2];
    }

    /**
     * Create team from players
     */
    private _createTeam(players: QueuedPlayer[]): TeamFormation {
        const teamPlayers: BattlePlayerExtended[] = players.map(p => ({
            playerId: p.playerId,
            nickname: p.nickname,
            health: 100,
            maxHealth: 100,
            combo: 0,
            score: 0,
            lastAnswerTime: 0,
            consecutiveCorrect: 0,
            energy: 0,
            maxEnergy: 100,
            skills: [],
            ultimateAvailable: false,
            activeEffects: [],
            teamId: ''
        }));

        // Assign roles (higher rating = attacker, lower = supporter)
        teamPlayers[0].role = teamPlayers[0].rating > teamPlayers[1].rating ? 'attacker' : 'supporter';
        teamPlayers[1].role = teamPlayers[0].role === 'attacker' ? 'supporter' : 'attacker';

        const teamStats = this._calculateTeamStats(teamPlayers);

        const teamId = `team_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

        return {
            teamId,
            players: teamPlayers,
            teamStats
        };
    }

    /**
     * Calculate team statistics
     */
    private _calculateTeamStats(players: BattlePlayerExtended[]): TeamStats {
        const totalScore = players.reduce((sum, p) => sum + p.score, 0);
        const totalHealth = players.reduce((sum, p) => sum + p.health, 0);
        const averageCombo = players.length > 0
            ? players.reduce((sum, p) => sum + p.combo, 0) / players.length
            : 0;

        return {
            totalScore,
            totalHealth,
            averageCombo,
            teamEnergy: 0 // Shared energy starts at 0
        };
    }

    /**
     * Check if teams are balanced
     */
    public balanceTeams(teams: TeamFormation[]): boolean {
        if (teams.length !== 2) {
            return false;
        }

        const ratingDiff = Math.abs(
            this._getTeamRating(teams[0]) - this._getTeamRating(teams[1])
        );

        // Teams are balanced if rating difference is within 10%
        const avgRating = (this._getTeamRating(teams[0]) + this._getTeamRating(teams[1])) / 2;
        const balanceThreshold = avgRating * 0.1;

        return ratingDiff <= balanceThreshold;
    }

    /**
     * Get team rating (average player rating)
     */
    private _getTeamRating(team: TeamFormation): number {
        const ratings = team.players.map(p => {
            // Would use actual player rating from user data
            return 1000; // Placeholder
        });
        return ratings.reduce((sum, r) => sum + r, 0) / ratings.length;
    }

    /**
     * Handle match found
     */
    private _onMatchFound(teams: TeamFormation[]): void {
        this._isMatching = false;
        this._clearMatchTimeout();

        // Find player's team
        const playerTeam = teams.find(team =>
            team.players.some(p => p.playerId === this._playerId)
        );

        if (playerTeam) {
            this._currentTeam = playerTeam;
            console.log(`Match found! Assigned to team ${playerTeam.teamId}`);

            // Emit event for UI to transition to battle
            this._emitMatchEvent('matchFound', { teams, playerTeam });
        }
    }

    /**
     * Handle queue update
     */
    private _onQueueUpdate(queueSize: number): void {
        this._emitMatchEvent('queueUpdate', { queueSize });
    }

    /**
     * Handle match timeout
     */
    private _onMatchTimeout(): void {
        this._isMatching = false;
        this._clearMatchTimeout();

        console.log('Matchmaking timeout');
        this._emitMatchEvent('matchTimeout', {});
    }

    /**
     * Start match timeout timer
     */
    private _startMatchTimeout(): void {
        this._matchTimeout = setTimeout(() => {
            this._onMatchTimeout();
        }, this.MATCH_TIMEOUT_MS);
    }

    /**
     * Clear match timeout timer
     */
    private _clearMatchTimeout(): void {
        if (this._matchTimeout) {
            clearTimeout(this._matchTimeout);
            this._matchTimeout = null;
        }
    }

    /**
     * Emit match event for UI listeners
     */
    private _emitMatchEvent(eventType: string, data: any): void {
        // This would integrate with your event system
        // Example: EventDispatcher.emit(eventType, data);
        console.log(`Matchmaking event: ${eventType}`, data);
    }

    /**
     * Get current team
     */
    public get currentTeam(): TeamFormation | null {
        return this._currentTeam;
    }

    /**
     * Check if currently matching
     */
    public get isMatching(): boolean {
        return this._isMatching;
    }

    /**
     * Create a pre-made team with a friend
     */
    public async createPremadeTeam(friendId: string): Promise<{ success: boolean; team?: TeamFormation; error?: string }> {
        try {
            // Create team via server
            // const response = await this._wsClient.callApi('ApiCreatePremadeTeam', {
            //     leaderId: this._playerId,
            //     friendId: friendId
            // });

            // Simulated team creation
            const teamId = `team_${Date.now()}`;

            const team: TeamFormation = {
                teamId,
                players: [
                    {
                        playerId: this._playerId,
                        nickname: 'You',
                        health: 100,
                        maxHealth: 100,
                        combo: 0,
                        score: 0,
                        lastAnswerTime: 0,
                        consecutiveCorrect: 0,
                        energy: 0,
                        maxEnergy: 100,
                        skills: [],
                        ultimateAvailable: false,
                        activeEffects: [],
                        teamId,
                        role: 'attacker'
                    },
                    {
                        playerId: friendId,
                        nickname: 'Friend',
                        health: 100,
                        maxHealth: 100,
                        combo: 0,
                        score: 0,
                        lastAnswerTime: 0,
                        consecutiveCorrect: 0,
                        energy: 0,
                        maxEnergy: 100,
                        skills: [],
                        ultimateAvailable: false,
                        activeEffects: [],
                        teamId,
                        role: 'supporter'
                    }
                ],
                teamStats: {
                    totalScore: 0,
                    totalHealth: 200,
                    averageCombo: 0,
                    teamEnergy: 0
                }
            };

            this._currentTeam = team;

            console.log(`Pre-made team created: ${teamId}`);
            return { success: true, team };

        } catch (error) {
            console.error(`Failed to create pre-made team: ${error}`);
            return { success: false, error: error.message };
        }
    }

    /**
     * Leave current team
     */
    public async leaveTeam(): Promise<{ success: boolean; error?: string }> {
        try {
            if (!this._currentTeam) {
                return { success: false, error: 'Not in a team' };
            }

            // Leave team via server
            // await this._wsClient.callApi('ApiLeaveTeam', {
            //     teamId: this._currentTeam.teamId,
            //     playerId: this._playerId
            // });

            console.log(`Left team ${this._currentTeam.teamId}`);
            this._currentTeam = null;

            return { success: true };

        } catch (error) {
            console.error(`Failed to leave team: ${error}`);
            return { success: false, error: error.message };
        }
    }

    /**
     * Clean up
     */
    public cleanup(): void {
        this._clearMatchTimeout();
        this._matchmakingQueue = [];
        this._currentTeam = null;
        this._isMatching = false;
    }
}
