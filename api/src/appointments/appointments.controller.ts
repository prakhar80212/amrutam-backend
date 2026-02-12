// import {
//   UseGuards,
//   Body,
//   Controller,
//   Post,
//   Get,
// } from '@nestjs/common';
// import { AppointmentsService } from './appointments.service';
// import { BookAppointmentDto } from './dto/book-appointment.dto';
// import { JwtAuthGuard } from '../auth/guard/jwt.guard';
// import { CurrentUser } from '../auth/decorators/current-user.decorator';
// import { Roles } from '../auth/decorators/roles.decorator';
// import { UserRole } from '../users/user.entity';

// @Controller('appointments')
// export class AppointmentsController {
//   constructor(private readonly appointmentsService: AppointmentsService) {}

//   // 🟢 BOOK APPOINTMENT (PATIENT)
//   @Post('book')
//   @UseGuards(JwtAuthGuard)
//   async bookAppointment(
//     @Body() dto: BookAppointmentDto,
//     @CurrentUser() user: any,
//   ) {
//     const patientId = user.id;
//     console.log('Booking appointment for patient:', patientId);

//     return this.appointmentsService.bookAppointment(dto, patientId);
//   }

//   // 🟢 GET MY APPOINTMENTS (PATIENT)
//   @Get('my')
//   @UseGuards(JwtAuthGuard)
//   getMyAppointments(@CurrentUser() user: any) {
//     return this.appointmentsService.getPatientAppointments(user.id);
//   }

//   // 🟢 GET DOCTOR APPOINTMENTS
//   @Get('doctor')
//   @UseGuards(JwtAuthGuard)
//   @Roles(UserRole.DOCTOR)
//   getDoctorAppointments(@CurrentUser() user: any) {
//     return this.appointmentsService.getDoctorAppointments(user.id);
//   }
// }


import {
  UseGuards,
  Body,
  Controller,
  Post,
  Get,
  Param,
  Patch,
  Query,
} from '@nestjs/common';
import { AppointmentsService } from './appointments.service';
import { BookAppointmentDto } from './dto/book-appointment.dto';
import { RescheduleAppointmentDto } from './dto/reschedule-appointment.dto';
import { JwtAuthGuard } from '../auth/guard/jwt.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { UserRole } from '../users/user.entity';

@Controller('appointments')
export class AppointmentsController {
  constructor(private readonly appointmentsService: AppointmentsService) {}

  // 🟢 BOOK APPOINTMENT (PATIENT)
  @Post('book')
  @UseGuards(JwtAuthGuard)
  async bookAppointment(
    @Body() dto: BookAppointmentDto,
    @CurrentUser() user: any,
  ) {
    return this.appointmentsService.bookAppointment(dto, user.id);
  }

  // 🟢 GET MY APPOINTMENTS (PATIENT) with pagination
  @Get('my')
  @UseGuards(JwtAuthGuard)
  getMyAppointments(
    @CurrentUser() user: any,
    @Query('limit') limit: string = '20',
    @Query('offset') offset: string = '0',
  ) {
    return this.appointmentsService.getPatientAppointments(
      user.id,
      parseInt(limit),
      parseInt(offset),
    );
  }

  // 🟢 GET DOCTOR APPOINTMENTS with pagination
  @Get('doctor/list')
  @UseGuards(JwtAuthGuard)
  @Roles(UserRole.DOCTOR)
  getDoctorAppointments(
    @CurrentUser() user: any,
    @Query('limit') limit: string = '20',
    @Query('offset') offset: string = '0',
  ) {
    return this.appointmentsService.getDoctorAppointments(
      user.id,
      parseInt(limit),
      parseInt(offset),
    );
  }

  // 📊 GET DOCTOR'S DAILY SCHEDULE
  @Get('doctor/schedule/:date')
  @UseGuards(JwtAuthGuard)
  @Roles(UserRole.DOCTOR)
  async getDailySchedule(
    @Param('date') date: string,
    @CurrentUser() user: any,
  ) {
    return this.appointmentsService.getDoctorDailySchedule(user.id, date);
  }

  // 🔴 CANCEL APPOINTMENT (PATIENT)
  @Post('cancel/:appointmentId')
  @UseGuards(JwtAuthGuard)
  async cancelAppointment(
    @Param('appointmentId') appointmentId: string,
    @CurrentUser() user: any,
  ) {
    return this.appointmentsService.cancelAppointment(appointmentId, user.id);
  }

  // 🔵 RESCHEDULE APPOINTMENT (PATIENT)
  @Post('reschedule/:appointmentId')
  @UseGuards(JwtAuthGuard)
  async rescheduleAppointment(
    @Param('appointmentId') appointmentId: string,
    @Body() dto: RescheduleAppointmentDto,
    @CurrentUser() user: any,
  ) {
    return this.appointmentsService.rescheduleAppointment(
      appointmentId,
      user.id,
      dto,
    );
  }

  // 🟡 START CONSULTATION (DOCTOR)
  @Patch('start/:appointmentId')
  @UseGuards(JwtAuthGuard)
  @Roles(UserRole.DOCTOR)
  async startConsultation(
    @Param('appointmentId') appointmentId: string,
    @CurrentUser() user: any,
  ) {
    return this.appointmentsService.startConsultation(
      appointmentId,
      user.id,
    );
  }

  // 🟢 COMPLETE CONSULTATION (DOCTOR)
  @Patch('complete/:appointmentId')
  @UseGuards(JwtAuthGuard)
  @Roles(UserRole.DOCTOR)
  async completeConsultation(
    @Param('appointmentId') appointmentId: string,
    @Body() body: { notes: string; prescription: string },
    @CurrentUser() user: any,
  ) {
    return this.appointmentsService.completeConsultation(
      appointmentId,
      user.id,
      body.notes,
      body.prescription,
    );
  }
}