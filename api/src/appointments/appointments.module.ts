// import { Module } from '@nestjs/common';
// import { TypeOrmModule } from '@nestjs/typeorm';

// import { AppointmentsService } from './appointments.service';
// import { AppointmentsController } from './appointments.controller';
// import { Appointment } from 'src/appointments/entities/appointment.entity';
// import { AuthModule } from '../auth/auth.module';
// // import other modules
// import { AvailabilityModule } from 'src/availability/availability.module';
// import { DoctorsModule } from 'src/doctors/doctors.module';
// import { UsersModule } from 'src/users/users.module';


// @Module({
//   imports: [
//     TypeOrmModule.forFeature([Appointment]),
//     AvailabilityModule,
//     DoctorsModule,
//     UsersModule,
//     AuthModule
//   ],
//   controllers: [AppointmentsController],
//   providers: [AppointmentsService],
// })
// export class AppointmentsModule {}


import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { AppointmentsService } from './appointments.service';
import { AppointmentsController } from './appointments.controller';

import { Appointment } from './appointment.entity';
import { Availability } from '../availability/entities/availability.entity';

import { UsersModule } from '../users/users.module';
import { DoctorsModule } from '../doctors/doctors.module';
import { CacheModule } from '../cache/cache.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Appointment, Availability]),
    UsersModule,
    DoctorsModule,
    CacheModule,
  ],
  controllers: [AppointmentsController],
  providers: [AppointmentsService],
})
export class AppointmentsModule {}