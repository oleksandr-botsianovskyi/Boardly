import { IsInt, IsUUID, Min } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class MoveTaskDto {
  @ApiProperty({
    example: '018f47a1-7b6c-7abc-8def-123456789abc',
    format: 'uuid',
  })
  @IsUUID()
  targetColumnId!: string;

  @ApiProperty({ example: 0, minimum: 0, type: Number })
  @IsInt()
  @Min(0)
  position!: number;
}
