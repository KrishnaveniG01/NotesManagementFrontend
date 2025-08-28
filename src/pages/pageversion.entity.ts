export class PageVersionEntity {
  versionId: string;
  pageId: string;
  userId: string;
  pageNumber: number;
  pageTitle: string;
  pageColor: string;
  createdOn: Date;
  createdBy:string;
  modifiedOn: Date;
  modifiedBy:string;
  recStatus: string;
  recSequence: number;
  dataStatus: string;
}
