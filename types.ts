
export enum SuitNature {
  FAMILY = 'Family',
  CIVIL = 'Civil',
  CRIMINAL = 'Criminal',
  REVENUE = 'Revenue',
  OTHERS = 'Others'
}

export enum CaseStage {
  FILING = 'Filing / Summoning',
  EVIDENCE = 'Evidence',
  ARGUMENTS = 'Arguments',
  JUDGMENT = 'Judgment'
}

export interface ClientInfo {
  name: string;
  contact: string;
  email: string;
  address: string;
}

export interface CriminalFields {
  firNumber: string;
  policeStation: string;
  offence: string;
  complainant: string;
  accused: string;
}

export interface RevenueFields {
  workflowStep: 'filing' | 'evidence' | 'argument' | 'decision';
}

export interface LegalCase {
  id: string;
  client: ClientInfo;
  nature: SuitNature;
  caseNumber: string;
  courtNumber: string;
  presenting: string;
  filingDate: string;
  plaintiff: string;
  defendant: string;
  stage: CaseStage;
  criminal?: CriminalFields;
  revenue?: RevenueFields;
  updatedAt: number;
}
