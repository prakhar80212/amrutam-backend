import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Availability } from './entities/availability.entity';
import { Repository } from 'typeorm';
import { Doctor } from 'src/doctors/doctor.entity';
import { CreateAvailabilityDto } from 'src/auth/dto/create-availability.dto';

@Injectable()
export class AvailabilityService {
  constructor(
    @InjectRepository(Availability)
    private availabilityRepo: Repository<Availability>,

    @InjectRepository(Doctor)
    private doctorRepo: Repository<Doctor>,
  ) {}

  async create(dto: CreateAvailabilityDto) {
    const doctor = await this.doctorRepo.findOne({
      where: { id: dto.doctorId },
    });

    if (!doctor) throw new NotFoundException('Doctor not found');

    const slot = this.availabilityRepo.create({
      date: dto.date,
      startTime: dto.startTime,
      endTime: dto.endTime,
      doctor,
    });

    return this.availabilityRepo.save(slot);
  }
  async findDoctorSlots(doctorId: string, date: string) {
    return this.availabilityRepo.find({
        where: {
        doctor: { id: doctorId },
        date,
        isBooked: false,
        },
        relations: ['doctor'],
        order: { startTime: 'ASC' },
    });
}
}