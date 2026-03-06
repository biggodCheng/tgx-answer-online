import {worldServer, Peer} from '../../WorldServer';
import { shopService } from '../../services/ShopService';
import { ReqEquipItem, ResEquipItem } from '../../shared/protocols/quizPk/Shop/PtlEquipItem';

worldServer.implement('PtlEquipItem', async (call: Peer['PtlEquipItem']) => {
    const req = call.req;
    const res: ResEquipItem = {
        success: false
    };

    try {
        // Get player ID from session
        const playerId = call.conn.userId || '';
        if (!playerId) {
            res.error = 'Not authenticated';
            return res;
        }

        // Equip item
        const result = shopService.equipItem(playerId, req.productId);

        res.success = result.success;
        if (!result.success) {
            res.error = result.error;
        }

    } catch (error) {
        console.error('[ApiEquipItem] Error:', error);
        res.error = error instanceof Error ? error.message : 'Unknown error';
    }

    return res;
});

export {};
