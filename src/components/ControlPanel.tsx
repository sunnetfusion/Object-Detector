import React from 'react';
import { Play, Pause, Square, Settings, Eye, EyeOff } from 'lucide-react';

interface ControlPanelProps {
  isDetecting: boolean;
  onToggleDetection: () => void;
  detectionInterval: number;
  onIntervalChange: (interval: number) => void;
  showBoundingBoxes: boolean;
  onToggleBoundingBoxes: (show: boolean) => void;
  confidenceThreshold: number;
  onConfidenceChange: (threshold: number) => void;
  disabled: boolean;
}

/**
 * ControlPanel component provides user controls for detection settings
 */
const ControlPanel: React.FC<ControlPanelProps> = ({
  isDetecting,
  onToggleDetection,
  detectionInterval,
  onIntervalChange,
  showBoundingBoxes,
  onToggleBoundingBoxes,
  confidenceThreshold,
  onConfidenceChange,
  disabled
}) => {
  return (
    <div className="bg-white/10 backdrop-blur-sm rounded-2xl border border-white/20 p-6">
      <div className="flex items-center gap-3 mb-6">
        <div className="p-2 bg-purple-500 rounded-lg">
          <Settings className="w-5 h-5 text-white" />
        </div>
        <h2 className="text-xl font-semibold text-white">Controls</h2>
      </div>

      <div className="space-y-6">
        {/* Detection toggle */}
        <div>
          <button
            onClick={onToggleDetection}
            disabled={disabled}
            className={`w-full flex items-center justify-center gap-3 px-6 py-3 rounded-xl font-medium transition-all duration-200 ${
              disabled 
                ? 'bg-gray-600 text-gray-400 cursor-not-allowed' 
                : isDetecting
                ? 'bg-red-500 hover:bg-red-600 text-white shadow-lg shadow-red-500/25'
                : 'bg-green-500 hover:bg-green-600 text-white shadow-lg shadow-green-500/25'
            }`}
          >
            {isDetecting ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
            {isDetecting ? 'Stop Detection' : 'Start Detection'}
          </button>
        </div>

        {/* Detection interval */}
        <div>
          <label className="block text-white font-medium mb-3">
            Detection Speed
          </label>
          <div className="space-y-3">
            <input
              type="range"
              min={50}
              max={1000}
              step={50}
              value={detectionInterval}
              onChange={(e) => onIntervalChange(Number(e.target.value))}
              disabled={disabled}
              className="w-full h-2 bg-white/20 rounded-lg appearance-none cursor-pointer disabled:cursor-not-allowed"
            />
            <div className="flex justify-between text-sm text-white/70">
              <span>Fast (50ms)</span>
              <span className="text-white font-medium">
                {detectionInterval}ms
              </span>
              <span>Slow (1000ms)</span>
            </div>
          </div>
        </div>

        {/* Confidence threshold */}
        <div>
          <label className="block text-white font-medium mb-3">
            Detection Sensitivity
          </label>
          <div className="space-y-3">
            <input
              type="range"
              min={0.1}
              max={0.9}
              step={0.05}
              value={confidenceThreshold}
              onChange={(e) => onConfidenceChange(Number(e.target.value))}
              disabled={disabled}
              className="w-full h-2 bg-white/20 rounded-lg appearance-none cursor-pointer disabled:cursor-not-allowed"
            />
            <div className="flex justify-between text-sm text-white/70">
              <span>More Objects (10%)</span>
              <span className="text-white font-medium">
                {Math.round(confidenceThreshold * 100)}%
              </span>
              <span>Fewer Objects (90%)</span>
            </div>
          </div>
        </div>

        {/* Bounding boxes toggle */}
        <div>
          <button
            onClick={() => onToggleBoundingBoxes(!showBoundingBoxes)}
            disabled={disabled}
            className={`w-full flex items-center justify-center gap-3 px-6 py-3 rounded-xl font-medium transition-all duration-200 ${
              disabled 
                ? 'bg-gray-600 text-gray-400 cursor-not-allowed' 
                : showBoundingBoxes
                ? 'bg-blue-500 hover:bg-blue-600 text-white shadow-lg shadow-blue-500/25'
                : 'bg-gray-500 hover:bg-gray-600 text-white shadow-lg shadow-gray-500/25'
            }`}
          >
            {showBoundingBoxes ? <Eye className="w-5 h-5" /> : <EyeOff className="w-5 h-5" />}
            {showBoundingBoxes ? 'Hide Boxes' : 'Show Boxes'}
          </button>
        </div>

        {/* Performance tip */}
        <div className="bg-blue-500/10 border border-blue-500/20 rounded-xl p-4">
          <p className="text-blue-200 text-sm">
            <strong>Tip:</strong> Increase detection interval (slower speed) 
            for better performance on lower-end devices.
          </p>
        </div>
      </div>
    </div>
  );
};

export default ControlPanel;