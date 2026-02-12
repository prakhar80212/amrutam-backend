import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
} from 'typeorm';
import { User } from 'src/users/user.entity';
import { Doctor } from 'src/doctors/doctor.entity';

@Entity('appointments')
@Index(['patientId', 'status']) // 🚀 Get patient's appointments
@Index(['doctorId', 'date', 'status']) // 🚀 Doctor's daily schedule
@Index(['date', 'status']) // 🚀 Bulk queries
@Index(['status']) // 🚀 Filter by status
export class Appointment {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  // 🔹 Foreign keys (UUID) — REQUIRED for queries & joins
  @Column('uuid')
  patientId: string;

  @Column('uuid')
  doctorId: string;

  // 🔹 Relations (for joins / eager loading)
  @ManyToOne(() => User)
  @JoinColumn({ name: 'patientId' })
  patient: User;

  @ManyToOne(() => Doctor)
  @JoinColumn({ name: 'doctorId' })
  doctor: Doctor;

  // 🔹 Appointment timing
  @Column()
  date: string; // YYYY-MM-DD

  @Column()
  startTime: string; // HH:mm

  @Column()
  endTime: string; // HH:mm

  @Column()
  duration: number; // minutes

  // 🔹 Booking status
  @Column({ default: 'BOOKED' })
  status: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}