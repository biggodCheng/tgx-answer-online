export interface Match {
    id: number;
    player1Id: number;
    player2Id: number;
    winnerId?: number;
    mode: '1v1' | '2v2';
    duration: number;
    createdAt: Date;
}

export interface MatchCreateReq {
    player1Id: number;
    player2Id: number;
    mode: '1v1' | '2v2';
}

export interface MatchCreateRes {
    success: boolean;
    match?: Match;
    error?: string;
}

export interface MatchEndReq {
    matchId: number;
    winnerId: number;
    duration: number;
}

export interface MatchEndRes {
    success: boolean;
    match?: Match;
    error?: string;
}

export interface MatchHistoryReq {
    userId: number;
    limit?: number;
    offset?: number;
}

export interface MatchHistoryRes {
    success: boolean;
    matches?: Match[];
    total?: number;
    error?: string;
}
