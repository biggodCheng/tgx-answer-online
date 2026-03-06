import { BaseMessage } from "../../../base";
import { AnswerResult } from "../../types/Battle";

export interface MsgPlayerAnswer extends BaseMessage {
    roomId: string;
    playerId: string;
    result: AnswerResult;
}
