import React, { useState, useEffect, useRef } from 'react';
import { Mic, MicOff, Volume2, VolumeX } from 'lucide-react';
import type { Detection } from '../types/detection';

interface VoiceInteractionProps {
  detections: Detection[];
  isEnabled: boolean;
  onToggle: (enabled: boolean) => void;
}

/**
 * VoiceInteraction component handles speech recognition and synthesis
 * for natural interaction with the object detection system
 */
const VoiceInteraction: React.FC<VoiceInteractionProps> = ({
  detections,
  isEnabled,
  onToggle
}) => {
  const [isListening, setIsListening] = useState(false);
  const [lastResponse, setLastResponse] = useState<string>('');
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [speechSupported, setSpeechSupported] = useState(false);
  const [recognitionSupported, setRecognitionSupported] = useState(false);
  const responseTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const recognitionRef = useRef<SpeechRecognition | null>(null);

  // Check browser support on mount
  useEffect(() => {
    const checkSupport = () => {
      try {
        // Check speech synthesis support
        const synthSupported = 'speechSynthesis' in window;
        setSpeechSupported(synthSupported);

        // Check speech recognition support
        const SpeechRecognition = window.SpeechRecognition || (window as any).webkitSpeechRecognition;
        const recSupported = !!SpeechRecognition;
        setRecognitionSupported(recSupported);

        if (recSupported) {
          const recognition = new SpeechRecognition();
          recognition.continuous = false;
          recognition.interimResults = false;
          recognition.lang = 'en-US';

          recognition.onresult = (event) => {
            const result = event.results[0][0].transcript;
            handleVoiceCommand(result);
          };

          recognition.onerror = (error) => {
            console.error('Speech recognition error:', error);
            setIsListening(false);
          };

          recognition.onend = () => {
            setIsListening(false);
          };

          recognitionRef.current = recognition;
        }
      } catch (error) {
        console.error('Error checking speech support:', error);
        setSpeechSupported(false);
        setRecognitionSupported(false);
      }
    };

    checkSupport();

    // Cleanup on unmount
    return () => {
      if (responseTimeoutRef.current) {
        clearTimeout(responseTimeoutRef.current);
      }
      if (recognitionRef.current) {
        recognitionRef.current.abort();
      }
    };
  }, []);

  /**
   * Handle voice commands from user
   */
  const handleVoiceCommand = (command: string) => {
    const normalizedCommand = command.toLowerCase().trim();
    
    // Check for object detection queries
    if (isObjectQuery(normalizedCommand)) {
      const response = generateDetectionResponse(detections);
      setLastResponse(response);
      
      if (voiceEnabled) {
        speakResponse(response);
      }
    }
    // Check for counting queries
    else if (isCountQuery(normalizedCommand)) {
      const response = generateCountResponse(detections);
      setLastResponse(response);
      
      if (voiceEnabled) {
        speakResponse(response);
      }
    }
    // Check for specific object queries
    else if (isSpecificObjectQuery(normalizedCommand)) {
      const objectName = extractObjectName(normalizedCommand);
      const response = generateSpecificObjectResponse(detections, objectName);
      setLastResponse(response);
      
      if (voiceEnabled) {
        speakResponse(response);
      }
    }
    // Default response for unrecognized commands
    else {
      const response = "I can help you identify objects in the camera view. Try asking 'What do you see?' or 'How many objects are there?'";
      setLastResponse(response);
      
      if (voiceEnabled) {
        speakResponse(response);
      }
    }
  };

  /**
   * Check if command is asking about objects
   */
  const isObjectQuery = (command: string): boolean => {
    const objectQueries = [
      'what is this', 'what do you see', 'what objects', 'what are you seeing',
      'identify objects', 'detect objects', 'what\'s in the image', 'describe what you see'
    ];
    return objectQueries.some(query => command.includes(query));
  };

  /**
   * Check if command is asking for count
   */
  const isCountQuery = (command: string): boolean => {
    const countQueries = [
      'how many', 'count objects', 'number of objects', 'total objects'
    ];
    return countQueries.some(query => command.includes(query));
  };

  /**
   * Check if command is asking about specific object
   */
  const isSpecificObjectQuery = (command: string): boolean => {
    const specificQueries = [
      'do you see', 'is there a', 'can you find', 'where is the'
    ];
    return specificQueries.some(query => command.includes(query));
  };

  /**
   * Extract object name from specific queries
   */
  const extractObjectName = (command: string): string => {
    // Simple extraction - could be improved with NLP
    const words = command.split(' ');
    const commonWords = ['do', 'you', 'see', 'is', 'there', 'a', 'an', 'the', 'can', 'find', 'where'];
    const objectWords = words.filter(word => !commonWords.includes(word));
    return objectWords.join(' ');
  };

  /**
   * Generate response for general object detection
   */
  const generateDetectionResponse = (detections: Detection[]): string => {
    if (detections.length === 0) {
      return "I don't see any objects in the current view. Try moving the camera or adjusting the lighting.";
    }

    if (detections.length === 1) {
      const detection = detections[0];
      const confidence = Math.round(detection.score * 100);
      return `I can see a ${detection.class} with ${confidence}% confidence.`;
    }

    // Group detections by class
    const groupedDetections = detections.reduce((acc, detection) => {
      if (!acc[detection.class]) {
        acc[detection.class] = [];
      }
      acc[detection.class].push(detection);
      return acc;
    }, {} as Record<string, Detection[]>);

    const objectDescriptions = Object.entries(groupedDetections).map(([className, objects]) => {
      if (objects.length === 1) {
        const confidence = Math.round(objects[0].score * 100);
        return `a ${className} (${confidence}% confidence)`;
      } else {
        const avgConfidence = Math.round(
          objects.reduce((sum, obj) => sum + obj.score, 0) / objects.length * 100
        );
        return `${objects.length} ${className}s (average ${avgConfidence}% confidence)`;
      }
    });

    if (objectDescriptions.length <= 2) {
      return `I can see ${objectDescriptions.join(' and ')}.`;
    } else {
      const lastItem = objectDescriptions.pop();
      return `I can see ${objectDescriptions.join(', ')}, and ${lastItem}.`;
    }
  };

  /**
   * Generate response for counting queries
   */
  const generateCountResponse = (detections: Detection[]): string => {
    if (detections.length === 0) {
      return "I don't see any objects to count right now.";
    }

    if (detections.length === 1) {
      return `I can see 1 object: a ${detections[0].class}.`;
    }

    return `I can see ${detections.length} objects in total.`;
  };

  /**
   * Generate response for specific object queries
   */
  const generateSpecificObjectResponse = (detections: Detection[], objectName: string): string => {
    const matchingDetections = detections.filter(detection => 
      detection.class.toLowerCase().includes(objectName.toLowerCase()) ||
      objectName.toLowerCase().includes(detection.class.toLowerCase())
    );

    if (matchingDetections.length === 0) {
      return `I don't see any ${objectName} in the current view.`;
    }

    if (matchingDetections.length === 1) {
      const confidence = Math.round(matchingDetections[0].score * 100);
      return `Yes, I can see a ${matchingDetections[0].class} with ${confidence}% confidence.`;
    }

    const avgConfidence = Math.round(
      matchingDetections.reduce((sum, obj) => sum + obj.score, 0) / matchingDetections.length * 100
    );
    return `Yes, I can see ${matchingDetections.length} ${matchingDetections[0].class}s with an average confidence of ${avgConfidence}%.`;
  };

  /**
   * Speak response with natural voice
   */
  const speakResponse = (text: string) => {
    if (!speechSupported) return;

    try {
      // Cancel any ongoing speech
      window.speechSynthesis.cancel();
      
      // Add slight delay for better user experience
      responseTimeoutRef.current = setTimeout(() => {
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.rate = 0.9;
        utterance.pitch = 1.0;
        utterance.volume = 0.8;
        utterance.voice = getOptimalVoice();
        
        window.speechSynthesis.speak(utterance);
      }, 300);
    } catch (error) {
      console.error('Speech synthesis error:', error);
    }
  };

  /**
   * Get optimal voice for speech synthesis
   */
  const getOptimalVoice = () => {
    try {
      const voices = window.speechSynthesis.getVoices();
      
      // Prefer English voices
      const englishVoices = voices.filter(voice => 
        voice.lang.startsWith('en') && !voice.name.includes('Google')
      );
      
      // Prefer female voices for friendlier interaction
      const femaleVoices = englishVoices.filter(voice => 
        voice.name.toLowerCase().includes('female') || 
        voice.name.toLowerCase().includes('zira') ||
        voice.name.toLowerCase().includes('susan')
      );
      
      return femaleVoices[0] || englishVoices[0] || voices[0] || null;
    } catch (error) {
      console.error('Error getting voices:', error);
      return null;
    }
  };

  /**
   * Toggle voice listening
   */
  const toggleListening = () => {
    if (!recognitionRef.current) return;

    try {
      if (isListening) {
        recognitionRef.current.stop();
      } else {
        recognitionRef.current.start();
        setIsListening(true);
      }
    } catch (error) {
      console.error('Recognition error:', error);
      setIsListening(false);
    }
  };

  /**
   * Toggle voice responses
   */
  const toggleVoiceResponses = () => {
    if (speechSupported) {
      window.speechSynthesis.cancel();
    }
    setVoiceEnabled(!voiceEnabled);
  };

  // Check if browser supports speech features
  const isSupported = speechSupported && recognitionSupported;

  if (!isSupported) {
    return (
      <div className="bg-white/10 backdrop-blur-sm rounded-2xl border border-white/20 p-6">
        <div className="text-center text-white/70">
          <Mic className="w-8 h-8 mx-auto mb-2 opacity-50" />
          <p className="text-sm">Voice interaction not supported in this browser</p>
        </div>
      </div>
    );
  }

  if (!isEnabled) {
    return (
      <div className="bg-white/10 backdrop-blur-sm rounded-2xl border border-white/20 p-6">
        <div className="text-center">
          <button
            onClick={() => onToggle(true)}
            className="flex items-center justify-center gap-2 mx-auto px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg transition-colors"
          >
            <Mic className="w-4 h-4" />
            Enable Voice Interaction
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white/10 backdrop-blur-sm rounded-2xl border border-white/20 p-6">
      <div className="flex items-center gap-3 mb-6">
        <div className="p-2 bg-indigo-500 rounded-lg">
          <Mic className="w-5 h-5 text-white" />
        </div>
        <h2 className="text-xl font-semibold text-white">Voice Assistant</h2>
      </div>

      <div className="space-y-4">
        {/* Voice controls */}
        <div className="flex gap-3">
          <button
            onClick={toggleListening}
            className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl font-medium transition-all duration-200 ${
              isListening
                ? 'bg-red-500 hover:bg-red-600 text-white shadow-lg shadow-red-500/25 animate-pulse'
                : 'bg-green-500 hover:bg-green-600 text-white shadow-lg shadow-green-500/25'
            }`}
          >
            {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            {isListening ? 'Listening...' : 'Ask Me'}
          </button>

          <button
            onClick={toggleVoiceResponses}
            className={`px-4 py-3 rounded-xl font-medium transition-all duration-200 ${
              voiceEnabled
                ? 'bg-blue-500 hover:bg-blue-600 text-white shadow-lg shadow-blue-500/25'
                : 'bg-gray-500 hover:bg-gray-600 text-white shadow-lg shadow-gray-500/25'
            }`}
          >
            {voiceEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>
        </div>

        {/* Status indicator */}
        <div className="text-center">
          <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-sm ${
            isListening 
              ? 'bg-red-500/20 text-red-300 border border-red-500/30'
              : 'bg-green-500/20 text-green-300 border border-green-500/30'
          }`}>
            <div className={`w-2 h-2 rounded-full ${
              isListening ? 'bg-red-400 animate-pulse' : 'bg-green-400'
            }`} />
            {isListening ? 'Listening for your question...' : 'Ready to help'}
          </div>
        </div>

        {/* Last response */}
        {lastResponse && (
          <div className="bg-white/5 rounded-xl p-4">
            <h4 className="text-white font-medium mb-2">Last Response:</h4>
            <p className="text-white/80 text-sm leading-relaxed">{lastResponse}</p>
          </div>
        )}

        {/* Usage tips */}
        <div className="bg-indigo-500/10 border border-indigo-500/20 rounded-xl p-4">
          <h4 className="text-indigo-200 font-medium mb-2">Try asking:</h4>
          <ul className="text-indigo-200/80 text-sm space-y-1">
            <li>• "What do you see?"</li>
            <li>• "How many objects are there?"</li>
            <li>• "Do you see a person?"</li>
            <li>• "What is this object?"</li>
          </ul>
        </div>

        {/* Disable button */}
        <button
          onClick={() => onToggle(false)}
          className="w-full text-white/60 hover:text-white/80 text-sm transition-colors"
        >
          Disable Voice Interaction
        </button>
      </div>
    </div>
  );
};

export default VoiceInteraction;