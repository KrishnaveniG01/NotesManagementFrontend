import { IsString, IsNotEmpty, IsOptional } from 'class-validator';
export class CreateNoteDto {
  @IsNotEmpty() @IsString() pageId: string;
  @IsNotEmpty() @IsString() noteTitle: string;
  @IsNotEmpty() @IsString() noteContent: string;
  @IsOptional() @IsString() imageUrl?: string;
  }