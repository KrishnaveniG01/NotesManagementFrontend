import { IsString, IsOptional } from 'class-validator';
export class UpdateNoteDto {
  @IsOptional() @IsString() noteTitle?: string;
  @IsOptional() @IsString() noteContent?: string;
  @IsOptional() @IsString() imageUrl?: string;
}