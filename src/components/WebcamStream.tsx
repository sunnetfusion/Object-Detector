import React, { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';

interface WebcamStreamProps {
  onReady?: () => void;
  onError?: (error: string) => void;
}

/**
 * WebcamStream component handles video capture from user's camera
 * with proper error handling and responsive design
 */
const WebcamStream = forwardRef<HTMLVideoElement, WebcamStreamProps>(
  ({ onReady, onError }, ref) => {
    const videoRef = useRef<HTMLVideoElement>(null);
    const streamRef = useRef<MediaStream | null>(null);

    // Expose video element to parent component
    useImperativeHandle(ref, () => videoRef.current!);

    useEffect(() => {
      initializeCamera();
      
      // Cleanup function to stop video stream
      return () => {
        stopCamera();
      };
    }, []);

    /**
     * Initialize camera with optimal settings for object detection
     */
    const initializeCamera = async () => {
      try {
        // Request camera access with HD resolution for better detection accuracy
        const constraints: MediaStreamConstraints = {
          video: {
            width: { ideal: 1280 },
            height: { ideal: 720 },
            frameRate: { ideal: 30 },
            facingMode: 'user' // Front-facing camera by default
          },
          audio: false
        };

        const stream = await navigator.mediaDevices.getUserMedia(constraints);
        streamRef.current = stream;

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          
          // Wait for video to load and start playing
          videoRef.current.onloadedmetadata = () => {
            if (videoRef.current) {
              videoRef.current.play().then(() => {
                onReady?.();
              }).catch((error) => {
                console.error('Error playing video:', error);
                onError?.('Failed to start video playback');
              });
            }
          };
        }
      } catch (error) {
        console.error('Error accessing camera:', error);
        let errorMessage = 'Unable to access camera. ';
        
        if (error instanceof Error) {
          if (error.name === 'NotAllowedError') {
            errorMessage += 'Please allow camera access and refresh the page.';
          } else if (error.name === 'NotFoundError') {
            errorMessage += 'No camera found on this device.';
          } else if (error.name === 'NotReadableError') {
            errorMessage += 'Camera is being used by another application.';
          } else {
            errorMessage += 'Please check your camera settings and try again.';
          }
        }
        
        onError?.(errorMessage);
      }
    };

    /**
     * Stop camera stream and cleanup resources
     */
    const stopCamera = () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => {
          track.stop();
        });
        streamRef.current = null;
      }
    };

    return (
      <div className="relative w-full">
        <video
          ref={videoRef}
          className="w-full h-auto max-h-[500px] object-cover rounded-xl bg-gray-900"
          playsInline
          muted
          style={{
            transform: 'scaleX(-1)' // Mirror video for better user experience
          }}
        />
        
        {/* Video dimensions overlay for debugging */}
        <div className="absolute top-4 left-4 bg-black/50 text-white text-xs px-2 py-1 rounded">
          Live Camera Feed
        </div>
      </div>
    );
  }
);

WebcamStream.displayName = 'WebcamStream';

export default WebcamStream;