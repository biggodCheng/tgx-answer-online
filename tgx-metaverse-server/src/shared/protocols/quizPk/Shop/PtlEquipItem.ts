import { BaseRequest, BaseResponse } from "../../base";

export interface ReqEquipItem extends BaseRequest {
    productId: string;
}

export interface ResEquipItem extends BaseResponse {
    success: boolean;
    error?: string;
}
