export interface Team {
    id: number;
    name: string;
    leaderId: number;
    memberCount: number;
    createdAt: Date;
}

export interface TeamCreateReq {
    name: string;
    leaderId: number;
}

export interface TeamCreateRes {
    success: boolean;
    team?: Team;
    error?: string;
}

export interface TeamJoinReq {
    teamId: number;
    userId: number;
}

export interface TeamJoinRes {
    success: boolean;
    team?: Team;
    error?: string;
}

export interface TeamLeaveReq {
    teamId: number;
    userId: number;
}

export interface TeamLeaveRes {
    success: boolean;
    error?: string;
}

export interface TeamListReq {
    limit?: number;
    offset?: number;
}

export interface TeamListRes {
    success: boolean;
    teams?: Team[];
    total?: number;
    error?: string;
}
