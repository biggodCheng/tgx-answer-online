import {worldServer, Peer} from '../../WorldServer';
import { economyService } from '../../services/EconomyService';
import { ReqGetBalance, ResGetBalance } from '../../shared/protocols/quizPk/Shop/PtlGetBalance';

worldServer.implement('PtlGetBalance', async (call: Peer['PtlGetBalance']) => {
    const req = call.req;
    const res: ResGetBalance = {
        success: false
    };

    try {
        // Get player ID from session
        const playerId = call.conn.userId || '';
        if (!playerId) {
            res.error = 'Not authenticated';
            return res;
        }

        // Get balance
        const balance = economyService.getBalance(playerId);

        res.success = true;
        res.balance = balance;

    } catch (error) {
        console.error('[ApiGetBalance] Error:', error);
        res.error = error instanceof Error ? error.message : 'Unknown error';
    }

    return res;
});

export {};
