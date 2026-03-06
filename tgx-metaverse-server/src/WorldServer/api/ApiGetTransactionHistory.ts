import {worldServer, Peer} from '../../WorldServer';
import { economyService } from '../../services/EconomyService';
import { ReqGetTransactionHistory, ResGetTransactionHistory } from '../../shared/protocols/quizPk/Shop/PtlGetTransactionHistory';

worldServer.implement('PtlGetTransactionHistory', async (call: Peer['PtlGetTransactionHistory']) => {
    const req = call.req;
    const res: ResGetTransactionHistory = {
        success: false
    };

    try {
        // Get player ID from session
        const playerId = call.conn.userId || '';
        if (!playerId) {
            res.error = 'Not authenticated';
            return res;
        }

        // Get transaction history
        const limit = req.limit || 50;
        const transactions = economyService.getTransactionHistory(playerId, limit);

        res.success = true;
        res.transactions = transactions;

    } catch (error) {
        console.error('[ApiGetTransactionHistory] Error:', error);
        res.error = error instanceof Error ? error.message : 'Unknown error';
    }

    return res;
});

export {};
