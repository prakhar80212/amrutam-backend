# System Diagrams & Visual Architecture

---

## 1. High-Level System Architecture

```
                           EXTERNAL CLIENTS
                        ┌─────────────────┐
                        │  Web/Mobile App │
                        └────────┬────────┘
                                 │
                                 │ HTTPS/REST
                                 ↓
                    ┌────────────────────────┐
                    │   API Gateway / LB     │
                    │  (Rate Limiting: 100   │
                    │   req/min per client)  │
                    └────────┬───────────────┘
                             │
           ┌─────────────────┼─────────────────┐
           │                 │                 │
           ↓                 ↓                 ↓
    ┌────────────┐   ┌────────────┐   ┌────────────┐
    │ API Node 1 │   │ API Node 2 │   │ API Node N │
    │  (NestJS)  │   │  (NestJS)  │   │  (NestJS)  │
    └─────┬──────┘   └─────┬──────┘   └─────┬──────┘
          │                │                │
          └────────────────┼────────────────┘
                           │
        ┌──────────────────┼──────────────────┐
        │                  │                  │
        ↓                  ↓                  ↓
    ┌─────────────────┌─────────────────┬──────────────┐
    │   PostgreSQL    │  Redis Cache    │ Monitoring   │
    │   (Primary)     │                 │ (Prometheus) │
    │                 │                 │              │
    │ • Connection    │ • TTL: 5-10min  │ • Metrics    │
    │   Pool (30)     │ • Pattern Clear │ • Alerts     │
    │ • Replication   │ • Lazy Connect  │ • Logging    │
    │ • 10+ Indexes   │ • Graceful Fall │              │
    │ • SERIALIZABLE  │   back          │              │
    │   TX            │                 │              │
    └─────────────────┴─────────────────┴──────────────┘
```

---

## 2. API Service Architecture

```
┌───────────────────────────────────────────────────────────┐
│                    NestJS Application                     │
├───────────────────────────────────────────────────────────┤
│                                                           │
│  ┌─────────────────────────────────────────────────────┐ │
│  │              Authentication Chain                   │ │
│  │  JWT Strategy → JwtAuthGuard → RolesGuard          │ │
│  └─────────────────────────────────────────────────────┘ │
│                           ↓                               │
│  ┌─────────────────────────────────────────────────────┐ │
│  │              Controllers (HTTP Handlers)             │ │
│  │  ┌─────────┬──────────┬────────────┬────────────┐  │ │
│  │  │Auth Ctrl│Doctor Ctrl│Appt Ctrl   │User Ctrl  │  │ │
│  │  └────┬────┴────┬─────┴─────┬──────┴────┬───────┘  │ │
│  └───────┼─────────┼───────────┼──────────┼──────────┘ │
│          │         │           │          │            │
│  ┌───────┴─────────┴───────────┴──────────┴──────────┐ │
│  │              Services (Business Logic)           │ │
│  │  ┌──────────────┬──────────────┬──────────────┐  │ │
│  │  │AuthService   │DoctorsService│AppointmentSvc│  │ │
│  │  ├──────────────┼──────────────┼──────────────┤  │ │
│  │  │CacheService  │AvailabilitySvc│UsersService │  │ │
│  │  └──────────────┴──────────────┴──────────────┘  │ │
│  └───────────────────┬──────────────────────────────┘ │
│                      │                                  │
│  ┌───────────────────┴──────────────────────────────┐ │
│  │           Data Access & Persistence              │ │
│  │  ┌──────────────┐       ┌──────────────┐         │ │
│  │  │ TypeORM      │       │ Raw SQL      │         │ │
│  │  │ Entities &   │       │ Queries      │         │ │
│  │  │ Repositories │       │ (Optimized)  │         │ │
│  │  └──────────────┴───────┴──────────────┘         │ │
│  └───────────────────┬──────────────────────────────┘ │
│                      │                                  │
└──────────────────────┼──────────────────────────────────┘
                       │
         ┌─────────────┴─────────────┐
         │                           │
    PostgreSQL               Redis (Cache)
    Database                 Layer
```

---

## 3. Core Booking Flow - Sequence Diagram

```
Patient        API         Auth        Appointments    Database     Cache
  │             │           │            Service        │            │
  │             │           │               │            │            │
  ├─Book Appt──→│           │               │            │            │
  │             │           │               │            │            │
  │             ├─Validate JWT─────→│      │            │            │
  │             │           │←──Valid──    │            │            │
  │             │           │               │            │            │
  │             ├────────────────────BookAppointment─────→│           │
  │             │           │               │            │            │
  │             │           │               ├─CheckCache──────────────→│
  │             │           │               │            │   (MISS)   │
  │             │           │               │            │           │
  │             │           │               ├─BEGIN SERIALIZABLE TX──→│
  │             │           │               │            │            │
  │             │           │               ├─FOR UPDATE LOCK────────→│
  │             │           │               │            │   (Lock)   │
  │             │           │               │            │            │
  │             │           │               ├─Check Slot────────────→ │
  │             │           │               │   Available│            │
  │             │           │               │            │            │
  │             │           │               ├─INSERT Appointment────→ │
  │             │           │               │            │            │
  │             │           │               ├─UPDATE Slot Booked────→ │
  │             │           │               │            │            │
  │             │           │               ├─COMMIT TRANSACTION────→ │
  │             │           │               │            │            │
  │             │           │               ├─Invalidate Cache──────→ │
  │             │           │               │            │  (DELETE)  │
  │             │           │               │            │            │
  │             │←──Return Response─────────┤            │            │
  │             │           │               │            │            │
  │←─Success────│           │               │            │            │
  │             │           │               │            │            │
```

---

## 4. Booking Flow - Activity Diagram

```
                            START
                             │
                             ↓
              ┌──────────────────────────┐
              │ Receive Booking Request  │
              └────────────┬─────────────┘
                           │
                           ↓
           ┌───────────────────────────────┐
           │ Validate Request & Auth Info  │
           └────────────┬──────────────────┘
                        │
                        ↓
         ┌──────────────────────────────────┐
         │ Validate Date & Time (Future?)   │
         └────────┬─────────────────────────┘
                  │
        ┌─────────┴─────────┐
        │ Invalid           │ Valid
        ↓                   ↓
   ┌─────────┐    ┌──────────────────────────┐
   │Error    │    │Calculate Duration        │
   │Response │    │(15/30/45/60 min valid?)  │
   └─────────┘    └────────┬─────────────────┘
                           │
                 ┌─────────┴─────────┐
                 │ Invalid           │ Valid
                 ↓                   ↓
            ┌─────────┐    ┌──────────────────────────────┐
            │Error    │    │BEGIN SERIALIZABLE TRANSACTION│
            │Response │    └────────┬─────────────────────┘
            └─────────┘             │
                                    ↓
                        ┌──────────────────────────────┐
                        │SELECT slot FOR UPDATE LOCK   │
                        └────────┬─────────────────────┘
                                 │
                       ┌─────────┴──────────┐
                       │ Not Found         │ Found
                       ↓                   ↓
                   ┌─────────┐    ┌──────────────────────┐
                   │ROLLBACK │    │Check slot.isBooked   │
                   │Error    │    └────────┬─────────────┘
                   └─────────┘             │
                                 ┌────────┴────────┐
                                 │ YES (Booked)    │ NO (Free)
                                 ↓                 ↓
                             ┌─────────┐  ┌──────────────────────────┐
                             │ROLLBACK │  │INSERT Appointment Record │
                             │Error    │  └────────┬─────────────────┘
                             └─────────┘           │
                                                   ↓
                                    ┌──────────────────────────────┐
                                    │UPDATE Availability: Booked   │
                                    └────────┬─────────────────────┘
                                             │
                                             ↓
                                    ┌──────────────────────────────┐
                                    │COMMIT TRANSACTION            │
                                    └────────┬─────────────────────┘
                                             │
                                             ↓
                                    ┌──────────────────────────────┐
                                    │Invalidate Related Caches     │
                                    │- Patient appts cache         │
                                    │- Doctor appts cache          │
                                    │- Available slots cache       │
                                    └────────┬─────────────────────┘
                                             │
                                             ↓
                                    ┌──────────────────────────────┐
                                    │Return Success Response       │
                                    │with Appointment Details      │
                                    └────────┬─────────────────────┘
                                             │
                                             ↓
                                            END
```

---

## 5. Entity Relationship Diagram (ER)

```
┌─────────────────────────────────────────────────────────────────┐
│                          USERS                                  │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  PK   id : UUID                                                 │
│       email : VARCHAR(255) UNIQUE                               │
│       password : VARCHAR(255) [bcrypt]                          │
│       name : VARCHAR(255)                                       │
│       role : ENUM(PATIENT, DOCTOR, ADMIN)                       │
│       createdAt : TIMESTAMP                                     │
│       updatedAt : TIMESTAMP                                     │
│                                                                 │
│  Indexes: (email), (role)                                       │
│  Constraints: email UNIQUE, role NOT NULL                       │
│                                                                 │
└────────┬────────────────────────────────────────────────────────┘
         │ 1:1
         │ (User has Doctor profile)
         │
         ↓
┌─────────────────────────────────────────────────────────────────┐
│                        DOCTORS                                  │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  PK   id : UUID                                                 │
│  FK   userId : UUID → USERS.id                                  │
│       specialization : VARCHAR(100)                             │
│       experience : INTEGER                                      │
│       qualifications : TEXT                                     │
│       isActive : BOOLEAN DEFAULT true                           │
│       createdAt : TIMESTAMP                                     │
│       updatedAt : TIMESTAMP                                     │
│                                                                 │
│  Indexes: (specialization, isActive),                           │
│           (isActive)                                            │
│  Constraints: userId UNIQUE, userId NOT NULL                    │
│                                                                 │
└────────┬───────────────────────────────────────┬────────────────┘
         │ 1:Many                               │ 1:Many
         │ (Doctor has slots)                   │ (Doctor has appointments)
         │                                      │
         ↓                                      ↓
    AVAILABILITY              APPOINTMENTS
    (Slots)                    (Bookings)
    ┌──────────────┐          ┌──────────────────────────┐
    │ id: UUID     │          │ id: UUID                 │
    │ PK,FK        │ 1:M      │ PK                       │
    │doctorId ────────────────→ doctorId: UUID (FK)      │
    │date: Date    │          │ patientId: UUID (FK)     │
    │startTime     │          │ date: Date               │
    │endTime       │          │ startTime: Time          │
    │isBooked      │          │ endTime: Time            │
    │isAvailable   │          │ duration: Integer        │
    │createdAt     │          │ status: ENUM(BOOKED,     │
    │updatedAt     │          │         IN_PROGRESS,     │
    │              │          │         COMPLETED,       │
    │Indexes:      │          │         CANCELLED)       │
    │(doctorId,    │          │ notes: TEXT              │
    │ date)        │          │ prescription: TEXT       │
    │(date,        │          │ createdAt: TIMESTAMP     │
    │ isBooked)    │          │ updatedAt: TIMESTAMP     │
    │              │          │                          │
    │Constraints:  │          │ Indexes:                 │
    │doctorId FK   │          │ (patientId, status)      │
    │ON DELETE     │          │ (doctorId, date, status) │
    │CASCADE       │          │ (date)                   │
    └──────────────┘          │ (status)                 │
                              │                          │
                              │ Constraints:             │
                              │ doctorId FK CASCADE      │
                              │ patientId FK CASCADE     │
                              └──────────────────────────┘
                                     ↑ 1:Many
                                     │
                              FK → USERS.id
                              (Patient)
```

---

## 6. Database Schema & Relationships

### Detailed Schema

**USERS Table:**
```sql
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,      -- bcrypt hash
    name VARCHAR(255) NOT NULL,
    role ENUM ('PATIENT', 'DOCTOR', 'ADMIN') NOT NULL DEFAULT 'PATIENT',
    createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    INDEX idx_email (email),
    INDEX idx_role (role)
);
```

**DOCTORS Table:**
```sql
CREATE TABLE doctors (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    userId UUID UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    specialization VARCHAR(100) NOT NULL,
    experience INTEGER,
    qualifications TEXT,
    isActive BOOLEAN DEFAULT true,
    createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    INDEX idx_specialization_active (specialization, isActive),
    INDEX idx_active (isActive)
);
```

**AVAILABILITY Table:**
```sql
CREATE TABLE availability (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    doctorId UUID NOT NULL REFERENCES doctors(id) ON DELETE CASCADE,
    date DATE NOT NULL,
    startTime TIME NOT NULL,
    endTime TIME NOT NULL,
    isAvailable BOOLEAN DEFAULT true,
    isBooked BOOLEAN DEFAULT false,
    createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    INDEX idx_doctor_date (doctorId, date),
    INDEX idx_date_booked (date, isBooked),
    INDEX idx_available_booked (isAvailable, isBooked)
);
```

**APPOINTMENTS Table:**
```sql
CREATE TABLE appointments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    doctorId UUID NOT NULL REFERENCES doctors(id) ON DELETE CASCADE,
    patientId UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    date DATE NOT NULL,
    startTime TIME NOT NULL,
    endTime TIME NOT NULL,
    duration INTEGER NOT NULL,
    status ENUM ('BOOKED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED') 
           DEFAULT 'BOOKED',
    notes TEXT,
    prescription TEXT,
    createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    INDEX idx_patient_status (patientId, status),
    INDEX idx_doctor_date_status (doctorId, date, status),
    INDEX idx_date (date),
    INDEX idx_status (status)
);
```

---

## 7. Data Flow Diagram - Read Operation (Cached)

```
User Request
    │
    ├─→ Is cached? ─NO──→ Query Database ─→ Store in Redis ─┐
    │                                                        │
    ├─→ Is cached? ─YES─→ Return from Cache ───────────────┬┤
    │                                                        │
    └────────────────────────────────────────────────────────┘
                           │
                           ↓
                    Return to User (50-150ms)
```

---

## 8. Data Flow Diagram - Write Operation (Booking)

```
User Booking Request
    │
    ├─→ Validate Input
    │
    ├─→ START Transaction (SERIALIZABLE)
    │   │
    │   ├─→ Lock Availability Row (FOR UPDATE)
    │   │
    │   ├─→ Check Available & Not Booked
    │   │
    │   ├─→ INSERT Appointment Record
    │   │
    │   ├─→ UPDATE Availability (Mark Booked)
    │   │
    │   └─→ COMMIT (All-or-Nothing)
    │
    ├─→ Invalidate Caches (Parallel)
    │   ├─→ DEL patient:appointments:X
    │   ├─→ DEL doctor:appointments:Y
    │   └─→ INVALIDATE slots:Y:date:*
    │
    └─→ Return Success (300-400ms)
```

---

## 9. Concurrency Control - Race Condition Prevention

### Scenario: Two Patients Booking Same Slot

```
Timeline →

Patient A                    Appointment Service                Appointment Service             Patient B
   │                                │                                  │                          │
   ├─Book 09:00 slot────────────→   │                                 │                          │
   │                                ├─ BEGIN SERIALIZABLE ────┐        │                          │
   │                                │                         │        │                          │
   │                                ├─ FOR UPDATE LOCK SLOT ─→┐       │                          │
   │                                │                        │ │       │                          │
   │                                │                        ✓ │       │                     ├─Book 09:00 slot────────────→
   │                                │                        │ │       │                     │
   │                                │ slot.isBooked = false  │ │       │    ├─BEGIN SERIALIZABLE─┐
   │                                │ → INSERT appointment   │ │       │    │                 │
   │                                │ → UPDATE slot booked   │ │       │    │ FOR UPDATE LOCK ─→ WAIT...
   │                                │                        │ │       │    │ (Blocked)        ✗
   │                                │ COMMIT ───────────────→┘ │       │    │                 │
   │                                │                          │       │    │                 │
   │                                │ LOCK RELEASED ────────────────→  │    │                 │
   │                                │                          │       │    │                 │
   │                                │ Cache Invalidated       │       │    │ LOCK ACQUIRED ──┐
   │                                │                          │       │    │                 │
   │← Success (Booked) ────────────┤                           │       │    │ slot.isBooked = true (Already booked!)
   │                                │                           │       │    │ → Throw ConflictException
   │                                │                           │       │    │ ROLLBACK
   │                                │                           │       │    │
   │                                │                           │       │← Error: Slot not available
   │                                │                           │       │
```

**Result:** Patient B gets error message immediately. No double-booking possible.

---

## 10. Cache Invalidation Strategy

```
After Appointment Booked:

Cache State Before:
├─ patient:appts:patientId:0:20 = [cached data]
├─ doctor:appts:doctorId:0:20 = [cached data]
├─ slots:doctorId:date:09:00-09:30 = {booked: false}

Booking Operation:
├─ INSERT appointment
├─ UPDATE availability SET isBooked = true

Invalidation (Parallel):
├─→ DEL patient:appts:patientId:*           (All patient appt cache keys)
├─→ DEL doctor:appts:doctorId:*             (All doctor appt cache keys)
└─→ INVALIDATE slots:doctorId:date:*        (All slots for doctor on that date)

Cache State After:
├─ patient:appts:patientId:0:20 = [DELETED]
├─ doctor:appts:doctorId:0:20 = [DELETED]
├─ slots:doctorId:date:09:00-09:30 = [DELETED]

Next Query Result:
└─ Fresh data from database + newly cached
```

---

## Summary

This architecture ensures:
- ✅ **Consistency**: SERIALIZABLE transactions prevent anomalies
- ✅ **Performance**: Redis caching achieves <150ms reads
- ✅ **Reliability**: Graceful degradation if Redis unavailable
- ✅ **Scalability**: Indexes and pagination handle 100k+ daily
- ✅ **Concurrency**: Row-level locking prevents race conditions

