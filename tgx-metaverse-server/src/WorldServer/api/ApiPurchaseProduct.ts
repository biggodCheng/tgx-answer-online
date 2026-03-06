import {worldServer, Peer} from '../../WorldServer';
import { shopService } from '../../services/ShopService';
import { ReqPurchaseProduct, ResPurchaseProduct } from '../../shared/protocols/quizPk/Shop/PtlPurchaseProduct';

worldServer.implement('PtlPurchaseProduct', async (call: Peer['PtlPurchaseProduct']) => {
    const req = call.req;
    const res: ResPurchaseProduct = {
        success: false
    };

    try {
        // Get player ID from session
        const playerId = call.conn.userId || '';
        if (!playerId) {
            res.error = 'Not authenticated';
            return res;
        }

        // Purchase product
        const result = shopService.purchaseProduct(
            playerId,
            req.productId,
            req.currencyType
        );

        res.success = result.success;

        if (result.success) {
            res.transactionId = result.transactionId;
            res.newBalance = result.newBalance;
            res.inventoryItem = result.inventoryItem;
        } else {
            res.error = result.error;
        }

    } catch (error) {
        console.error('[ApiPurchaseProduct] Error:', error);
        res.error = error instanceof Error ? error.message : 'Unknown error';
    }

    return res;
});

export {};
