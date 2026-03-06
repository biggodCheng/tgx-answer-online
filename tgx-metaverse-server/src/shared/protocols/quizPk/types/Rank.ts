export interface RankHistory {
    id: number;
    userId: number;
    rank: number;
    seasonId: string;
    recordedAt: Date;
}

export interface RankListReq {
    seasonId?: string;
    limit?: number;
    offset?: number;
}

export interface RankListRes {
    success: boolean;
    ranks?: RankHistory[];
    total?: number;
    error?: string;
}

export interface RankUserHistoryReq {
    userId: number;
    seasonId?: string;
    limit?: number;
}

export interface RankUserHistoryRes {
    success: boolean;
    history?: RankHistory[];
    error?: string;
}
