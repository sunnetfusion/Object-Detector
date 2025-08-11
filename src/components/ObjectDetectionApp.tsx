import React, { useState, useRef, useEffect } from 'react';
import { Camera, Square, Activity, AlertCircle, Settings, Database } from 'lucide-react';
import WebcamStream from './WebcamStream';
import DetectionCanvas from './DetectionCanvas';
import ControlPanel from './ControlPanel';
import StatsPanel from './StatsPanel';
import VoiceInteraction from './VoiceInteraction';
import DataCollectionPanel from './DataCollectionPanel';
import { loadModel, detectObjectsEnhanced, optimizePerformance } from '../utils/objectDetection';
import type { Detection, ModelState } from '../types/detection';

const ObjectDetectionApp: React.FC = () => {
  // State management for model, video, and detections
  const [modelState, setModelState] = useState<ModelState>({ 
    isLoading: true, 
    isLoaded: false, 
    error: null 
  });
  const [isVideoReady, setIsVideoReady] = useState(false);
  const [detections, setDetections] = useState<Detection[]>([]);
  const [isDetecting, setIsDetecting] = useState(false);
  const [detectionInterval, setDetectionInterval] = useState(200);
  const [showBoundingBoxes, setShowBoundingBoxes] = useState(true);
  const [voiceEnabled, setVoiceEnabled] = useState(false);
  const [showDataCollection, setShowDataCollection] = useState(false);
  const [detectionStats, setDetectionStats] = useState({
    objectsDetected: 0,
    fps: 0,
    avgConfidence: 0
  });

  // Refs for video and canvas elements
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const modelRef = useRef<any>(null);
  const detectionLoopRef = useRef<NodeJS.Timeout | null>(null);
  const fpsCounterRef = useRef({ frames: 0, lastTime: Date.now() });

  // Load TensorFlow.js model on component mount
  useEffect(() => {
    const initializeModel = async () => {
      try {
        setModelState({ isLoading: true, isLoaded: false, error: null });
        
        // Add timeout for model loading
        const modelLoadPromise = loadModel();
        const timeoutPromise = new Promise((_, reject) => {
          setTimeout(() => reject(new Error('Model loading timeout after 60 seconds')), 60000);
        });
        
        const model = await Promise.race([modelLoadPromise, timeoutPromise]) as any;
        modelRef.current = model;
        
        // Warm up the model for better performance
        await optimizePerformance.warmUpModel(model);
        
        // Set optimal detection interval based on device performance
        setDetectionInterval(optimizePerformance.getOptimalInterval());
        
        setModelState({ isLoading: false, isLoaded: true, error: null });
      } catch (error) {
        console.error('Failed to load model:', error);
        setModelState({ 
          isLoading: false, 
          isLoaded: false, 
          error: error instanceof Error ? error.message : 'Failed to load object detection model. Please refresh and try again.'
        });
      }
    };

    initializeModel();

    // Cleanup on unmount
    return () => {
      if (detectionLoopRef.current) {
        clearInterval(detectionLoopRef.current);
      }
    };
  }, []);

  // Start/stop detection loop based on conditions
  useEffect(() => {
    if (modelState.isLoaded && isVideoReady && isDetecting && modelRef.current && videoRef.current) {
      startDetectionLoop();
    } else {
      stopDetectionLoop();
    }

    return () => stopDetectionLoop();
  }, [modelState.isLoaded, isVideoReady, isDetecting, detectionInterval]);

  /**
   * Start the detection loop that continuously analyzes video frames
   */
  const startDetectionLoop = () => {
    if (detectionLoopRef.current) {
      clearInterval(detectionLoopRef.current);
    }

    detectionLoopRef.current = setInterval(async () => {
      if (!videoRef.current || !modelRef.current || !canvasRef.current) return;

      try {
        const predictions = await detectObjectsEnhanced(modelRef.current, videoRef.current);
        setDetections(predictions);
        updateDetectionStats(predictions);
      } catch (error) {
        console.error('Detection error:', error);
      }
    }, detectionInterval);
  };

  /**
   * Stop the detection loop
   */
  const stopDetectionLoop = () => {
    if (detectionLoopRef.current) {
      clearInterval(detectionLoopRef.current);
      detectionLoopRef.current = null;
    }
  };

  /**
   * Update performance statistics
   */
  const updateDetectionStats = (predictions: Detection[]) => {
    const now = Date.now();
    const counter = fpsCounterRef.current;
    counter.frames++;

    // Calculate FPS every second
    if (now - counter.lastTime >= 1000) {
      const fps = Math.round((counter.frames * 1000) / (now - counter.lastTime));
      counter.frames = 0;
      counter.lastTime = now;

      // Calculate average confidence
      const avgConfidence = predictions.length > 0 
        ? Math.round((predictions.reduce((sum, det) => sum + det.score, 0) / predictions.length) * 100)
        : 0;

      setDetectionStats({
        objectsDetected: predictions.length,
        fps,
        avgConfidence
      });
    }
  };

  /**
   * Toggle object detection on/off
   */
  const toggleDetection = () => {
    setIsDetecting(!isDetecting);
  };

  /**
   * Handle camera initialization success
   */
  const handleCameraReady = () => {
    setIsVideoReady(true);
  };

  /**
   * Handle camera errors
   */
  const handleCameraError = (error: string) => {
    console.error('Camera error:', error);
  };

  return (
    <div className="min-h-screen p-4">
      {/* Header */}
      <div className="max-w-7xl mx-auto mb-6">
        <div className="bg-white/10 backdrop-blur-sm rounded-2xl border border-white/20 p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-500 rounded-lg">
                <Camera className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-white">Object Detection AI</h1>
                <p className="text-blue-200">Real-time detection using TensorFlow.js COCO-SSD</p>
              </div>
            </div>
            
            {/* Status indicators */}
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <div className={`w-3 h-3 rounded-full ${
                  modelState.isLoaded ? 'bg-green-400 animate-pulse' : 
                  modelState.isLoading ? 'bg-yellow-400 animate-pulse' : 'bg-red-400'
                }`} />
                <span className="text-white text-sm">
                  {modelState.isLoading ? 'Loading Model...' : 
                   modelState.isLoaded ? 'Model Ready' : 'Model Error'}
                </span>
              </div>
              
              {isVideoReady && (
                <div className="flex items-center gap-2">
                  <div className={`w-3 h-3 rounded-full ${isDetecting ? 'bg-green-400 animate-pulse' : 'bg-gray-400'}`} />
                  <span className="text-white text-sm">
                    {isDetecting ? 'Detecting' : 'Paused'}
                  </span>
                </div>
              )}
              
              <button
                onClick={() => setShowDataCollection(!showDataCollection)}
                className={`p-2 rounded-lg transition-colors ${
                  showDataCollection ? 'bg-purple-600 text-white' : 'bg-white/10 text-white/70 hover:bg-white/20'
                }`}
                title="Data Collection & Training"
              >
                <Database className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Error display */}
      {modelState.error && (
        <div className="max-w-7xl mx-auto mb-6">
          <div className="bg-red-500/10 backdrop-blur-sm rounded-2xl border border-red-500/20 p-6">
            <div className="flex items-center gap-3 text-red-300">
              <AlertCircle className="w-6 h-6 flex-shrink-0" />
              <p>{modelState.error}</p>
            </div>
          </div>
        </div>
      )}

      {/* Main content */}
      <div className="max-w-7xl mx-auto">
        <div className="grid lg:grid-cols-5 gap-6">
          {/* Video and detection area */}
          <div className="lg:col-span-3 lg:col-start-1">
            <div className="bg-white/10 backdrop-blur-sm rounded-2xl border border-white/20 p-6">
              <div className="relative">
                {/* Video stream */}
                <WebcamStream
                  ref={videoRef}
                  onReady={handleCameraReady}
                  onError={handleCameraError}
                />
                
                {/* Detection canvas overlay */}
                {showBoundingBoxes && isVideoReady && (
                  <DetectionCanvas
                    ref={canvasRef}
                    videoRef={videoRef}
                    detections={detections}
                  />
                )}
                
                {/* Loading overlay */}
                {(modelState.isLoading || !isVideoReady) && (
                  <div className="absolute inset-0 bg-black/50 backdrop-blur-sm rounded-xl flex items-center justify-center">
                    <div className="text-center text-white">
                      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white mx-auto mb-4"></div>
                      <p className="text-lg font-medium">
                        {modelState.isLoading ? 'Loading AI Model...' : 'Initializing Camera...'}
                      </p>
                      <p className="text-sm text-white/70 mt-2">
                        {modelState.isLoading ? 'This may take a few moments' : 'Please allow camera access'}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Control panel */}
          <div className="lg:col-span-2 space-y-6">
            <ControlPanel
              isDetecting={isDetecting}
              onToggleDetection={toggleDetection}
              detectionInterval={detectionInterval}
              onIntervalChange={setDetectionInterval}
              showBoundingBoxes={showBoundingBoxes}
              onToggleBoundingBoxes={setShowBoundingBoxes}
              disabled={!modelState.isLoaded || !isVideoReady}
            />
            
            <StatsPanel
              stats={detectionStats}
              detections={detections}
            />
            
            <VoiceInteraction
              detections={detections}
              isEnabled={voiceEnabled}
              onToggle={setVoiceEnabled}
            />
            
            {showDataCollection && (
              <DataCollectionPanel
                videoRef={videoRef}
                detections={detections}
                onDataCollected={(data) => {
                  console.log('Data collected:', data);
                }}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ObjectDetectionApp;