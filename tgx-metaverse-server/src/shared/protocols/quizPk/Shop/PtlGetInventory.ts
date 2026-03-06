import { BaseRequest, BaseResponse } from "../../base";
import { InventoryItem } from "../types/Shop";

export interface ReqGetInventory extends BaseRequest {
    // No parameters required
}

export interface ResGetInventory extends BaseResponse {
    success: boolean;
    inventory?: InventoryItem[];
    error?: string;
}
