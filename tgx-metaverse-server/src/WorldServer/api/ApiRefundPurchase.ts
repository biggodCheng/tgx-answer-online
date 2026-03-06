import {worldServer, Peer} from '../../WorldServer';
import { economyService } from '../../services/EconomyService';
import { ReqRefundPurchase, ResRefundPurchase } from '../../shared/protocols/quizPk/Shop/PtlRefundPurchase';

worldServer.implement('PtlRefundPurchase', async (call: Peer['PtlRefundPurchase']) => {
    const req = call.req;
    const res: ResRefundPurchase = {
        success: false
    };

    try {
        // Refund purchase
        const result = economyService.refundPurchase(req.transactionId);

        res.success = result.success;

        if (result.success) {
            res.refundedAmount = result.refundedAmount;
            res.newBalance = result.newBalance;
        } else {
            res.error = result.error;
        }

    } catch (error) {
        console.error('[ApiRefundPurchase] Error:', error);
        res.error = error instanceof Error ? error.message : 'Unknown error';
    }

    return res;
});

export {};
