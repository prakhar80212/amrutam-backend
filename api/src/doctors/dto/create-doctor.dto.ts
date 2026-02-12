import { IsEmail, IsNumber, IsString, MinLength } from 'class-validator';

export class CreateDoctorDto {
  @IsString()
  name: string;

  @IsEmail()
  email: string;

  @MinLength(6)
  password: string;

  @IsString()
  specialization: string;

  @IsNumber()
  experienceYears: number;

  @IsNumber()
  consultationFee: number;
}