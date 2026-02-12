-- Migration: Create Indexes for Scaling (100k Consultations/Day)
-- Date: 2026-02-12
-- Description: Add indexes to optimize query performance for search, filtering, and joining

-- ============================================================
-- DOCTORS TABLE INDEXES
-- ============================================================

-- Index for specialty searches
CREATE INDEX IF NOT EXISTS idx_doctors_specialization 
ON doctors(specialization);

-- Index for filtering active doctors
CREATE INDEX IF NOT EXISTS idx_doctors_is_active 
ON doctors("isActive");

-- Composite index for common queries (specialty + active status)
CREATE INDEX IF NOT EXISTS idx_doctors_specialty_active 
ON doctors(specialization, "isActive");

-- ============================================================
-- AVAILABILITY TABLE INDEXES
-- ============================================================

-- Index for quick slot lookup by doctor and date
CREATE INDEX IF NOT EXISTS idx_availability_doctor_date 
ON availability("doctorId", date);

-- Index for finding available dates
CREATE INDEX IF NOT EXISTS idx_availability_date_booked 
ON availability(date, "isBooked");

-- Index for screening available slots
CREATE INDEX IF NOT EXISTS idx_availability_available_booked 
ON availability("isAvailable", "isBooked");

-- Add doctorId foreign key index if not exists
CREATE INDEX IF NOT EXISTS idx_availability_doctor_id 
ON availability("doctorId");

-- ============================================================
-- APPOINTMENTS TABLE INDEXES
-- ============================================================

-- Index for patient appointment queries
CREATE INDEX IF NOT EXISTS idx_appointments_patient_status 
ON appointments("patientId", status);

-- Index for doctor's schedule (most important for doctors)
CREATE INDEX IF NOT EXISTS idx_appointments_doctor_date_status 
ON appointments("doctorId", date, status);

-- Index for daily schedule aggregations
CREATE INDEX IF NOT EXISTS idx_appointments_date_status 
ON appointments(date, status);

-- Index for filtering by status (BOOKED, IN_PROGRESS, COMPLETED, CANCELLED)
CREATE INDEX IF NOT EXISTS idx_appointments_status 
ON appointments(status);

-- Index for date-based queries
CREATE INDEX IF NOT EXISTS idx_appointments_date 
ON appointments(date);

-- Add foreign key indexes
CREATE INDEX IF NOT EXISTS idx_appointments_doctor_id 
ON appointments("doctorId");

CREATE INDEX IF NOT EXISTS idx_appointments_patient_id 
ON appointments("patientId");

-- ============================================================
-- USERS TABLE INDEXES (if not already indexed)
-- ============================================================

-- Index for email lookups during login
CREATE INDEX IF NOT EXISTS idx_users_email 
ON users(email);

-- Index for role-based filtering
CREATE INDEX IF NOT EXISTS idx_users_role 
ON users(role);

-- ============================================================
-- QUERY PERFORMANCE VERIFICATION
-- ============================================================

-- Run these EXPLAIN queries to verify index usage:

-- Test 1: Search doctors by specialization
-- EXPLAIN (ANALYZE, BUFFERS) 
-- SELECT id, name, specialization FROM doctors 
-- WHERE specialization ILIKE 'Cardiologist' AND "isActive" = true 
-- LIMIT 20;

-- Test 2: Find available slots for a doctor on a date
-- EXPLAIN (ANALYZE, BUFFERS)
-- SELECT id, "startTime", "endTime" FROM availability
-- WHERE "doctorId" = 'doctor-uuid' AND date = '2026-02-20' 
-- AND "isBooked" = false LIMIT 20;

-- Test 3: Get patient's appointments
-- EXPLAIN (ANALYZE, BUFFERS)
-- SELECT a.id, a.date, a."startTime", d.name FROM appointments a
-- JOIN doctors d ON a."doctorId" = d.id
-- WHERE a."patientId" = 'patient-uuid'
-- ORDER BY a.date DESC LIMIT 20;

-- Test 4: Get doctor's daily schedule
-- EXPLAIN (ANALYZE, BUFFERS)
-- SELECT a.id, a."startTime", a."endTime", a.status
-- FROM appointments a
-- WHERE a."doctorId" = 'doctor-uuid' AND a.date = '2026-02-20'
-- AND a.status IN ('BOOKED', 'IN_PROGRESS')
-- ORDER BY a."startTime" ASC;

-- ============================================================
-- PERFORMANCE TUNING PARAMETERS
-- ============================================================

-- Set these in postgresql.conf for optimal performance:

-- Increase work_mem for complex queries (per connection!)
-- work_mem = '64MB'

-- Increase shared_buffers (25% of system RAM)
-- shared_buffers = '4GB'

-- Enable parallel query execution
-- max_parallel_workers_per_gather = 4

-- Adjust effective_cache_size (50-75% of system RAM)
-- effective_cache_size = '12GB'

-- Enable JIT compilation for faster queries
-- jit = on

-- Logging slow queries
-- log_min_duration_statement = 500  -- Log queries >500ms
-- log_line_prefix = '%t [%p]: [%l-1] user=%u,db=%d,app=%a,client=%h '

-- ============================================================
-- MONITORING AND STATISTICS
-- ============================================================

-- Update statistics after creating indexes
ANALYZE doctors;
ANALYZE availability;
ANALYZE appointments;
ANALYZE users;

-- Check index sizes
-- SELECT schemaname, tablename, indexname, 
--        pg_size_pretty(pg_relation_size(indexrelid)) as size
-- FROM pg_stat_user_indexes
-- WHERE schemaname = 'public'
-- ORDER BY pg_relation_size(indexrelid) DESC;

-- ============================================================
-- ROLLBACK (if needed)
-- ============================================================

-- DROP INDEX IF EXISTS idx_doctors_specialization;
-- DROP INDEX IF EXISTS idx_doctors_is_active;
-- DROP INDEX IF EXISTS idx_doctors_specialty_active;
-- DROP INDEX IF EXISTS idx_availability_doctor_date;
-- DROP INDEX IF EXISTS idx_availability_date_booked;
-- DROP INDEX IF EXISTS idx_availability_available_booked;
-- DROP INDEX IF EXISTS idx_appointments_patient_status;
-- DROP INDEX IF EXISTS idx_appointments_doctor_date_status;
-- DROP INDEX IF EXISTS idx_appointments_date_status;
-- DROP INDEX IF EXISTS idx_appointments_status;
-- DROP INDEX IF EXISTS idx_users_email;
-- DROP INDEX IF EXISTS idx_users_role;
