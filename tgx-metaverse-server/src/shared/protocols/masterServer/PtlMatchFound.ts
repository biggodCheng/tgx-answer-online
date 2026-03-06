export interface MsgMatchFound {
    /** Match ID */
    matchId: string;
    /** Player info */
    player1: {
        userId: string;
        userName: string;
        skillRating: number;
        isBot: boolean;
    };
    /** Opponent info */
    player2: {
        userId: string;
        userName: string;
        skillRating: number;
        isBot: boolean;
    };
    /** Match stage */
    stage: 1 | 2 | 3;
}
