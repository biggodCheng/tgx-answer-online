import { BaseRequest, BaseResponse } from "../../base";
import { CurrencyType, InventoryItem, CurrencyBalance } from "../types/Shop";

export interface ReqPurchaseProduct extends BaseRequest {
    productId: string;
    currencyType: CurrencyType;
}

export interface ResPurchaseProduct extends BaseResponse {
    success: boolean;
    transactionId?: string;
    newBalance?: CurrencyBalance;
    inventoryItem?: InventoryItem;
    error?: string;
}
