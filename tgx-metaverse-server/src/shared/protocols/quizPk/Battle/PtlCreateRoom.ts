import { BaseRequest, BaseResponse } from "../../base";
import { BattleRoom } from "../types/Battle";

export interface ReqCreateBattleRoom extends BaseRequest {
    mode: '1v1' | '2v2';
    questionCount?: number;
    questionTime?: number;
}

export interface ResCreateBattleRoom extends BaseResponse {
    success: boolean;
    room?: BattleRoom;
    error?: string;
}
