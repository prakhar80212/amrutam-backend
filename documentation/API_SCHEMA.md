# API Schema Documentation

## Base URL
```
http://localhost:3000
```

---

## 1. Authentication Endpoints

### Register User
```http
POST /auth/register
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "securePassword123",
  "name": "John Doe",
  "role": "PATIENT" or "DOCTOR"
}
```

**Response (201)**
```json
{
  "id": "uuid",
  "email": "user@example.com",
  "name": "John Doe",
  "role": "PATIENT",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

---

### Login
```http
POST /auth/login
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "securePassword123"
}
```

**Response (200)**
```json
{
  "id": "uuid",
  "email": "user@example.com",
  "name": "John Doe",
  "role": "PATIENT",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

---

## 2. Doctor Endpoints

### Get All Doctors (Paginated)
```http
GET /doctors?limit=20&offset=0
```

**Response (200)**
```json
{
  "doctors": [
    {
      "id": "uuid-1",
      "name": "Dr. Rajesh Kumar",
      "specialization": "Cardiology",
      "isActive": true,
      "createdAt": "2026-02-10T10:00:00Z"
    }
  ],
  "total": 150,
  "limit": 20,
  "offset": 0
}
```

---

### Search Doctors by Specialization
```http
GET /doctors/search/specialization?specialization=Cardiology&limit=20&offset=0
```

**Query Parameters:**
- `specialization` (required) - Medical specialty
- `limit` (optional, default: 20) - Results per page
- `offset` (optional, default: 0) - Pagination offset

**Response (200)**
```json
{
  "doctors": [
    {
      "id": "uuid-1",
      "name": "Dr. Rajesh Kumar",
      "specialization": "Cardiology",
      "isActive": true,
      "experience": 15
    }
  ],
  "total": 45,
  "limit": 20,
  "offset": 0
}
```

---

### Search Available Doctors
```http
GET /doctors/search/available?specialization=Cardiology&date=2026-02-15&limit=20&offset=0
```

**Query Parameters:**
- `specialization` (required) - Medical specialty
- `date` (required) - Date in YYYY-MM-DD format
- `limit` (optional, default: 20)
- `offset` (optional, default: 0)

**Response (200)**
```json
{
  "doctors": [
    {
      "id": "uuid-1",
      "name": "Dr. Rajesh Kumar",
      "specialization": "Cardiology",
      "availableSlots": 5
    }
  ],
  "total": 12,
  "date": "2026-02-15"
}
```

---

### Get Available Slots for Doctor
```http
GET /doctors/{doctorId}/available-slots?date=2026-02-15
```

**Response (200)**
```json
{
  "total": 8,
  "slots": [
    {
      "id": "slot-uuid-1",
      "startTime": "09:00",
      "endTime": "09:30",
      "doctorId": "uuid-1"
    },
    {
      "id": "slot-uuid-2",
      "startTime": "09:30",
      "endTime": "10:00",
      "doctorId": "uuid-1"
    }
  ]
}
```

---

### Get Doctor Details
```http
GET /doctors/{doctorId}
```

**Response (200)**
```json
{
  "id": "uuid-1",
  "name": "Dr. Rajesh Kumar",
  "specialization": "Cardiology",
  "isActive": true,
  "email": "doctor@example.com",
  "phone": "+91-9876543210",
  "experience": 15,
  "createdAt": "2026-01-10T08:00:00Z"
}
```

---

### Create Doctor (Admin Only)
```http
POST /doctors
Authorization: Bearer {JWT_TOKEN}
Content-Type: application/json

{
  "userId": "uuid",
  "specialization": "Cardiology",
  "experience": 15,
  "qualifications": "MBBS, MD Cardiology"
}
```

**Response (201)**
```json
{
  "id": "uuid",
  "name": "Dr. Rajesh Kumar",
  "specialization": "Cardiology",
  "experience": 15,
  "isActive": true
}
```

---

## 3. Availability Endpoints

### Create Availability Slots
```http
POST /availability
Authorization: Bearer {JWT_TOKEN}
Content-Type: application/json

{
  "doctorId": "uuid",
  "date": "2026-02-20",
  "startTime": "09:00",
  "endTime": "09:30"
}
```

**Response (201)**
```json
{
  "id": "slot-uuid",
  "doctorId": "uuid",
  "date": "2026-02-20",
  "startTime": "09:00",
  "endTime": "09:30",
  "isBooked": false,
  "isAvailable": true,
  "createdAt": "2026-02-12T10:00:00Z"
}
```

---

### Get Availability Slots
```http
GET /availability?doctorId={doctorId}&date=2026-02-20
```

**Response (200)**
```json
{
  "slots": [
    {
      "id": "slot-uuid-1",
      "doctorId": "uuid",
      "date": "2026-02-20",
      "startTime": "09:00",
      "endTime": "09:30",
      "isBooked": false,
      "isAvailable": true
    }
  ],
  "total": 10
}
```

---

## 4. Appointment Endpoints

### Book Appointment
```http
POST /appointments/book
Authorization: Bearer {JWT_TOKEN}
Content-Type: application/json

{
  "doctorId": "uuid",
  "date": "2026-02-20",
  "startTime": "09:00",
  "endTime": "09:30"
}
```

**Response (201)**
```json
{
  "message": "Appointment booked successfully",
  "appointment": {
    "id": "apt-uuid",
    "doctorId": "uuid",
    "patientId": "patient-uuid",
    "date": "2026-02-20",
    "startTime": "09:00",
    "endTime": "09:30",
    "duration": 30,
    "status": "BOOKED",
    "createdAt": "2026-02-12T10:00:00Z"
  }
}
```

**Error Responses:**
- 409 Conflict - Slot not available or already booked
- 400 Bad Request - Invalid date/time or cannot book in past

---

### Get Patient Appointments
```http
GET /appointments/my?limit=20&offset=0
Authorization: Bearer {JWT_TOKEN}
```

**Response (200)**
```json
{
  "appointments": [
    {
      "id": "apt-uuid-1",
      "doctorId": "uuid",
      "doctorName": "Dr. Rajesh Kumar",
      "date": "2026-02-20",
      "startTime": "09:00",
      "endTime": "09:30",
      "duration": 30,
      "status": "BOOKED",
      "createdAt": "2026-02-12T10:00:00Z"
    }
  ],
  "total": 5,
  "limit": 20,
  "offset": 0
}
```

---

### Get Doctor Appointments
```http
GET /appointments/doctor/list?limit=20&offset=0
Authorization: Bearer {JWT_TOKEN}
```

**Response (200)**
```json
{
  "appointments": [
    {
      "id": "apt-uuid-1",
      "patientId": "patient-uuid",
      "patientName": "John Doe",
      "date": "2026-02-20",
      "startTime": "09:00",
      "endTime": "09:30",
      "duration": 30,
      "status": "BOOKED",
      "createdAt": "2026-02-12T10:00:00Z"
    }
  ],
  "total": 15,
  "limit": 20,
  "offset": 0
}
```

---

### Get Doctor Daily Schedule
```http
GET /appointments/doctor/schedule/{date}
Authorization: Bearer {JWT_TOKEN}
```

**Response (200)**
```json
{
  "date": "2026-02-20",
  "appointments": [
    {
      "id": "apt-uuid-1",
      "patientName": "John Doe",
      "startTime": "09:00",
      "endTime": "09:30",
      "status": "BOOKED"
    },
    {
      "id": "apt-uuid-2",
      "patientName": "Jane Smith",
      "startTime": "10:00",
      "endTime": "10:30",
      "status": "IN_PROGRESS"
    }
  ],
  "total": 8
}
```

---

### Cancel Appointment
```http
POST /appointments/cancel/{appointmentId}
Authorization: Bearer {JWT_TOKEN}
```

**Response (200)**
```json
{
  "message": "Appointment cancelled successfully",
  "appointment": {
    "id": "apt-uuid",
    "status": "CANCELLED",
    "cancelledAt": "2026-02-12T10:30:00Z"
  }
}
```

---

### Reschedule Appointment
```http
POST /appointments/reschedule/{appointmentId}
Authorization: Bearer {JWT_TOKEN}
Content-Type: application/json

{
  "date": "2026-02-25",
  "startTime": "14:00",
  "endTime": "14:30"
}
```

**Response (200)**
```json
{
  "message": "Appointment rescheduled successfully",
  "appointment": {
    "id": "apt-uuid",
    "date": "2026-02-25",
    "startTime": "14:00",
    "endTime": "14:30",
    "status": "BOOKED",
    "rescheduledAt": "2026-02-12T10:30:00Z"
  }
}
```

---

### Start Consultation
```http
PATCH /appointments/start/{appointmentId}
Authorization: Bearer {JWT_TOKEN}
```

**Response (200)**
```json
{
  "message": "Consultation started",
  "appointment": {
    "id": "apt-uuid",
    "status": "IN_PROGRESS",
    "startedAt": "2026-02-20T09:00:00Z"
  }
}
```

---

### Complete Consultation
```http
PATCH /appointments/complete/{appointmentId}
Authorization: Bearer {JWT_TOKEN}
Content-Type: application/json

{
  "notes": "Patient shows improvement",
  "prescription": "Take medication twice daily"
}
```

**Response (200)**
```json
{
  "message": "Consultation completed",
  "appointment": {
    "id": "apt-uuid",
    "status": "COMPLETED",
    "completedAt": "2026-02-20T09:30:00Z"
  }
}
```

---

## 5. User Endpoints

### Get My Profile
```http
GET /users/me
Authorization: Bearer {JWT_TOKEN}
```

**Response (200)**
```json
{
  "id": "uuid",
  "name": "John Doe",
  "email": "john@example.com",
  "role": "PATIENT",
  "createdAt": "2026-01-10T08:00:00Z"
}
```

---

## 6. Health Check

### Health Status
```http
GET /health
```

**Response (200)**
```json
{
  "status": "ok",
  "timestamp": "2026-02-12T10:00:00Z"
}
```

---

## Error Response Format

All errors follow this format:

```json
{
  "statusCode": 400,
  "message": "Error description",
  "timestamp": "2026-02-12T10:00:00Z",
  "path": "/appointments/book"
}
```

---

## Common HTTP Status Codes

| Code | Meaning |
|------|---------|
| 200  | Success |
| 201  | Created |
| 400  | Bad Request |
| 401  | Unauthorized |
| 403  | Forbidden |
| 404  | Not Found |
| 409  | Conflict |
| 429  | Too Many Requests (Rate Limit) |
| 500  | Internal Server Error |

---

## Authentication

All protected endpoints require a JWT token in the Authorization header:

```
Authorization: Bearer {JWT_TOKEN}
```

Tokens are valid for 24 hours. After expiration, you must login again to get a new token.

---

## Rate Limiting

- **Limit**: 100 requests per minute per IP
- **Header**: `X-RateLimit-Remaining` shows remaining requests
- **Status Code**: 429 when limit exceeded

---

## Pagination

Endpoints supporting pagination use:
- `limit` - Number of results (default: 20, max: 100)
- `offset` - Starting position (default: 0)

**Example:**
```
GET /doctors?limit=20&offset=40
```

This returns doctors 40-60.

---
