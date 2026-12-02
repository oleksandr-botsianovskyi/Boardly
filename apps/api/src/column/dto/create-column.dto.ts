import {
  IsNotEmpty,
  IsString,
  MaxLength,
} from 'class-validator';

export class CreateColumnDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(512)
  title!: string;
}
