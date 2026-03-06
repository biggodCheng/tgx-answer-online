import { ApiCallHttp } from "tsrpc";
import { serviceProto } from "../../shared/protocols/serviceProto_worldServer";
import { battleService } from "../../services/BattleService";
import { ReqSubmitAnswer, ResSubmitAnswer } from "../../shared/protocols/quizPk/Battle/PtlSubmitAnswer";
import { MsgPlayerAnswer, MsgBattleEnd } from "../../shared/protocols/quizPk/Battle/s2cMsg";

export async function ApiSubmitAnswer(req: ApiCallHttp<ReqSubmitAnswer, ResSubmitAnswer>) {
    const { roomId, questionId, answerIndex, answerTime } = req.req;
    const playerId = req.conn.id || 'unknown';

    try {
        const result = battleService.submitAnswer({
            roomId,
            playerId,
            questionId,
            answerIndex,
            answerTime
        });

        if (!result.success) {
            req.res({
                success: false,
                error: result.error
            });
            return;
        }

        req.logger.log(`Player ${playerId} submitted answer: ${answerIndex}, correct: ${result.result.correct}`);

        // Broadcast answer result to room
        const answerMsg: MsgPlayerAnswer = {
            __type__: 'MsgPlayerAnswer',
            roomId,
            playerId,
            result: result.result
        };

        // Broadcast to room (simplified)
        serviceProto.sendMsg(req.conn, 'MsgPlayerAnswer', answerMsg);

        // Check if battle ended
        const room = battleService.getRoom(roomId);
        if (room && room.battleState === 'ended') {
            const battleResult = battleService.endBattle(roomId);
            if (battleResult) {
                const endMsg: MsgBattleEnd = {
                    __type__: 'MsgBattleEnd',
                    roomId,
                    result: battleResult
                };

                serviceProto.sendMsg(req.conn, 'MsgBattleEnd', endMsg);
            }
        }

        req.res({
            success: true,
            result: result.result,
            opponentResult: result.opponentResult
        });
    } catch (error) {
        req.logger.error(`Failed to submit answer: ${error}`);
        req.res({
            success: false,
            error: error.message || 'Failed to submit answer'
        });
    }
}
