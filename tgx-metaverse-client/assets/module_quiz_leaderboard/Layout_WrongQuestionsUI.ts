import { _decorator, Node, Label, Button, ScrollView, Sprite, Toggle } from 'cc';
const { ccclass, property } = _decorator;

/**
 * Layout component for WrongQuestionsUI
 * Maps prefab nodes to component properties
 */
@ccclass('Layout_WrongQuestionsUI')
export class Layout_WrongQuestionsUI {
    // Header section
    @property(Label)
    lblTotalWrong: Label = null;

    @property(Label)
    lblHighPriority: Label = null;

    @property(Label)
    lblMediumPriority: Label = null;

    @property(Label)
    lblLowPriority: Label = null;

    // Filter tabs
    @property(Button)
    btnTabAll: Button = null;

    @property(Button)
    btnTabHigh: Button = null;

    @property(Button)
    btnTabMedium: Button = null;

    @property(Button)
    btnTabLow: Button = null;

    @property(Button)
    btnTabReviewed: Button = null;

    // Question list
    @property(ScrollView)
    questionList: ScrollView = null;

    // Practice mode
    @property(Button)
    btnStartPractice: Button = null;

    @property(Label)
    lblPracticeMode: Label = null;

    // Question detail panel
    @property(Node)
    questionDetailPanel: Node = null;

    @property(Label)
    lblQuestionText: Label = null;

    @property(Button)
    btnOption1: Button = null;

    @property(Button)
    btnOption2: Button = null;

    @property(Button)
    btnOption3: Button = null;

    @property(Button)
    btnOption4: Button = null;

    @property(Label)
    lblConsecutiveCorrect: Label = null;

    @property(Button)
    btnCloseDetail: Button = null;

    @property(Button)
    btnMarkReviewed: Button = null;

    // Navigation
    @property(Button)
    btnClose: Button = null;

    @property(Button)
    btnPrevPage: Button = null;

    @property(Button)
    btnNextPage: Button = null;

    // Loading indicator
    @property(Node)
    loadingNode: Node = null;

    // Empty state
    @property(Node)
    emptyStateNode: Node = null;

    // Progress indicator
    @property(Node)
    progressBar: Node = null;
}
