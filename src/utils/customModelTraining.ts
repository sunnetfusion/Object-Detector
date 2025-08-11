import * as tf from '@tensorflow/tfjs';
import type { TrainingData, Annotation, DatasetInfo } from './dataCollection';

export interface TrainingConfig {
  epochs: number;
  batchSize: number;
  learningRate: number;
  inputSize: [number, number];
  validationSplit: number;
  augmentation: boolean;
}

export interface TrainingProgress {
  epoch: number;
  totalEpochs: number;
  loss: number;
  accuracy: number;
  validationLoss: number;
  validationAccuracy: number;
  eta: number; // Estimated time remaining in seconds
}

export interface CustomModel {
  id: string;
  name: string;
  datasetId: string;
  config: TrainingConfig;
  createdAt: number;
  updatedAt: number;
  status: 'training' | 'completed' | 'failed';
  metrics: {
    finalLoss: number;
    finalAccuracy: number;
    finalValidationLoss: number;
    finalValidationAccuracy: number;
  };
  modelPath: string;
  classes: string[];
}

/**
 * Custom Object Detection Model Trainer
 * Uses TensorFlow.js to train custom models on collected data
 */
export class CustomModelTrainer {
  private model: tf.LayersModel | null = null;
  private trainingInProgress = false;
  private onProgress?: (progress: TrainingProgress) => void;
  private onComplete?: (model: CustomModel) => void;
  private onError?: (error: string) => void;

  /**
   * Create a custom object detection model
   */
  async createModel(
    datasetInfo: DatasetInfo,
    config: TrainingConfig
  ): Promise<tf.LayersModel> {
    const numClasses = datasetInfo.classes.length;
    
    // Create a simplified object detection model
    // This is a basic implementation - could be enhanced with more sophisticated architectures
    const model = tf.sequential({
      layers: [
        // Input layer
        tf.layers.conv2d({
          inputShape: [config.inputSize[0], config.inputSize[1], 3],
          filters: 32,
          kernelSize: 3,
          activation: 'relu',
          padding: 'same'
        }),
        tf.layers.maxPooling2d({ poolSize: 2 }),
        
        // Convolutional layers
        tf.layers.conv2d({
          filters: 64,
          kernelSize: 3,
          activation: 'relu',
          padding: 'same'
        }),
        tf.layers.maxPooling2d({ poolSize: 2 }),
        
        tf.layers.conv2d({
          filters: 128,
          kernelSize: 3,
          activation: 'relu',
          padding: 'same'
        }),
        tf.layers.maxPooling2d({ poolSize: 2 }),
        
        // Flatten and dense layers
        tf.layers.flatten(),
        tf.layers.dense({ units: 512, activation: 'relu' }),
        tf.layers.dropout({ rate: 0.5 }),
        
        // Output layer - for each class + 4 bbox coordinates
        tf.layers.dense({ 
          units: numClasses + 4, // classes + [x, y, width, height]
          activation: 'sigmoid'
        })
      ]
    });

    // Compile the model
    model.compile({
      optimizer: tf.train.adam(config.learningRate),
      loss: this.createCustomLoss(numClasses),
      metrics: ['accuracy']
    });

    return model;
  }

  /**
   * Train the custom model
   */
  async trainModel(
    modelId: string,
    modelName: string,
    datasetId: string,
    trainingData: TrainingData[],
    config: TrainingConfig,
    onProgress?: (progress: TrainingProgress) => void,
    onComplete?: (model: CustomModel) => void,
    onError?: (error: string) => void
  ): Promise<void> {
    if (this.trainingInProgress) {
      throw new Error('Training already in progress');
    }

    this.trainingInProgress = true;
    this.onProgress = onProgress;
    this.onComplete = onComplete;
    this.onError = onError;

    try {
      console.log('Starting custom model training...');
      
      // Create dataset info
      const datasetInfo: DatasetInfo = {
        id: datasetId,
        name: 'Custom Dataset',
        description: '',
        createdAt: Date.now(),
        updatedAt: Date.now(),
        totalImages: trainingData.length,
        totalAnnotations: trainingData.reduce((sum, data) => sum + data.annotations.length, 0),
        classes: this.extractClasses(trainingData),
        split: { train: 0.7, validation: 0.2, test: 0.1 }
      };

      // Create and prepare the model
      this.model = await this.createModel(datasetInfo, config);
      
      // Prepare training data
      const { trainData, validationData } = this.prepareTrainingData(
        trainingData, 
        config, 
        datasetInfo.classes
      );

      // Train the model
      const history = await this.model.fit(trainData.xs, trainData.ys, {
        epochs: config.epochs,
        batchSize: config.batchSize,
        validationData: [validationData.xs, validationData.ys],
        callbacks: {
          onEpochEnd: (epoch, logs) => {
            if (this.onProgress) {
              const progress: TrainingProgress = {
                epoch: epoch + 1,
                totalEpochs: config.epochs,
                loss: logs?.loss || 0,
                accuracy: logs?.acc || 0,
                validationLoss: logs?.val_loss || 0,
                validationAccuracy: logs?.val_acc || 0,
                eta: this.estimateETA(epoch + 1, config.epochs)
              };
              this.onProgress(progress);
            }
          }
        }
      });

      // Save the trained model
      const modelPath = await this.saveModel(modelId);
      
      // Create model info
      const customModel: CustomModel = {
        id: modelId,
        name: modelName,
        datasetId,
        config,
        createdAt: Date.now(),
        updatedAt: Date.now(),
        status: 'completed',
        metrics: {
          finalLoss: Number(history.history.loss[history.history.loss.length - 1]),
          finalAccuracy: Number(history.history.acc[history.history.acc.length - 1]),
          finalValidationLoss: Number(history.history.val_loss[history.history.val_loss.length - 1]),
          finalValidationAccuracy: Number(history.history.val_acc[history.history.val_acc.length - 1])
        },
        modelPath,
        classes: datasetInfo.classes
      };

      // Save model info
      this.saveModelInfo(customModel);

      console.log('Custom model training completed successfully');
      
      if (this.onComplete) {
        this.onComplete(customModel);
      }

    } catch (error) {
      console.error('Training failed:', error);
      if (this.onError) {
        this.onError(error instanceof Error ? error.message : 'Training failed');
      }
    } finally {
      this.trainingInProgress = false;
    }
  }

  /**
   * Load a trained custom model
   */
  async loadCustomModel(modelId: string): Promise<tf.LayersModel | null> {
    try {
      const modelInfo = this.getModelInfo(modelId);
      if (!modelInfo) {
        throw new Error('Model not found');
      }

      const model = await tf.loadLayersModel(modelInfo.modelPath);
      console.log('Custom model loaded successfully');
      return model;
    } catch (error) {
      console.error('Failed to load custom model:', error);
      return null;
    }
  }

  /**
   * Perform detection with custom model
   */
  async detectWithCustomModel(
    model: tf.LayersModel,
    imageElement: HTMLImageElement | HTMLVideoElement,
    classes: string[],
    minConfidence: number = 0.5
  ): Promise<Array<{
    class: string;
    score: number;
    bbox: [number, number, number, number];
  }>> {
    try {
      // Preprocess image
      const tensor = tf.tidy(() => {
        const img = tf.browser.fromPixels(imageElement);
        const resized = tf.image.resizeBilinear(img, [320, 320]);
        const normalized = resized.div(255.0);
        return normalized.expandDims(0);
      });

      // Run inference
      const predictions = await model.predict(tensor) as tf.Tensor;
      
      // Process predictions
      const results = await this.processPredictions(predictions, classes, minConfidence);
      
      // Cleanup
      tensor.dispose();
      predictions.dispose();
      
      return results;
    } catch (error) {
      console.error('Custom model detection failed:', error);
      return [];
    }
  }

  /**
   * Get all trained models
   */
  getTrainedModels(): CustomModel[] {
    const models: CustomModel[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith('custom_model_')) {
        try {
          const model = JSON.parse(localStorage.getItem(key)!);
          models.push(model);
        } catch (error) {
          console.warn('Failed to parse model info:', key);
        }
      }
    }
    return models.sort((a, b) => b.updatedAt - a.updatedAt);
  }

  /**
   * Delete a trained model
   */
  deleteModel(modelId: string): boolean {
    try {
      localStorage.removeItem(`custom_model_${modelId}`);
      // Note: In a real implementation, you'd also delete the model files
      return true;
    } catch (error) {
      console.error('Error deleting model:', error);
      return false;
    }
  }

  // Private helper methods

  private createCustomLoss(numClasses: number): any {
    return (yTrue: tf.Tensor, yPred: tf.Tensor) => {
      return tf.tidy(() => {
        // Split predictions into class probabilities and bbox coordinates
        const classPred = yPred.slice([0, 0], [-1, numClasses]);
        const bboxPred = yPred.slice([0, numClasses], [-1, 4]);
        
        const classTrue = yTrue.slice([0, 0], [-1, numClasses]);
        const bboxTrue = yTrue.slice([0, numClasses], [-1, 4]);
        
        // Classification loss (binary crossentropy)
        const classLoss = (tf as any).losses.binaryCrossentropy(classTrue, classPred);
        
        // Bounding box loss (mean squared error)
        const bboxLoss = (tf as any).losses.meanSquaredError(bboxTrue, bboxPred);
        
        // Combined loss
        return classLoss.add(bboxLoss.mul(0.1)); // Weight bbox loss less
      });
    };
  }

  private prepareTrainingData(
    trainingData: TrainingData[],
    config: TrainingConfig,
    classes: string[]
  ): {
    trainData: { xs: tf.Tensor; ys: tf.Tensor };
    validationData: { xs: tf.Tensor; ys: tf.Tensor };
  } {
    // Shuffle data
    const shuffled = this.shuffleArray([...trainingData]);
    
    // Split into train/validation
    const splitIndex = Math.floor(shuffled.length * (1 - config.validationSplit));
    const trainData = shuffled.slice(0, splitIndex);
    const validationData = shuffled.slice(splitIndex);
    
    // Convert to tensors
    const trainTensors = this.convertToTensors(trainData, config.inputSize, classes);
    const validationTensors = this.convertToTensors(validationData, config.inputSize, classes);
    
    return {
      trainData: trainTensors,
      validationData: validationTensors
    };
  }

  private convertToTensors(
    data: TrainingData[],
    inputSize: [number, number],
    classes: string[]
  ): { xs: tf.Tensor; ys: tf.Tensor } {
    const images: number[][][][] = [];
    const labels: number[][] = [];
    
    data.forEach(trainingData => {
      // Convert base64 to image tensor
      const imgTensor = this.base64ToTensor(trainingData.imageData, inputSize);
      const arrayData = imgTensor.arraySync() as number[][][];
      images.push(arrayData[0]);
      
      // Create label vector
      const label = this.createLabelVector(trainingData.annotations, classes);
      labels.push(label);
    });
    
    return {
      xs: tf.tensor4d(images, [images.length, inputSize[0], inputSize[1], 3]),
      ys: tf.tensor2d(labels, [labels.length, classes.length + 4])
    };
  }

  private base64ToTensor(base64: string, size: [number, number]): tf.Tensor {
    return tf.tidy(() => {
      const img = new Image();
      img.src = base64;
      
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d')!;
      canvas.width = size[0];
      canvas.height = size[1];
      
      ctx.drawImage(img, 0, 0, size[0], size[1]);
      
      const tensor = tf.browser.fromPixels(canvas);
      return tensor.div(255.0).expandDims(0);
    });
  }

  private createLabelVector(annotations: Annotation[], classes: string[]): number[] {
    const label = new Array(classes.length + 4).fill(0);
    
    // For simplicity, use the first annotation
    if (annotations.length > 0) {
      const annotation = annotations[0];
      const classIndex = classes.indexOf(annotation.label);
      
      if (classIndex !== -1) {
        label[classIndex] = 1; // One-hot encoding for class
        label[classes.length] = annotation.bbox[0]; // x
        label[classes.length + 1] = annotation.bbox[1]; // y
        label[classes.length + 2] = annotation.bbox[2]; // width
        label[classes.length + 3] = annotation.bbox[3]; // height
      }
    }
    
    return label;
  }

  private extractClasses(trainingData: TrainingData[]): string[] {
    const classes = new Set<string>();
    trainingData.forEach(data => {
      data.annotations.forEach(annotation => {
        classes.add(annotation.label);
      });
    });
    return Array.from(classes);
  }

  private shuffleArray<T>(array: T[]): T[] {
    const shuffled = [...array];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
  }

  private async saveModel(modelId: string): Promise<string> {
    // In a real implementation, you'd save to IndexedDB or download the model
    // For now, we'll use a placeholder
    return `custom_model_${modelId}`;
  }

  private saveModelInfo(model: CustomModel): void {
    const key = `custom_model_${model.id}`;
    localStorage.setItem(key, JSON.stringify(model));
  }

  private getModelInfo(modelId: string): CustomModel | null {
    const key = `custom_model_${modelId}`;
    const data = localStorage.getItem(key);
    return data ? JSON.parse(data) : null;
  }

  private async processPredictions(
    predictions: tf.Tensor,
    classes: string[],
    minConfidence: number
  ): Promise<Array<{
    class: string;
    score: number;
    bbox: [number, number, number, number];
  }>> {
    const results: Array<{
      class: string;
      score: number;
      bbox: [number, number, number, number];
    }> = [];
    
    const predArray = await predictions.array() as number[][];
    
    predArray[0].forEach((value, index) => {
      if (index < classes.length && value >= minConfidence) {
        const bboxStart = classes.length;
        results.push({
          class: classes[index],
          score: value,
          bbox: [
            predArray[0][bboxStart],
            predArray[0][bboxStart + 1],
            predArray[0][bboxStart + 2],
            predArray[0][bboxStart + 3]
          ]
        });
      }
    });
    
    return results;
  }

  private estimateETA(currentEpoch: number, totalEpochs: number): number {
    // Simple ETA estimation - could be enhanced with actual timing
    const remainingEpochs = totalEpochs - currentEpoch;
    const avgTimePerEpoch = 30; // seconds - placeholder
    return remainingEpochs * avgTimePerEpoch;
  }
}

// Export singleton instance
export const customModelTrainer = new CustomModelTrainer();
