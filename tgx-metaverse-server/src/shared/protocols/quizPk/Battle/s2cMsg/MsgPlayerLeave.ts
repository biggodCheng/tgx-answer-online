import { BaseMessage } from "../../../base";

export interface MsgPlayerLeave extends BaseMessage {
    roomId: string;
    playerId: string;
}
