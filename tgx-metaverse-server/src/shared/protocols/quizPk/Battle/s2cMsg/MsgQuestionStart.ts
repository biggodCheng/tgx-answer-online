import { BaseMessage } from "../../../base";
import { Question } from "../../types/Battle";

export interface MsgQuestionStart extends BaseMessage {
    roomId: string;
    question: Question;
    questionIndex: number;
    timeLimit: number;
}
