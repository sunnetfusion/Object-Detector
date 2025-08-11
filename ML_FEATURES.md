# Machine Learning Features Guide

This guide explains how to use the machine learning capabilities in the Object Detection AI application to train custom models for recognizing your specific objects.

## Overview

The application now includes a complete machine learning pipeline that allows you to:

1. **Collect Training Data** - Capture and label images of objects you want to detect
2. **Train Custom Models** - Use TensorFlow.js to train models on your collected data
3. **Use Custom Models** - Switch between pre-trained COCO-SSD and your custom models

## Getting Started

### 1. Data Collection

#### Starting Data Collection
1. Click the **Database** icon in the top-right corner of the application
2. Click **"Start Data Collection"**
3. Enter a name for your dataset (e.g., "My Objects Dataset")
4. Optionally add a description
5. Click **"Start Collection"**

#### During Collection
- The system will automatically capture frames every 2 seconds while detection is running
- Each captured frame includes:
  - The image data
  - Automatic annotations from the current COCO-SSD model
  - Metadata about lighting, angle, and device information

#### Best Practices for Data Collection
- **Variety**: Collect images from different angles, lighting conditions, and backgrounds
- **Quantity**: Aim for at least 50-100 images per object class for good results
- **Quality**: Ensure objects are clearly visible and well-lit
- **Diversity**: Include different instances of the same object type

### 2. Training Custom Models

#### Preparing for Training
1. Stop data collection when you have sufficient data
2. Review your collected datasets in the Data Collection panel
3. Ensure you have at least 20-30 images with annotations

#### Starting Training
1. Select a dataset from the list
2. Click **"Train Model"**
3. Configure training parameters:
   - **Model Name**: Give your model a descriptive name
   - **Epochs**: Number of training iterations (10-50 recommended)
   - **Learning Rate**: How fast the model learns (0.001 is usually good)
4. Click **"Start Training"**

#### Training Progress
- Monitor training progress in real-time
- Watch for:
  - **Loss**: Should decrease over time
  - **Accuracy**: Should increase over time
  - **Validation Metrics**: Ensure the model generalizes well

#### Training Tips
- Start with fewer epochs (10-15) to test the setup
- Increase epochs if accuracy is still improving
- If loss doesn't decrease, try adjusting the learning rate
- Training may take 5-30 minutes depending on data size and device

### 3. Using Custom Models

#### Model Management
- View all trained models in the "Custom Models" section
- Each model shows:
  - Training accuracy
  - Number of classes it can detect
  - Creation date
  - Training metrics

#### Model Integration
- Custom models are automatically integrated with the detection system
- The system will use your custom model for objects it was trained on
- Fallback to COCO-SSD for objects not in your custom model

## Technical Details

### Data Format
Training data is stored in the following format:
```typescript
interface TrainingData {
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
```

### Model Architecture
The custom model uses a simplified CNN architecture:
- Input: 320x320 RGB images
- Convolutional layers with increasing filter sizes (32, 64, 128)
- Max pooling for dimensionality reduction
- Dense layers for classification
- Output: Class probabilities + bounding box coordinates

### Storage
- All data is stored locally in browser localStorage
- Datasets and models persist between sessions
- Export functionality available for backup

## Troubleshooting

### Common Issues

#### "No objects detected during collection"
- Ensure the COCO-SSD model is detecting objects
- Try adjusting the confidence threshold
- Check that your camera is working properly

#### "Training fails to start"
- Verify you have collected sufficient data (at least 10-20 images)
- Check that images contain annotated objects
- Ensure your browser supports TensorFlow.js

#### "Low training accuracy"
- Collect more diverse training data
- Increase the number of training epochs
- Try different learning rates
- Ensure objects are clearly visible in training images

#### "Model not detecting objects"
- Verify the model completed training successfully
- Check that the objects you're trying to detect were in the training data
- Try retraining with more data or different parameters

### Performance Tips

#### For Better Detection
- Collect data in similar conditions to your use case
- Include multiple instances of each object class
- Vary lighting, angles, and backgrounds

#### For Faster Training
- Use fewer epochs for initial testing
- Reduce image resolution if needed
- Close other browser tabs during training

#### For Better Accuracy
- Collect more training data
- Ensure high-quality, well-lit images
- Include edge cases and difficult scenarios

## Advanced Features

### Manual Annotation
- Add manual annotations to captured frames
- Correct automatic annotations
- Add new object classes not in COCO-SSD

### Data Export
- Export datasets for backup or sharing
- Use exported data in other ML frameworks
- Import data from external sources (future feature)

### Model Export
- Save trained models for offline use
- Share models with other users
- Deploy models to other applications

## Limitations

### Current Limitations
- Training is done in the browser (limited by device performance)
- Maximum dataset size depends on available memory
- Model complexity is simplified for browser compatibility
- No data augmentation during training

### Future Enhancements
- Cloud-based training for larger datasets
- Advanced data augmentation
- Transfer learning from pre-trained models
- Real-time model updates
- Collaborative dataset sharing

## Support

If you encounter issues or have questions:
1. Check the browser console for error messages
2. Verify your browser supports WebGL and TensorFlow.js
3. Try refreshing the page and starting over
4. Ensure you have sufficient storage space in your browser

## Example Workflow

Here's a complete example workflow for training a custom model:

1. **Setup**: Open the application and allow camera access
2. **Collect**: Start data collection and show objects to the camera
3. **Review**: Stop collection and review captured data
4. **Train**: Start training with default parameters
5. **Test**: Use the trained model for detection
6. **Iterate**: Collect more data if needed and retrain

This iterative process allows you to continuously improve your custom object detection model!
