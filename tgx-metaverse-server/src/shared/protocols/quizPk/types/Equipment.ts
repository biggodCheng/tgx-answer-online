export interface Equipment {
    id: number;
    userId: number;
    slotId: string;
    itemId: string;
    equippedAt: Date;
}

export interface EquipmentEquipReq {
    userId: number;
    slotId: string;
    itemId: string;
}

export interface EquipmentEquipRes {
    success: boolean;
    equipment?: Equipment;
    error?: string;
}

export interface EquipmentUnequipReq {
    userId: number;
    slotId: string;
}

export interface EquipmentUnequipRes {
    success: boolean;
    error?: string;
}

export interface EquipmentListReq {
    userId: number;
}

export interface EquipmentListRes {
    success: boolean;
    equipment?: Equipment[];
    error?: string;
}
