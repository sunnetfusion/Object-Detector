import * as tf from '@tensorflow/tfjs';

export interface TrainingData {
  id: string;
  imageData: string; // Base64 encoded image
  annotations: Annotation[];
  timestamp: number;
  metadata: {
    width: number;
    height: number;
    deviceInfo: string;
    lighting: string;
    angle: string;
  };
}

export interface Annotation {
  id: string;
  label: string;
  bbox: [number, number, number, number]; // [x, y, width, height]
  confidence: number;
  isManual: boolean; // Whether this was manually added or auto-detected
}

export interface DatasetInfo {
  id: string;
  name: string;
  description: string;
  createdAt: number;
  updatedAt: number;
  totalImages: number;
  totalAnnotations: number;
  classes: string[];
  split: {
    train: number;
    validation: number;
    test: number;
  };
}

/**
 * Data Collection Manager for custom object detection training
 */
export class DataCollectionManager {
  private dataset: TrainingData[] = [];
  private currentDatasetId: string | null = null;
  private isCollecting = false;
  private collectionInterval: NodeJS.Timeout | null = null;
  private onDataCollected?: (data: TrainingData) => void;

  constructor() {
    this.loadDatasetFromStorage();
  }

  /**
   * Start a new dataset collection session
   */
  startCollection(
    datasetName: string,
    description: string = '',
    onDataCollected?: (data: TrainingData) => void
  ): string {
    this.currentDatasetId = this.generateId();
    this.onDataCollected = onDataCollected;
    
    const datasetInfo: DatasetInfo = {
      id: this.currentDatasetId,
      name: datasetName,
      description,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      totalImages: 0,
      totalAnnotations: 0,
      classes: [],
      split: { train: 0.7, validation: 0.2, test: 0.1 }
    };

    this.saveDatasetInfo(datasetInfo);
    this.isCollecting = true;
    
    console.log(`Started data collection for dataset: ${datasetName}`);
    return this.currentDatasetId;
  }

  /**
   * Stop data collection
   */
  stopCollection(): void {
    this.isCollecting = false;
    if (this.collectionInterval) {
      clearInterval(this.collectionInterval);
      this.collectionInterval = null;
    }
    console.log('Data collection stopped');
  }

  /**
   * Capture a frame from video element and add to dataset
   */
  async captureFrame(
    videoElement: HTMLVideoElement,
    autoAnnotations: Annotation[] = [],
    manualAnnotations: Annotation[] = []
  ): Promise<TrainingData | null> {
    if (!this.isCollecting || !this.currentDatasetId) {
      return null;
    }

    try {
      // Create canvas to capture video frame
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      
      if (!ctx) {
        throw new Error('Could not get canvas context');
      }

      canvas.width = videoElement.videoWidth;
      canvas.height = videoElement.videoHeight;
      
      // Draw video frame to canvas
      ctx.drawImage(videoElement, 0, 0);
      
      // Convert to base64
      const imageData = canvas.toDataURL('image/jpeg', 0.8);
      
      // Combine auto and manual annotations
      const allAnnotations = [...autoAnnotations, ...manualAnnotations];
      
      // Create training data entry
      const trainingData: TrainingData = {
        id: this.generateId(),
        imageData,
        annotations: allAnnotations,
        timestamp: Date.now(),
        metadata: {
          width: videoElement.videoWidth,
          height: videoElement.videoHeight,
          deviceInfo: navigator.userAgent,
          lighting: this.assessLighting(imageData),
          angle: this.assessAngle(allAnnotations)
        }
      };

      // Add to dataset
      this.dataset.push(trainingData);
      
      // Update dataset info
      this.updateDatasetInfo();
      
      // Save to storage
      this.saveDatasetToStorage();
      
      // Notify callback
      if (this.onDataCollected) {
        this.onDataCollected(trainingData);
      }

      console.log(`Captured frame with ${allAnnotations.length} annotations`);
      return trainingData;
      
    } catch (error) {
      console.error('Error capturing frame:', error);
      return null;
    }
  }

  /**
   * Add manual annotation to existing training data
   */
  addManualAnnotation(
    dataId: string,
    label: string,
    bbox: [number, number, number, number]
  ): boolean {
    const dataIndex = this.dataset.findIndex(d => d.id === dataId);
    if (dataIndex === -1) return false;

    const annotation: Annotation = {
      id: this.generateId(),
      label,
      bbox,
      confidence: 1.0,
      isManual: true
    };

    this.dataset[dataIndex].annotations.push(annotation);
    this.updateDatasetInfo();
    this.saveDatasetToStorage();
    
    return true;
  }

  /**
   * Remove annotation from training data
   */
  removeAnnotation(dataId: string, annotationId: string): boolean {
    const dataIndex = this.dataset.findIndex(d => d.id === dataId);
    if (dataIndex === -1) return false;

    const annotationIndex = this.dataset[dataIndex].annotations.findIndex(
      a => a.id === annotationId
    );
    if (annotationIndex === -1) return false;

    this.dataset[dataIndex].annotations.splice(annotationIndex, 1);
    this.updateDatasetInfo();
    this.saveDatasetToStorage();
    
    return true;
  }

  /**
   * Get all datasets
   */
  getDatasets(): DatasetInfo[] {
    const datasets: DatasetInfo[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith('dataset_info_')) {
        try {
          const dataset = JSON.parse(localStorage.getItem(key)!);
          datasets.push(dataset);
        } catch (error) {
          console.warn('Failed to parse dataset info:', key);
        }
      }
    }
    return datasets.sort((a, b) => b.updatedAt - a.updatedAt);
  }

  /**
   * Get training data for a specific dataset
   */
  getTrainingData(datasetId: string): TrainingData[] {
    const key = `dataset_${datasetId}`;
    const data = localStorage.getItem(key);
    return data ? JSON.parse(data) : [];
  }

  /**
   * Export dataset for training
   */
  exportDataset(datasetId: string): {
    info: DatasetInfo;
    data: TrainingData[];
    tfRecord: any; // TensorFlow.js format
  } | null {
    const info = this.getDatasetInfo(datasetId);
    const data = this.getTrainingData(datasetId);
    
    if (!info || data.length === 0) return null;

    // Convert to TensorFlow.js format
    const tfRecord = this.convertToTfRecord(data);

    return {
      info,
      data,
      tfRecord
    };
  }

  /**
   * Delete dataset
   */
  deleteDataset(datasetId: string): boolean {
    try {
      localStorage.removeItem(`dataset_info_${datasetId}`);
      localStorage.removeItem(`dataset_${datasetId}`);
      return true;
    } catch (error) {
      console.error('Error deleting dataset:', error);
      return false;
    }
  }

  /**
   * Get current collection status
   */
  getCollectionStatus(): {
    isCollecting: boolean;
    currentDatasetId: string | null;
    totalCaptured: number;
  } {
    return {
      isCollecting: this.isCollecting,
      currentDatasetId: this.currentDatasetId,
      totalCaptured: this.dataset.length
    };
  }

  // Private helper methods

  private generateId(): string {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
  }

  private assessLighting(imageData: string): string {
    // Simple lighting assessment based on image brightness
    // This is a basic implementation - could be enhanced with ML
    return 'normal'; // Placeholder
  }

  private assessAngle(annotations: Annotation[]): string {
    // Simple angle assessment based on annotation positions
    // This is a basic implementation - could be enhanced with ML
    return 'front'; // Placeholder
  }

  private updateDatasetInfo(): void {
    if (!this.currentDatasetId) return;

    const info = this.getDatasetInfo(this.currentDatasetId);
    if (!info) return;

    const classes = new Set<string>();
    let totalAnnotations = 0;

    this.dataset.forEach(data => {
      data.annotations.forEach(annotation => {
        classes.add(annotation.label);
        totalAnnotations++;
      });
    });

    info.totalImages = this.dataset.length;
    info.totalAnnotations = totalAnnotations;
    info.classes = Array.from(classes);
    info.updatedAt = Date.now();

    this.saveDatasetInfo(info);
  }

  private getDatasetInfo(datasetId: string): DatasetInfo | null {
    const key = `dataset_info_${datasetId}`;
    const data = localStorage.getItem(key);
    return data ? JSON.parse(data) : null;
  }

  private saveDatasetInfo(info: DatasetInfo): void {
    const key = `dataset_info_${info.id}`;
    localStorage.setItem(key, JSON.stringify(info));
  }

  private saveDatasetToStorage(): void {
    if (!this.currentDatasetId) return;
    const key = `dataset_${this.currentDatasetId}`;
    localStorage.setItem(key, JSON.stringify(this.dataset));
  }

  private loadDatasetFromStorage(): void {
    // Load the most recent dataset
    const datasets = this.getDatasets();
    if (datasets.length > 0) {
      const latest = datasets[0];
      this.currentDatasetId = latest.id;
      const key = `dataset_${latest.id}`;
      const data = localStorage.getItem(key);
      this.dataset = data ? JSON.parse(data) : [];
    }
  }

  private convertToTfRecord(data: TrainingData[]): any {
    // Convert to TensorFlow.js compatible format
    // This is a simplified version - could be enhanced for actual training
    if (!Array.isArray(data)) {
      return {
        images: [],
        annotations: [],
        metadata: []
      };
    }
    return {
      images: data.map(d => d.imageData),
      annotations: data.map(d => d.annotations),
      metadata: data.map(d => d.metadata)
    };
  }
}

// Export singleton instance
export const dataCollectionManager = new DataCollectionManager();
