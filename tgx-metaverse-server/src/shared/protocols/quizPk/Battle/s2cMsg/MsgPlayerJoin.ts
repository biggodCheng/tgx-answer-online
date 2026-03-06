import { BaseMessage } from "../../../base";
import { BattlePlayer } from "../../types/Battle";

export interface MsgPlayerJoin extends BaseMessage {
    roomId: string;
    player: BattlePlayer;
}
