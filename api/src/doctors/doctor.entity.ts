import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  OneToOne,
  JoinColumn,
  OneToMany,
  Index,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';
import { User } from '../users/user.entity';
import { Availability } from 'src/availability/entities/availability.entity';

@Entity('doctors')
@Index(['specialization']) // 🚀 Search by speciality
@Index(['isActive'])
@Index(['specialization', 'isActive']) // 🚀 Composite for common queries
export class Doctor {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @OneToOne(() => User)
  @JoinColumn()
  user: User;

  @Column()
  name: string;

  @Column()
  specialization: string;

  @Column()
  experienceYears: number;

  @Column()
  consultationFee: number;

  @Column({ default: true })
  isActive: boolean;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @OneToMany(() => Availability, (availability) => availability.doctor)
  availability: Availability[];
}