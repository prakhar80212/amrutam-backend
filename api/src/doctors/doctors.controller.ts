// import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
// import { DoctorsService } from './doctors.service';
// import { JwtAuthGuard } from '../auth/guard/jwt.guard';
// import { RolesGuard } from '../auth/guard/roles.guard';
// import { Roles } from '../auth/decorators/roles.decorator';
// import { CurrentUser } from '../auth/decorators/current-user.decorator';
// import { UserRole } from '../users/user.entity';
// import { CreateDoctorDto } from './dto/create-doctor.dto';

// @Controller('doctors')
// export class DoctorsController {
//   constructor(private doctorsService: DoctorsService) {}

//   // ADMIN only
// @Post()
// @UseGuards(JwtAuthGuard, RolesGuard)
// @Roles(UserRole.ADMIN)
// createDoctor(@Body() dto: CreateDoctorDto) {
//   return this.doctorsService.createDoctor(dto);
// }

//   // Public endpoint
//   @Get()
//   getDoctors() {
//     return this.doctorsService.findAll();
//   }
// }



import {
  Body,
  Controller,
  Get,
  Post,
  UseGuards,
  Param,
  Query,
} from '@nestjs/common';
import { DoctorsService } from './doctors.service';
import { JwtAuthGuard } from '../auth/guard/jwt.guard';
import { RolesGuard } from '../auth/guard/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { UserRole } from '../users/user.entity';
import { CreateDoctorDto } from './dto/create-doctor.dto';
import { SearchDoctorBySpecialityDto, SearchAvailableDoctorsDto } from './dto/search-doctors.dto';
import { DataSource } from 'typeorm';

@Controller('doctors')
export class DoctorsController {
  constructor(
    private doctorsService: DoctorsService,
    private dataSource: DataSource,
  ) {}

  // 🔐 ADMIN only - Create doctor
  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  createDoctor(@Body() dto: CreateDoctorDto) {
    return this.doctorsService.createDoctor(dto);
  }

  // 📋 Get all doctors with pagination
  @Get()
  getDoctors(
    @Query('limit') limit: string = '20',
    @Query('offset') offset: string = '0',
  ) {
    return this.doctorsService.findAll(parseInt(limit), parseInt(offset));
  }

  // 🔍 Search doctors by specialization
  @Get('search/specialization')
  async searchBySpecialization(
    @Query('specialization') specialization: string,
    @Query('limit') limit: string = '20',
    @Query('offset') offset: string = '0',
  ) {
    const dto: SearchDoctorBySpecialityDto = {
      specialization,
      limit: parseInt(limit),
      offset: parseInt(offset),
    };
    return this.doctorsService.searchBySpecialization(dto);
  }

  // 🏥 Search available doctors by specialization and date
  @Get('search/available')
  async searchAvailable(
    @Query('specialization') specialization: string,
    @Query('date') date: string,
    @Query('limit') limit: string = '20',
    @Query('offset') offset: string = '0',
  ) {
    const dto: SearchAvailableDoctorsDto = {
      specialization,
      date,
      limit: parseInt(limit),
      offset: parseInt(offset),
    };
    return this.doctorsService.searchAvailableDoctors(dto);
  }

  // ⚡ Get available slots for a doctor on a specific date
  @Get(':id/available-slots')
  async getAvailableSlots(
    @Param('id') doctorId: string,
    @Query('date') date: string,
  ) {
    const slots = await this.dataSource.query(
      `
      SELECT "id", "startTime", "endTime", "doctorId"
      FROM availability
      WHERE "doctorId" = $1
      AND "date" = $2
      AND "isBooked" = false
      AND "isAvailable" = true
      ORDER BY "startTime"
      `,
      [doctorId, date],
    );

    return {
      total: slots.length,
      slots,
    };
  }

  // 👨‍⚕️ Get doctor details
  @Get(':id')
  async getDoctorById(@Param('id') id: string) {
    return this.doctorsService.findById(id);
  }
}