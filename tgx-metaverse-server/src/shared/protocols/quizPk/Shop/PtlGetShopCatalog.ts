import { BaseRequest, BaseResponse } from "../../base";
import { ShopCatalog } from "../types/Shop";

export interface ReqGetShopCatalog extends BaseRequest {
    // No parameters required
}

export interface ResGetShopCatalog extends BaseResponse {
    success: boolean;
    catalog?: ShopCatalog;
    error?: string;
}
