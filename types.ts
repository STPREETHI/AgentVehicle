
export interface SensorData {
  time: string;
  engineTemp: number; // Celsius
  oilPressure: number; // psi
  batteryVoltage: number; // Volts
  rpm: number;
  vibration: number; // mm/s
}

export interface PredictionResult {
  riskLevel: 'Low' | 'Medium' | 'High' | 'Critical';
  summary: string;
  predictedFailures: Array<{
    component: string;
    probability: number;
    description: string;
    suggestedAction: string;
  }>;
}

export interface ServiceCenter {
  id: string;
  name: string;
  address: string;
  rating: number;
  availableSlots: string[];
}

export interface MaintenanceRecord {
  id: string;
  date: string;
  type: 'Service' | 'Repair' | 'Inspection';
  description: string;
  mileage: number;
  cost: number;
  provider: string;
  status: 'Completed' | 'Scheduled' | 'Pending';
}

export interface ChatMessage {
  role: 'user' | 'model';
  text: string;
  timestamp: Date;
}

export interface DrivingScore {
  score: number; // 0-100
  label: 'Excellent' | 'Good' | 'Fair' | 'Poor';
  feedback: string[];
}

export interface AgentLog {
  id: string;
  timestamp: Date;
  message: string;
  type: 'info' | 'warning' | 'success' | 'action';
}

export enum AppView {
  DASHBOARD = 'DASHBOARD',
  BOOKING = 'BOOKING',
  CHAT = 'CHAT',
  HISTORY = 'HISTORY'
}