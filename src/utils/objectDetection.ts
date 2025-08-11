import * as tf from '@tensorflow/tfjs';
import * as cocoSsd from '@tensorflow-models/coco-ssd';
import type { Detection } from '../types/detection';

/**
 * Load and initialize the COCO-SSD model
 * This function handles model loading with proper error handling
 */
export const loadModel = async (): Promise<cocoSsd.ObjectDetection> => {
  try {
    // Try WebGL first, fallback to CPU if needed
    try {
      await tf.setBackend('webgl');
    } catch (webglError) {
      console.warn('WebGL not available, falling back to CPU:', webglError);
      await tf.setBackend('cpu');
    }
    await tf.ready();
    
    console.log('TensorFlow.js backend:', tf.getBackend());
    console.log('Loading COCO-SSD model...');
    
    // Load the COCO-SSD model with more accurate configuration
    const model = await cocoSsd.load({
      base: 'mobilenet_v2', // Use more accurate model variant
      modelUrl: undefined // Use default CDN
    });
    
    console.log('COCO-SSD model loaded successfully');
    return model;
  } catch (error) {
    console.error('Error loading model:', error);
    throw new Error(`Failed to load object detection model: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
};

/**
 * Perform object detection on a video frame with improved accuracy
 * Returns standardized Detection objects with optimized confidence filtering
 */
export const detectObjects = async (
  model: cocoSsd.ObjectDetection, 
  videoElement: HTMLVideoElement,
  minConfidence: number = 0.2 // Lowered from 0.3 for better sensitivity
): Promise<Detection[]> => {
  try {
    // Ensure video is ready and has valid dimensions
    if (videoElement.videoWidth === 0 || videoElement.videoHeight === 0) {
      console.warn('Video element not ready for detection');
      return [];
    }

    // Perform detection on the video element
    const predictions = await model.detect(videoElement);
    
    // Filter and transform predictions to our Detection type
    const detections: Detection[] = predictions
      .filter(prediction => prediction.score >= minConfidence)
      .map(prediction => ({
        bbox: prediction.bbox as [number, number, number, number],
        class: prediction.class,
        score: prediction.score
      }))
      .sort((a, b) => b.score - a.score); // Sort by confidence descending
    
    return detections;
  } catch (error) {
    console.error('Error during object detection:', error);
    throw new Error('Object detection failed');
  }
};

/**
 * Enhanced object detection with multiple attempts for better accuracy
 * This helps reduce false negatives by trying multiple detection passes
 */
export const detectObjectsEnhanced = async (
  model: cocoSsd.ObjectDetection, 
  videoElement: HTMLVideoElement,
  minConfidence: number = 0.2
): Promise<Detection[]> => {
  try {
    const attempts = 2; // Number of detection attempts
    const allDetections: Detection[] = [];
    
    for (let i = 0; i < attempts; i++) {
      try {
        const detections = await detectObjects(model, videoElement, minConfidence);
        allDetections.push(...detections);
        
        // Small delay between attempts to allow for frame changes
        if (i < attempts - 1) {
          await new Promise(resolve => setTimeout(resolve, 50));
        }
      } catch (error) {
        console.warn(`Detection attempt ${i + 1} failed:`, error);
      }
    }
    
    // Remove duplicates and merge similar detections
    return mergeSimilarDetections(allDetections);
  } catch (error) {
    console.error('Enhanced detection failed:', error);
    // Fallback to single detection
    return detectObjects(model, videoElement, minConfidence);
  }
};

/**
 * Merge similar detections to avoid duplicates
 */
const mergeSimilarDetections = (detections: Detection[]): Detection[] => {
  const merged: Detection[] = [];
  const similarityThreshold = 0.3; // IoU threshold for merging
  
  for (const detection of detections) {
    let shouldAdd = true;
    
    for (const existing of merged) {
      if (detection.class === existing.class && 
          calculateIoU(detection.bbox, existing.bbox) > similarityThreshold) {
        // Keep the detection with higher confidence
        if (detection.score > existing.score) {
          const index = merged.indexOf(existing);
          merged[index] = detection;
        }
        shouldAdd = false;
        break;
      }
    }
    
    if (shouldAdd) {
      merged.push(detection);
    }
  }
  
  return merged.sort((a, b) => b.score - a.score);
};

/**
 * Calculate Intersection over Union (IoU) between two bounding boxes
 */
const calculateIoU = (bbox1: [number, number, number, number], bbox2: [number, number, number, number]): number => {
  const [x1, y1, w1, h1] = bbox1;
  const [x2, y2, w2, h2] = bbox2;
  
  const xLeft = Math.max(x1, x2);
  const yTop = Math.max(y1, y2);
  const xRight = Math.min(x1 + w1, x2 + w2);
  const yBottom = Math.min(y1 + h1, y2 + h2);
  
  if (xRight < xLeft || yBottom < yTop) {
    return 0;
  }
  
  const intersectionArea = (xRight - xLeft) * (yBottom - yTop);
  const bbox1Area = w1 * h1;
  const bbox2Area = w2 * h2;
  const unionArea = bbox1Area + bbox2Area - intersectionArea;
  
  return intersectionArea / unionArea;
};

/**
 * Get information about the COCO-SSD model
 * Useful for displaying model details to users
 */
export const getModelInfo = () => {
  return {
    name: 'COCO-SSD',
    description: 'Single Shot MultiBox Detector trained on COCO dataset',
    classes: 90, // COCO dataset has 90 object classes
    inputSize: '320x320 or 416x416',
    framework: 'TensorFlow.js',
    backend: 'WebGL',
    modelVariant: 'mobilenet_v2'
  };
};

/**
 * Check if the current browser supports WebGL
 * Important for TensorFlow.js performance
 */
export const checkWebGLSupport = (): boolean => {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
    return !!gl;
  } catch (e) {
    return false;
  }
};

/**
 * Performance optimization utilities
 */
export const optimizePerformance = {
  /**
   * Warm up the model with a dummy prediction
   * This can improve first-time detection performance
   */
  warmUpModel: async (model: cocoSsd.ObjectDetection) => {
    try {
      // Create a dummy canvas for warm-up
      const canvas = document.createElement('canvas');
      canvas.width = 320;
      canvas.height = 320;
      const ctx = canvas.getContext('2d');
      
      if (ctx) {
        // Draw a simple pattern that might trigger detections
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        
        // Draw some shapes that might be detected
        ctx.fillStyle = '#000000';
        ctx.fillRect(50, 50, 100, 100); // Rectangle
        ctx.beginPath();
        ctx.arc(200, 200, 50, 0, 2 * Math.PI);
        ctx.fill(); // Circle
        
        // Perform dummy detection
        await model.detect(canvas);
        console.log('Model warmed up successfully');
      }
    } catch (error) {
      console.warn('Model warm-up failed:', error);
    }
  },

  /**
   * Get optimal detection interval based on device performance
   */
  getOptimalInterval: (): number => {
    // Simple heuristic based on device capabilities
    const userAgent = navigator.userAgent.toLowerCase();
    const isMobile = /android|webos|iphone|ipad|ipod|blackberry|iemobile|opera mini/.test(userAgent);
    const isLowEnd = /android.*mobile|iphone|ipod/.test(userAgent);

    if (isLowEnd) {
      return 800; // ~1.25 FPS for low-end mobile devices
    } else if (isMobile) {
      return 500; // ~2 FPS for mobile devices
    } else {
      return 200; // ~5 FPS for desktop
    }
  },

  /**
   * Get optimal confidence threshold based on device performance
   */
  getOptimalConfidence: (): number => {
    const userAgent = navigator.userAgent.toLowerCase();
    const isMobile = /android|webos|iphone|ipad|ipod|blackberry|iemobile|opera mini/.test(userAgent);
    
    // Lower threshold for mobile devices to catch more objects
    return isMobile ? 0.15 : 0.2;
  }
};