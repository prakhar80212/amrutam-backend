# Quick Start Guide - Scaled Backend

## 5-Minute Setup

### Prerequisites
- Node.js 18+
- PostgreSQL 12+
- Redis 6+

### Installation

```bash
# 1. Navigate to API folder
cd api

# 2. Install dependencies  
npm install

# 3. Copy environment configuration
cp .env.example .env

# 4. Configure .env with your database and Redis details
# Edit DB_HOST, DB_PORT, DB_USER, DB_PASS, REDIS_HOST, REDIS_PORT
```

### Database Setup

```bash
# 1. Create database
createdb amrutam_db

# 2. Run migration (creates indexes)
psql -U amrutam -d amrutam_db < src/migrations/001_create_indexes_for_scalability.sql

# 3. Verify indexes
psql -U amrutam -d amrutam_db
\d doctors
\d availability
\d appointments
```

### Start Services

```bash
# Terminal 1: Start Redis
redis-server

# Terminal 2: Start Application
npm run start:dev

# Terminal 3: Monitor logs
npm run start:dev | grep "SLOW\|WRITE_LAG"
```

## Testing the New Features

### 1. Test Doctor Search by Specialty

```bash
# Search for all cardiologists (cached response)
curl -X GET \
  "http://localhost:3000/doctors/search/specialization?specialization=Cardiologist&limit=10" \
  -H "Content-Type: application/json"
```

**Expected**: Returns list of cardiologists within 50-100ms

### 2. Test Available Doctors Search

```bash
# Find available cardiologists on Feb 20
curl -X GET \
  "http://localhost:3000/doctors/search/available?specialization=Cardiologist&date=2026-02-20&limit=10" \
  -H "Content-Type: application/json"
```

**Expected**: Returns cardiologists with available slots that day

### 3. Test Available Slots

```bash
# Get available time slots for a doctor
curl -X GET \
  "http://localhost:3000/doctors/550e8400-e29b-41d4-a716-446655440000/available-slots?date=2026-02-20" \
  -H "Content-Type: application/json"
```

**Expected**: Returns array of available time slots with start/end times

### 4. Test Paginated Appointments

```bash
# Get paginated patient appointments (requires auth token)
curl -X GET \
  "http://localhost:3000/appointments/my?limit=20&offset=0" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json"
```

**Expected**: Returns paginated list within 30-50ms (cached)

### 5. Test Doctor Daily Schedule

```bash
# Get doctor's schedule for a specific date (requires doctor auth)
curl -X GET \
  "http://localhost:3000/appointments/doctor/schedule/2026-02-20" \
  -H "Authorization: Bearer DOCTOR_JWT_TOKEN" \
  -H "Content-Type: application/json"
```

**Expected**: Returns all booked/in-progress appointments for that day

## Performance Verification

### Check Response Times

```bash
# Use curl with timing info
curl -w "Response time: %{time_total}s\n" \
  "http://localhost:3000/doctors/search/specialization?specialization=Cardiologist" \
  -H "Content-Type: application/json"
```

**Expected**: <0.2 seconds for first query, <0.05 seconds for cached queries

### Monitor Slow Queries

```bash
# Watch for latency warnings in logs
npm run start:dev | grep -E "SLOW|WRITE_LAG"

# Output will show:
# [SLOW] GET /doctors/search/specialization - 200 - 250ms
# [WRITE_LAG] /appointments/book took 520ms (target: <500ms)
```

### Check Redis Cache

```bash
# Connect to Redis CLI
redis-cli

# Check cache keys
KEYS "doctors:*"
KEYS "patient:appointments:*"
KEYS "schedule:*"

# Check TTL
TTL "doctors:specialty:Cardiologist:20:0"

# Monitor cache hits/misses
INFO stats | grep "hits\|misses"
```

## Database Indexes Verification

```sql
-- Connect to database
psql -U amrutam -d amrutam_db

-- Check if indexes were created
SELECT indexname FROM pg_indexes WHERE tablename = 'doctors';
SELECT indexname FROM pg_indexes WHERE tablename = 'appointments';
SELECT indexname FROM pg_indexes WHERE tablename = 'availability';

-- Check index usage
SELECT schemaname, tablename, indexname, idx_scan 
FROM pg_stat_user_indexes 
WHERE schemaname = 'public'
ORDER BY idx_scan DESC;
```

**Expected indexes should show high `idx_scan` values**, indicating they're being used.

## Common Commands

### Reset Cache
```bash
# Clear all cache
redis-cli FLUSHALL

# Clear specific pattern
redis-cli KEYS "doctors:*" | xargs redis-cli DEL

# Monitor cache operations
redis-cli MONITOR
```

### View Database Slow Queries
```sql
-- Query slow query log in PostgreSQL
SELECT query, mean_exec_time, calls 
FROM pg_stat_statements 
WHERE mean_exec_time > 100 
ORDER BY mean_exec_time DESC 
LIMIT 10;
```

### Run Load Test

```bash
# Install Apache Bench
sudo apt-get install apache2-utils

# Run 1000 requests, 100 concurrent
ab -n 1000 -c 100 \
  "http://localhost:3000/doctors/search/specialization?specialization=Cardiologist"

# Expected: Should maintain <200ms p50 latency
```

## Troubleshooting

### Issue: Slow Searches (>200ms)
- [ ] Check Redis is running: `redis-cli ping`
- [ ] Check database indexes: `SELECT * FROM pg_stat_user_indexes WHERE tablename='doctors';`
- [ ] Check connection pool: `SHOW max_connections;` in PostgreSQL
- [ ] Restart Redis cache: `redis-cli FLUSHALL`

### Issue: High Memory Usage
- [ ] Check Redis memory: `redis-cli INFO memory`
- [ ] Reduce cache TTL in CacheService (currently 600s/300s)
- [ ] Set Redis maxmemory: `CONFIG SET maxmemory 2gb`

### Issue: Too Many DB Connections
- [ ] Increase connection pool in app.module (currently 30)
- [ ] Kill idle connections: `SELECT pg_terminate_backend(pid) ...`
- [ ] Check connection usage: `SELECT count(*) FROM pg_stat_activity;`

### Issue: Rate Limit Errors (429)
- [ ] Increase throttler limit in app.module (currently 100/min)
- [ ] Implement client-side request queuing
- [ ] Check for bot traffic

## Performance Benchmarks

After [setup completion, you should see]:

```
Response Times:
├── Search by specialty: ~80ms (cached)
├── Search available: ~120ms (DB query)
├── Get appointments: ~40ms (cached)
├── Book appointment: ~350ms (transaction)
└── Cancel appointment: ~280ms (transaction)

Throughput:
├── Peak RPS: 300+ requests/second
├── Daily capacity: 100k+ consultations
├── Cache hit rate: ~70-80%
└── Database pool utilization: <30%
```

## Scale Testing Checklist

- [ ] Database indexes verified
- [ ] Redis cache operational
- [ ] Search endpoints tested
- [ ] Pagination working
- [ ] Performance <200ms for reads
- [ ] Performance <500ms for writes
- [ ] Rate limiting active
- [ ] Monitoring/logging in place
- [ ] Cache invalidation working
- [ ] Load test passed 1000+ concurrent requests

## Resources

- [Scaling Guide](./SCALING_GUIDE.md)
- [API Documentation](./API_DOCUMENTATION.md)
- [Implementation Summary](./IMPLEMENTATION_SUMMARY.md)
- [Database Migration](./api/src/migrations/001_create_indexes_for_scalability.sql)

## Next Steps

1. **Deploy**: Follow deployment steps in IMPLEMENTATION_SUMMARY.md
2. **Monitor**: Set up APM (DataDog/New Relic) for production
3. **Test**: Run load testing before going live
4. **Scale**: Evaluate Phase 2 (read replicas) if needed

---

**Happy Scaling! 🚀**
