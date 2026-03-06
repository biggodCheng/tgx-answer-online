import { BaseRequest, BaseResponse } from "../../base";

export interface ReqUnequipItem extends BaseRequest {
    productId: string;
}

export interface ResUnequipItem extends BaseResponse {
    success: boolean;
    error?: string;
}
