export class PageEntity {
  id: string;
  userId: string;
  pageNumber: number;
  pageTitle: string;
  pageColor: string;
  createdBy: string;
  createdOn: Date;
  modifiedBy: string;
  modifiedOn: Date;
  recStatus: string;
  recSequence: number;
  dataStatus: string;
  noteCount?: number;
}