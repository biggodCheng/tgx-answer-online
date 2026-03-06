export interface InventoryItem {
    id: number;
    userId: number;
    itemId: string;
    quantity: number;
    obtainedAt: Date;
}

export interface InventoryAddReq {
    userId: number;
    itemId: string;
    quantity: number;
}

export interface InventoryAddRes {
    success: boolean;
    item?: InventoryItem;
    error?: string;
}

export interface InventoryListReq {
    userId: number;
}

export interface InventoryListRes {
    success: boolean;
    items?: InventoryItem[];
    error?: string;
}

export interface InventoryUseReq {
    userId: number;
    itemId: string;
    quantity: number;
}

export interface InventoryUseRes {
    success: boolean;
    item?: InventoryItem;
    error?: string;
}
