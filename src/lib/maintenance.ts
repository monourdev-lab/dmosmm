import { promises as fs } from 'fs';
import path from 'path';

const MAINTENANCE_FILE_PATH = path.join(process.cwd(), 'maintenance.json');

interface MaintenanceStatus {
  enabled: boolean;
  enabledAt?: string;
  enabledBy?: string;
  reason?: string;
  estimatedDuration?: string;
}

const DEFAULT_STATUS: MaintenanceStatus = {
  enabled: false
};

export async function getMaintenanceStatus(): Promise<MaintenanceStatus> {
  try {
    const fileExists = await fs.access(MAINTENANCE_FILE_PATH).then(() => true).catch(() => false);
    if (!fileExists) {
      return DEFAULT_STATUS;
    }
    
    const data = await fs.readFile(MAINTENANCE_FILE_PATH, 'utf-8');
    const status = JSON.parse(data) as MaintenanceStatus;
    return status;
  } catch (error) {
    console.error('Error reading maintenance status:', error);
    return DEFAULT_STATUS;
  }
}

export async function setMaintenanceStatus(
  enabled: boolean, 
  enabledBy?: string, 
  reason?: string, 
  estimatedDuration?: string
): Promise<void> {
  try {
    const status: MaintenanceStatus = {
      enabled,
      enabledAt: enabled ? new Date().toISOString() : undefined,
      enabledBy,
      reason,
      estimatedDuration
    };
    
    await fs.writeFile(MAINTENANCE_FILE_PATH, JSON.stringify(status, null, 2), 'utf-8');
  } catch (error) {
    console.error('Error writing maintenance status:', error);
    throw new Error('Failed to update maintenance status');
  }
}

export async function isMaintenanceModeEnabled(): Promise<boolean> {
  const status = await getMaintenanceStatus();
  return status.enabled;
}
