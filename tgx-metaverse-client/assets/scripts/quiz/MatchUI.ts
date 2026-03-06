import { _decorator, Component, Label, Button, Node, Tween, tween, Vec3 } from 'cc';
import { client } from '../module_basic/shared/protocols/serviceProto_masterServer';

const { ccclass, property } = _decorator;

/**
 * Matching stages configuration
 */
const MATCH_STAGES = {
    STAGE_1: { duration: 10000, range: 200 },
    STAGE_2: { duration: 20000, range: 500 },
    STAGE_3: { duration: 30000, range: -1 },
};

@ccclass('MatchUI')
export class MatchUI extends Component {
    @property(Label)
    countdownLabel: Label = null!;

    @property(Label)
    statusLabel: Label = null!;

    @property(Label)
    rangeLabel: Label = null!;

    @property(Button)
    cancelButton: Button = null!;

    @property(Node)
    loadingSpinner: Node = null!;

    private isMatching: boolean = false;
    private matchStartTime: number = 0;
    private currentStage: 1 | 2 | 3 = 1;
    private statusCheckInterval?: number;
    private countdownTween?: Tween<Node>;

    onLoad() {
        if (this.cancelButton) {
            this.cancelButton.node.on(Button.EventType.CLICK, this.onCancelClick, this);
        }

        // Hide initially
        this.node.active = false;
    }

    onDestroy() {
        if (this.statusCheckInterval) {
            clearInterval(this.statusCheckInterval);
        }
        if (this.countdownTween) {
            this.countdownTween.stop();
        }
    }

    /**
     * Start matchmaking
     */
    async startMatch(): Promise<void> {
        if (this.isMatching) return;

        this.isMatching = true;
        this.matchStartTime = Date.now();
        this.currentStage = 1;

        // Show UI
        this.node.active = true;

        // Listen for match found message
        this.setupMatchListener();

        // Call match API
        try {
            const result = await client.callApi('MatchJoin', {});

            if (result.isSucc) {
                if (result.res.status === 'found') {
                    // Immediate match (rare case)
                    this.onMatchFound(result.res.matchId);
                } else {
                    // Start matching process
                    this.startStatusCheck();
                    this.startCountdownAnimation();
                }
            } else {
                this.showError(result.err.message);
                this.hide();
            }
        } catch (error) {
            console.error('[MatchUI] Failed to start match:', error);
            this.showError('Failed to start matchmaking');
            this.hide();
        }
    }

    /**
     * Setup match found listener
     */
    private setupMatchListener(): void {
        client.listenMsg('MatchFound', (msg) => {
            this.onMatchFound(msg.matchId, msg);
        });
    }

    /**
     * Start status check polling
     */
    private startStatusCheck(): void {
        this.statusCheckInterval = window.setInterval(async () => {
            if (!this.isMatching) {
                clearInterval(this.statusCheckInterval);
                return;
            }

            try {
                const result = await client.callApi('MatchStatus', {});

                if (result.isSucc) {
                    this.updateStatus(result.res);
                }
            } catch (error) {
                console.error('[MatchUI] Status check failed:', error);
            }
        }, 1000); // Check every second
    }

    /**
     * Update UI status
     */
    private updateStatus(status: { stage: 1 | 2 | 3; range: number; elapsed: number; queueSize: number }): void {
        this.currentStage = status.stage;

        // Update status text
        const stageNames = ['Fast Match', 'Expanded Match', 'Bot Match'];
        const stageName = stageNames[status.stage - 1];

        if (this.statusLabel) {
            if (status.stage === 3) {
                this.statusLabel.string = `Finding opponent... (Bot)`;
            } else {
                this.statusLabel.string = `${stageName} (±${status.range})`;
            }
        }

        // Update range info
        if (this.rangeLabel) {
            if (status.stage === 3) {
                this.rangeLabel.string = 'Creating AI opponent...';
            } else {
                this.rangeLabel.string = `Range: ±${status.range} | In queue: ${status.queueSize}`;
            }
        }

        // Update countdown
        if (this.countdownLabel) {
            const elapsed = status.elapsed;
            const stageDuration = status.stage === 1 ? MATCH_STAGES.STAGE_1.duration :
                                  status.stage === 2 ? MATCH_STAGES.STAGE_2.duration :
                                  MATCH_STAGES.STAGE_3.duration;

            const remaining = Math.max(0, stageDuration - elapsed);
            const seconds = Math.ceil(remaining / 1000);
            this.countdownLabel.string = `${seconds}s`;
        }
    }

    /**
     * Start countdown animation
     */
    private startCountdownAnimation(): void {
        if (!this.loadingSpinner) return;

        // Rotate spinner
        this.countdownTween = tween(this.loadingSpinner)
            .by(1, { angle: 360 })
            .union()
            .repeatForever()
            .start();
    }

    /**
     * Handle match found
     */
    private onMatchFound(matchId: string, matchData?: any): void {
        this.isMatching = false;

        if (this.statusCheckInterval) {
            clearInterval(this.statusCheckInterval);
        }

        if (this.countdownTween) {
            this.countdownTween.stop();
        }

        // Show match found UI
        if (this.statusLabel) {
            this.statusLabel.string = 'Match Found!';
        }

        if (this.rangeLabel && matchData) {
            const opponentName = matchData.player2?.userName || 'Opponent';
            const isBot = matchData.player2?.isBot || false;
            this.rangeLabel.string = `vs ${opponentName}${isBot ? ' (Bot)' : ''}`;
        }

        if (this.countdownLabel) {
            this.countdownLabel.string = '✓';
        }

        // Hide cancel button
        if (this.cancelButton) {
            this.cancelButton.node.active = false;
        }

        // Notify game manager
        this.node.emit('match-found', { matchId, matchData });

        // Auto-hide after 2 seconds
        this.scheduleOnce(() => {
            this.hide();
        }, 2);
    }

    /**
     * Handle cancel button click
     */
    private async onCancelClick(): Promise<void> {
        try {
            const result = await client.callApi('MatchCancel', {});

            if (result.isSucc) {
                this.hide();
            } else {
                this.showError('Failed to cancel match');
            }
        } catch (error) {
            console.error('[MatchUI] Cancel failed:', error);
            this.showError('Failed to cancel match');
        }
    }

    /**
     * Show error message
     */
    private showError(message: string): void {
        if (this.statusLabel) {
            this.statusLabel.string = `Error: ${message}`;
        }
    }

    /**
     * Hide match UI
     */
    hide(): void {
        this.isMatching = false;

        if (this.statusCheckInterval) {
            clearInterval(this.statusCheckInterval);
        }

        if (this.countdownTween) {
            this.countdownTween.stop();
        }

        this.node.active = false;

        // Reset UI state
        if (this.cancelButton) {
            this.cancelButton.node.active = true;
        }

        if (this.statusLabel) {
            this.statusLabel.string = 'Searching for opponent...';
        }

        if (this.rangeLabel) {
            this.rangeLabel.string = '±200';
        }
    }

    /**
     * Show match UI externally
     */
    show(): void {
        this.node.active = true;
    }
}
