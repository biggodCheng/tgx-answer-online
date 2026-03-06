import { _decorator, Node, Label, Button, Sprite } from 'cc';
const { ccclass, property } = _decorator;

/**
 * Layout component for UIArcGame
 * Maps prefab nodes to component properties
 */
@ccclass('Layout_UIArcGame')
export class Layout_UIArcGame {
    @property(Node)
    arcContainer: Node = null;

    @property(Label)
    questionLabel: Label = null;

    @property(Label)
    countdownLabel: Label = null;

    @property(Label)
    hpLabelOpponent: Label = null;

    @property(Label)
    hpLabelSelf: Label = null;

    @property(Node)
    opponentHPBar: Node = null;

    @property(Node)
    selfHPBar: Node = null;

    @property(Node)
    countdownArc: Node = null;

    @property(Node)
    damageContainer: Node = null;

    @property(Button)
    btnAnswer1: Button = null;

    @property(Button)
    btnAnswer2: Button = null;

    @property(Button)
    btnAnswer3: Button = null;

    @property(Button)
    btnAnswer4: Button = null;

    @property(Button)
    btnSkip: Button = null;

    @property(Label)
    lblScore: Label = null;

    @property(Label)
    lblCombo: Label = null;
}
