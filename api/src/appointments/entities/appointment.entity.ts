import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, Index } from 'typeorm';

@Entity('appointments')
@Index(['patientId', 'status'])
@Index(['doctorId', 'date', 'status'])
@Index(['date'])
@Index(['status'])
export class Appointment {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  doctorId: string;
  
  @Column()
  patientId: string; 

  @Column()
  date: string;

  @Column()
  startTime: string;

  @Column()
  endTime: string;
  
  @Column()
  duration: number;
  
  @Column({ default: 'BOOKED' })
  status: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}