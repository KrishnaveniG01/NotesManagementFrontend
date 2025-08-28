// src/users/userverison.entity.ts
export class UserVersionEntity {
  id: string;
  userId: string;
  oldUserName: string;
  oldPassword: string;
  versionCreatedOn: Date;
  versionCreatedBy: string;
  modifiedOn: Date;
  modifiedBy: string;
  recStatus: string;
  recSequence: number;
  dataStatus: string
}
