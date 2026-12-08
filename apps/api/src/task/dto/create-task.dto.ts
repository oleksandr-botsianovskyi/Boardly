import { IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateTaskDto {
  @ApiProperty({ example: 'Review pull request', maxLength: 512 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(512)
  title!: string;

  @ApiPropertyOptional({ example: 'Check edge cases and update tests' })
  @IsOptional()
  @IsString()
  description?: string;
}
