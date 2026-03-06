import { BaseMessage } from "../../../base";
import { BattleState } from "../../types/Battle";

export interface MsgBattleState extends BaseMessage {
    roomId: string;
    state: BattleState;
}
