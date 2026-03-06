import {worldServer, Peer} from '../../WorldServer';
import { shopService } from '../../services/ShopService';
import { ReqGetInventory, ResGetInventory } from '../../shared/protocols/quizPk/Shop/PtlGetInventory';

worldServer.implement('PtlGetInventory', async (call: Peer['PtlGetInventory']) => {
    const req = call.req;
    const res: ResGetInventory = {
        success: false
    };

    try {
        // Get player ID from session
        const playerId = call.conn.userId || '';
        if (!playerId) {
            res.error = 'Not authenticated';
            return res;
        }

        // Get inventory
        const inventory = shopService.getPlayerInventory(playerId);

        res.success = true;
        res.inventory = inventory;

    } catch (error) {
        console.error('[ApiGetInventory] Error:', error);
        res.error = error instanceof Error ? error.message : 'Unknown error';
    }

    return res;
});

export {};
