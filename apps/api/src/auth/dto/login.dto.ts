import { IsEmail, MaxLength, IsString, IsNotEmpty } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class LoginDto {
  @ApiProperty({ example: 'ada@example.com', format: 'email', maxLength: 254 })
  @IsEmail()
  @MaxLength(254)
  email: string;

  @ApiProperty({
    example: 'correct-horse-battery-staple',
    format: 'password',
    maxLength: 72,
    writeOnly: true,
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(72)
  password: string;
}
