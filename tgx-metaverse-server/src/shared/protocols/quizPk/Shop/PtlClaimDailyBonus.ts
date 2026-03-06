import { BaseRequest, BaseResponse } from "../../base";
import { CurrencyBalance } from "../types/Shop";

export interface ReqClaimDailyBonus extends BaseRequest {
    // No parameters required
}

export interface ResClaimDailyBonus extends BaseResponse {
    success: boolean;
    coinsEarned?: number;
    newBalance?: CurrencyBalance;
    error?: string;
}
