import { IsString, IsOptional, IsNumber, Min, Max } from 'class-validator';

export class SearchDoctorBySpecialityDto {
  @IsString()
  specialization: string;

  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(100)
  limit?: number = 20;

  @IsOptional()
  @IsNumber()
  @Min(0)
  offset?: number = 0;
}

export class SearchAvailableDoctorsDto {
  @IsString()
  specialization: string;

  @IsString()
  date: string; // YYYY-MM-DD

  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(100)
  limit?: number = 20;

  @IsOptional()
  @IsNumber()
  @Min(0)
  offset?: number = 0;
}
