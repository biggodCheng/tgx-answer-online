import { BaseRequest, BaseResponse } from "../../base";
import { CurrencyBalance } from "../types/Shop";

export interface ReqRefundPurchase extends BaseRequest {
    transactionId: string;
}

export interface ResRefundPurchase extends BaseResponse {
    success: boolean;
    refundedAmount?: number;
    newBalance?: CurrencyBalance;
    error?: string;
}
