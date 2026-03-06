# TGX Quiz PK Game - Deployment Guide

## Table of Contents

1. [Prerequisites](#prerequisites)
2. [Environment Setup](#environment-setup)
3. [Database Setup](#database-setup)
4. [Application Deployment](#application-deployment)
5. [Monitoring Configuration](#monitoring-configuration)
6. [Rollback Procedures](#rollback-procedures)

## Prerequisites

### Required Software

- Docker 24.0+
- Docker Compose 2.20+
- Node.js 18.x
- MySQL 8.0+
- Redis 7.0+
- Nginx 1.24+

### Required Services

- AWS account (for ECS deployment)
- GitHub account (for CI/CD)
- Sentry account (for error tracking)
- Domain name with SSL certificate

## Environment Setup

### 1. Clone Repository

```bash
git clone https://github.com/biggodCheng/tgx-answer-online.git
cd tgx-answer-online
```

### 2. Configure Environment Variables

Create `.env` file:

```bash
# Application
NODE_ENV=production
PORT=3000
LOG_LEVEL=info

# Database
DB_HOST=mysql
DB_PORT=3306
DB_NAME=tgx_quiz_pk
DB_USER=quiz_user
DB_PASSWORD=your_secure_password

# Redis
REDIS_HOST=redis
REDIS_PORT=6379
REDIS_PASSWORD=your_redis_password

# JWT
JWT_SECRET=your_jwt_secret_key
JWT_EXPIRY=7d

# Sentry
SENTRY_DSN=https://your-sentry-dsn@sentry.io/project-id
SENTRY_ENVIRONMENT=production

# External Services
ALLOWED_ORIGINS=https://tgx-quiz.example.com,https://www.tgx-quiz.example.com
```

### 3. Generate SSL Certificates

```bash
# Using Let's Encrypt
sudo certbot certonly --standalone -d tgx-quiz.example.com
```

## Database Setup

### 1. Create Database and User

```sql
CREATE DATABASE tgx_quiz_pk CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE USER 'quiz_user'@'%' IDENTIFIED BY 'your_secure_password';
GRANT ALL PRIVILEGES ON tgx_quiz_pk.* TO 'quiz_user'@'%';
FLUSH PRIVILEGES;
```

### 2. Run Migrations

```bash
cd tgx-metaverse-server
npm run migrate
```

### 3. Seed Initial Data

```bash
npm run seed
```

## Application Deployment

### Docker Deployment

#### 1. Build Docker Image

```bash
docker build -f Dockerfile.prod -t tgx-quiz-pk:latest .
```

#### 2. Run with Docker Compose

```bash
docker-compose up -d
```

#### 3. Verify Deployment

```bash
docker-compose ps
curl http://localhost:3000/health
```

### AWS ECS Deployment

#### 1. Create ECR Repository

```bash
aws ecr create-repository --repository-name tgx-quiz-pk-game
```

#### 2. Push Image to ECR

```bash
aws ecr get-login-password --region us-east-1 | \
  docker login --username AWS --password-stdin \
  <account-id>.dkr.ecr.us-east-1.amazonaws.com

docker tag tgx-quiz-pk:latest \
  <account-id>.dkr.ecr.us-east-1.amazonaws.com/tgx-quiz-pk-game:latest

docker push \
  <account-id>.dkr.ecr.us-east-1.amazonaws.com/tgx-quiz-pk-game:latest
```

#### 3. Create ECS Task Definition

```json
{
  "family": "tgx-quiz-pk",
  "networkMode": "awsvpc",
  "requiresCompatibilities": ["FARGATE"],
  "cpu": "512",
  "memory": "1024",
  "containerDefinitions": [
    {
      "name": "tgx-quiz-pk",
      "image": "<account-id>.dkr.ecr.us-east-1.amazonaws.com/tgx-quiz-pk-game:latest",
      "portMappings": [
        {
          "containerPort": 3000,
          "protocol": "tcp"
        }
      ],
      "environment": [
        {
          "name": "NODE_ENV",
          "value": "production"
        }
      ],
      "secrets": [
        {
          "name": "DB_PASSWORD",
          "valueFrom": "arn:aws:secretsmanager:us-east-1:<account-id>:secret:tgx-quiz-db-password"
        }
      ],
      "logConfiguration": {
        "logDriver": "awslogs",
        "options": {
          "awslogs-group": "/ecs/tgx-quiz-pk",
          "awslogs-region": "us-east-1",
          "awslogs-stream-prefix": "ecs"
        }
      }
    }
  ]
}
```

#### 4. Create ECS Service

```bash
aws ecs create-service \
  --cluster tgx-quiz-production \
  --service-name tgx-quiz-service \
  --task-definition tgx-quiz-pk \
  --desired-count 2 \
  --launch-type FARGATE \
  --network-configuration "awsvpcConfiguration={subnets=[subnet-12345678],securityGroups=[sg-12345678],assignPublicIp=ENABLED}"
```

### Kubernetes Deployment

#### 1. Create Namespace

```bash
kubectl create namespace tgx-quiz-pk
```

#### 2. Deploy Application

```yaml
# deployment.yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: tgx-quiz-pk
  namespace: tgx-quiz-pk
spec:
  replicas: 3
  selector:
    matchLabels:
      app: tgx-quiz-pk
  template:
    metadata:
      labels:
        app: tgx-quiz-pk
    spec:
      containers:
      - name: tgx-quiz-pk
        image: tgx-quiz-pk:latest
        ports:
        - containerPort: 3000
        env:
        - name: NODE_ENV
          value: "production"
        - name: DB_HOST
          valueFrom:
            secretKeyRef:
              name: db-secrets
              key: host
        resources:
          requests:
            memory: "512Mi"
            cpu: "250m"
          limits:
            memory: "1Gi"
            cpu: "500m"
        livenessProbe:
          httpGet:
            path: /health
            port: 3000
          initialDelaySeconds: 30
          periodSeconds: 10
        readinessProbe:
          httpGet:
            path: /ready
            port: 3000
          initialDelaySeconds: 5
          periodSeconds: 5
```

```bash
kubectl apply -f deployment.yaml
```

## Monitoring Configuration

### 1. Prometheus Setup

```yaml
# prometheus.yml
scrape_configs:
  - job_name: 'tgx-quiz-pk'
    static_configs:
      - targets: ['localhost:3000']
    metrics_path: '/metrics'
    scrape_interval: 15s
```

### 2. Grafana Dashboards

Import the provided dashboards from `monitoring/grafana/`:
- Application Performance
- Database Performance
- Business Metrics
- Error Tracking

### 3. Sentry Integration

```javascript
// In your application
import * as Sentry from "@sentry/node";

Sentry.init({
  dsn: process.env.SENTRY_DSN,
  environment: process.env.NODE_ENV,
  tracesSampleRate: 0.1,
});
```

## Rollback Procedures

### Docker Rollback

```bash
# Stop current version
docker-compose down

# Pull previous version
docker pull tgx-quiz-pk:previous-version

# Start previous version
docker-compose up -d
```

### ECS Rollback

```bash
# List task definitions
aws ecs list-task-definitions --family-prefix tgx-quiz-pk

# Update service to previous version
aws ecs update-service \
  --cluster tgx-quiz-production \
  --service tgx-quiz-service \
  --task-definition tgx-quiz-pk:previous-version
```

### Kubernetes Rollback

```bash
# View rollout history
kubectl rollout history deployment/tgx-quiz-pk -n tgx-quiz-pk

# Rollback to previous version
kubectl rollout undo deployment/tgx-quiz-pk -n tgx-quiz-pk

# Rollback to specific revision
kubectl rollout undo deployment/tgx-quiz-pk -n tgx-quiz-pk --to-revision=3
```

## Health Checks

### Application Health

```bash
curl http://localhost:3000/health
```

Expected response:
```json
{
  "status": "healthy",
  "timestamp": "2024-01-01T00:00:00Z",
  "version": "1.0.0"
}
```

### Database Health

```bash
curl http://localhost:3000/health/db
```

### Readiness Check

```bash
curl http://localhost:3000/ready
```

## Performance Tuning

### Database Optimization

```sql
-- Add indexes for common queries
CREATE INDEX idx_battles_created_at ON battles(created_at);
CREATE INDEX idx_users_username ON users(username);
CREATE INDEX idx_leaderboard_score ON leaderboard(score DESC);
```

### Application Tuning

```javascript
// In ecosystem.config.js
module.exports = {
  apps: [{
    name: 'tgx-quiz-pk',
    instances: 'max',
    exec_mode: 'cluster',
    max_memory_restart: '1G',
    env: {
      NODE_ENV: 'production',
      PORT: 3000
    }
  }]
};
```

## Troubleshooting

### Common Issues

#### 1. Database Connection Failed

```bash
# Check database connectivity
docker exec -it tgx-quiz-pk ping mysql -c 3

# Check database logs
docker-compose logs mysql
```

#### 2. High Memory Usage

```bash
# Check memory usage
docker stats tgx-quiz-pk

# Adjust memory limits
docker update --memory="2g" --memory-swap="2g" tgx-quiz-pk
```

#### 3. Slow Response Times

```bash
# Check application logs
docker-compose logs -f tgx-quiz-pk

# Enable profiling
NODE_ENV=production DEBUG=profiler npm start
```

## Security Checklist

- [ ] Change all default passwords
- [ ] Enable SSL/TLS
- [ ] Configure firewall rules
- [ ] Set up rate limiting
- [ ] Enable security headers
- [ ] Configure CORS properly
- [ ] Enable request logging
- [ ] Set up intrusion detection
- [ ] Regular security updates
- [ ] Backup strategy in place

## Backup Strategy

### Database Backups

```bash
# Daily automated backup
0 2 * * * mysqldump -u root -p tgx_quiz_pk | gzip > /backups/quiz-$(date +\%Y\%m\%d).sql.gz

# Keep last 30 days
find /backups -name "quiz-*.sql.gz" -mtime +30 -delete
```

### Application Backups

```bash
# Backup application data
tar -czf /backups/app-$(date +%Y%m%d).tar.gz /app/data
```

## Scaling

### Horizontal Scaling

```bash
# Scale ECS service
aws ecs update-service \
  --cluster tgx-quiz-production \
  --service tgx-quiz-service \
  --desired-count 4
```

### Vertical Scaling

```bash
# Update task definition with more resources
aws ecs register-task-definition --cli-input-json file://task-definition-large.json
```
