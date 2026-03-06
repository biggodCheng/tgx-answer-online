import { ApiCallHttp } from "tsrpc";
import { serviceProto } from "../../shared/protocols/serviceProto_worldServer";
import { battleService } from "../../services/BattleService";
import { ReqCreateBattleRoom, ResCreateBattleRoom } from "../../shared/protocols/quizPk/Battle/PtlCreateRoom";

export async function ApiCreateBattleRoom(req: ApiCallHttp<ReqCreateBattleRoom, ResCreateBattleRoom>) {
    const { mode, questionCount, questionTime } = req.req;

    // Generate room ID
    const roomId = `battle_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    // Get player info from session (simplified - in real app, would get from auth)
    const playerId = req.conn.id || 'unknown';
    const playerName = `Player_${playerId.substr(0, 8)}`;

    try {
        const room = battleService.createRoom({
            roomId,
            playerIds: [playerId],
            playerNames: [playerName],
            mode,
            questionCount,
            questionTime
        });

        req.logger.log(`Battle room created: ${roomId} by ${playerId}`);

        req.res({
            success: true,
            room
        });
    } catch (error) {
        req.logger.error(`Failed to create battle room: ${error}`);
        req.res({
            success: false,
            error: error.message || 'Failed to create battle room'
        });
    }
}
