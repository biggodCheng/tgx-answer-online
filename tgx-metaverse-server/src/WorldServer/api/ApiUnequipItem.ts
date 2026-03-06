import {worldServer, Peer} from '../../WorldServer';
import { shopService } from '../../services/ShopService';
import { ReqUnequipItem, ResUnequipItem } from '../../shared/protocols/quizPk/Shop/PtlUnequipItem';

worldServer.implement('PtlUnequipItem', async (call: Peer['PtlUnequipItem']) => {
    const req = call.req;
    const res: ResUnequipItem = {
        success: false
    };

    try {
        // Get player ID from session
        const playerId = call.conn.userId || '';
        if (!playerId) {
            res.error = 'Not authenticated';
            return res;
        }

        // Unequip item
        const result = shopService.unequipItem(playerId, req.productId);

        res.success = result.success;
        if (!result.success) {
            res.error = result.error;
        }

    } catch (error) {
        console.error('[ApiUnequipItem] Error:', error);
        res.error = error instanceof Error ? error.message : 'Unknown error';
    }

    return res;
});

export {};
