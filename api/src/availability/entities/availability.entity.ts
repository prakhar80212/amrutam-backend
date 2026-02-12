import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  Index,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Doctor } from 'src/doctors/doctor.entity';

@Entity('availability')
@Index(['doctorId', 'date']) // 🚀 Quick lookup of slots
@Index(['date', 'isBooked']) // 🚀 Find available dates fast
@Index(['isAvailable', 'isBooked']) // 🚀 Find free slots
export class Availability {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column('uuid')
  doctorId: string;

  @Column()
  date: string; // 2026-02-10

  @Column()
  startTime: string; // 10:00

  @Column()
  endTime: string; // 10:30

  @Column({ default: true })
  isAvailable: boolean;

  @ManyToOne(() => Doctor, (doctor) => doctor.availability, { onDelete: 'CASCADE' })
  doctor: Doctor;

  @Column({ default: false })
  isBooked: boolean;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}