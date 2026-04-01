export type Role = 'Technician' | 'Auditor' | 'Admin';

export interface User {
  uid: string;
  name: string;
  email: string;
  role: Role;
  createdAt: string;
}

export interface Machine {
  id: string;
  machineId: string;
  name: string;
  location: string;
  status: 'OK' | 'WARNING' | 'FAIL';
  lastCalibrationDate?: string;
  nextCalibrationDate?: string;
  qrCodeId: string;
  createdAt: string;
}

export interface CalibrationRecord {
  id: string;
  recordId: string;
  machineId: string;
  date: string;
  observedValues: Record<string, number>;
  standardValues: Record<string, number>;
  errors: Record<string, number>;
  status: 'OK' | 'WARNING' | 'FAIL';
  temperature: number;
  humidity: number;
  observationText: string;
  createdBy: string;
  verifiedBy?: string;
  isVerified: boolean;
  createdAt: string;
}

export interface AuditLog {
  id: string;
  logId: string;
  userId: string;
  action: string;
  entityType: string;
  entityId: string;
  details: string;
  timestamp: string;
}

export interface MasterInstrument {
  id: string;
  instrumentId: string;
  name: string;
  calibrationValidity: string;
  details: string;
}
