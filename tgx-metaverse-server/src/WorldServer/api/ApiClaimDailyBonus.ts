import {worldServer, Peer} from '../../WorldServer';
import { economyService } from '../../services/EconomyService';
import { ReqClaimDailyBonus, ResClaimDailyBonus } from '../../shared/protocols/quizPk/Shop/PtlClaimDailyBonus';

worldServer.implement('PtlClaimDailyBonus', async (call: Peer['PtlClaimDailyBonus']) => {
    const req = call.req;
    const res: ResClaimDailyBonus = {
        success: false
    };

    try {
        // Get player ID from session
        const playerId = call.conn.userId || '';
        if (!playerId) {
            res.error = 'Not authenticated';
            return res;
        }

        // Claim daily bonus
        const result = economyService.awardDailyBonus(playerId);

        res.success = result.success;

        if (result.success) {
            res.coinsEarned = result.coinsEarned;
            res.newBalance = result.newBalance;
        } else {
            res.error = result.error;
        }

    } catch (error) {
        console.error('[ApiClaimDailyBonus] Error:', error);
        res.error = error instanceof Error ? error.message : 'Unknown error';
    }

    return res;
});

export {};
