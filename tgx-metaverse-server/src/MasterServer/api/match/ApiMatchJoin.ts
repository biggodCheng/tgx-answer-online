import { ApiCall } from 'tsrpc';
import { masterServer } from '../../MasterServer';
import { ReqMatchJoin, ResMatchJoin } from '../../../shared/protocols/masterServer/PtlMatchJoin';
import { MasterServerConn } from '../../MasterServer';

export async function ApiMatchJoin(call: ApiCall<ReqMatchJoin, ResMatchJoin>) {
    const conn = call.conn as MasterServerConn;

    if (!conn.userInfo?.uid) {
        return call.error('User not authenticated');
    }

    // Get user skill rating (default to 1000 for new users)
    const skillRating = conn.userInfo.skillRating || 1000;

    if (!masterServer.matchService) {
        return call.error('Match service not available');
    }

    const result = await masterServer.matchService.joinMatch({
        userId: conn.userInfo.uid,
        userName: conn.userInfo.name || 'Unknown',
        skillRating
    });

    // Store connection for sending match found message
    masterServer.addMatchingConnection(conn.userInfo.uid, call.conn);

    call.succ(result);
}
