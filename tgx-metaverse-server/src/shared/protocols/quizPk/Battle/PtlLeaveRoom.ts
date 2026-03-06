import { BaseRequest, BaseResponse } from "../../base";

export interface ReqLeaveBattleRoom extends BaseRequest {
    roomId: string;
}

export interface ResLeaveBattleRoom extends BaseResponse {
    success: boolean;
    error?: string;
}
