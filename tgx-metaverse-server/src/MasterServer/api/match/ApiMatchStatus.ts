import { ApiCall } from 'tsrpc';
import { masterServer } from '../../MasterServer';
import { ReqMatchStatus, ResMatchStatus } from '../../../shared/protocols/masterServer/PtlMatchStatus';
import { MasterServerConn } from '../../MasterServer';

export async function ApiMatchStatus(call: ApiCall<ReqMatchStatus, ResMatchStatus>) {
    const conn = call.conn as MasterServerConn;

    if (!conn.userInfo?.uid) {
        return call.error('User not authenticated');
    }

    if (!masterServer.matchService) {
        return call.error('Match service not available');
    }

    const status = await masterServer.matchService.getMatchStatus(conn.userInfo.uid);

    if (!status) {
        return call.succ({
            stage: 1,
            range: 200,
            elapsed: 0,
            queueSize: 0
        });
    }

    // Get queue size for current stage
    const queueSize = await masterServer.matchService.getQueueSize(status.stage);

    call.succ({
        ...status,
        queueSize
    });
}
