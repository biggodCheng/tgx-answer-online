export const BackConfig = {

    adminToken: 'AAABBBCCC',

    worldServer: {
        /** 发送状态的时间间隔 */
        intervalSendState: 3000,
        /** 每个子世界的最大人数 */
        maxSubWorldUserNum: 10
    },

    masterServer: {
        /** 执行匹配的间隔 */
        intervalMatch: 3000
    },

    redis: {
        /** Redis host */
        host: process.env.REDIS_HOST || 'localhost',
        /** Redis port */
        port: parseInt(process.env.REDIS_PORT || '6379'),
        /** Redis password */
        password: process.env.REDIS_PASSWORD || undefined
    },

    match: {
        /** Stage 1 duration (ms) - tight range */
        stage1Duration: 10000,
        /** Stage 1 score range */
        stage1Range: 200,
        /** Stage 2 duration (ms) - expanded range */
        stage2Duration: 20000,
        /** Stage 2 score range */
        stage2Range: 500,
        /** Stage 3 duration (ms) - bot fallback */
        stage3Duration: 30000,
        /** Bot skill variance */
        botSkillVariance: 50,
        /** Match TTL (seconds) */
        matchTTL: 30
    }

}