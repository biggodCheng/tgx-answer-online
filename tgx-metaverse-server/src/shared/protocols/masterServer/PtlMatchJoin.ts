export interface ReqMatchJoin {
    /** Authentication token */
    token: string;
}

export interface ResMatchJoin {
    /** Status: matching or found */
    status: 'matching' | 'found';
    /** Match ID if found immediately */
    matchId?: string;
}
