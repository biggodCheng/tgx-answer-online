export interface MistakeQuestion {
    id: number;
    userId: number;
    questionId: string;
    wrongAnswer: string;
    wrongCount: number;
    lastWrongAt: Date;
    firstWrongAt: Date;
    consecutiveCorrect: number;
    weight: number;
    reviewed: boolean;
}

export interface MistakeAddReq {
    userId: number;
    questionId: string;
    wrongAnswer: string;
}

export interface MistakeAddRes {
    success: boolean;
    mistake?: MistakeQuestion;
    error?: string;
}

export interface MistakeListReq {
    userId: number;
    reviewedOnly?: boolean;
    limit?: number;
    offset?: number;
}

export interface MistakeListRes {
    success: boolean;
    mistakes?: MistakeQuestion[];
    total?: number;
    error?: string;
}

export interface MistakeReviewReq {
    mistakeId: number;
    userId: number;
}

export interface MistakeReviewRes {
    success: boolean;
    mistake?: MistakeQuestion;
    error?: string;
}

export interface MistakePracticeReq {
    userId: number;
    questionId: string;
    isCorrect: boolean;
}

export interface MistakePracticeRes {
    success: boolean;
    result?: {
        questionId: string;
        isCorrect: boolean;
        consecutiveCorrect: number;
        shouldRemove: boolean;
    };
    error?: string;
}

export interface MistakeStatsReq {
    userId: number;
}

export interface MistakeStatsRes {
    success: boolean;
    stats?: {
        totalWrongQuestions: number;
        highPriorityCount: number;
        mediumPriorityCount: number;
        lowPriorityCount: number;
        reviewedCount: number;
        unreviewedCount: number;
    };
    error?: string;
}

export interface MistakeGetPrioritizedReq {
    userId: number;
    limit?: number;
}

export interface MistakeGetPrioritizedRes {
    success: boolean;
    questionId?: string;
    error?: string;
}
