import { ApiCallHttp } from "tsrpc";
import { serviceProto } from "../../shared/protocols/serviceProto_worldServer";
import { battleService } from "../../services/BattleService";
import { ReqLeaveBattleRoom, ResLeaveBattleRoom } from "../../shared/protocols/quizPk/Battle/PtlLeaveRoom";
import { MsgPlayerLeave } from "../../shared/protocols/quizPk/Battle/s2cMsg/MsgPlayerLeave";

export async function ApiLeaveBattleRoom(req: ApiCallHttp<ReqLeaveBattleRoom, ResLeaveBattleRoom>) {
    const { roomId } = req.req;
    const playerId = req.conn.id || 'unknown';

    try {
        const success = battleService.leaveRoom(roomId, playerId);

        if (!success) {
            req.res({
                success: false,
                error: 'Failed to leave room'
            });
            return;
        }

        req.logger.log(`Player ${playerId} left battle room: ${roomId}`);

        // Notify other players
        const leaveMsg: MsgPlayerLeave = {
            __type__: 'MsgPlayerLeave',
            roomId,
            playerId
        };

        serviceProto.sendMsg(req.conn, 'MsgPlayerLeave', leaveMsg);

        req.res({
            success: true
        });
    } catch (error) {
        req.logger.error(`Failed to leave battle room: ${error}`);
        req.res({
            success: false,
            error: error.message || 'Failed to leave battle room'
        });
    }
}
