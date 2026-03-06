import { ts } from 'tsrpc';
import { TeamFormation } from '../../types/Skill';

/**
 * PtlJoinMatchmaking - Protocol for joining 2v2 team matchmaking queue
 * Handles team formation and balanced matching
 */

export const ReqJoinMatchmaking = ts.type({
    mode: ts.union(ts.literal('1v1'), ts.literal('2v2')),
    playerId: ts.string
});

export const ResJoinMatchmaking = ts.type({
    success: ts.boolean,
    queuePosition: ts.optional(ts.number),
    estimatedWaitTime: ts.optional(ts.number),
    error: ts.optional(ts.string)
});

export const ApiJoinMatchmaking = {
    typeName: 'ApiJoinMatchmaking',
    req: ReqJoinMatchmaking,
    res: ResJoinMatchmaking
};
