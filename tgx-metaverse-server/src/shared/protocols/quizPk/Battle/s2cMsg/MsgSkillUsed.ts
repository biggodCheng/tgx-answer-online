import { ts } from 'tsrpc';
import { Skill, ActiveEffect } from '../../../types/Skill';

/**
 * MsgSkillUsed - Server-to-client message for skill usage
 * Broadcasted to all players in room when a skill is used
 */

export const MsgSkillUsed = ts.type({
    roomId: ts.string,
    playerId: ts.string,
    skillId: ts.string,
    targetPlayerId: ts.optional(ts.string),
    skill: ts.any, // Skill
    effects: ts.array(ts.any), // ActiveEffect[]
    newEnergy: ts.number,
    timestamp: ts.number
});
