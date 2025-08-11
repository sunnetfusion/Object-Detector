import { CustomModelTrainer, type TrainingConfig, type TrainingProgress, type CustomModel } from '../customModelTraining';
import { type TrainingData, type DatasetInfo } from '../dataCollection';

// Mock TensorFlow.js
jest.mock('@tensorflow/tfjs', () => ({
  sequential: jest.fn(() => ({
    compile: jest.fn(),
    fit: jest.fn(),
    predict: jest.fn()
  })),
  layers: {
    conv2d: jest.fn(),
    maxPooling2d: jest.fn(),
    flatten: jest.fn(),
    dense: jest.fn(),
    dropout: jest.fn()
  },
  train: {
    adam: jest.fn()
  },
  losses: {
    binaryCrossentropy: jest.fn(),
    meanSquaredError: jest.fn()
  },
  browser: {
    fromPixels: jest.fn()
  },
  image: {
    resizeBilinear: jest.fn()
  },
  tidy: jest.fn((fn) => fn()),
  tensor4d: jest.fn(),
  tensor2d: jest.fn(),
  loadLayersModel: jest.fn()
}));

// Mock localStorage
const localStorageMock = {
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
  clear: jest.fn(),
  length: 0,
  key: jest.fn()
};
Object.defineProperty(window, 'localStorage', {
  value: localStorageMock
});

describe('CustomModelTrainer', () => {
  let customModelTrainer: CustomModelTrainer;

  beforeEach(() => {
    customModelTrainer = new CustomModelTrainer();
    jest.clearAllMocks();
  });

  describe('createModel', () => {
    it('should create a model with correct architecture', async () => {
      const datasetInfo: DatasetInfo = {
        id: 'test-id',
        name: 'Test Dataset',
        description: 'Test description',
        createdAt: Date.now(),
        updatedAt: Date.now(),
        totalImages: 10,
        totalAnnotations: 20,
        classes: ['person', 'car'],
        split: { train: 0.7, validation: 0.2, test: 0.1 }
      };

      const config: TrainingConfig = {
        epochs: 10,
        batchSize: 8,
        learningRate: 0.001,
        inputSize: [320, 320],
        validationSplit: 0.2,
        augmentation: true
      };

      const model = await customModelTrainer.createModel(datasetInfo, config);

      expect(model).toBeDefined();
      expect(model.compile).toHaveBeenCalled();
    });
  });

  describe('trainModel', () => {
    it('should start training with valid parameters', async () => {
      const modelId = 'test-model-id';
      const modelName = 'Test Model';
      const datasetId = 'test-dataset-id';
      
      const trainingData: TrainingData[] = [
        {
          id: '1',
          imageData: 'data:image/jpeg;base64,test',
          annotations: [
            {
              id: '1',
              label: 'person',
              bbox: [100, 100, 200, 300],
              confidence: 0.8,
              isManual: false
            }
          ],
          timestamp: Date.now(),
          metadata: {
            width: 640,
            height: 480,
            deviceInfo: 'test',
            lighting: 'normal',
            angle: 'front'
          }
        }
      ];

      const config: TrainingConfig = {
        epochs: 5,
        batchSize: 4,
        learningRate: 0.001,
        inputSize: [320, 320],
        validationSplit: 0.2,
        augmentation: true
      };

      const onProgress = jest.fn();
      const onComplete = jest.fn();
      const onError = jest.fn();

      // Mock the model creation and training
      const mockModel = {
        fit: jest.fn().mockResolvedValue({
          history: {
            loss: [0.5, 0.4, 0.3, 0.2, 0.1],
            acc: [0.6, 0.7, 0.8, 0.85, 0.9],
            val_loss: [0.6, 0.5, 0.4, 0.3, 0.2],
            val_acc: [0.5, 0.6, 0.7, 0.8, 0.85]
          }
        })
      };

      jest.spyOn(customModelTrainer as any, 'createModel').mockResolvedValue(mockModel);
      jest.spyOn(customModelTrainer as any, 'saveModel').mockResolvedValue('model-path');

      await customModelTrainer.trainModel(
        modelId,
        modelName,
        datasetId,
        trainingData,
        config,
        onProgress,
        onComplete,
        onError
      );

      expect(mockModel.fit).toHaveBeenCalled();
      expect(onComplete).toHaveBeenCalled();
      expect(onError).not.toHaveBeenCalled();
    });

    it('should handle training errors', async () => {
      const modelId = 'test-model-id';
      const modelName = 'Test Model';
      const datasetId = 'test-dataset-id';
      const trainingData: TrainingData[] = [];
      const config: TrainingConfig = {
        epochs: 5,
        batchSize: 4,
        learningRate: 0.001,
        inputSize: [320, 320],
        validationSplit: 0.2,
        augmentation: true
      };

      const onProgress = jest.fn();
      const onComplete = jest.fn();
      const onError = jest.fn();

      // Mock error in model creation
      jest.spyOn(customModelTrainer as any, 'createModel').mockRejectedValue(new Error('Model creation failed'));

      await customModelTrainer.trainModel(
        modelId,
        modelName,
        datasetId,
        trainingData,
        config,
        onProgress,
        onComplete,
        onError
      );

      expect(onError).toHaveBeenCalledWith('Model creation failed');
      expect(onComplete).not.toHaveBeenCalled();
    });
  });

  describe('loadCustomModel', () => {
    it('should load model successfully', async () => {
      const modelId = 'test-model-id';
      const mockModelInfo: CustomModel = {
        id: modelId,
        name: 'Test Model',
        datasetId: 'test-dataset',
        config: {
          epochs: 10,
          batchSize: 8,
          learningRate: 0.001,
          inputSize: [320, 320],
          validationSplit: 0.2,
          augmentation: true
        },
        createdAt: Date.now(),
        updatedAt: Date.now(),
        status: 'completed',
        metrics: {
          finalLoss: 0.1,
          finalAccuracy: 0.9,
          finalValidationLoss: 0.15,
          finalValidationAccuracy: 0.85
        },
        modelPath: 'test-model-path',
        classes: ['person', 'car']
      };

      localStorageMock.getItem.mockReturnValue(JSON.stringify(mockModelInfo));

      const model = await customModelTrainer.loadCustomModel(modelId);

      expect(model).toBeDefined();
    });

    it('should return null when model not found', async () => {
      localStorageMock.getItem.mockReturnValue(null);

      const model = await customModelTrainer.loadCustomModel('non-existent-id');

      expect(model).toBeNull();
    });
  });

  describe('detectWithCustomModel', () => {
    it('should perform detection with custom model', async () => {
      const mockModel = {
        predict: jest.fn().mockResolvedValue({
          array: jest.fn().mockResolvedValue([[0.8, 0.2, 100, 100, 200, 300]])
        })
      };

      const mockImageElement = {
        width: 640,
        height: 480
      } as HTMLImageElement;

      const classes = ['person', 'car'];
      const minConfidence = 0.5;

      const results = await customModelTrainer.detectWithCustomModel(
        mockModel as any,
        mockImageElement,
        classes,
        minConfidence
      );

      expect(results).toBeDefined();
      expect(Array.isArray(results)).toBe(true);
    });
  });

  describe('getTrainedModels', () => {
    it('should return empty array when no models exist', () => {
      localStorageMock.getItem.mockReturnValue(null);
      
      const models = customModelTrainer.getTrainedModels();
      
      expect(models).toEqual([]);
    });

    it('should return models when they exist', () => {
      const mockModel: CustomModel = {
        id: 'test-id',
        name: 'Test Model',
        datasetId: 'test-dataset',
        config: {
          epochs: 10,
          batchSize: 8,
          learningRate: 0.001,
          inputSize: [320, 320],
          validationSplit: 0.2,
          augmentation: true
        },
        createdAt: Date.now(),
        updatedAt: Date.now(),
        status: 'completed',
        metrics: {
          finalLoss: 0.1,
          finalAccuracy: 0.9,
          finalValidationLoss: 0.15,
          finalValidationAccuracy: 0.85
        },
        modelPath: 'test-model-path',
        classes: ['person', 'car']
      };

      localStorageMock.getItem.mockReturnValue(JSON.stringify(mockModel));
      
      const models = customModelTrainer.getTrainedModels();
      
      expect(models).toHaveLength(1);
      expect(models[0].name).toBe('Test Model');
    });
  });

  describe('deleteModel', () => {
    it('should delete model from storage', () => {
      const modelId = 'test-model-id';
      
      const success = customModelTrainer.deleteModel(modelId);
      
      expect(success).toBe(true);
      expect(localStorageMock.removeItem).toHaveBeenCalledWith(`custom_model_${modelId}`);
    });
  });
});
