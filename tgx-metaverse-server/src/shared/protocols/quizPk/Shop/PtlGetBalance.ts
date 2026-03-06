import { BaseRequest, BaseResponse } from "../../base";
import { CurrencyBalance } from "../types/Shop";

export interface ReqGetBalance extends BaseRequest {
    // No parameters required
}

export interface ResGetBalance extends BaseResponse {
    success: boolean;
    balance?: CurrencyBalance;
    error?: string;
}
