import React from 'react';
import { Activity, Target, Percent, Eye } from 'lucide-react';
import type { Detection } from '../types/detection';

interface StatsPanelProps {
  stats: {
    objectsDetected: number;
    fps: number;
    avgConfidence: number;
  };
  detections: Detection[];
}

/**
 * StatsPanel component displays real-time detection statistics
 */
const StatsPanel: React.FC<StatsPanelProps> = ({ stats, detections }) => {
  // Get unique object classes from current detections
  const uniqueClasses = Array.from(new Set(detections.map(d => d.class)));

  return (
    <div className="bg-white/10 backdrop-blur-sm rounded-2xl border border-white/20 p-6">
      <div className="flex items-center gap-3 mb-6">
        <div className="p-2 bg-green-500 rounded-lg">
          <Activity className="w-5 h-5 text-white" />
        </div>
        <h2 className="text-xl font-semibold text-white">Statistics</h2>
      </div>

      <div className="space-y-4">
        {/* Performance metrics */}
        <div className="grid grid-cols-2 gap-4">
          <div className="bg-white/5 rounded-xl p-4 text-center">
            <div className="flex items-center justify-center gap-2 mb-2">
              <Target className="w-4 h-4 text-blue-400" />
              <span className="text-white/70 text-sm">Objects</span>
            </div>
            <div className="text-2xl font-bold text-white">{stats.objectsDetected}</div>
          </div>

          <div className="bg-white/5 rounded-xl p-4 text-center">
            <div className="flex items-center justify-center gap-2 mb-2">
              <Activity className="w-4 h-4 text-green-400" />
              <span className="text-white/70 text-sm">FPS</span>
            </div>
            <div className="text-2xl font-bold text-white">{stats.fps}</div>
          </div>
        </div>

        <div className="bg-white/5 rounded-xl p-4 text-center">
          <div className="flex items-center justify-center gap-2 mb-2">
            <Percent className="w-4 h-4 text-purple-400" />
            <span className="text-white/70 text-sm">Avg Confidence</span>
          </div>
          <div className="text-2xl font-bold text-white">{stats.avgConfidence}%</div>
          <div className="w-full bg-white/20 rounded-full h-2 mt-2">
            <div 
              className="bg-gradient-to-r from-purple-400 to-purple-600 h-2 rounded-full transition-all duration-300"
              style={{ width: `${stats.avgConfidence}%` }}
            />
          </div>
        </div>

        {/* Detected objects list */}
        <div>
          <div className="flex items-center gap-2 mb-3">
            <Eye className="w-4 h-4 text-yellow-400" />
            <span className="text-white font-medium">Detected Objects</span>
          </div>
          
          {uniqueClasses.length > 0 ? (
            <div className="space-y-2 max-h-32 overflow-y-auto">
              {uniqueClasses.map((className, index) => {
                const classDetections = detections.filter(d => d.class === className);
                const avgScore = Math.round(
                  (classDetections.reduce((sum, d) => sum + d.score, 0) / classDetections.length) * 100
                );
                
                return (
                  <div 
                    key={className} 
                    className="bg-white/5 rounded-lg p-3 flex items-center justify-between"
                  >
                    <span className="text-white capitalize">{className}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-white/70 text-sm">{classDetections.length}x</span>
                      <span className="text-green-400 text-sm font-medium">{avgScore}%</span>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="bg-white/5 rounded-lg p-4 text-center">
              <p className="text-white/70 text-sm">No objects detected</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default StatsPanel;