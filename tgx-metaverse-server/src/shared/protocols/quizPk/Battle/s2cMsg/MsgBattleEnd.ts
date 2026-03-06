import { BaseMessage } from "../../../base";
import { BattleResult } from "../../types/Battle";

export interface MsgBattleEnd extends BaseMessage {
    roomId: string;
    result: BattleResult;
}
