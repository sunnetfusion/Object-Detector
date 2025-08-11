/**
 * Type definitions for object detection functionality
 */

/**
 * Represents a single object detection result
 */
export interface Detection {
  /** Bounding box coordinates: [x, y, width, height] */
  bbox: [number, number, number, number];
  /** Object class name (e.g., 'person', 'car', 'dog') */
  class: string;
  /** Confidence score between 0 and 1 */
  score: number;
}

/**
 * Model loading and ready state
 */
export interface ModelState {
  /** Whether the model is currently loading */
  isLoading: boolean;
  /** Whether the model is loaded and ready for use */
  isLoaded: boolean;
  /** Any error that occurred during model loading */
  error: string | null;
}

/**
 * Camera/video stream state
 */
export interface CameraState {
  /** Whether camera access is available */
  isAvailable: boolean;
  /** Whether video is currently playing */
  isPlaying: boolean;
  /** Current video dimensions */
  dimensions?: {
    width: number;
    height: number;
  };
  /** Any camera-related error */
  error: string | null;
}

/**
 * Detection performance metrics
 */
export interface PerformanceMetrics {
  /** Frames per second of detection */
  fps: number;
  /** Number of objects currently detected */
  objectCount: number;
  /** Average confidence of detections */
  avgConfidence: number;
  /** Detection latency in milliseconds */
  latency: number;
}

/**
 * Application configuration options
 */
export interface DetectionConfig {
  /** Minimum confidence threshold for detections */
  minConfidence: number;
  /** Detection interval in milliseconds */
  detectionInterval: number;
  /** Whether to show bounding boxes */
  showBoundingBoxes: boolean;
  /** Maximum number of detections to display */
  maxDetections: number;
  /** Whether voice interaction is enabled */
  voiceEnabled: boolean;
}

/**
 * Voice interaction types
 */
export interface VoiceCommand {
  /** The recognized speech text */
  text: string;
  /** Confidence score of speech recognition */
  confidence: number;
  /** Timestamp of the command */
  timestamp: number;
}

export interface VoiceResponse {
  /** The response text to be spoken */
  text: string;
  /** Related detections that triggered this response */
  relatedDetections: Detection[];
  /** Response type for categorization */
  type: 'object_identification' | 'count' | 'specific_query' | 'general_help';
}

/**
 * Supported object classes in COCO dataset
 */
export const COCO_CLASSES = [
  'person', 'bicycle', 'car', 'motorcycle', 'airplane', 'bus', 'train', 'truck',
  'boat', 'traffic light', 'fire hydrant', 'stop sign', 'parking meter', 'bench',
  'bird', 'cat', 'dog', 'horse', 'sheep', 'cow', 'elephant', 'bear', 'zebra',
  'giraffe', 'backpack', 'umbrella', 'handbag', 'tie', 'suitcase', 'frisbee',
  'skis', 'snowboard', 'sports ball', 'kite', 'baseball bat', 'baseball glove',
  'skateboard', 'surfboard', 'tennis racket', 'bottle', 'wine glass', 'cup',
  'fork', 'knife', 'spoon', 'bowl', 'banana', 'apple', 'sandwich', 'orange',
  'broccoli', 'carrot', 'hot dog', 'pizza', 'donut', 'cake', 'chair', 'couch',
  'potted plant', 'bed', 'dining table', 'toilet', 'tv', 'laptop', 'mouse',
  'remote', 'keyboard', 'cell phone', 'microwave', 'oven', 'toaster', 'sink',
  'refrigerator', 'book', 'clock', 'vase', 'scissors', 'teddy bear', 'hair drier',
  'toothbrush'
] as const;

export type CocoClass = typeof COCO_CLASSES[number];