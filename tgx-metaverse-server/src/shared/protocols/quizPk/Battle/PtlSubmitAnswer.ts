import { BaseRequest, BaseResponse } from "../../base";
import { AnswerResult } from "../types/Battle";

export interface ReqSubmitAnswer extends BaseRequest {
    roomId: string;
    questionId: string;
    answerIndex: number;
    answerTime: number; // Time taken in milliseconds
}

export interface ResSubmitAnswer extends BaseResponse {
    success: boolean;
    result?: AnswerResult;
    opponentResult?: AnswerResult;
    error?: string;
}
