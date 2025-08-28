import { IsString, IsNotEmpty } from 'class-validator';
export class CreatePageDto {
  @IsString() @IsNotEmpty() pageTitle: string;
  @IsString() @IsNotEmpty() pageColor: string;
}