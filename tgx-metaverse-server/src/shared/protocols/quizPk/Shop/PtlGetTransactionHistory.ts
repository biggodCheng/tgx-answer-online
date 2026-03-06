import { BaseRequest, BaseResponse } from "../../base";
import { Transaction } from "../types/Shop";

export interface ReqGetTransactionHistory extends BaseRequest {
    limit?: number;
}

export interface ResGetTransactionHistory extends BaseResponse {
    success: boolean;
    transactions?: Transaction[];
    error?: string;
}
