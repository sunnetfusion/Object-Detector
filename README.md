# Real-Time Object Detection App

A professional-grade real-time object detection application built with React.js and TensorFlow.js, featuring the COCO-SSD model for accurate object recognition directly in your browser.

![Object Detection Demo](https://images.pexels.com/photos/2599244/pexels-photo-2599244.jpeg?auto=compress&cs=tinysrgb&w=800)

## ✨ Features

### Core Functionality
- **Real-time object detection** using TensorFlow.js COCO-SSD model
- **Live webcam integration** with HD video support
- **Interactive bounding boxes** with confidence scores
- **Voice interaction** with speech recognition and text-to-speech
- **90+ object classes** supported (COCO dataset)
- **Adjustable detection speed** for performance optimization
- **Real-time performance metrics** (FPS, object count, confidence)

### User Experience
- **Responsive design** that works on all devices
- **Professional UI** with smooth animations and transitions
- **Natural voice commands** for hands-free interaction
- **Dark theme** with beautiful gradient backgrounds
- **Intuitive controls** for detection settings
- **Visual feedback** with loading states and error handling
- **Performance optimization** for different device capabilities

### Technical Features
- **WebGL acceleration** for optimal performance
- **Speech recognition** using Web Speech API
- **Text-to-speech synthesis** with natural voices
- **Efficient canvas rendering** with smooth animations
- **Memory management** with proper cleanup
- **Error boundary handling** for robust operation
- **TypeScript support** with comprehensive type definitions
- **Modular architecture** with clean separation of concerns

## 🚀 Quick Start

### Prerequisites
- Node.js 16+ and npm
- Modern web browser with WebGL support
- Webcam access

### Installation

1. **Clone and install dependencies**:
   ```bash
   git clone <your-repo-url>
   cd object-detection-app
   npm install
   ```

2. **Start the development server**:
   ```bash
   npm run dev
   ```

3. **Open in browser**:
   - Navigate to `http://localhost:5173`
   - Allow camera access when prompted
   - Wait for the AI model to load (may take 10-30 seconds initially)

4. **Start detecting**:
   - Click "Start Detection" to begin real-time object detection
   - Adjust detection speed based on your device performance
   - Toggle bounding boxes visibility as needed

## 🎯 Usage Guide

### Getting Started
1. **Camera Setup**: Ensure your camera is connected and accessible
2. **Model Loading**: Wait for the COCO-SSD model to download and initialize
3. **Detection Control**: Use the control panel to start/stop detection
4. **Performance Tuning**: Adjust detection interval for optimal performance
5. **Voice Interaction**: Enable voice assistant to ask questions about detected objects

### Controls Explained
- **Start/Stop Detection**: Toggle real-time object detection on/off
- **Detection Speed**: Slider to control detection frequency (50ms - 1000ms)
  - Fast (50ms): High accuracy, requires powerful hardware
  - Slow (1000ms): Better performance on low-end devices
- **Show/Hide Boxes**: Toggle bounding box and label visibility
- **Voice Assistant**: Ask questions like "What do you see?" or "How many objects?"
- **Statistics Panel**: Monitor real-time performance metrics

### Voice Commands
The voice assistant supports natural language queries:
- **"What do you see?"** - Get description of all detected objects
- **"How many objects are there?"** - Count total detected objects  
- **"Do you see a [object]?"** - Check for specific objects
- **"What is this?"** - Identify objects in current view
- **"Count the people"** - Count specific object types

### Performance Tips
- **Desktop**: Use 100-200ms interval for smooth operation
- **Mobile**: Use 300-500ms interval to prevent lag
- **Low-end devices**: Increase interval to 800-1000ms
- **Close other tabs**: Free up system resources for better performance

## 🛠️ Technical Architecture

### Project Structure
```
src/
├── components/           # React components
│   ├── ObjectDetectionApp.tsx    # Main application component
│   ├── WebcamStream.tsx          # Camera video stream handler
│   ├── DetectionCanvas.tsx       # Bounding box renderer
│   ├── ControlPanel.tsx          # User controls interface
│   ├── VoiceInteraction.tsx      # Speech recognition and synthesis
│   └── StatsPanel.tsx            # Performance metrics display
├── utils/               # Utility functions
│   └── objectDetection.ts       # TensorFlow.js integration
├── types/               # TypeScript definitions
│   └── detection.ts             # Type definitions
└── App.tsx              # Root component
```

### Key Technologies
- **React 18**: Modern React with hooks and TypeScript
- **TensorFlow.js**: Machine learning in the browser
- **COCO-SSD**: Pre-trained object detection model
- **Web Speech API**: Browser-native speech recognition and synthesis
- **React Speech Kit**: React hooks for speech functionality
- **Tailwind CSS**: Utility-first styling framework
- **Vite**: Fast development and build tool
- **TypeScript**: Type-safe development

### Model Information
- **Model**: COCO-SSD (Single Shot MultiBox Detector)
- **Training Dataset**: COCO (Common Objects in Context)
- **Object Classes**: 90 different categories
- **Input Resolution**: 320x320 or 416x416 pixels
- **Backend**: WebGL for GPU acceleration

## 🎨 Customization

### Styling
The app uses Tailwind CSS with a custom dark theme. Key color schemes:
- **Primary**: Blue gradients for main interface
- **Secondary**: Purple for controls and settings
- **Accent**: Green for active states and success
- **Warning**: Red for errors and stop actions

### Detection Settings
Modify detection parameters in `src/utils/objectDetection.ts`:
- **Confidence Threshold**: Minimum detection confidence (default: 0.3)
- **Model Base**: Switch between 'mobilenet_v1' and 'mobilenet_v2'
- **Backend**: WebGL, CPU, or WebAssembly

### UI Customization
- **Colors**: Update Tailwind classes in components
- **Animations**: Modify transition classes and durations
- **Layout**: Adjust grid layouts and responsive breakpoints
- **Icons**: Replace Lucide React icons with your preferred set

## 📊 Performance Optimization

### Browser Optimization
- **WebGL Support**: Required for optimal performance
- **Camera Resolution**: Balance between quality and speed
- **Detection Frequency**: Adjust based on device capabilities
- **Resource Management**: Proper cleanup of video streams

### Device-Specific Settings
- **High-end Desktop**: 50-100ms interval, HD resolution
- **Mid-range Laptop**: 150-200ms interval, standard resolution
- **Modern Mobile**: 300-400ms interval, optimized settings
- **Older Devices**: 500-1000ms interval, reduced quality

### Memory Management
- **Stream Cleanup**: Automatic camera stream disposal
- **Canvas Clearing**: Proper canvas context management
- **Model Caching**: Efficient TensorFlow.js model reuse
- **Event Listeners**: Cleanup on component unmount

## 🔧 Development

### Available Scripts
- `npm run dev`: Start development server
- `npm run build`: Build for production
- `npm run preview`: Preview production build
- `npm run lint`: Run ESLint checks

### Adding Features
1. **New Object Classes**: Extend COCO classes or train custom models
2. **Additional Models**: Integrate other TensorFlow.js models
3. **Advanced Voice Commands**: Add more complex natural language processing
3. **Export Options**: Add screenshot or video recording features
4. **Advanced UI**: Implement settings panels or model switching

### Debugging
- **Console Logs**: Check browser console for model loading status
- **Performance**: Use Chrome DevTools Performance tab
- **Memory**: Monitor memory usage during long sessions
- **WebGL**: Verify WebGL support in browser settings

## 🤝 Contributing

Contributions are welcome! Areas for improvement:
- **Performance optimization** for various devices
- **Additional object detection models** integration
- **Enhanced voice interaction** with more natural language understanding
- **Enhanced UI/UX** features
- **Mobile app** development
- **Cloud deployment** configurations

## 📄 License

This project is open source and available under the MIT License.

## 🙏 Credits

### Technologies
- **TensorFlow.js Team**: For the amazing ML framework
- **Google Research**: For the COCO-SSD model
- **Web Speech API**: For browser-native speech capabilities
- **React Team**: For the excellent UI library
- **Tailwind CSS**: For the utility-first CSS framework

### Resources
- **COCO Dataset**: Common Objects in Context
- **MobileNet Architecture**: Efficient neural networks
- **WebGL**: Hardware-accelerated graphics
- **Pexels**: High-quality stock photos

### Inspiration
- **Modern AI Applications**: Real-time browser-based ML
- **Computer Vision Research**: Object detection advances
- **Web Performance**: Optimized user experiences
- **Open Source Community**: Collaborative development

---

**Built with ❤️ using React.js, TensorFlow.js, and Web Speech API**

*Experience the power of AI-driven object detection with natural voice interaction directly in your browser!*