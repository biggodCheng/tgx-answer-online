import { ts } from 'tsrpc';

/**
 * MsgEnergyUpdate - Server-to-client message for energy updates
 * Broadcasted when player gains or spends energy
 */

export const MsgEnergyUpdate = ts.type({
    roomId: ts.string,
    playerId: ts.string,
    energy: ts.number,
    maxEnergy: ts.number,
    reason: ts.union(
        ts.literal('correct_answer'),
        ts.literal('combo_streak'),
        ts.literal('taking_hit'),
        ts.literal('skill_used'),
        ts.literal('battle_start')
    ),
    timestamp: ts.number
});
