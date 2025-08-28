export class NoteEntity {
  id: string;
  userId: string;
  pageId: string;
  noteTitle: string;
  noteContent: string;
  imageUrl: string | null;
  createdBy: string;
  modifiedBy: string;
  createdOn: Date;
  modifiedOn: Date;
  recStatus: string;
  recSequence: number;
  dataStatus: string;
}