import React, { useState } from 'react';
import { ServiceCenter } from '../types';
import { X, CheckCircle, Calendar, MapPin, Star } from 'lucide-react';

interface ServiceModalProps {
  isOpen: boolean;
  onClose: () => void;
  serviceCenters: ServiceCenter[];
  recommendedService: string;
}

const ServiceModal: React.FC<ServiceModalProps> = ({ isOpen, onClose, serviceCenters, recommendedService }) => {
  const [selectedCenter, setSelectedCenter] = useState<string | null>(null);
  const [selectedSlot, setSelectedSlot] = useState<string | null>(null);
  const [isBooked, setIsBooked] = useState(false);

  if (!isOpen) return null;

  const handleBook = () => {
    setIsBooked(true);
    setTimeout(() => {
      setIsBooked(false);
      setSelectedCenter(null);
      setSelectedSlot(null);
      onClose();
    }, 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="bg-slate-900 border border-slate-700 rounded-xl shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="p-6 border-b border-slate-800 flex justify-between items-center bg-slate-800/50">
          <div>
            <h2 className="text-xl font-semibold text-white">Schedule Service</h2>
            <p className="text-sm text-slate-400 mt-1">Recommended: <span className="text-blue-400 font-medium">{recommendedService}</span></p>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white transition">
            <X size={24} />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto flex-1">
          {isBooked ? (
            <div className="h-64 flex flex-col items-center justify-center text-center">
              <CheckCircle size={64} className="text-green-500 mb-4" />
              <h3 className="text-2xl font-bold text-white mb-2">Booking Confirmed!</h3>
              <p className="text-slate-400">Your appointment has been scheduled successfully.</p>
            </div>
          ) : (
            <div className="space-y-6">
              <div>
                <h3 className="text-sm font-medium text-slate-300 uppercase tracking-wider mb-3">Select Service Center</h3>
                <div className="grid gap-4">
                  {serviceCenters.map(center => (
                    <div 
                      key={center.id}
                      onClick={() => setSelectedCenter(center.id)}
                      className={`p-4 rounded-lg border cursor-pointer transition-all flex justify-between items-center ${
                        selectedCenter === center.id 
                          ? 'bg-blue-600/20 border-blue-500' 
                          : 'bg-slate-800/50 border-slate-700 hover:border-slate-600'
                      }`}
                    >
                      <div>
                        <h4 className="font-semibold text-white">{center.name}</h4>
                        <div className="flex items-center text-slate-400 text-sm mt-1">
                          <MapPin size={14} className="mr-1" />
                          {center.address}
                        </div>
                      </div>
                      <div className="flex items-center text-yellow-500">
                        <span className="font-bold mr-1">{center.rating}</span>
                        <Star size={16} fill="currentColor" />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {selectedCenter && (
                <div className="animate-fade-in">
                  <h3 className="text-sm font-medium text-slate-300 uppercase tracking-wider mb-3">Available Slots</h3>
                  <div className="grid grid-cols-3 gap-3">
                    {serviceCenters.find(c => c.id === selectedCenter)?.availableSlots.map(slot => (
                      <button
                        key={slot}
                        onClick={() => setSelectedSlot(slot)}
                        className={`py-2 px-3 rounded text-sm font-medium transition ${
                          selectedSlot === slot
                            ? 'bg-blue-500 text-white'
                            : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                        }`}
                      >
                        {slot}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        {!isBooked && (
          <div className="p-6 border-t border-slate-800 bg-slate-800/30 flex justify-end">
            <button 
              onClick={onClose}
              className="px-4 py-2 text-slate-300 hover:text-white mr-4"
            >
              Cancel
            </button>
            <button
              onClick={handleBook}
              disabled={!selectedCenter || !selectedSlot}
              className={`px-6 py-2 rounded-lg font-semibold flex items-center transition ${
                !selectedCenter || !selectedSlot
                  ? 'bg-slate-700 text-slate-500 cursor-not-allowed'
                  : 'bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-500/20'
              }`}
            >
              <Calendar size={18} className="mr-2" />
              Confirm Booking
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default ServiceModal;