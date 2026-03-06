import { ts } from 'tsrpc';
import { TeamFormation } from '../../../types/Skill';

/**
 * MsgMatchFound - Server-to-client message for match found
 * Sent to players when 2v2 matchmaking finds a match
 */

export const MsgMatchFound = ts.type({
    roomId: ts.string,
    teams: ts.array(ts.any), // TeamFormation[]
    playerTeamId: ts.string,
    battleMode: ts.union(ts.literal('1v1'), ts.literal('2v2')),
    timestamp: ts.number
});
