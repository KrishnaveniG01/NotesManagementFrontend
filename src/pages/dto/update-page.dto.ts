import { IsString, IsOptional } from 'class-validator';
export class UpdatePageDto {
  @IsOptional() @IsString() pageTitle?: string;
  @IsOptional() @IsString() pageColor?: string;
}