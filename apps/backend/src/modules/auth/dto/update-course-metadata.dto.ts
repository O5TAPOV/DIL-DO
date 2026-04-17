import { IsString, IsOptional } from 'class-validator';

export class UpdateCourseMetadataDto {
  @IsString()
  @IsOptional()
  enrollmentCode?: string;
}
