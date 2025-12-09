import React, { useState, useEffect, useRef } from 'react';
import { 
  Activity, 
  AlertTriangle, 
  Battery, 
  Calendar, 
  Car, 
  CheckCircle, 
  ChevronRight, 
  Gauge, 
  MessageSquare, 
  Settings, 
  Thermometer, 
  Zap,
  Wrench,
  Send,
  ChevronDown,
  History,
  Clock,
  DollarSign,
  FileText,
  TrendingUp,
  Leaf,
  X,
  Cpu,
  Terminal,
  PlayCircle,
  StopCircle
} from 'lucide-react';
import { format, addMonths, subMonths } from 'date-fns';
import { SensorData, PredictionResult, ServiceCenter, ChatMessage, AppView, MaintenanceRecord, DrivingScore, AgentLog } from './types';
import { EngineTempChart, BatteryChart, OilPressureChart, RpmChart } from './components/Charts';
import ServiceModal from './components/ServiceModal';
import { analyzeVehicleHealth, sendChatMessage } from './services/geminiService';

// Vehicle Configuration Models
interface VehicleConfig {
  id: string;
  name: string;
  type: string;
  mileage: number;
  ranges: {
    temp: [number, number];
    pressure: [number, number];
    voltage: [number, number];
    rpm: [number, number];
  };
}

const VEHICLE_MODELS: VehicleConfig[] = [
  {
    id: 'sedan',
    name: 'Apex Sedan 2024',
    type: 'Sedan',
    mileage: 12500,
    ranges: {
      temp: [85, 100],
      pressure: [30, 50],
      voltage: [12.8, 14.3],
      rpm: [1000, 3000]
    }
  },
  {
    id: 'suv',
    name: 'Goliath SUV 2023',
    type: 'SUV',
    mileage: 45200,
    ranges: {
      temp: [90, 108],
      pressure: [40, 60],
      voltage: [12.5, 14.0],
      rpm: [1200, 3500]
    }
  },
  {
    id: 'sport',
    name: 'Viper Sport 2025',
    type: 'Sports',
    mileage: 3400,
    ranges: {
      temp: [95, 115],
      pressure: [45, 75],
      voltage: [13.0, 14.5],
      rpm: [2000, 7000]
    }
  }
];

type SimulationMode = 'NORMAL' | 'OVERHEAT' | 'BATTERY_FAIL' | 'OIL_LEAK';

// Mock Data Generators with Config
const generateMockData = (config: VehicleConfig, mode: SimulationMode = 'NORMAL'): SensorData => {
  const now = new Date();
  let { temp, pressure, voltage, rpm } = config.ranges;

  // Apply simulation modifiers
  let tempVal = temp[0] + Math.random() * (temp[1] - temp[0]);
  let pressureVal = pressure[0] + Math.random() * (pressure[1] - pressure[0]);
  let voltageVal = voltage[0] + Math.random() * (voltage[1] - voltage[0]);
  let vibrationVal = Math.random() * 2;

  if (mode === 'OVERHEAT') {
    tempVal = 115 + Math.random() * 15; // Critical temp
    vibrationVal += 2;
  } else if (mode === 'BATTERY_FAIL') {
    voltageVal = 10.5 + Math.random() * 1.5; // Low voltage
  } else if (mode === 'OIL_LEAK') {
    pressureVal = 15 + Math.random() * 10; // Low pressure
    tempVal += 5; // Slight temp rise
  }
  
  return {
    time: format(now, 'HH:mm:ss'),
    engineTemp: tempVal, 
    oilPressure: pressureVal, 
    batteryVoltage: voltageVal, 
    rpm: rpm[0] + Math.random() * (rpm[1] - rpm[0]),
    vibration: vibrationVal,
  };
};

// Generate mock history based on vehicle
const generateHistory = (vehicleId: string): MaintenanceRecord[] => {
  const baseDate = new Date();
  if (vehicleId === 'sport') {
    return [
      { id: '1', date: format(subMonths(baseDate, 1), 'yyyy-MM-dd'), type: 'Service', description: 'Break-in Period Service', mileage: 1000, cost: 250, provider: 'Viper Official Center', status: 'Completed' },
    ];
  }
  return [
    { id: '1', date: format(subMonths(baseDate, 3), 'yyyy-MM-dd'), type: 'Service', description: 'Regular Oil Change & Filter', mileage: 12000, cost: 120, provider: 'QuickFix Mechanics', status: 'Completed' },
    { id: '2', date: format(subMonths(baseDate, 6), 'yyyy-MM-dd'), type: 'Inspection', description: 'Brake Pad Inspection', mileage: 8500, cost: 85, provider: 'AutoTech Premium', status: 'Completed' },
    { id: '3', date: format(subMonths(baseDate, 12), 'yyyy-MM-dd'), type: 'Repair', description: 'Battery Replacement', mileage: 5000, cost: 200, provider: 'AutoTech Premium', status: 'Completed' },
    { id: '4', date: format(addMonths(baseDate, 3), 'yyyy-MM-dd'), type: 'Service', description: '30,000km Major Service', mileage: 30000, cost: 450, provider: 'Pending', status: 'Scheduled' },
  ];
};

const MOCK_SERVICE_CENTERS: ServiceCenter[] = [
  {
    id: '1',
    name: 'AutoTech Premium Care',
    address: '124 Innovation Dr, Tech City',
    rating: 4.8,
    availableSlots: ['Today 2:00 PM', 'Today 4:30 PM', 'Tomorrow 9:00 AM']
  },
  {
    id: '2',
    name: 'QuickFix Mechanics',
    address: '55 Fast Lane, Metro District',
    rating: 4.5,
    availableSlots: ['Tomorrow 10:00 AM', 'Tomorrow 1:00 PM', 'Wed 11:30 AM']
  }
];

// Helper to analyze driving patterns
const analyzeDrivingPatterns = (data: SensorData[]): DrivingScore => {
  if (data.length < 5) return { score: 100, label: 'Excellent', feedback: ['Gathering initial data...'] };

  let rapidAccel = 0;
  let harshBraking = 0;
  let highVibration = 0;
  
  // Analyze last 10 points or max available
  const sample = data.slice(-10);

  for (let i = 1; i < sample.length; i++) {
    const prev = sample[i-1];
    const curr = sample[i];
    const rpmDiff = curr.rpm - prev.rpm;

    // Detect patterns (mock thresholds)
    if (rpmDiff > 800) rapidAccel++;
    if (rpmDiff < -800) harshBraking++;
    if (curr.vibration > 1.6) highVibration++;
  }

  let score = 100;
  const issues: string[] = [];

  if (rapidAccel > 1) {
    score -= 15;
    issues.push("Frequent rapid acceleration detected");
  }
  if (harshBraking > 1) {
    score -= 10;
    issues.push("Harsh braking events observed");
  }
  if (highVibration > 3) {
    score -= 20;
    issues.push("High vibration: Check suspension or road conditions");
  }

  score = Math.max(0, score);
  
  let label: 'Excellent' | 'Good' | 'Fair' | 'Poor' = 'Excellent';
  if (score < 60) label = 'Poor';
  else if (score < 80) label = 'Fair';
  else if (score < 90) label = 'Good';

  if (issues.length === 0) issues.push("Smooth driving detected. Optimal fuel efficiency.");

  return { score, label, feedback: issues };
};

const App: React.FC = () => {
  // State
  const [view, setView] = useState<AppView>(AppView.DASHBOARD);
  const [currentVehicle, setCurrentVehicle] = useState<VehicleConfig>(VEHICLE_MODELS[0]);
  const [sensorHistory, setSensorHistory] = useState<SensorData[]>([]);
  const [prediction, setPrediction] = useState<PredictionResult | null>(null);
  const [drivingScore, setDrivingScore] = useState<DrivingScore | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isBookingOpen, setIsBookingOpen] = useState(false);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [isChatLoading, setIsChatLoading] = useState(false);
  const [maintenanceRecords, setMaintenanceRecords] = useState<MaintenanceRecord[]>([]);
  const [isAlertAcknowledged, setIsAlertAcknowledged] = useState(false);
  const [simulationMode, setSimulationMode] = useState<SimulationMode>('NORMAL');
  const [agentLogs, setAgentLogs] = useState<AgentLog[]>([]);
  
  const chatEndRef = useRef<HTMLDivElement>(null);
  const logsEndRef = useRef<HTMLDivElement>(null);

  // Helper to add log
  const addAgentLog = (message: string, type: 'info' | 'warning' | 'success' | 'action' = 'info') => {
    setAgentLogs(prev => [...prev.slice(-19), {
      id: Math.random().toString(36).substr(2, 9),
      timestamp: new Date(),
      message,
      type
    }]);
  };

  // Initialize data loop and handle vehicle change
  useEffect(() => {
    // Reset prediction when vehicle changes
    setPrediction(null);
    setIsAlertAcknowledged(false);
    setSimulationMode('NORMAL');
    setAgentLogs([]);
    addAgentLog(`Connected to ${currentVehicle.name} ECU`, 'success');
    addAgentLog('Initializing neural monitoring systems...', 'info');

    setChatMessages([
      { role: 'model', text: `Hello! I am your ProMaint Assistant. I've loaded the diagnostics for your ${currentVehicle.name}. How can I help you today?`, timestamp: new Date() }
    ]);
    setMaintenanceRecords(generateHistory(currentVehicle.id));

    // Initial fill for the new vehicle
    const initialData = Array.from({ length: 15 }).map((_, i) => {
      const d = generateMockData(currentVehicle, 'NORMAL');
      const t = new Date();
      t.setSeconds(t.getSeconds() - (15 - i) * 2);
      d.time = format(t, 'HH:mm:ss');
      return d;
    });
    setSensorHistory(initialData);

    const interval = setInterval(() => {
      setSensorHistory(prev => {
        const newData = generateMockData(currentVehicle, simulationMode);
        
        // Agent Logic Simulation
        if (Math.random() > 0.8) {
           const actions = [
             "Analyzing micro-vibrations...", 
             "Cross-referencing thermal output...", 
             "Validating voltage stability...",
             "Syncing with cloud models..."
           ];
           addAgentLog(actions[Math.floor(Math.random() * actions.length)], 'info');
        }

        // Trigger analysis on simulation spikes
        if (simulationMode !== 'NORMAL' && Math.random() > 0.7) {
           addAgentLog(`Anomaly detected in sensor stream [Mode: ${simulationMode}]`, 'warning');
        }

        // Keep only last 20 records
        const newHistory = [...prev, newData];
        if (newHistory.length > 20) newHistory.shift();
        
        // Update driving score in real-time
        setDrivingScore(analyzeDrivingPatterns(newHistory));
        
        return newHistory;
      });
    }, 2000);

    return () => clearInterval(interval);
  }, [currentVehicle, simulationMode]); // Added simulationMode to dep array to ensure correct data gen

  // Scroll logs to bottom
  useEffect(() => {
    logsEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [agentLogs]);

  // Agentic Monitoring Loop
  useEffect(() => {
    const monitorInterval = setInterval(() => {
      if (!isAnalyzing && sensorHistory.length > 0) {
        // If simulation mode is active, force analysis faster
        if (simulationMode !== 'NORMAL') {
           addAgentLog('Critical threshold breach. Initiating deep scan...', 'action');
           handleAnalyze();
        }
      }
    }, 5000); // Check faster for responsiveness

    return () => clearInterval(monitorInterval);
  }, [sensorHistory, isAnalyzing, currentVehicle, simulationMode]);

  // Scroll chat to bottom
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  // Handlers
  const handleAnalyze = async () => {
    setIsAnalyzing(true);
    addAgentLog('Sending telemetry to Gemini 2.5 Flash...', 'action');
    try {
      const result = await analyzeVehicleHealth(sensorHistory, currentVehicle.name);
      setPrediction(result);
      addAgentLog('Diagnostic complete. Updating dashboard.', 'success');
      
      // New Alert Logic: Reset acknowledgment if critical
      if (result.riskLevel === 'High' || result.riskLevel === 'Critical') {
        setIsAlertAcknowledged(false);
        addAgentLog(`CRITICAL: ${result.predictedFailures[0]?.component} failure imminent.`, 'warning');
      }
    } catch (e) {
      console.error(e);
      addAgentLog('Connection to diagnostics server failed.', 'warning');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleSendMessage = async () => {
    if (!chatInput.trim()) return;
    
    const newUserMsg: ChatMessage = { role: 'user', text: chatInput, timestamp: new Date() };
    setChatMessages(prev => [...prev, newUserMsg]);
    setChatInput('');
    setIsChatLoading(true);

    const responseText = await sendChatMessage(chatInput, sensorHistory, currentVehicle.name);
    
    const newAiMsg: ChatMessage = { role: 'model', text: responseText, timestamp: new Date() };
    setChatMessages(prev => [...prev, newAiMsg]);
    setIsChatLoading(false);
  };

  const handleVehicleChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const selected = VEHICLE_MODELS.find(v => v.id === e.target.value);
    if (selected) {
      setCurrentVehicle(selected);
    }
  };

  const handleDismissAlert = () => {
    setIsAlertAcknowledged(true);
  };

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 flex font-sans">
      
      {/* Sidebar Navigation */}
      <aside className="w-20 lg:w-64 bg-slate-950 border-r border-slate-800 flex flex-col fixed h-full z-20 transition-all">
        <div className="h-20 flex items-center justify-center lg:justify-start lg:px-6 border-b border-slate-800">
          <Car className="text-blue-500 w-8 h-8" />
          <span className="hidden lg:block ml-3 font-bold text-xl tracking-tight">ProMaint<span className="text-blue-500">AI</span></span>
        </div>

        <nav className="flex-1 py-8 space-y-2 px-2">
          <button 
            onClick={() => setView(AppView.DASHBOARD)}
            className={`w-full flex items-center p-3 rounded-lg transition-colors ${view === AppView.DASHBOARD ? 'bg-blue-600/10 text-blue-500' : 'text-slate-400 hover:bg-slate-900 hover:text-white'}`}
          >
            <Activity className="w-6 h-6 lg:mr-3" />
            <span className="hidden lg:block font-medium">Dashboard</span>
          </button>
          
          <button 
            onClick={() => setView(AppView.HISTORY)}
            className={`w-full flex items-center p-3 rounded-lg transition-colors ${view === AppView.HISTORY ? 'bg-blue-600/10 text-blue-500' : 'text-slate-400 hover:bg-slate-900 hover:text-white'}`}
          >
            <History className="w-6 h-6 lg:mr-3" />
            <span className="hidden lg:block font-medium">History & Schedule</span>
          </button>

          <button 
            onClick={() => setView(AppView.CHAT)}
            className={`w-full flex items-center p-3 rounded-lg transition-colors ${view === AppView.CHAT ? 'bg-blue-600/10 text-blue-500' : 'text-slate-400 hover:bg-slate-900 hover:text-white'}`}
          >
            <MessageSquare className="w-6 h-6 lg:mr-3" />
            <span className="hidden lg:block font-medium">AI Assistant</span>
          </button>

          <button 
            className="w-full flex items-center p-3 rounded-lg text-slate-400 hover:bg-slate-900 hover:text-white transition-colors"
          >
            <Settings className="w-6 h-6 lg:mr-3" />
            <span className="hidden lg:block font-medium">Settings</span>
          </button>
        </nav>

        <div className="p-4 border-t border-slate-800 hidden lg:block">
          <div className="bg-slate-900 rounded-lg p-4 border border-slate-800">
            <p className="text-xs text-slate-500 uppercase font-bold mb-2">Connected Vehicle</p>
            <div className="flex items-center">
              <div className="w-10 h-10 rounded-full bg-slate-800 flex items-center justify-center text-slate-400 shrink-0">
                <Car size={20} />
              </div>
              <div className="ml-3 overflow-hidden">
                <p className="text-sm font-semibold text-white truncate">{currentVehicle.name}</p>
                <p className="text-xs text-slate-400">Online • {currentVehicle.type}</p>
              </div>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 ml-20 lg:ml-64 p-4 lg:p-8 overflow-y-auto relative">
        
        {/* Persistent Global Alert Banner */}
        {prediction && (prediction.riskLevel === 'High' || prediction.riskLevel === 'Critical') && !isAlertAcknowledged && (
           <div className="mb-6 bg-red-500/10 border border-red-500/50 rounded-xl p-4 flex flex-col md:flex-row items-center animate-fade-in shadow-[0_0_15px_rgba(239,68,68,0.2)]">
              <div className="flex items-center flex-1 mb-3 md:mb-0">
                <div className="bg-red-500/20 p-2 rounded-full mr-4">
                   <AlertTriangle className="text-red-500 h-6 w-6" />
                </div>
                <div>
                  <h3 className="text-red-400 font-bold text-lg">Critical Maintenance Alert</h3>
                  <p className="text-sm text-slate-300">
                    The AI agent has detected a <span className="font-bold text-white">{prediction.riskLevel}</span> risk failure. {prediction.summary}
                  </p>
                  <p className="text-xs text-slate-400 mt-1">Est. Repair Cost: <span className="text-white font-mono">$340 - $600</span> | Time to fix: <span className="text-white font-mono">2-3 hours</span></p>
                </div>
              </div>
              <div className="flex items-center gap-3 w-full md:w-auto">
                <button 
                  onClick={() => setIsBookingOpen(true)}
                  className="flex-1 md:flex-none bg-red-600 hover:bg-red-500 text-white px-5 py-2 rounded-lg text-sm font-bold shadow-lg shadow-red-500/20 transition"
                >
                  Book Priority Service
                </button>
                <button 
                  onClick={handleDismissAlert}
                  className="p-2 text-slate-400 hover:text-white hover:bg-slate-700/50 rounded-lg transition"
                  title="Dismiss Alert"
                >
                  <X size={20} />
                </button>
              </div>
            </div>
        )}

        {/* Top Header Mobile/Desktop */}
        <header className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
          <div className="flex-1">
            <div className="flex items-center gap-3">
               <h1 className="text-2xl font-bold text-white">
                {view === AppView.DASHBOARD ? 'Vehicle Health Monitor' : 
                 view === AppView.CHAT ? 'AI Mechanic Assistant' : 
                 view === AppView.HISTORY ? 'Service History' : 'Service Booking'}
              </h1>
              {/* Vehicle Dropdown in Main Header */}
              <div className="relative group">
                <select 
                  value={currentVehicle.id}
                  onChange={handleVehicleChange}
                  className="appearance-none bg-slate-800 border border-slate-700 text-blue-400 text-sm font-semibold rounded-lg focus:ring-blue-500 focus:border-blue-500 block py-1.5 pl-3 pr-8 hover:bg-slate-700 cursor-pointer transition-all"
                >
                  {VEHICLE_MODELS.map(model => (
                    <option key={model.id} value={model.id}>{model.name}</option>
                  ))}
                </select>
                <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-slate-400">
                  <ChevronDown size={14} />
                </div>
              </div>
            </div>
            <p className="text-slate-400 text-sm mt-1">Real-time predictive maintenance system active.</p>
          </div>
          <button 
            onClick={() => setIsBookingOpen(true)}
            className="bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded-lg font-medium shadow-lg shadow-blue-500/20 transition flex items-center whitespace-nowrap"
          >
            <Calendar size={18} className="mr-2" />
            Book Service
          </button>
        </header>

        {view === AppView.DASHBOARD && (
          <div className="space-y-6">
            
            {/* Status Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
              <div className="bg-slate-800/50 border border-slate-700 p-4 rounded-xl flex items-center justify-between">
                <div>
                  <p className="text-slate-400 text-xs uppercase font-bold">Overall Health</p>
                  <p className="text-2xl font-bold text-emerald-400 mt-1">
                    {prediction?.riskLevel === 'High' ? '72%' : prediction?.riskLevel === 'Critical' ? '45%' : '94%'}
                  </p>
                </div>
                <div className="w-10 h-10 bg-emerald-500/10 rounded-full flex items-center justify-center text-emerald-500">
                  <Activity size={20} />
                </div>
              </div>
              <div className="bg-slate-800/50 border border-slate-700 p-4 rounded-xl flex items-center justify-between">
                <div>
                  <p className="text-slate-400 text-xs uppercase font-bold">Engine Temp</p>
                  <p className={`text-2xl font-bold mt-1 ${
                      (sensorHistory[sensorHistory.length - 1]?.engineTemp || 0) > 110 ? 'text-red-500 animate-pulse' : 'text-white'
                  }`}>
                    {sensorHistory[sensorHistory.length - 1]?.engineTemp.toFixed(1)}°C
                  </p>
                </div>
                <div className="w-10 h-10 bg-red-500/10 rounded-full flex items-center justify-center text-red-500">
                  <Thermometer size={20} />
                </div>
              </div>
              <div className="bg-slate-800/50 border border-slate-700 p-4 rounded-xl flex items-center justify-between">
                <div>
                  <p className="text-slate-400 text-xs uppercase font-bold">Next Service</p>
                  <p className="text-xl font-bold text-white mt-1">
                     {Math.floor(5000 - (currentVehicle.mileage % 5000))} km
                  </p>
                </div>
                <div className="w-10 h-10 bg-purple-500/10 rounded-full flex items-center justify-center text-purple-500">
                  <Clock size={20} />
                </div>
              </div>
              <div className="bg-slate-800/50 border border-slate-700 p-4 rounded-xl flex items-center justify-between">
                <div>
                  <p className="text-slate-400 text-xs uppercase font-bold">Oil Pressure</p>
                  <p className={`text-2xl font-bold mt-1 ${
                      (sensorHistory[sensorHistory.length - 1]?.oilPressure || 0) < 20 ? 'text-red-500 animate-pulse' : 'text-white'
                  }`}>
                     {sensorHistory[sensorHistory.length - 1]?.oilPressure.toFixed(1)} psi
                  </p>
                </div>
                <div className="w-10 h-10 bg-yellow-500/10 rounded-full flex items-center justify-center text-yellow-500">
                  <Gauge size={20} />
                </div>
              </div>
              
              {/* New Widget: Current RPM */}
              <div className="bg-slate-800/50 border border-slate-700 p-4 rounded-xl flex items-center justify-between">
                <div>
                  <p className="text-slate-400 text-xs uppercase font-bold">Current RPM</p>
                  <p className="text-2xl font-bold text-white mt-1">
                    {Math.round(sensorHistory[sensorHistory.length - 1]?.rpm || 0)}
                  </p>
                </div>
                <div className="w-10 h-10 bg-cyan-500/10 rounded-full flex items-center justify-center text-cyan-500">
                  <TrendingUp size={20} />
                </div>
              </div>

              {/* New Widget: Vibration */}
              <div className="bg-slate-800/50 border border-slate-700 p-4 rounded-xl flex items-center justify-between">
                <div>
                  <p className="text-slate-400 text-xs uppercase font-bold">Vibration</p>
                  <p className="text-2xl font-bold text-white mt-1">
                     {sensorHistory[sensorHistory.length - 1]?.vibration.toFixed(2)}
                  </p>
                </div>
                <div className="w-10 h-10 bg-rose-500/10 rounded-full flex items-center justify-center text-rose-500">
                  <Activity size={20} />
                </div>
              </div>
            </div>

            {/* Main Dashboard Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              
              {/* Left Column: Charts */}
              <div className="lg:col-span-2 space-y-6">
                <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-6">
                  <h3 className="text-lg font-semibold text-white mb-4 flex items-center">
                    <Thermometer className="w-5 h-5 mr-2 text-red-400" /> Engine Temperature Analysis
                  </h3>
                  <EngineTempChart data={sensorHistory} />
                </div>

                {/* New RPM Chart */}
                <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-6">
                  <h3 className="text-lg font-semibold text-white mb-4 flex items-center">
                    <TrendingUp className="w-5 h-5 mr-2 text-cyan-400" /> Engine RPM Analysis
                  </h3>
                  <RpmChart data={sensorHistory} />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                   <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-6">
                    <h3 className="text-sm font-semibold text-white mb-4 flex items-center">
                      <Zap className="w-4 h-4 mr-2 text-blue-400" /> Battery Voltage
                    </h3>
                    <BatteryChart data={sensorHistory} />
                  </div>
                  <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-6">
                    <h3 className="text-sm font-semibold text-white mb-4 flex items-center">
                      <Gauge className="w-4 h-4 mr-2 text-yellow-400" /> Oil Pressure
                    </h3>
                    <OilPressureChart data={sensorHistory} />
                  </div>
                </div>
              </div>

              {/* Right Column: Agent & Controls */}
              <div className="lg:col-span-1 flex flex-col gap-6">
                
                {/* Agent Neural Link (Log) */}
                <div className="bg-black/40 border border-slate-700 rounded-xl p-4 flex flex-col h-64 font-mono text-xs">
                  <h3 className="text-sm font-semibold text-blue-400 mb-2 flex items-center">
                    <Terminal className="w-4 h-4 mr-2" /> Agent Neural Link
                  </h3>
                  <div className="flex-1 overflow-y-auto space-y-2 pr-2 custom-scrollbar">
                    {agentLogs.map((log) => (
                      <div key={log.id} className="flex gap-2 animate-fade-in">
                        <span className="text-slate-500 shrink-0">[{format(log.timestamp, 'HH:mm:ss')}]</span>
                        <span className={`${
                          log.type === 'action' ? 'text-blue-300' : 
                          log.type === 'warning' ? 'text-red-400' :
                          log.type === 'success' ? 'text-emerald-400' :
                          'text-slate-300'
                        }`}>
                          {log.type === 'action' && '> '}
                          {log.message}
                        </span>
                      </div>
                    ))}
                    <div ref={logsEndRef} />
                  </div>
                </div>

                {/* Simulation Playground */}
                <div className="bg-slate-800 border border-slate-700 rounded-xl p-6">
                  <h3 className="text-lg font-semibold text-white mb-4 flex items-center">
                    <Cpu className="w-5 h-5 mr-2 text-orange-400" /> Simulation Playground
                  </h3>
                  <p className="text-xs text-slate-400 mb-4">Inject faults to test Agent response.</p>
                  <div className="grid grid-cols-2 gap-3">
                    <button 
                      onClick={() => {
                        const newMode = simulationMode === 'OVERHEAT' ? 'NORMAL' : 'OVERHEAT';
                        setSimulationMode(newMode);
                        addAgentLog(newMode === 'NORMAL' ? 'Simulation Stopped. Normalizing.' : 'Simulation Started: Engine Overheat', 'warning');
                      }}
                      className={`p-3 rounded-lg text-xs font-bold transition flex flex-col items-center justify-center gap-2 ${
                        simulationMode === 'OVERHEAT' ? 'bg-red-500 text-white animate-pulse' : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                      }`}
                    >
                      <Thermometer size={20} />
                      Overheat
                    </button>
                    <button 
                      onClick={() => {
                        const newMode = simulationMode === 'BATTERY_FAIL' ? 'NORMAL' : 'BATTERY_FAIL';
                        setSimulationMode(newMode);
                        addAgentLog(newMode === 'NORMAL' ? 'Simulation Stopped.' : 'Simulation Started: Voltage Drop', 'warning');
                      }}
                      className={`p-3 rounded-lg text-xs font-bold transition flex flex-col items-center justify-center gap-2 ${
                        simulationMode === 'BATTERY_FAIL' ? 'bg-blue-500 text-white animate-pulse' : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                      }`}
                    >
                      <Battery size={20} />
                      Drain Battery
                    </button>
                  </div>
                  {simulationMode !== 'NORMAL' && (
                     <button 
                       onClick={() => {
                         setSimulationMode('NORMAL');
                         addAgentLog('System Reset. Simulations cleared.', 'success');
                       }}
                       className="w-full mt-3 flex items-center justify-center p-2 bg-slate-700 hover:bg-slate-600 text-slate-300 rounded-lg text-xs font-bold"
                     >
                       <StopCircle size={14} className="mr-2"/> Stop All Simulations
                     </button>
                  )}
                </div>

                {/* Driving Score Widget */}
                <div className="bg-slate-800 border border-slate-700 rounded-xl p-6">
                  <h3 className="text-lg font-semibold text-white mb-4 flex items-center">
                    <Leaf className="w-5 h-5 mr-2 text-green-400" /> Driving Efficiency
                  </h3>
                  <div className="flex items-center justify-between mb-4">
                    <div className="text-3xl font-bold text-white">{drivingScore?.score || '--'} <span className="text-sm font-normal text-slate-400">/ 100</span></div>
                    <span className={`px-2 py-1 rounded text-xs font-bold uppercase ${
                      drivingScore?.label === 'Excellent' ? 'bg-emerald-500/10 text-emerald-400' :
                      drivingScore?.label === 'Good' ? 'bg-blue-500/10 text-blue-400' :
                      drivingScore?.label === 'Fair' ? 'bg-yellow-500/10 text-yellow-400' :
                      'bg-red-500/10 text-red-400'
                    }`}>{drivingScore?.label || 'Calculating...'}</span>
                  </div>
                  <div className="space-y-2 h-24 overflow-y-auto pr-2 custom-scrollbar">
                    {drivingScore?.feedback.map((tip, i) => (
                      <div key={i} className="flex items-start text-xs text-slate-300">
                        <div className={`w-1.5 h-1.5 rounded-full mt-1.5 mr-2 shrink-0 ${
                          drivingScore.score < 80 ? 'bg-orange-400' : 'bg-emerald-400'
                        }`}></div>
                        {tip}
                      </div>
                    ))}
                  </div>
                </div>

                {/* AI Diagnostics Widget */}
                <div className="bg-slate-800 border border-slate-700 rounded-xl p-6 flex-1 flex flex-col">
                  <div className="flex items-center justify-between mb-6">
                    <h3 className="text-lg font-semibold text-white flex items-center">
                      <Zap className="w-5 h-5 mr-2 text-purple-400" /> AI Diagnostics
                    </h3>
                    <button 
                      onClick={handleAnalyze}
                      disabled={isAnalyzing}
                      className={`text-xs px-3 py-1 rounded-full border transition-all ${
                        isAnalyzing 
                          ? 'bg-slate-700 border-slate-600 text-slate-400' 
                          : 'bg-purple-500/10 border-purple-500/30 text-purple-400 hover:bg-purple-500/20'
                      }`}
                    >
                      {isAnalyzing ? 'Scanning...' : 'Run Scan'}
                    </button>
                  </div>

                  {!prediction ? (
                    <div className="flex-1 flex flex-col items-center justify-center text-slate-500 text-center p-4">
                      <div className="w-16 h-16 rounded-full bg-slate-800 mb-4 flex items-center justify-center">
                        <Activity size={32} />
                      </div>
                      <p>AI Agent is monitoring telemetry in the background. Manual analysis available.</p>
                    </div>
                  ) : (
                    <div className="flex-1 animate-fade-in space-y-4">
                      <div className={`p-4 rounded-lg border ${
                        prediction.riskLevel === 'Critical' ? 'bg-red-500/10 border-red-500/30' :
                        prediction.riskLevel === 'High' ? 'bg-orange-500/10 border-orange-500/30' :
                        prediction.riskLevel === 'Medium' ? 'bg-yellow-500/10 border-yellow-500/30' :
                        'bg-emerald-500/10 border-emerald-500/30'
                      }`}>
                        <div className="flex justify-between items-center mb-2">
                          <span className="text-xs font-bold uppercase tracking-wider text-slate-300">Risk Level</span>
                          <span className={`font-bold ${
                            prediction.riskLevel === 'Critical' ? 'text-red-400' :
                            prediction.riskLevel === 'High' ? 'text-orange-400' :
                            prediction.riskLevel === 'Medium' ? 'text-yellow-400' :
                            'text-emerald-400'
                          }`}>{prediction.riskLevel}</span>
                        </div>
                        <p className="text-sm text-slate-300">{prediction.summary}</p>
                      </div>

                      <div className="space-y-3">
                        <p className="text-xs font-bold uppercase text-slate-500">Predicted Failures</p>
                        {prediction.predictedFailures.length === 0 ? (
                          <div className="text-sm text-emerald-400 flex items-center">
                            <CheckCircle size={16} className="mr-2" /> No impending failures detected.
                          </div>
                        ) : (
                          prediction.predictedFailures.map((fail, idx) => (
                            <div key={idx} className="bg-slate-900 p-3 rounded-lg border border-slate-800">
                              <div className="flex justify-between items-center mb-1">
                                <span className="font-semibold text-white">{fail.component}</span>
                                <span className="text-xs font-mono text-red-400">{fail.probability}% Prob</span>
                              </div>
                              <p className="text-xs text-slate-400 mb-2">{fail.description}</p>
                              <button 
                                onClick={() => setIsBookingOpen(true)}
                                className="w-full mt-2 text-xs bg-blue-600/20 hover:bg-blue-600/30 text-blue-400 py-1.5 rounded transition flex items-center justify-center"
                              >
                                Schedule {fail.suggestedAction} <ChevronRight size={12} className="ml-1" />
                              </button>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>

            </div>
          </div>
        )}

        {view === AppView.HISTORY && (
          <div className="max-w-6xl mx-auto space-y-6">
            <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-6">
              <h2 className="text-lg font-semibold text-white mb-4 flex items-center">
                <Calendar className="w-5 h-5 mr-2 text-blue-400" /> Maintenance Schedule
              </h2>
              <div className="relative">
                <div className="absolute left-4 top-0 bottom-0 w-0.5 bg-slate-700"></div>
                <div className="space-y-6 relative">
                  {/* Scheduled Future Item */}
                  <div className="ml-12 relative">
                    <div className="absolute -left-[41px] bg-slate-900 border-2 border-blue-500 w-6 h-6 rounded-full"></div>
                    <div className="bg-slate-800 p-4 rounded-lg border border-slate-700">
                      <div className="flex justify-between items-start">
                        <div>
                          <h4 className="font-bold text-white text-lg">Next Minor Service</h4>
                          <p className="text-slate-400 text-sm">Est. Date: {format(addMonths(new Date(), 3), 'MMM d, yyyy')}</p>
                        </div>
                        <span className="bg-blue-500/10 text-blue-400 px-2 py-1 rounded text-xs font-bold uppercase">Upcoming</span>
                      </div>
                      <p className="mt-2 text-sm text-slate-300">Oil change, tire rotation, and fluid check.</p>
                      <button 
                        onClick={() => setIsBookingOpen(true)}
                        className="mt-3 text-sm text-blue-400 hover:text-blue-300 font-medium flex items-center"
                      >
                        Pre-book this service <ChevronRight size={14} className="ml-1" />
                      </button>
                    </div>
                  </div>

                  {maintenanceRecords.map(record => (
                    <div key={record.id} className="ml-12 relative">
                      <div className={`absolute -left-[41px] w-6 h-6 rounded-full border-2 ${
                        record.status === 'Completed' ? 'bg-slate-900 border-emerald-500' : 'bg-slate-900 border-slate-500'
                      }`}></div>
                      <div className="bg-slate-800/50 p-4 rounded-lg border border-slate-700 hover:bg-slate-800 transition">
                        <div className="flex flex-col md:flex-row md:justify-between md:items-start gap-2">
                          <div>
                            <div className="flex items-center gap-2">
                              <h4 className="font-bold text-white text-lg">{record.type}</h4>
                              <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                                record.status === 'Completed' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-orange-500/10 text-orange-400'
                              }`}>{record.status}</span>
                            </div>
                            <p className="text-slate-200 font-medium mt-1">{record.description}</p>
                            <div className="flex items-center text-slate-400 text-sm mt-2 gap-4">
                              <span className="flex items-center"><Calendar size={12} className="mr-1"/> {record.date}</span>
                              <span className="flex items-center"><Gauge size={12} className="mr-1"/> {record.mileage.toLocaleString()} km</span>
                              <span className="flex items-center"><FileText size={12} className="mr-1"/> {record.provider}</span>
                            </div>
                          </div>
                          <div className="flex items-center text-slate-300 font-bold bg-slate-900 px-3 py-1 rounded border border-slate-700">
                            <DollarSign size={14} className="mr-1 text-emerald-400" /> {record.cost}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {view === AppView.CHAT && (
          <div className="max-w-4xl mx-auto h-[calc(100vh-140px)] flex flex-col bg-slate-800/50 border border-slate-700 rounded-xl overflow-hidden">
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {chatMessages.map((msg, i) => (
                <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[80%] p-4 rounded-xl ${
                    msg.role === 'user' 
                      ? 'bg-blue-600 text-white rounded-br-none' 
                      : 'bg-slate-700 text-slate-200 rounded-bl-none border border-slate-600'
                  }`}>
                    {msg.role === 'model' && (
                      <div className="flex items-center mb-2 text-xs font-bold text-slate-400 uppercase tracking-wide">
                        <Wrench size={12} className="mr-1" /> AI Mechanic
                      </div>
                    )}
                    <p className="text-sm leading-relaxed whitespace-pre-wrap">{msg.text}</p>
                    <p className={`text-[10px] mt-2 text-right ${msg.role === 'user' ? 'text-blue-200' : 'text-slate-400'}`}>
                      {format(msg.timestamp, 'HH:mm')}
                    </p>
                  </div>
                </div>
              ))}
              {isChatLoading && (
                <div className="flex justify-start animate-pulse">
                  <div className="bg-slate-700 p-4 rounded-xl rounded-bl-none border border-slate-600">
                    <div className="flex space-x-2">
                      <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce"></div>
                      <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce delay-75"></div>
                      <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce delay-150"></div>
                    </div>
                  </div>
                </div>
              )}
              <div ref={chatEndRef} />
            </div>
            
            <div className="p-4 bg-slate-800 border-t border-slate-700">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                  placeholder={`Ask about your ${currentVehicle.name}'s health...`}
                  className="flex-1 bg-slate-900 border border-slate-700 text-white rounded-lg px-4 py-3 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 placeholder-slate-500"
                />
                <button 
                  onClick={handleSendMessage}
                  disabled={isChatLoading || !chatInput.trim()}
                  className="bg-blue-600 hover:bg-blue-500 disabled:bg-slate-700 disabled:text-slate-500 text-white px-4 rounded-lg transition-colors"
                >
                  <Send size={20} />
                </button>
              </div>
            </div>
          </div>
        )}

        <ServiceModal 
          isOpen={isBookingOpen} 
          onClose={() => setIsBookingOpen(false)}
          serviceCenters={MOCK_SERVICE_CENTERS}
          recommendedService={prediction?.predictedFailures[0]?.suggestedAction || "General Maintenance"}
        />

      </main>
    </div>
  );
};

export default App;