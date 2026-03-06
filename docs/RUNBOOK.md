# TGX Quiz PK Game - Operations Runbook

## Table of Contents

1. [Emergency Contacts](#emergency-contacts)
2. [System Overview](#system-overview)
3. [Common Issues](#common-issues)
4. [Monitoring Alerts](#monitoring-alerts)
5. [Maintenance Procedures](#maintenance-procedures)
6. [Disaster Recovery](#disaster-recovery)

## Emergency Contacts

| Role | Name | Contact | On-Call Hours |
|------|------|---------|---------------|
| Tech Lead | John Doe | john@example.com | 24/7 |
| DevOps Lead | Jane Smith | jane@example.com | 24/7 |
| Backend Lead | Bob Johnson | bob@example.com | Business hours |
| Frontend Lead | Alice Brown | alice@example.com | Business hours |

## System Overview

### Architecture

```
┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│   Client    │────▶│   Nginx     │────▶│   Gateway   │
└─────────────┘     └─────────────┘     └─────────────┘
                           │                    │
                           ▼                    ▼
                    ┌─────────────┐     ┌─────────────┐
                    │   Static    │     │   Master    │
                    │   Assets    │     │   Server    │
                    └─────────────┘     └─────────────┘
                                               │
                    ┌─────────────┐            │
                    │   World     │◀───────────┘
                    │   Server    │
                    └─────────────┘
                           │
                    ┌──────┴──────┐
                    ▼             ▼
              ┌─────────┐   ┌─────────┐
              │  MySQL  │   │  Redis  │
              └─────────┘   └─────────┘
```

### Key Services

- **Master Server**: Handles authentication, matchmaking, and user data
- **World Server**: Manages real-time battles and gameplay
- **Database**: MySQL 8.0 for persistent data
- **Cache**: Redis for session and real-time data

### Critical Endpoints

| Endpoint | Purpose | Criticality |
|----------|---------|-------------|
| `/health` | Health check | High |
| `/api/login` | User authentication | Critical |
| `/api/match/start` | Matchmaking | Critical |
| `/ws` | WebSocket connection | Critical |

## Common Issues

### Issue: High CPU Usage

**Symptoms:**
- CPU usage > 80%
- Slow response times
- Timeout errors

**Diagnosis:**
```bash
# Check CPU usage
docker stats tgx-quiz-pk

# Check process CPU
docker exec tgx-quiz-pk top

# Check for memory leaks
docker exec tgx-quiz-pk node --heap-prof
```

**Resolution:**
1. Scale horizontally:
```bash
aws ecs update-service --cluster tgx-quiz-production --service tgx-quiz-service --desired-count 4
```

2. Optimize queries:
```bash
# Enable slow query log
SET GLOBAL slow_query_log = 'ON';
SET GLOBAL long_query_time = 2;
```

3. Clear cache:
```bash
docker exec tgx-quiz-pk redis-cli FLUSHALL
```

### Issue: Database Connection Pool Exhausted

**Symptoms:**
- "Too many connections" errors
- Failed database queries
- Increased response times

**Diagnosis:**
```bash
# Check active connections
docker exec mysql mysql -e "SHOW PROCESSLIST;"

# Check connection pool stats
curl http://localhost:3000/metrics | grep db_connections
```

**Resolution:**
1. Increase pool size:
```javascript
// In database config
connectionLimit: 200  // Increase from 100
```

2. Kill long-running queries:
```sql
KILL <process_id>;
```

3. Restart application:
```bash
docker-compose restart tgx-quiz-pk
```

### Issue: Memory Leak

**Symptoms:**
- Memory usage continuously increasing
- Out of memory errors
- Application crashes

**Diagnosis:**
```bash
# Check memory usage
docker stats tgx-quiz-pk --no-stream

# Generate heap snapshot
docker exec tgx-quiz-pk node --heap-prof --heap-prof-path=/logs/
```

**Resolution:**
1. Identify leak:
```bash
# Analyze heap snapshot
node --inspect heap-snapshot.v8.log
```

2. Restart application:
```bash
docker-compose restart tgx-quiz-pk
```

3. Implement memory limits:
```yaml
# In docker-compose.yml
services:
  tgx-quiz-pk:
    mem_limit: 1g
    memswap_limit: 1g
```

### Issue: WebSocket Disconnections

**Symptoms:**
- Players getting disconnected mid-game
- "Connection lost" errors
- High WebSocket error rate

**Diagnosis:**
```bash
# Check WebSocket connections
curl http://localhost:3000/metrics | grep websocket

# Check load balancer logs
aws logs tail /ecs/tgx-quiz-pk --follow
```

**Resolution:**
1. Check load balancer timeout:
```nginx
# In nginx.conf
proxy_read_timeout 3600s;
proxy_send_timeout 3600s;
```

2. Increase heartbeat interval:
```javascript
// In WebSocket config
heartbeatInterval: 30000  // 30 seconds
```

3. Enable sticky sessions:
```nginx
# In nginx.conf
ip_hash;
```

## Monitoring Alerts

### Alert Levels

| Severity | Response Time | Escalation |
|----------|---------------|------------|
| Critical | 15 minutes | Immediate |
| High | 1 hour | Tech Lead |
| Medium | 4 hours | DevOps |
| Low | 1 day | Team |

### Critical Alerts

#### 1. Service Down

**Alert:** `service_health_status != "healthy"`

**Steps:**
1. Check service status:
```bash
docker-compose ps
curl http://localhost:3000/health
```

2. Check logs:
```bash
docker-compose logs --tail=100 tgx-quiz-pk
```

3. Restart service:
```bash
docker-compose restart tgx-quiz-pk
```

4. If persists, check infrastructure:
```bash
aws ecs describe-services --cluster tgx-quiz-production --services tgx-quiz-service
```

#### 2. Error Rate > 1%

**Alert:** `error_rate > 0.01`

**Steps:**
1. Check error logs:
```bash
docker-compose logs tgx-quiz-pk | grep ERROR
```

2. Check Sentry:
```bash
curl https://sentry.io/api/0/projects/tgx-quiz-pk/events/
```

3. Identify error pattern:
```bash
docker-compose logs tgx-quiz-pk | grep ERROR | awk '{print $NF}' | sort | uniq -c | sort -rn
```

4. Deploy fix if available:
```bash
# Rollback if necessary
kubectl rollout undo deployment/tgx-quiz-pk
```

#### 3. Database Connection Failures

**Alert:** `db_connection_failures > 10`

**Steps:**
1. Check database status:
```bash
docker-compose ps mysql
docker exec mysql mysql -e "SELECT 1;"
```

2. Check network connectivity:
```bash
docker exec tgx-quiz-pk ping mysql -c 3
```

3. Restart database:
```bash
docker-compose restart mysql
```

4. Verify connections:
```bash
docker exec mysql mysql -e "SHOW PROCESSLIST;"
```

### High Priority Alerts

#### 1. Response Time > 500ms

**Alert:** `p95_response_time > 0.5`

**Steps:**
1. Check server load:
```bash
docker stats tgx-quiz-pk
```

2. Check database performance:
```bash
docker exec mysql mysql -e "SHOW PROCESSLIST;" | grep -v "Sleep"
```

3. Check Redis performance:
```bash
docker exec redis redis-cli INFO stats
```

4. Enable caching if needed:
```bash
curl http://localhost:3000/admin/cache/enable
```

#### 2. Memory Usage > 80%

**Alert:** `memory_usage > 0.8`

**Steps:**
1. Check memory usage:
```bash
docker stats tgx-quiz-pk --no-stream
```

2. Clear cache:
```bash
docker exec tgx-quiz-pk redis-cli FLUSHALL
```

3. Restart service:
```bash
docker-compose restart tgx-quiz-pk
```

4. Scale if needed:
```bash
aws ecs update-service --cluster tgx-quiz-production --service tgx-quiz-service --desired-count 3
```

## Maintenance Procedures

### Scheduled Maintenance

#### Daily

- Check error logs
- Verify backup completion
- Review system metrics

#### Weekly

- Review performance metrics
- Clean up old logs
- Update dependencies

#### Monthly

- Security updates
- Performance tuning
- Capacity planning

### Database Maintenance

#### Backup Verification

```bash
# List recent backups
aws s3 ls s3://tgx-quiz-backups/

# Verify backup integrity
gunzip -c quiz-20240101.sql.gz | mysql -u root -p tgx_quiz_pk
```

#### Index Optimization

```sql
-- Analyze tables
ANALYZE TABLE users, battles, questions;

-- Optimize tables
OPTIMIZE TABLE users, battles, questions;

-- Check fragmentation
SELECT
    table_name,
    data_free / 1024 / 1024 AS fragmentation_mb
FROM information_schema.tables
WHERE table_schema = 'tgx_quiz_pk';
```

#### Query Performance Review

```sql
-- Identify slow queries
SELECT
    query_time,
    lock_time,
    rows_sent,
    rows_examined,
    sql_text
FROM mysql.slow_log
ORDER BY query_time DESC
LIMIT 10;
```

### Application Maintenance

#### Log Rotation

```bash
# Configure logrotate
cat > /etc/logrotate.d/tgx-quiz-pk <<EOF
/app/logs/*.log {
    daily
    rotate 14
    compress
    delaycompress
    notifempty
    create 0640 nodejs nodejs
    sharedscripts
    postrotate
        docker-compose restart tgx-quiz-pk
    endscript
}
EOF
```

#### Cache Management

```bash
# Clear Redis cache
docker exec redis redis-cli FLUSHALL

# Warm up cache
curl http://localhost:3000/admin/cache/warmup

# Monitor cache hit rate
docker exec redis redis-cli INFO stats | grep keyspace_hits
```

## Disaster Recovery

### Backup Strategy

#### Database Backups

```bash
# Automated daily backup at 2 AM
0 2 * * * /scripts/backup-db.sh

# Backup script
#!/bin/bash
DATE=$(date +%Y%m%d)
BACKUP_DIR="/backups"
mysqldump -u root -p$DB_PASSWORD tgx_quiz_pk | \
    gzip > $BACKUP_DIR/quiz-$DATE.sql.gz

# Upload to S3
aws s3 cp $BACKUP_DIR/quiz-$DATE.sql.gz \
    s3://tgx-quiz-backups/

# Keep local for 7 days
find $BACKUP_DIR -name "quiz-*.sql.gz" -mtime +7 -delete
```

#### Application Backups

```bash
# Backup application data
tar -czf /backups/app-$(date +%Y%m%d).tar.gz /app/data

# Backup configuration
tar -czf /backups/config-$(date +%Y%m%d).tar.gz /app/config
```

### Recovery Procedures

#### Database Recovery

```bash
# Stop application
docker-compose stop tgx-quiz-pk

# Restore from backup
gunzip -c /backups/quiz-20240101.sql.gz | \
    docker exec -i mysql mysql -u root -p tgx_quiz_pk

# Restart application
docker-compose start tgx-quiz-pk

# Verify recovery
curl http://localhost:3000/health/db
```

#### Application Recovery

```bash
# Restore application data
tar -xzf /backups/app-20240101.tar.gz -C /

# Restore configuration
tar -xzf /backups/config-20240101.tar.gz -C /

# Restart application
docker-compose restart tgx-quiz-pk
```

### Incident Response

#### Severity 1: Complete System Outage

1. **Immediate Actions (0-15 min):**
   - Acknowledge alert
   - Notify team
   - Assess scope

2. **Investigation (15-30 min):**
   - Check service health
   - Review logs
   - Identify root cause

3. **Resolution (30-60 min):**
   - Implement fix
   - Restore service
   - Verify functionality

4. **Post-Incident (60+ min):**
   - Document incident
   - Create follow-up actions
   - Review with team

#### Severity 2: Partial Degradation

1. **Assessment:** Identify affected components
2. **Mitigation:** Implement workarounds
3. **Fix:** Deploy permanent solution
4. **Monitor:** Verify resolution

## Performance Optimization

### Database Optimization

```sql
-- Add missing indexes
CREATE INDEX idx_battles_user_id ON battles(user_id);
CREATE INDEX idx_battles_created_at ON battles(created_at);

-- Update statistics
ANALYZE TABLE users, battles, questions;
```

### Application Optimization

```javascript
// Enable compression
app.use(compression());

// Enable clustering
const cluster = require('cluster');
const numCPUs = require('os').cpus().length;

if (cluster.isMaster) {
    for (let i = 0; i < numCPUs; i++) {
        cluster.fork();
    }
} else {
    // Start application
}
```

### Caching Strategy

```javascript
// Cache frequently accessed data
const cacheKey = `user:${userId}`;
const cachedUser = await redis.get(cacheKey);

if (!cachedUser) {
    const user = await db.getUser(userId);
    await redis.setex(cacheKey, 3600, JSON.stringify(user));
    return user;
}

return JSON.parse(cachedUser);
```

## Security Procedures

### Incident Response

1. **Identify:** Determine scope of breach
2. **Contain:** Isolate affected systems
3. **Eradicate:** Remove threat
4. **Recover:** Restore systems
5. **Lessons:** Document and improve

### Security Checklist

- [ ] Review access logs
- [ ] Update dependencies
- [ ] Scan for vulnerabilities
- [ ] Review user permissions
- [ ] Test backup restoration
- [ ] Update incident response plan

## Communication

### Stakeholder Updates

- **Incidents:** Every 30 minutes
- **Maintenance:** 24 hours notice
- **Releases:** Release notes provided

### Escalation Path

1. On-call engineer
2. Tech lead
3. Engineering manager
4. CTO

## Documentation Updates

Maintain this runbook by:
- Adding new issues as they occur
- Updating procedures as system changes
- Reviewing monthly for accuracy
- Archiving old procedures

## Appendix

### Useful Commands

```bash
# Service status
docker-compose ps

# View logs
docker-compose logs -f tgx-quiz-pk

# Restart service
docker-compose restart tgx-quiz-pk

# Database access
docker exec -it mysql mysql -u root -p

# Redis access
docker exec -it redis redis-cli

# Metrics check
curl http://localhost:3000/metrics
```

### Monitoring Links

- Grafana: https://grafana.tgx-quiz.example.com
- Prometheus: https://prometheus.tgx-quiz.example.com
- Sentry: https://sentry.io/tgx-quiz-pk
- CloudWatch: https://console.aws.amazon.com/cloudwatch
