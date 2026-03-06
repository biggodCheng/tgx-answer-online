import { BaseRequest, BaseResponse } from "../../base";
import { BattleRoom } from "../types/Battle";

export interface ReqJoinBattleRoom extends BaseRequest {
    roomId: string;
}

export interface ResJoinBattleRoom extends BaseResponse {
    success: boolean;
    room?: BattleRoom;
    error?: string;
}
