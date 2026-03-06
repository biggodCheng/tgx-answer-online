export interface ReqMatchStatus {
    /** Authentication token */
    token: string;
}

export interface ResMatchStatus {
    /** Current stage (1, 2, or 3) */
    stage: 1 | 2 | 3;
    /** Current matching range (-1 for bot stage) */
    range: number;
    /** Elapsed time in milliseconds */
    elapsed: number;
    /** Queue size at current stage */
    queueSize: number;
}
