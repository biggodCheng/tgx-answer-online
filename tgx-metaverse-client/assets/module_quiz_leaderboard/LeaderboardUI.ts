import { tgxUIController } from '../core_tgx/tgx';
import { GameUILayers } from '../scripts/GameUILayers';
import { Layout_LeaderboardUI } from './Layout_LeaderboardUI';

/**
 * Leaderboard Types
 */
type LeaderboardType = 'total_score' | 'win_rate' | 'win_streak' | 'season_score' | 'friends_ranking';

/**
 * Leaderboard Entry
 */
interface LeaderboardEntry {
    rank: number;
    playerId: string;
    nickname: string;
    score: number;
    winRate?: number;
    winStreak?: number;
    seasonScore?: number;
}

/**
 * LeaderboardUI - Displays quiz rankings with tab navigation
 */
export class LeaderboardUI extends tgxUIController {
    private _currentTab: LeaderboardType = 'total_score';
    private _currentPage: number = 1;
    private _pageSize: number = 20;
    private _leaderboardData: LeaderboardEntry[] = [];
    private _playerRank: number = 0;
    private _playerScore: number = 0;
    private _totalPlayers: number = 0;

    constructor() {
        super('ui_leaderboard/leaderboard', GameUILayers.POPUP, Layout_LeaderboardUI);
    }

    protected onCreated(): void {
        const layout = this.layout as Layout_LeaderboardUI;

        // Setup tab buttons
        this._setupTabButtons(layout);

        // Setup navigation buttons
        this._setupNavigationButtons(layout);

        // Load initial data
        this._loadLeaderboardData();
    }

    private _setupTabButtons(layout: Layout_LeaderboardUI): void {
        if (layout.btnTabTotalScore) {
            this.onButtonEvent(layout.btnTabTotalScore, () => this._switchTab('total_score'));
        }
        if (layout.btnTabWinRate) {
            this.onButtonEvent(layout.btnTabWinRate, () => this._switchTab('win_rate'));
        }
        if (layout.btnTabWinStreak) {
            this.onButtonEvent(layout.btnTabWinStreak, () => this._switchTab('win_streak'));
        }
        if (layout.btnTabSeasonScore) {
            this.onButtonEvent(layout.btnTabSeasonScore, () => this._switchTab('season_score'));
        }
        if (layout.btnTabFriends) {
            this.onButtonEvent(layout.btnTabFriends, () => this._switchTab('friends_ranking'));
        }
    }

    private _setupNavigationButtons(layout: Layout_LeaderboardUI): void {
        if (layout.btnClose) {
            this.onButtonEvent(layout.btnClose, () => this.hide());
        }
        if (layout.btnPrevPage) {
            this.onButtonEvent(layout.btnPrevPage, () => this._previousPage());
        }
        if (layout.btnNextPage) {
            this.onButtonEvent(layout.btnNextPage, () => this._nextPage());
        }
        if (layout.btnSeasonArchive) {
            this.onButtonEvent(layout.btnSeasonArchive, () => this._showSeasonArchive());
        }
    }

    private _switchTab(tabType: LeaderboardType): void {
        if (this._currentTab === tabType) {
            return;
        }

        this._currentTab = tabType;
        this._currentPage = 1;
        this._updateTabButtons();
        this._loadLeaderboardData();
    }

    private _updateTabButtons(): void {
        const layout = this.layout as Layout_LeaderboardUI;

        // Reset all tabs to inactive state
        const tabs = [
            layout.btnTabTotalScore,
            layout.btnTabWinRate,
            layout.btnTabWinStreak,
            layout.btnTabSeasonScore,
            layout.btnTabFriends
        ];

        tabs.forEach(tab => {
            if (tab && tab.node) {
                // Set to normal state
                // This would typically update the visual state
            }
        });

        // Set active tab
        const activeTab = this._getTabButton(this._currentTab);
        if (activeTab && activeTab.node) {
            // Set to active state
            // This would typically update the visual state
        }
    }

    private _getTabButton(tabType: LeaderboardType): Button | null {
        const layout = this.layout as Layout_LeaderboardUI;

        switch (tabType) {
            case 'total_score': return layout.btnTabTotalScore;
            case 'win_rate': return layout.btnTabWinRate;
            case 'win_streak': return layout.btnTabWinStreak;
            case 'season_score': return layout.btnTabSeasonScore;
            case 'friends_ranking': return layout.btnTabFriends;
            default: return null;
        }
    }

    private async _loadLeaderboardData(): Promise<void> {
        const layout = this.layout as Layout_LeaderboardUI;

        // Show loading
        if (layout.loadingNode) {
            layout.loadingNode.active = true;
        }

        try {
            // Calculate start and end ranks
            const startRank = (this._currentPage - 1) * this._pageSize + 1;
            const endRank = startRank + this._pageSize - 1;

            // Call API to get leaderboard data
            // This is a placeholder - actual implementation would call the server
            const response = await this._fetchLeaderboardFromServer({
                type: this._currentTab,
                startRank,
                endRank
            });

            if (response.success && response.entries) {
                this._leaderboardData = response.entries;
                this._totalPlayers = response.total || 0;
                this._updateLeaderboardList();
            }

            // Load player's rank
            await this._loadPlayerRank();

        } catch (error) {
            console.error('Failed to load leaderboard:', error);
            this._showError();
        } finally {
            // Hide loading
            if (layout.loadingNode) {
                layout.loadingNode.active = false;
            }
        }
    }

    private async _fetchLeaderboardFromServer(params: {
        type: LeaderboardType;
        startRank: number;
        endRank: number;
    }): Promise<{ success: boolean; entries?: LeaderboardEntry[]; total?: number }> {
        // Placeholder - implement actual API call
        // This would typically use the game's networking layer
        return {
            success: true,
            entries: [],
            total: 0
        };
    }

    private async _loadPlayerRank(): Promise<void> {
        const layout = this.layout as Layout_LeaderboardUI;

        try {
            // Call API to get player's rank
            const response = await this._fetchPlayerRankFromServer();

            if (response.success) {
                this._playerRank = response.rank || 0;
                this._playerScore = response.score || 0;
                this._updatePlayerInfo();
            }
        } catch (error) {
            console.error('Failed to load player rank:', error);
        }
    }

    private async _fetchPlayerRankFromServer(): Promise<{ success: boolean; rank?: number; score?: number }> {
        // Placeholder - implement actual API call
        return {
            success: true,
            rank: 0,
            score: 0
        };
    }

    private _updateLeaderboardList(): void {
        const layout = this.layout as Layout_LeaderboardUI;

        if (!layout.leaderboardList) {
            return;
        }

        // Clear existing content
        // This would typically clear the scroll view's content node

        // Check if empty
        if (this._leaderboardData.length === 0) {
            if (layout.emptyStateNode) {
                layout.emptyStateNode.active = true;
            }
            return;
        }

        if (layout.emptyStateNode) {
            layout.emptyStateNode.active = false;
        }

        // Populate list with entries
        // This would typically create nodes for each entry and add them to the scroll view
        this._leaderboardData.forEach((entry, index) => {
            this._createLeaderboardEntry(entry, index);
        });

        // Update pagination buttons
        this._updatePaginationButtons();
    }

    private _createLeaderboardEntry(entry: LeaderboardEntry, index: number): void {
        // Placeholder - implement actual node creation
        // This would typically create a prefab or node for each entry
        // and add it to the scroll view's content node

        console.log(`Entry ${index}: ${entry.rank} - ${entry.nickname} - ${entry.score}`);
    }

    private _updatePlayerInfo(): void {
        const layout = this.layout as Layout_LeaderboardUI;

        if (layout.lblPlayerRank) {
            layout.lblPlayerRank.string = this._playerRank > 0 ? `#${this._playerRank}` : 'N/A';
        }

        if (layout.lblPlayerScore) {
            layout.lblPlayerScore.string = this._formatScore(this._playerScore);
        }
    }

    private _updatePaginationButtons(): void {
        const layout = this.layout as Layout_LeaderboardUI;

        const totalPages = Math.ceil(this._totalPlayers / this._pageSize);

        if (layout.btnPrevPage) {
            layout.btnPrevPage.interactable = this._currentPage > 1;
        }

        if (layout.btnNextPage) {
            layout.btnNextPage.interactable = this._currentPage < totalPages;
        }
    }

    private _formatScore(score: number): string {
        // Format score based on current tab type
        switch (this._currentTab) {
            case 'win_rate':
                return `${(score * 100).toFixed(1)}%`;
            case 'win_streak':
            case 'total_score':
            case 'season_score':
                return score.toLocaleString();
            default:
                return score.toString();
        }
    }

    private _previousPage(): void {
        if (this._currentPage > 1) {
            this._currentPage--;
            this._loadLeaderboardData();
        }
    }

    private _nextPage(): void {
        const totalPages = Math.ceil(this._totalPlayers / this._pageSize);
        if (this._currentPage < totalPages) {
            this._currentPage++;
            this._loadLeaderboardData();
        }
    }

    private _showSeasonArchive(): void {
        // Show season archive dialog
        console.log('Show season archive');
        // This would typically show a separate UI for browsing historical seasons
    }

    private _showError(): void {
        const layout = this.layout as Layout_LeaderboardUI;

        if (layout.emptyStateNode) {
            layout.emptyStateNode.active = true;
        }

        // Show error message
        console.error('Failed to load leaderboard data');
    }

    /**
     * Public method to refresh the leaderboard
     */
    public refresh(): void {
        this._loadLeaderboardData();
    }

    /**
     * Public method to set the current tab
     */
    public setTab(tabType: LeaderboardType): void {
        this._switchTab(tabType);
    }
}
