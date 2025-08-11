import React, { useState, useEffect } from 'react';
import { 
  Camera, 
  Square, 
  Database, 
  Brain, 
  Play, 
  Pause, 
  Trash2, 
  Download,
  Settings,
  AlertCircle,
  CheckCircle,
  Clock
} from 'lucide-react';
import { 
  dataCollectionManager, 
  type TrainingData, 
  type DatasetInfo 
} from '../utils/dataCollection';
import { 
  customModelTrainer, 
  type TrainingConfig, 
  type TrainingProgress,
  type CustomModel 
} from '../utils/customModelTraining';

interface DataCollectionPanelProps {
  videoRef: React.RefObject<HTMLVideoElement>;
  detections: Array<{
    class: string;
    score: number;
    bbox: [number, number, number, number];
  }>;
  onDataCollected?: (data: TrainingData) => void;
}

const DataCollectionPanel: React.FC<DataCollectionPanelProps> = ({
  videoRef,
  detections,
  onDataCollected
}) => {
  const [isCollecting, setIsCollecting] = useState(false);
  const [datasets, setDatasets] = useState<DatasetInfo[]>([]);
  const [selectedDataset, setSelectedDataset] = useState<string | null>(null);
  const [customModels, setCustomModels] = useState<CustomModel[]>([]);
  const [showNewDatasetModal, setShowNewDatasetModal] = useState(false);
  const [showTrainingModal, setShowTrainingModal] = useState(false);
  const [trainingProgress, setTrainingProgress] = useState<TrainingProgress | null>(null);
  const [isTraining, setIsTraining] = useState(false);
  
  // Form states
  const [datasetName, setDatasetName] = useState('');
  const [datasetDescription, setDatasetDescription] = useState('');
  const [modelName, setModelName] = useState('');
  const [trainingConfig, setTrainingConfig] = useState<TrainingConfig>({
    epochs: 10,
    batchSize: 8,
    learningRate: 0.001,
    inputSize: [320, 320],
    validationSplit: 0.2,
    augmentation: true
  });

  // Load datasets and models on mount
  useEffect(() => {
    loadDatasets();
    loadCustomModels();
  }, []);

  const loadDatasets = () => {
    const loadedDatasets = dataCollectionManager.getDatasets();
    setDatasets(loadedDatasets);
  };

  const loadCustomModels = () => {
    const loadedModels = customModelTrainer.getTrainedModels();
    setCustomModels(loadedModels);
  };

  const startDataCollection = () => {
    if (!datasetName.trim()) {
      alert('Please enter a dataset name');
      return;
    }

    const datasetId = dataCollectionManager.startCollection(
      datasetName,
      datasetDescription,
      onDataCollected
    );
    
    setSelectedDataset(datasetId);
    setIsCollecting(true);
    setShowNewDatasetModal(false);
    setDatasetName('');
    setDatasetDescription('');
    
    // Start automatic frame capture
    startFrameCapture();
  };

  const stopDataCollection = () => {
    dataCollectionManager.stopCollection();
    setIsCollecting(false);
    setSelectedDataset(null);
  };

  const startFrameCapture = () => {
    if (!videoRef.current) return;

    const captureInterval = setInterval(async () => {
      if (!isCollecting || !videoRef.current) {
        clearInterval(captureInterval);
        return;
      }

      // Convert detections to annotations
      const annotations = detections.map(detection => ({
        id: Date.now().toString(),
        label: detection.class,
        bbox: detection.bbox,
        confidence: detection.score,
        isManual: false
      }));

      // Capture frame with annotations
      await dataCollectionManager.captureFrame(
        videoRef.current,
        annotations,
        []
      );
    }, 2000); // Capture every 2 seconds
  };

  const startTraining = async () => {
    if (!selectedDataset || !modelName.trim()) {
      alert('Please select a dataset and enter a model name');
      return;
    }

    const trainingData = dataCollectionManager.getTrainingData(selectedDataset);
    if (trainingData.length === 0) {
      alert('No training data available. Please collect some data first.');
      return;
    }

    setIsTraining(true);
    setShowTrainingModal(false);
    setModelName('');

    try {
      const modelId = Date.now().toString();
      
      await customModelTrainer.trainModel(
        modelId,
        modelName,
        selectedDataset,
        trainingData,
        trainingConfig,
        (progress) => {
          setTrainingProgress(progress);
        },
        (model) => {
          console.log('Training completed:', model);
          setIsTraining(false);
          setTrainingProgress(null);
          loadCustomModels();
        },
        (error) => {
          console.error('Training failed:', error);
          setIsTraining(false);
          setTrainingProgress(null);
          alert(`Training failed: ${error}`);
        }
      );
    } catch (error) {
      console.error('Training error:', error);
      setIsTraining(false);
      setTrainingProgress(null);
    }
  };

  const deleteDataset = (datasetId: string) => {
    if (confirm('Are you sure you want to delete this dataset? This action cannot be undone.')) {
      dataCollectionManager.deleteDataset(datasetId);
      loadDatasets();
    }
  };

  const deleteModel = (modelId: string) => {
    if (confirm('Are you sure you want to delete this model? This action cannot be undone.')) {
      customModelTrainer.deleteModel(modelId);
      loadCustomModels();
    }
  };

  const exportDataset = (datasetId: string) => {
    const exportData = dataCollectionManager.exportDataset(datasetId);
    if (exportData) {
      const blob = new Blob([JSON.stringify(exportData, null, 2)], {
        type: 'application/json'
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `dataset_${datasetId}.json`;
      a.click();
      URL.revokeObjectURL(url);
    }
  };

  const getCollectionStatus = () => {
    return dataCollectionManager.getCollectionStatus();
  };

  const status = getCollectionStatus();

  return (
    <div className="bg-white/10 backdrop-blur-sm rounded-2xl border border-white/20 p-6">
      <div className="flex items-center gap-3 mb-6">
        <div className="p-2 bg-purple-500 rounded-lg">
          <Database className="w-6 h-6 text-white" />
        </div>
        <div>
          <h2 className="text-xl font-bold text-white">Data Collection & Training</h2>
          <p className="text-purple-200">Collect data and train custom models</p>
        </div>
      </div>

      {/* Collection Status */}
      <div className="mb-6">
        <div className="flex items-center justify-between p-4 bg-white/5 rounded-xl">
          <div className="flex items-center gap-3">
            <div className={`w-3 h-3 rounded-full ${
              isCollecting ? 'bg-green-400 animate-pulse' : 'bg-gray-400'
            }`} />
            <span className="text-white font-medium">
              {isCollecting ? 'Collecting Data' : 'Not Collecting'}
            </span>
          </div>
          <div className="text-white/70 text-sm">
            {status.totalCaptured} frames captured
          </div>
        </div>
      </div>

      {/* Collection Controls */}
      <div className="mb-6">
        {!isCollecting ? (
          <button
            onClick={() => setShowNewDatasetModal(true)}
            className="w-full bg-purple-600 hover:bg-purple-700 text-white font-medium py-3 px-4 rounded-xl transition-colors flex items-center justify-center gap-2"
          >
            <Camera className="w-5 h-5" />
            Start Data Collection
          </button>
        ) : (
          <button
            onClick={stopDataCollection}
            className="w-full bg-red-600 hover:bg-red-700 text-white font-medium py-3 px-4 rounded-xl transition-colors flex items-center justify-center gap-2"
          >
            <Pause className="w-5 h-5" />
            Stop Collection
          </button>
        )}
      </div>

      {/* Datasets */}
      <div className="mb-6">
        <h3 className="text-lg font-semibold text-white mb-3 flex items-center gap-2">
          <Database className="w-5 h-5" />
          Datasets ({datasets.length})
        </h3>
        
        {datasets.length === 0 ? (
          <div className="text-white/70 text-center py-8">
            <Database className="w-12 h-12 mx-auto mb-3 opacity-50" />
            <p>No datasets yet. Start collecting data to create your first dataset.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {datasets.map(dataset => (
              <div key={dataset.id} className="bg-white/5 rounded-xl p-4">
                <div className="flex items-center justify-between mb-2">
                  <h4 className="font-medium text-white">{dataset.name}</h4>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => exportDataset(dataset.id)}
                      className="p-1 text-blue-400 hover:text-blue-300"
                      title="Export Dataset"
                    >
                      <Download className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => deleteDataset(dataset.id)}
                      className="p-1 text-red-400 hover:text-red-300"
                      title="Delete Dataset"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                <div className="text-white/70 text-sm mb-3">
                  {dataset.description || 'No description'}
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-white/60">
                    {dataset.totalImages} images, {dataset.totalAnnotations} annotations
                  </span>
                  <span className="text-white/60">
                    {new Date(dataset.updatedAt).toLocaleDateString()}
                  </span>
                </div>
                <div className="mt-3">
                  <button
                    onClick={() => {
                      setSelectedDataset(dataset.id);
                      setShowTrainingModal(true);
                    }}
                    className="bg-blue-600 hover:bg-blue-700 text-white text-sm px-3 py-1 rounded-lg transition-colors flex items-center gap-1"
                  >
                    <Brain className="w-4 h-4" />
                    Train Model
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Custom Models */}
      <div>
        <h3 className="text-lg font-semibold text-white mb-3 flex items-center gap-2">
          <Brain className="w-5 h-5" />
          Custom Models ({customModels.length})
        </h3>
        
        {customModels.length === 0 ? (
          <div className="text-white/70 text-center py-8">
            <Brain className="w-12 h-12 mx-auto mb-3 opacity-50" />
            <p>No custom models yet. Train a model on your collected data.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {customModels.map(model => (
              <div key={model.id} className="bg-white/5 rounded-xl p-4">
                <div className="flex items-center justify-between mb-2">
                  <h4 className="font-medium text-white">{model.name}</h4>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => deleteModel(model.id)}
                      className="p-1 text-red-400 hover:text-red-300"
                      title="Delete Model"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                <div className="text-white/70 text-sm mb-3">
                  {model.classes.join(', ')} ({model.classes.length} classes)
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-white/60">
                    Accuracy: {Math.round(model.metrics.finalAccuracy * 100)}%
                  </span>
                  <span className="text-white/60">
                    {new Date(model.updatedAt).toLocaleDateString()}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* New Dataset Modal */}
      {showNewDatasetModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="bg-gray-800 rounded-2xl p-6 w-full max-w-md">
            <h3 className="text-xl font-bold text-white mb-4">Start New Dataset</h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-white text-sm font-medium mb-2">
                  Dataset Name
                </label>
                <input
                  type="text"
                  value={datasetName}
                  onChange={(e) => setDatasetName(e.target.value)}
                  className="w-full bg-gray-700 text-white rounded-lg px-3 py-2 border border-gray-600 focus:border-purple-500 focus:outline-none"
                  placeholder="e.g., My Objects Dataset"
                />
              </div>
              
              <div>
                <label className="block text-white text-sm font-medium mb-2">
                  Description (Optional)
                </label>
                <textarea
                  value={datasetDescription}
                  onChange={(e) => setDatasetDescription(e.target.value)}
                  className="w-full bg-gray-700 text-white rounded-lg px-3 py-2 border border-gray-600 focus:border-purple-500 focus:outline-none"
                  rows={3}
                  placeholder="Describe what objects you're collecting..."
                />
              </div>
            </div>
            
            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setShowNewDatasetModal(false)}
                className="flex-1 bg-gray-600 hover:bg-gray-700 text-white py-2 px-4 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={startDataCollection}
                className="flex-1 bg-purple-600 hover:bg-purple-700 text-white py-2 px-4 rounded-lg transition-colors"
              >
                Start Collection
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Training Modal */}
      {showTrainingModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="bg-gray-800 rounded-2xl p-6 w-full max-w-md">
            <h3 className="text-xl font-bold text-white mb-4">Train Custom Model</h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-white text-sm font-medium mb-2">
                  Model Name
                </label>
                <input
                  type="text"
                  value={modelName}
                  onChange={(e) => setModelName(e.target.value)}
                  className="w-full bg-gray-700 text-white rounded-lg px-3 py-2 border border-gray-600 focus:border-purple-500 focus:outline-none"
                  placeholder="e.g., My Custom Detector"
                />
              </div>
              
              <div>
                <label className="block text-white text-sm font-medium mb-2">
                  Epochs
                </label>
                <input
                  type="number"
                  value={trainingConfig.epochs}
                  onChange={(e) => setTrainingConfig(prev => ({ ...prev, epochs: parseInt(e.target.value) }))}
                  className="w-full bg-gray-700 text-white rounded-lg px-3 py-2 border border-gray-600 focus:border-purple-500 focus:outline-none"
                  min="1"
                  max="100"
                />
              </div>
              
              <div>
                <label className="block text-white text-sm font-medium mb-2">
                  Learning Rate
                </label>
                <input
                  type="number"
                  step="0.0001"
                  value={trainingConfig.learningRate}
                  onChange={(e) => setTrainingConfig(prev => ({ ...prev, learningRate: parseFloat(e.target.value) }))}
                  className="w-full bg-gray-700 text-white rounded-lg px-3 py-2 border border-gray-600 focus:border-purple-500 focus:outline-none"
                  min="0.0001"
                  max="0.1"
                />
              </div>
            </div>
            
            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setShowTrainingModal(false)}
                className="flex-1 bg-gray-600 hover:bg-gray-700 text-white py-2 px-4 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={startTraining}
                className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-2 px-4 rounded-lg transition-colors"
              >
                Start Training
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Training Progress Modal */}
      {isTraining && trainingProgress && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="bg-gray-800 rounded-2xl p-6 w-full max-w-md">
            <h3 className="text-xl font-bold text-white mb-4">Training Model</h3>
            
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-white">Progress:</span>
                <span className="text-white font-medium">
                  {trainingProgress.epoch} / {trainingProgress.totalEpochs}
                </span>
              </div>
              
              <div className="w-full bg-gray-700 rounded-full h-2">
                <div 
                  className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                  style={{ width: `${(trainingProgress.epoch / trainingProgress.totalEpochs) * 100}%` }}
                />
              </div>
              
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-white/70">Loss:</span>
                  <span className="text-white ml-2">{trainingProgress.loss.toFixed(4)}</span>
                </div>
                <div>
                  <span className="text-white/70">Accuracy:</span>
                  <span className="text-white ml-2">{(trainingProgress.accuracy * 100).toFixed(1)}%</span>
                </div>
                <div>
                  <span className="text-white/70">Val Loss:</span>
                  <span className="text-white ml-2">{trainingProgress.validationLoss.toFixed(4)}</span>
                </div>
                <div>
                  <span className="text-white/70">Val Accuracy:</span>
                  <span className="text-white ml-2">{(trainingProgress.validationAccuracy * 100).toFixed(1)}%</span>
                </div>
              </div>
              
              <div className="text-center text-white/70 text-sm">
                <Clock className="w-4 h-4 inline mr-1" />
                ETA: {Math.round(trainingProgress.eta / 60)} minutes
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DataCollectionPanel;
