// import { Module } from '@nestjs/common';
// import { ConfigModule, ConfigService } from '@nestjs/config';
// import { TypeOrmModule } from '@nestjs/typeorm';
// import { HealthModule } from './health/health.module';
// import { UsersModule } from './users/users.module';
// import { AuthModule } from './auth/auth.module';
// import { DoctorsModule } from './doctors/doctors.module';
// import { AvailabilityModule } from './availability/availability.module';
// import { AppointmentsModule } from './appointments/appointments.module';

// @Module({
//   imports: [
//     ConfigModule.forRoot({ isGlobal: true }),

//     TypeOrmModule.forRootAsync({
//       inject: [ConfigService],
//       useFactory: (config: ConfigService) => ({
//         type: 'postgres',
//         host: config.get('DB_HOST'),
//         port: Number(config.get('DB_PORT')),
//         username: config.get('DB_USER'),
//         password: config.get('DB_PASS'),
//         database: config.get('DB_NAME'),
//         autoLoadEntities: true,
//         synchronize: true,
//       }),
//     }),

//     HealthModule,

//     UsersModule,

//     AuthModule,

//     DoctorsModule,

//     AvailabilityModule,

//     AppointmentsModule,
//   ],
// })
// export class AppModule {}

import { Module, MiddlewareConsumer, NestModule } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ThrottlerModule } from '@nestjs/throttler';

import { HealthModule } from './health/health.module';
import { UsersModule } from './users/users.module';
import { AuthModule } from './auth/auth.module';
import { DoctorsModule } from './doctors/doctors.module';
import { AvailabilityModule } from './availability/availability.module';
import { AppointmentsModule } from './appointments/appointments.module';
import { CacheModule } from './cache/cache.module';
import { PerformanceMonitoringMiddleware } from './common/middleware/performance.middleware';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),

    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'postgres',
        host: config.get('DB_HOST'),
        port: Number(config.get('DB_PORT')),
        username: config.get('DB_USER'),
        password: config.get('DB_PASS'),
        database: config.get('DB_NAME'),
        autoLoadEntities: true,
        synchronize: true,
        // 🚀 Connection pooling optimization
        poolSize: 30,
        maxQueryExecutionTime: 500, // Logs slow queries
        logging: ['error', 'warn'],
      }),
    }),

    // 🚀 Rate limiting
    ThrottlerModule.forRoot([
      {
        ttl: 60000, // 60 seconds
        limit: 100, // 100 requests per minute
      },
    ]),

    HealthModule,
    UsersModule,
    AuthModule,
    CacheModule,
    DoctorsModule,
    AvailabilityModule,
    AppointmentsModule,
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(PerformanceMonitoringMiddleware).forRoutes('*');
  }
}