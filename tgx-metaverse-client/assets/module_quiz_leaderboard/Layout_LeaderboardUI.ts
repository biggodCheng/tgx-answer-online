import { _decorator, Node, Label, Button, ScrollView, Sprite, ToggleContainer } from 'cc';
const { ccclass, property } = _decorator;

/**
 * Layout component for LeaderboardUI
 * Maps prefab nodes to component properties
 */
@ccclass('Layout_LeaderboardUI')
export class Layout_LeaderboardUI {
    // Tab buttons for different leaderboard types
    @property(Button)
    btnTabTotalScore: Button = null;

    @property(Button)
    btnTabWinRate: Button = null;

    @property(Button)
    btnTabWinStreak: Button = null;

    @property(Button)
    btnTabSeasonScore: Button = null;

    @property(Button)
    btnTabFriends: Button = null;

    // Leaderboard content
    @property(ScrollView)
    leaderboardList: ScrollView = null;

    // Player info section
    @property(Label)
    lblPlayerRank: Label = null;

    @property(Label)
    lblPlayerScore: Label = null;

    @property(Label)
    lblPlayerName: Label = null;

    // Season info
    @property(Label)
    lblCurrentSeason: Label = null;

    @property(Label)
    lblSeasonEndTime: Label = null;

    // Navigation buttons
    @property(Button)
    btnPrevPage: Button = null;

    @property(Button)
    btnNextPage: Button = null;

    @property(Button)
    btnClose: Button = null;

    @property(Button)
    btnSeasonArchive: Button = null;

    // Loading indicator
    @property(Node)
    loadingNode: Node = null;

    // Empty state
    @property(Node)
    emptyStateNode: Node = null;
}
