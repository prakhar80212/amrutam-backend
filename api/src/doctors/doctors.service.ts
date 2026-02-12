import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Doctor } from './doctor.entity';
import { UsersService } from '../users/users.service';
import { CreateDoctorDto } from './dto/create-doctor.dto';
import { SearchDoctorBySpecialityDto, SearchAvailableDoctorsDto } from './dto/search-doctors.dto';
import { CacheService } from '../cache/cache.service';
import { UserRole } from '../users/user.entity';
import * as bcrypt from 'bcrypt';
import { DataSource } from 'typeorm';

@Injectable()
export class DoctorsService {
  private readonly CACHE_TTL = 600; // 10 minutes

  constructor(
    @InjectRepository(Doctor)
    private repo: Repository<Doctor>,
    private usersService: UsersService,
    private dataSource: DataSource,
    private cacheService: CacheService,
  ) {}

  // 🔐 ADMIN creates doctor profile
  async createDoctor(dto: CreateDoctorDto) {
    const existing = await this.usersService.findByEmail(dto.email);
    if (existing) {
      throw new BadRequestException('Doctor email already exists');
    }

    const hashedPassword = await bcrypt.hash(dto.password, 10);

    const user = await this.usersService.create({
      name: dto.name,
      email: dto.email,
      password: hashedPassword,
      role: UserRole.DOCTOR,
    });

    const doctor = this.repo.create({
      user,
      name: dto.name,
      specialization: dto.specialization,
      experienceYears: dto.experienceYears,
      consultationFee: dto.consultationFee,
    });

    const saved = await this.repo.save(doctor);
    
    // 🔄 Invalidate cache
    await this.cacheService.invalidatePattern('doctors:*');
    
    return saved;
  }

  // 📋 Get all doctors with pagination
  async findAll(limit: number = 20, offset: number = 0) {
    const cacheKey = `doctors:all:${limit}:${offset}`;
    
    return this.cacheService.getOrSet(cacheKey, async () => {
      const doctors = await this.dataSource.query(
        `
        SELECT d.id, d.name, d.specialization, d."experienceYears", 
               d."consultationFee", d."isActive"
        FROM doctors d
        WHERE d."isActive" = true
        LIMIT $1 OFFSET $2
        `,
        [limit, offset],
      );

      return doctors;
    }, this.CACHE_TTL);
  }

  // 🔍 Search doctors by specialization
  async searchBySpecialization(dto: SearchDoctorBySpecialityDto) {
    const { specialization, limit = 20, offset = 0 } = dto;
    const cacheKey = `doctors:specialty:${specialization}:${limit}:${offset}`;

    return this.cacheService.getOrSet(cacheKey, async () => {
      const doctors = await this.dataSource.query(
        `
        SELECT d.id, d.name, d.specialization, d."experienceYears", 
               d."consultationFee", d."isActive", d."createdAt"
        FROM doctors d
        WHERE d.specialization ILIKE $1
        AND d."isActive" = true
        ORDER BY d."createdAt" DESC
        LIMIT $2 OFFSET $3
        `,
        [`%${specialization}%`, limit, offset],
      );

      return doctors;
    }, this.CACHE_TTL);
  }

  // 🏥 Search available doctors by specialization and date
  async searchAvailableDoctors(dto: SearchAvailableDoctorsDto) {
    const { specialization, date, limit = 20, offset = 0 } = dto;
    const cacheKey = `doctors:available:${specialization}:${date}:${limit}:${offset}`;

    return this.cacheService.getOrSet(cacheKey, async () => {
      const doctors = await this.dataSource.query(
        `
        SELECT DISTINCT
          d.id, d.name, d.specialization, d."experienceYears", 
          d."consultationFee", d."isActive",
          COUNT(a.id) FILTER (WHERE a."isBooked" = false) as "availableSlots"
        FROM doctors d
        INNER JOIN availability a ON d.id = a."doctorId"
        WHERE d.specialization ILIKE $1
        AND d."isActive" = true
        AND a.date = $2
        AND a."isBooked" = false
        AND a."isAvailable" = true
        GROUP BY d.id, d.name, d.specialization, d."experienceYears", d."consultationFee"
        ORDER BY d."createdAt" DESC
        LIMIT $3 OFFSET $4
        `,
        [`%${specialization}%`, date, limit, offset],
      );

      return doctors;
    }, this.CACHE_TTL);
  }

  // ⚡ Get doctor by ID with caching
  async findById(id: string) {
    const cacheKey = `doctor:${id}`;

    return this.cacheService.getOrSet(cacheKey, async () => {
      const doctor = await this.dataSource.query(
        `
        SELECT d.id, d.name, d.specialization, d."experienceYears", 
               d."consultationFee", d."isActive"
        FROM doctors d
        WHERE d.id = $1
        `,
        [id],
      );

      if (doctor.length === 0) {
        throw new NotFoundException('Doctor not found');
      }

      return doctor[0];
    }, this.CACHE_TTL);
  }

  // 🗑️ Invalidate doctor cache
  async invalidateDoctorCache(doctorId: string): Promise<void> {
    await this.cacheService.del(`doctor:${doctorId}`);
    await this.cacheService.invalidatePattern('doctors:*');
  }
}