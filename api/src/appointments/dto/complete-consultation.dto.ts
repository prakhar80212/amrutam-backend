import { IsString, IsOptional } from 'class-validator';

export class CompleteConsultationDto {
  @IsOptional()
  @IsString()
  notes?: string;

  @IsOptional()
  @IsString()
  prescription?: string;
}