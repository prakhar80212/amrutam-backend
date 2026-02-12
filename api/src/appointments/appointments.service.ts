import {
  BadRequestException,
  Injectable,
  NotFoundException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import { DataSource } from 'typeorm';
import { BookAppointmentDto } from './dto/book-appointment.dto';
import { RescheduleAppointmentDto } from './dto/reschedule-appointment.dto';
import { CompleteConsultationDto } from './dto/complete-consultation.dto';
import { CacheService } from '../cache/cache.service';

@Injectable()
export class AppointmentsService {
  private readonly CACHE_TTL = 300; // 5 minutes

  constructor(
    private dataSource: DataSource,
    private cacheService: CacheService,
  ) {}

  // ⏱ duration calculator
  private calculateDuration(start: string, end: string): number {
    const [sh, sm] = start.split(':').map(Number);
    const [eh, em] = end.split(':').map(Number);
    return eh * 60 + em - (sh * 60 + sm);
  }

  private validateDuration(duration: number) {
    const allowed = [15, 30, 45, 60];
    if (!allowed.includes(duration)) {
      throw new BadRequestException(
        'Appointment duration must be 15, 30, 45 or 60 minutes',
      );
    }
  }

  private validateFutureDate(date: string, startTime: string) {
    // Force IST timezone comparison
    const nowIST = new Date(
      new Date().toLocaleString('en-US', { timeZone: 'Asia/Kolkata' }),
    );

    const appointmentIST = new Date(`${date}T${startTime}:00`);

    if (appointmentIST < nowIST) {
      throw new BadRequestException('Cannot book appointment in the past');
    }
  }

  // ✅ BOOK APPOINTMENT (Optimized for high concurrency)
  async bookAppointment(dto: BookAppointmentDto, patientId: string) {
    const { doctorId, date, startTime, endTime } = dto;

    this.validateFutureDate(date, startTime);

    const duration = this.calculateDuration(startTime, endTime);
    this.validateDuration(duration);

    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction('SERIALIZABLE'); // Highest isolation level

    try {
      // 🔒 Lock availability slot (race condition safe)
      const slot = await queryRunner.manager.query(
        `
        SELECT * FROM availability
        WHERE "doctorId" = $1::uuid
        AND "date" = $2
        AND "startTime" = $3
        AND "endTime" = $4
        FOR UPDATE
        `,
        [doctorId, date, startTime, endTime],
      );

      if (slot.length === 0) {
        throw new ConflictException('Slot not available');
      }

      if (slot[0].isBooked === true) {
        throw new ConflictException('This time slot is already booked');
      }

      // 📝 Create appointment with specific columns (faster insert)
      const result = await queryRunner.manager.query(
        `
        INSERT INTO appointments
        ("doctorId","patientId","date","startTime","endTime","duration","status")
        VALUES($1::uuid,$2::uuid,$3,$4,$5,$6,'BOOKED')
        RETURNING id, "doctorId", "patientId", date, "startTime", "endTime", duration, status
        `,
        [doctorId, patientId, date, startTime, endTime, duration],
      );

      // 🔄 Mark slot booked
      await queryRunner.manager.query(
        `
        UPDATE availability
        SET "isBooked" = true, "updatedAt" = NOW()
        WHERE id = $1::uuid
        `,
        [slot[0].id],
      );

      await queryRunner.commitTransaction();

      // 🗑️ Invalidate caches
      await Promise.all([
        this.cacheService.del(`patient:appointments:${patientId}`),
        this.cacheService.del(`doctor:appointments:${doctorId}`),
        this.cacheService.invalidatePattern(`slots:${doctorId}:${date}:*`),
      ]);

      return {
        message: 'Appointment booked successfully',
        appointment: result[0],
      };
    } catch (err) {
      await queryRunner.rollbackTransaction();
      throw err;
    } finally {
      await queryRunner.release();
    }
  }

  // 👤 PATIENT APPOINTMENTS with pagination
  async getPatientAppointments(
    patientId: string,
    limit: number = 20,
    offset: number = 0,
  ) {
    const cacheKey = `patient:appointments:${patientId}:${limit}:${offset}`;

    return this.cacheService.getOrSet(cacheKey, async () => {
      return this.dataSource.query(
        `
        SELECT 
          a.id, a."doctorId", a."patientId", a.date, a."startTime", a."endTime",
          a.duration, a.status, a."createdAt",
          d.name as "doctorName", d.specialization
        FROM appointments a
        JOIN doctors d ON a."doctorId" = d.id
        WHERE a."patientId" = $1::uuid
        ORDER BY a.date DESC, a."startTime" DESC
        LIMIT $2 OFFSET $3
        `,
        [patientId, limit, offset],
      );
    }, this.CACHE_TTL);
  }

  // 👨‍⚕️ DOCTOR APPOINTMENTS with pagination
  async getDoctorAppointments(
    doctorId: string,
    limit: number = 20,
    offset: number = 0,
  ) {
    const cacheKey = `doctor:appointments:${doctorId}:${limit}:${offset}`;

    return this.cacheService.getOrSet(cacheKey, async () => {
      return this.dataSource.query(
        `
        SELECT 
          a.id, a."doctorId", a."patientId", a.date, a."startTime", a."endTime",
          a.duration, a.status, a."createdAt", a."updatedAt",
          u.name as "patientName", u.email as "patientEmail"
        FROM appointments a
        JOIN users u ON a."patientId" = u.id
        WHERE a."doctorId" = $1::uuid
        ORDER BY a.date DESC, a."startTime" DESC
        LIMIT $2 OFFSET $3
        `,
        [doctorId, limit, offset],
      );
    }, this.CACHE_TTL);
  }

  // 📊 Get doctor's daily schedule (cached)
  async getDoctorDailySchedule(doctorId: string, date: string) {
    const cacheKey = `schedule:${doctorId}:${date}`;

    return this.cacheService.getOrSet(cacheKey, async () => {
      return this.dataSource.query(
        `
        SELECT 
          a.id, a."startTime", a."endTime", a.status, a."patientId",
          u.name as "patientName"
        FROM appointments a
        LEFT JOIN users u ON a."patientId" = u.id
        WHERE a."doctorId" = $1::uuid
        AND a.date = $2
        AND a.status IN ('BOOKED', 'IN_PROGRESS')
        ORDER BY a."startTime" ASC
        `,
        [doctorId, date],
      );
    }, 600); // 10 minute cache
  }

  // ❌ CANCEL APPOINTMENT + FREE SLOT
  async cancelAppointment(appointmentId: string, patientId: string) {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      // 🔒 Lock appointment
      const appointment = await queryRunner.manager.query(
        `SELECT * FROM appointments WHERE id = $1::uuid FOR UPDATE`,
        [appointmentId],
      );

      if (appointment.length === 0) {
        throw new NotFoundException('Appointment not found');
      }

      const apt = appointment[0];

      if (apt.patientId !== patientId) {
        throw new BadRequestException(
          'You can only cancel your own appointments',
        );
      }

      if (apt.status === 'CANCELLED') {
        throw new BadRequestException('Appointment already cancelled');
      }

      // Cancel appointment
      await queryRunner.manager.query(
        `UPDATE appointments SET status='CANCELLED', "updatedAt" = NOW() WHERE id=$1::uuid`,
        [appointmentId],
      );

      // 🔓 Free slot again
      await queryRunner.manager.query(
        `
        UPDATE availability
        SET "isBooked" = false, "updatedAt" = NOW()
        WHERE "doctorId" = $1::uuid
        AND "date" = $2
        AND "startTime" = $3
        AND "endTime" = $4
        `,
        [apt.doctorId, apt.date, apt.startTime, apt.endTime],
      );

      await queryRunner.commitTransaction();

      // 🗑️ Invalidate caches
      await Promise.all([
        this.cacheService.del(`patient:appointments:${patientId}*`),
        this.cacheService.del(`doctor:appointments:${apt.doctorId}*`),
        this.cacheService.invalidatePattern(`slots:${apt.doctorId}:${apt.date}:*`),
        this.cacheService.del(`schedule:${apt.doctorId}:${apt.date}`),
      ]);

      return { message: 'Appointment cancelled successfully' };
    } catch (err) {
      await queryRunner.rollbackTransaction();
      throw err;
    } finally {
      await queryRunner.release();
    }
  }

  // 🔵 RESCHEDULE APPOINTMENT
  async rescheduleAppointment(
    appointmentId: string,
    patientId: string,
    dto: RescheduleAppointmentDto,
  ) {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      // 1️⃣ Get appointment
      const appointment = await queryRunner.manager.query(
        `SELECT * FROM appointments WHERE id = $1::uuid FOR UPDATE`,
        [appointmentId],
      );

      if (appointment.length === 0) {
        throw new NotFoundException('Appointment not found');
      }

      const apt = appointment[0];

      // 2️⃣ Verify patient owns this appointment
      if (apt.patientId !== patientId) {
        throw new ForbiddenException('You can reschedule only your appointment');
      }

      // 3️⃣ Check if appointment is cancelled
      if (apt.status === 'CANCELLED') {
        throw new BadRequestException('Cancelled appointment cannot be rescheduled');
      }

      // 4️⃣ Prevent past booking
      this.validateFutureDate(dto.date, dto.startTime);

      // 5️⃣ Calculate duration
      const duration = this.calculateDuration(dto.startTime, dto.endTime);
      this.validateDuration(duration);

      // 6️⃣ Check availability slot exists
      const newSlot = await queryRunner.manager.query(
        `
        SELECT * FROM availability
        WHERE "doctorId" = $1::uuid
        AND "date" = $2
        AND "startTime" = $3
        AND "endTime" = $4
        FOR UPDATE
        `,
        [apt.doctorId, dto.date, dto.startTime, dto.endTime],
      );

      if (newSlot.length === 0 || newSlot[0].isBooked) {
        throw new BadRequestException('New time slot is not available');
      }

      // 7️⃣ Update appointment
      await queryRunner.manager.query(
        `
        UPDATE appointments
        SET "date" = $1, "startTime" = $2, "endTime" = $3, "duration" = $4, "updatedAt" = NOW()
        WHERE id = $5::uuid
        `,
        [dto.date, dto.startTime, dto.endTime, duration, appointmentId],
      );

      // 8️⃣ Free old slot and book new slot if different
      if (apt.date !== dto.date || apt.startTime !== dto.startTime) {
        // Free old slot
        await queryRunner.manager.query(
          `
          UPDATE availability
          SET "isBooked" = false, "updatedAt" = NOW()
          WHERE "doctorId" = $1::uuid AND "date" = $2 AND "startTime" = $3
          `,
          [apt.doctorId, apt.date, apt.startTime],
        );

        // Book new slot
        await queryRunner.manager.query(
          `
          UPDATE availability
          SET "isBooked" = true, "updatedAt" = NOW()
          WHERE "doctorId" = $1::uuid AND "date" = $2 AND "startTime" = $3
          `,
          [apt.doctorId, dto.date, dto.startTime],
        );
      }

      await queryRunner.commitTransaction();

      // 🗑️ Invalidate caches
      await Promise.all([
        this.cacheService.del(`patient:appointments:${patientId}*`),
        this.cacheService.del(`doctor:appointments:${apt.doctorId}*`),
        this.cacheService.invalidatePattern(`slots:${apt.doctorId}:*`),
        this.cacheService.del(`schedule:${apt.doctorId}:${apt.date}`),
        this.cacheService.del(`schedule:${apt.doctorId}:${dto.date}`),
      ]);

      return { message: 'Appointment rescheduled successfully' };
    } catch (err) {
      await queryRunner.rollbackTransaction();
      throw err;
    } finally {
      await queryRunner.release();
    }
  }

  // 👨‍⚕️ START CONSULTATION
  async startConsultation(appointmentId: string, userId: string) {
    // Get doctor ID from doctors table using userId
    const doctor = await this.dataSource.query(
      `SELECT id FROM doctors WHERE "userId" = $1::uuid`,
      [userId],
    );

    if (doctor.length === 0) {
      throw new NotFoundException('Doctor profile not found');
    }

    const doctorId = doctor[0].id;
    console.log('Doctor ID:', doctorId);
    const appointment = await this.dataSource.query(
      `SELECT * FROM appointments WHERE id=$1::uuid`,
      [appointmentId],
    );

    if (appointment.length === 0) {
      throw new NotFoundException('Appointment not found');
    }

    const apt = appointment[0];

    if (apt.doctorId !== doctorId) {
      throw new BadRequestException('Not your appointment');
    }

    if (apt.status !== 'BOOKED') {
      throw new BadRequestException('Only booked appointments can be started');
    }

    await this.dataSource.query(
      `UPDATE appointments SET status='IN_PROGRESS', "updatedAt" = NOW() WHERE id=$1::uuid`,
      [appointmentId],
    );

    // Invalidate cache
    await this.cacheService.del(`schedule:${doctorId}:${apt.date}`);

    return { message: 'Consultation started' };
  }

  async completeConsultation(
    appointmentId: string,
    userId: string,
    notes: string,
    prescription: string,
  ) {
    // Get doctor ID from doctors table using userId
    const doctor = await this.dataSource.query(
      `SELECT id FROM doctors WHERE "userId" = $1::uuid`,
      [userId],
    );

    if (doctor.length === 0) {
      throw new NotFoundException('Doctor profile not found');
    }

    const doctorId = doctor[0].id;

    const appointment = await this.dataSource.query(
      `SELECT * FROM appointments WHERE id=$1::uuid`,
      [appointmentId],
    );

    if (appointment.length === 0) {
      throw new NotFoundException('Appointment not found');
    }

    const apt = appointment[0];

    if (apt.doctorId !== doctorId) {
      throw new BadRequestException('Not your appointment');
    }

    if (apt.status !== 'IN_PROGRESS') {
      throw new BadRequestException(
        'Consultation must be in progress to complete',
      );
    }

    await this.dataSource.query(
      `UPDATE appointments SET status='COMPLETED', "updatedAt" = NOW() WHERE id=$1::uuid`,
      [appointmentId],
    );

    // Invalidate cache
    await this.cacheService.del(`schedule:${doctorId}:${apt.date}`);

    return { message: 'Consultation completed' };
  }
}