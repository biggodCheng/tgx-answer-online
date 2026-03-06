import {worldServer, Peer} from '../../WorldServer';
import { shopService } from '../../services/ShopService';
import { ReqGetShopCatalog, ResGetShopCatalog } from '../../shared/protocols/quizPk/Shop/PtlGetShopCatalog';

worldServer.implement('PtlGetShopCatalog', async (call: Peer['PtlGetShopCatalog']) => {
    const req = call.req;
    const res: ResGetShopCatalog = {
        success: false
    };

    try {
        // Get shop catalog
        const catalog = shopService.getShopCatalog();

        res.success = true;
        res.catalog = catalog;

    } catch (error) {
        console.error('[ApiGetShopCatalog] Error:', error);
        res.error = error instanceof Error ? error.message : 'Unknown error';
    }

    return res;
});

export {};
