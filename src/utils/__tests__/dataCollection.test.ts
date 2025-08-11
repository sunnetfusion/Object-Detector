import { DataCollectionManager, type TrainingData, type Annotation, type DatasetInfo } from '../dataCollection';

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

// Mock HTMLVideoElement
const mockVideoElement = {
  videoWidth: 640,
  videoHeight: 480,
  srcObject: null
} as HTMLVideoElement;

describe('DataCollectionManager', () => {
  let dataCollectionManager: DataCollectionManager;

  beforeEach(() => {
    dataCollectionManager = new DataCollectionManager();
    jest.clearAllMocks();
  });

  describe('startCollection', () => {
    it('should start a new dataset collection session', () => {
      const datasetName = 'Test Dataset';
      const description = 'Test description';
      const onDataCollected = jest.fn();

      const datasetId = dataCollectionManager.startCollection(datasetName, description, onDataCollected);

      expect(datasetId).toBeDefined();
      expect(typeof datasetId).toBe('string');
      expect(localStorageMock.setItem).toHaveBeenCalled();
    });

    it('should create dataset info with correct structure', () => {
      const datasetName = 'Test Dataset';
      const description = 'Test description';

      dataCollectionManager.startCollection(datasetName, description);

      expect(localStorageMock.setItem).toHaveBeenCalledWith(
        expect.stringContaining('dataset_info_'),
        expect.stringContaining(datasetName)
      );
    });
  });

  describe('stopCollection', () => {
    it('should stop data collection', () => {
      dataCollectionManager.startCollection('Test Dataset');
      dataCollectionManager.stopCollection();

      // Verify collection is stopped
      const status = dataCollectionManager.getCollectionStatus();
      expect(status.isCollecting).toBe(false);
    });
  });

  describe('captureFrame', () => {
    it('should capture frame when collection is active', async () => {
      dataCollectionManager.startCollection('Test Dataset');
      
      const autoAnnotations: Annotation[] = [
        {
          id: '1',
          label: 'person',
          bbox: [100, 100, 200, 300],
          confidence: 0.8,
          isManual: false
        }
      ];

      const manualAnnotations: Annotation[] = [
        {
          id: '2',
          label: 'car',
          bbox: [300, 200, 150, 100],
          confidence: 1.0,
          isManual: true
        }
      ];

      const result = await dataCollectionManager.captureFrame(
        mockVideoElement,
        autoAnnotations,
        manualAnnotations
      );

      expect(result).toBeDefined();
      expect(result?.annotations).toHaveLength(2);
      expect(result?.annotations[0].label).toBe('person');
      expect(result?.annotations[1].label).toBe('car');
    });

    it('should not capture frame when collection is not active', async () => {
      const result = await dataCollectionManager.captureFrame(
        mockVideoElement,
        [],
        []
      );

      expect(result).toBeNull();
    });
  });

  describe('addManualAnnotation', () => {
    it('should add manual annotation to existing training data', async () => {
      dataCollectionManager.startCollection('Test Dataset');
      
      // First capture a frame
      await dataCollectionManager.captureFrame(mockVideoElement, [], []);
      
      // Get the captured data
      const datasets = dataCollectionManager.getDatasets();
      if (datasets.length > 0) {
        const datasetId = datasets[0].id;
        const trainingData = dataCollectionManager.getTrainingData(datasetId);
        
        expect(trainingData.length).toBeGreaterThan(0);
        
        const dataId = trainingData[0].id;
        const success = dataCollectionManager.addManualAnnotation(
          dataId,
          'custom_object',
          [50, 50, 100, 100]
        );

        expect(success).toBe(true);
      }
    });
  });

  describe('getDatasets', () => {
    it('should return empty array when no datasets exist', () => {
      localStorageMock.getItem.mockReturnValue(null);
      
      const datasets = dataCollectionManager.getDatasets();
      
      expect(datasets).toEqual([]);
    });

    it('should return datasets when they exist', () => {
      const mockDatasetInfo: DatasetInfo = {
        id: 'test-id',
        name: 'Test Dataset',
        description: 'Test description',
        createdAt: Date.now(),
        updatedAt: Date.now(),
        totalImages: 0,
        totalAnnotations: 0,
        classes: [],
        split: { train: 0.7, validation: 0.2, test: 0.1 }
      };

      localStorageMock.getItem.mockReturnValue(JSON.stringify(mockDatasetInfo));
      localStorageMock.key.mockReturnValue('dataset_info_test-id');
      localStorageMock.length = 1;
      
      const datasets = dataCollectionManager.getDatasets();
      
      expect(datasets).toHaveLength(1);
      expect(datasets[0].name).toBe('Test Dataset');
    });
  });

  describe('exportDataset', () => {
    it('should export dataset in correct format', () => {
      const datasetId = 'test-id';
      const mockTrainingData: TrainingData[] = [
        {
          id: '1',
          imageData: 'data:image/jpeg;base64,test',
          annotations: [],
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

      const mockDatasetInfo: DatasetInfo = {
        id: datasetId,
        name: 'Test Dataset',
        description: 'Test description',
        createdAt: Date.now(),
        updatedAt: Date.now(),
        totalImages: 1,
        totalAnnotations: 0,
        classes: [],
        split: { train: 0.7, validation: 0.2, test: 0.1 }
      };

      localStorageMock.getItem
        .mockReturnValueOnce(JSON.stringify(mockTrainingData)) // getTrainingData
        .mockReturnValueOnce(JSON.stringify(mockDatasetInfo)) // getDatasetInfo
        .mockReturnValueOnce(JSON.stringify(mockTrainingData)); // getTrainingData again

      const exportData = dataCollectionManager.exportDataset(datasetId);

      expect(exportData).toBeDefined();
      expect(exportData?.info.id).toBe(datasetId);
      expect(exportData?.data).toHaveLength(1);
      expect(exportData?.tfRecord).toBeDefined();
    });
  });

  describe('deleteDataset', () => {
    it('should delete dataset from storage', () => {
      const datasetId = 'test-id';
      
      const success = dataCollectionManager.deleteDataset(datasetId);
      
      expect(success).toBe(true);
      expect(localStorageMock.removeItem).toHaveBeenCalledWith(`dataset_info_${datasetId}`);
      expect(localStorageMock.removeItem).toHaveBeenCalledWith(`dataset_${datasetId}`);
    });
  });

  describe('getCollectionStatus', () => {
    it('should return correct collection status', () => {
      dataCollectionManager.startCollection('Test Dataset');
      
      const status = dataCollectionManager.getCollectionStatus();
      
      expect(status.isCollecting).toBe(true);
      expect(status.currentDatasetId).toBeDefined();
      expect(typeof status.totalCaptured).toBe('number');
      expect(status.totalCaptured).toBeGreaterThanOrEqual(0);
    });
  });
});
