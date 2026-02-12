# Amrutam Backend API Documentation

## Doctor Search Endpoints

### 1. Search Doctors by Specialization
Allows patients to find doctors by their specialty with pagination.

**Endpoint**: `GET /doctors/search/specialization`

**Parameters**:
- `specialization` (string, required): Medical specialty to search for (e.g., "Cardiologist", "Dermatologist")
- `limit` (number, optional, default=20): Maximum results to return (1-100)
- `offset` (number, optional, default=0): Number of results to skip for pagination

**Query Example**:
```
GET /doctors/search/specialization?specialization=Cardiologist&limit=20&offset=0
```

**Response** (200 OK):
```json
[
  {
    "id": "uuid-1",
    "name": "Dr. Rajesh Kumar",
    "specialization": "Cardiologist",
    "experienceYears": 15,
    "consultationFee": 500,
    "isActive": true,
    "createdAt": "2025-01-15T10:30:00Z"
  },
  {
    "id": "uuid-2",
    "name": "Dr. Priya Singh",
    "specialization": "Cardiologist",
    "experienceYears": 10,
    "consultationFee": 450,
    "isActive": true,
    "createdAt": "2025-02-10T14:20:00Z"
  }
]
```

**Performance Target**: <200ms

---

### 2. Search Available Doctors by Specialization & Date
Find doctors with available slots for a specific date and specialty.

**Endpoint**: `GET /doctors/search/available`

**Parameters**:
- `specialization` (string, required): Medical specialty (e.g., "Cardiologist")
- `date` (string, required): Appointment date in format `YYYY-MM-DD` (e.g., "2026-02-20")
- `limit` (number, optional, default=20): Maximum results (1-100)
- `offset` (number, optional, default=0): Pagination offset

**Query Example**:
```
GET /doctors/search/available?specialization=Cardiologist&date=2026-02-20&limit=10&offset=0
```

**Response** (200 OK):
```json
[
  {
    "id": "uuid-1",
    "name": "Dr. Rajesh Kumar",
    "specialization": "Cardiologist",
    "experienceYears": 15,
    "consultationFee": 500,
    "isActive": true,
    "availableSlots": 8
  },
  {
    "id": "uuid-2",
    "name": "Dr. Priya Singh",
    "specialization": "Cardiologist",
    "experienceYears": 10,
    "consultationFee": 450,
    "isActive": true,
    "availableSlots": 5
  }
]
```

**Performance Target**: <200ms (cached)

---

### 3. Get Doctor's Available Slots
Get all available time slots for a specific doctor on a given date.

**Endpoint**: `GET /doctors/:id/available-slots`

**Parameters**:
- `:id` (path, required): Doctor UUID
- `date` (query, required): Appointment date in format `YYYY-MM-DD`

**Query Example**:
```
GET /doctors/550e8400-e29b-41d4-a716-446655440000/available-slots?date=2026-02-20
```

**Response** (200 OK):
```json
{
  "total": 6,
  "slots": [
    {
      "id": "slot-uuid-1",
      "startTime": "10:00",
      "endTime": "10:30",
      "doctorId": "doctor-uuid"
    },
    {
      "id": "slot-uuid-2",
      "startTime": "10:30",
      "endTime": "11:00",
      "doctorId": "doctor-uuid"
    },
    {
      "id": "slot-uuid-3",
      "startTime": "14:00",
      "endTime": "14:30",
      "doctorId": "doctor-uuid"
    }
  ]
}
```

**Performance Target**: <200ms (cached for 10 mins)

---

### 4. Get All Doctors (with Pagination)
Retrieve a paginated list of all active doctors.

**Endpoint**: `GET /doctors`

**Parameters**:
- `limit` (number, optional, default=20): Results per page (1-100)
- `offset` (number, optional, default=0): Pagination offset

**Query Example**:
```
GET /doctors?limit=50&offset=0
```

**Response** (200 OK):
```json
[
  {
    "id": "uuid-1",
    "name": "Dr. Rajesh Kumar",
    "specialization": "Cardiologist",
    "experienceYears": 15,
    "consultationFee": 500,
    "isActive": true
  }
]
```

---

## Appointment Endpoints

### 5. Book Appointment
Create a new appointment with a doctor.

**Endpoint**: `POST /appointments/book`

**Authentication**: Required (JWT Token)

**Request Body**:
```json
{
  "doctorId": "doctor-uuid",
  "date": "2026-02-20",
  "startTime": "10:00",
  "endTime": "10:30"
}
```

**Response** (201 Created):
```json
{
  "message": "Appointment booked successfully",
  "appointment": {
    "id": "appointment-uuid",
    "doctorId": "doctor-uuid",
    "patientId": "patient-uuid",
    "date": "2026-02-20",
    "startTime": "10:00",
    "endTime": "10:30",
    "duration": 30,
    "status": "BOOKED"
  }
}
```

**Error Responses**:
- `400 Bad Request`: Invalid duration, past date, or appointment time already booked
- `404 Not Found`: Doctor or patient not found
- `409 Conflict`: Slot already booked

**Performance Target**: <500ms

---

### 6. Get Patient's Appointments
Retrieve all appointments for the logged-in patient with pagination.

**Endpoint**: `GET /appointments/my`

**Authentication**: Required (JWT Token)

**Parameters**:
- `limit` (number, optional, default=20): Results per page
- `offset` (number, optional, default=0): Pagination offset

**Query Example**:
```
GET /appointments/my?limit=20&offset=0
```

**Response** (200 OK):
```json
[
  {
    "id": "appointment-uuid",
    "doctorId": "doctor-uuid",
    "patientId": "patient-uuid",
    "date": "2026-02-20",
    "startTime": "10:00",
    "endTime": "10:30",
    "duration": 30,
    "status": "BOOKED",
    "createdAt": "2026-02-12T15:30:00Z",
    "doctorName": "Dr. Rajesh Kumar",
    "specialization": "Cardiologist"
  }
]
```

**Performance Target**: <200ms (cached for 5 mins)

---

### 7. Get Doctor's Appointments
Retrieve all appointments for the logged-in doctor with pagination.

**Endpoint**: `GET /appointments/doctor/list`

**Authentication**: Required (JWT Token)
**Role**: DOCTOR

**Parameters**:
- `limit` (number, optional, default=20): Results per page
- `offset` (number, optional, default=0): Pagination offset

**Query Example**:
```
GET /appointments/doctor/list?limit=20&offset=0
```

**Response** (200 OK):
```json
[
  {
    "id": "appointment-uuid",
    "doctorId": "doctor-uuid",
    "patientId": "patient-uuid",
    "date": "2026-02-20",
    "startTime": "10:00",
    "endTime": "10:30",
    "duration": 30,
    "status": "BOOKED",
    "patientName": "John Doe",
    "patientEmail": "john@example.com"
  }
]
```

**Performance Target**: <200ms (cached for 5 mins)

---

### 8. Get Doctor's Daily Schedule
Get all appointments for a doctor on a specific date.

**Endpoint**: `GET /appointments/doctor/schedule/:date`

**Authentication**: Required (JWT Token)
**Role**: DOCTOR

**Path Parameters**:
- `:date` (string, required): Date in format `YYYY-MM-DD`

**Query Example**:
```
GET /appointments/doctor/schedule/2026-02-20
```

**Response** (200 OK):
```json
[
  {
    "id": "appointment-uuid",
    "startTime": "10:00",
    "endTime": "10:30",
    "status": "BOOKED",
    "patientId": "patient-uuid",
    "patientName": "John Doe"
  },
  {
    "id": "appointment-uuid-2",
    "startTime": "10:30",
    "endTime": "11:00",
    "status": "IN_PROGRESS",
    "patientId": "patient-uuid-2",
    "patientName": "Jane Smith"
  }
]
```

**Performance Target**: <200ms (cached for 10 mins)

---

### 9. Cancel Appointment
Cancel an existing appointment and free up the time slot.

**Endpoint**: `POST /appointments/cancel/:appointmentId`

**Authentication**: Required (JWT Token)

**Path Parameters**:
- `:appointmentId` (string, required): Appointment UUID

**Query Example**:
```
POST /appointments/cancel/appointment-uuid
```

**Response** (200 OK):
```json
{
  "message": "Appointment cancelled successfully"
}
```

**Performance Target**: <500ms

---

### 10. Reschedule Appointment
Move an appointment to a different date/time.

**Endpoint**: `POST /appointments/reschedule/:appointmentId`

**Authentication**: Required (JWT Token)

**Path Parameters**:
- `:appointmentId` (string, required): Appointment UUID

**Request Body**:
```json
{
  "date": "2026-02-25",
  "startTime": "14:00",
  "endTime": "14:30"
}
```

**Response** (200 OK):
```json
{
  "message": "Appointment rescheduled successfully"
}
```

**Performance Target**: <500ms

---

## Rate Limiting

All endpoints are subject to rate limiting:
- **Limit**: 100 requests per minute per client/IP
- **Response on limit exceeded**: HTTP 429 (Too Many Requests)

---

## Error Response Format

All error responses follow this format:

```json
{
  "statusCode": 400,
  "message": "Error description",
  "error": "BadRequest"
}
```

### Common Status Codes
- `200 OK`: Success
- `201 Created`: Resource created
- `400 Bad Request`: Invalid input data
- `401 Unauthorized`: Missing or invalid authentication token
- `403 Forbidden`: Insufficient permissions
- `404 Not Found`: Resource not found
- `409 Conflict`: Resource conflict (e.g., slot already booked)
- `429 Too Many Requests`: Rate limit exceeded
- `500 Internal Server Error`: Server error

---

## Caching Strategy

### Cache Invalidation Events

| Event | Caches Cleared |
|-------|-----------------|
| Book appointment | Patient, Doctor, Doctor's available slots |
| Cancel appointment | Patient, Doctor, Schedules (old & new date) |
| Reschedule appointment | Patient, Doctor, Schedules (old & new date) |
| Start consultation | Doctor's daily schedule |
| Complete consultation | Doctor's daily schedule |

---

## Performance Metrics

### Expected Response Times (with caching)

| Endpoint | Operation | Expected Time |
|----------|-----------|-----------------|
| Search doctors | Read from cache | 30-50ms |
| Search available | DB query + cache | 100-150ms |
| Get appointments | Read from cache | 20-40ms |
| Book appointment | DB transaction | 300-400ms |
| Cancel appointment | DB transaction + cache | 250-350ms |

### Capacity Metrics

- **Concurrent users**: 3,000-5,000 (with caching)
- **Peak throughput**: 300+ requests/second
- **Daily capacity**: 100k+ appointments

---

**API Version**: 1.0.0  
**Last Updated**: February 12, 2026
