import { tgxUIArcGame, tgxModuleContext } from "../../core_tgx/tgx";
import { GameUILayers } from "../../scripts/GameUILayers";
import { UIArcGame } from "./UIArcGame";

/**
 * Implementation class for UIArcGame
 * Follows TGX module pattern
 */
export class UIArcGame_Impl extends tgxUIArcGame {
    constructor() {
        super('ui_arc_game/ui_arc_game', GameUILayers.POPUP);
    }
}

// Register implementation
tgxModuleContext.attachImplClass(tgxUIArcGame, UIArcGame_Impl);
