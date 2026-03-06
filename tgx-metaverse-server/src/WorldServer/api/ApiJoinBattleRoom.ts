import { ApiCallHttp } from "tsrpc";
import { serviceProto } from "../../shared/protocols/serviceProto_worldServer";
import { battleService } from "../../services/BattleService";
import { ReqJoinBattleRoom, ResJoinBattleRoom } from "../../shared/protocols/quizPk/Battle/PtlJoinRoom";
import { MsgPlayerJoin } from "../../shared/protocols/quizPk/Battle/s2cMsg/MsgPlayerJoin";

export async function ApiJoinBattleRoom(req: ApiCallHttp<ReqJoinBattleRoom, ResJoinBattleRoom>) {
    const { roomId } = req.req;
    const playerId = req.conn.id || 'unknown';
    const playerName = `Player_${playerId.substr(0, 8)}`;

    try {
        const room = battleService.joinRoom(roomId, playerId, playerName);

        if (!room) {
            req.res({
                success: false,
                error: 'Room not found'
            });
            return;
        }

        req.logger.log(`Player ${playerId} joined battle room: ${roomId}`);

        // Notify other players in the room
        const player = room.players.find(p => p.playerId === playerId);
        if (player) {
            const msg: MsgPlayerJoin = {
                __type__: 'MsgPlayerJoin',
                roomId,
                player
            };

            // Broadcast to room (simplified - in real app, would use room-specific broadcasting)
            serviceProto.sendMsg(req.conn, 'MsgPlayerJoin', msg);
        }

        req.res({
            success: true,
            room
        });
    } catch (error) {
        req.logger.error(`Failed to join battle room: ${error}`);
        req.res({
            success: false,
            error: error.message || 'Failed to join battle room'
        });
    }
}
