import { IsString } from 'class-validator';

export class CreateAvailabilityDto {
  @IsString()
  date: string;

  @IsString()
  startTime: string;

  @IsString()
  endTime: string;

  @IsString()
  doctorId: string;
}