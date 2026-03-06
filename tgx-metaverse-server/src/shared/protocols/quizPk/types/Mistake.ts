export interface MistakeQuestion {
    id: number;
    userId: number;
    questionId: string;
    wrongAnswer: string;
    reviewed: boolean;
    createdAt: Date;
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
