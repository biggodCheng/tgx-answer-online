import { ApiCall } from 'tsrpc';
import { masterServer } from '../../MasterServer';
import { ReqMatchCancel, ResMatchCancel } from '../../../shared/protocols/masterServer/PtlMatchCancel';
import { MasterServerConn } from '../../MasterServer';

export async function ApiMatchCancel(call: ApiCall<ReqMatchCancel, ResMatchCancel>) {
    const conn = call.conn as MasterServerConn;

    if (!conn.userInfo?.uid) {
        return call.error('User not authenticated');
    }

    if (!masterServer.matchService) {
        return call.error('Match service not available');
    }

    const result = await masterServer.matchService.cancelMatch(conn.userInfo.uid);

    // Remove from matching connections
    masterServer.removeMatchingConnection(conn.userInfo.uid);

    call.succ(result);
}
