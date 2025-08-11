import React, { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import type { Detection } from '../types/detection';

interface DetectionCanvasProps {
  videoRef: React.RefObject<HTMLVideoElement>;
  detections: Detection[];
}

/**
 * DetectionCanvas component renders bounding boxes and labels
 * over the video stream with smooth animations and color coding
 */
const DetectionCanvas = forwardRef<HTMLCanvasElement, DetectionCanvasProps>(
  ({ videoRef, detections }, ref) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);

    // Expose canvas element to parent component
    useImperativeHandle(ref, () => canvasRef.current!);

    useEffect(() => {
      drawDetections();
    }, [detections]);

    // Update canvas size when video dimensions change
    useEffect(() => {
      const updateCanvasSize = () => {
        if (canvasRef.current && videoRef.current) {
          const video = videoRef.current;
          const canvas = canvasRef.current;
          
          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;
          
          // Match video element size for proper overlay
          canvas.style.width = `${video.offsetWidth}px`;
          canvas.style.height = `${video.offsetHeight}px`;
        }
      };

      // Listen for video resize events
      const video = videoRef.current;
      if (video) {
        video.addEventListener('loadedmetadata', updateCanvasSize);
        video.addEventListener('resize', updateCanvasSize);
        
        // Initial size setup
        if (video.videoWidth > 0) {
          updateCanvasSize();
        }
      }

      // Cleanup event listeners
      return () => {
        if (video) {
          video.removeEventListener('loadedmetadata', updateCanvasSize);
          video.removeEventListener('resize', updateCanvasSize);
        }
      };
    }, [videoRef]);

    /**
     * Draw bounding boxes and labels for detected objects
     */
    const drawDetections = () => {
      const canvas = canvasRef.current;
      const video = videoRef.current;
      
      if (!canvas || !video || video.videoWidth === 0) return;

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // Clear previous drawings
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Set up drawing styles
      ctx.lineWidth = 3;
      ctx.font = 'bold 16px Arial';
      ctx.textBaseline = 'top';

      // Color palette for different object classes
      const colors = [
        '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7',
        '#DDA0DD', '#98D8C8', '#F7DC6F', '#BB8FCE', '#85C1E9'
      ];

      detections.forEach((detection, index) => {
        const [x, y, width, height] = detection.bbox;
        const color = colors[index % colors.length];
        
        // Draw bounding box with rounded corners effect
        ctx.strokeStyle = color;
        ctx.setLineDash([]);
        ctx.strokeRect(x, y, width, height);

        // Draw semi-transparent fill for better visibility
        ctx.fillStyle = color + '20';
        ctx.fillRect(x, y, width, height);

        // Prepare label text
        const label = `${detection.class} (${Math.round(detection.score * 100)}%)`;
        const textMetrics = ctx.measureText(label);
        const textWidth = textMetrics.width;
        const textHeight = 20;

        // Draw label background with rounded corners
        const labelX = x;
        const labelY = y - textHeight - 4;
        const padding = 8;

        ctx.fillStyle = color;
        ctx.fillRect(
          labelX - padding/2, 
          Math.max(0, labelY - padding/2), 
          textWidth + padding, 
          textHeight + padding
        );

        // Draw label text
        ctx.fillStyle = '#FFFFFF';
        ctx.fillText(
          label, 
          labelX + padding/2, 
          Math.max(padding/2, labelY + padding/2)
        );

        // Draw corner indicators for a modern look
        drawCornerIndicators(ctx, x, y, width, height, color);
      });
    };

    /**
     * Draw corner indicators for a modern bounding box appearance
     */
    const drawCornerIndicators = (
      ctx: CanvasRenderingContext2D, 
      x: number, 
      y: number, 
      width: number, 
      height: number, 
      color: string
    ) => {
      const cornerLength = 20;
      ctx.strokeStyle = color;
      ctx.lineWidth = 4;
      ctx.setLineDash([]);

      // Top-left corner
      ctx.beginPath();
      ctx.moveTo(x, y + cornerLength);
      ctx.lineTo(x, y);
      ctx.lineTo(x + cornerLength, y);
      ctx.stroke();

      // Top-right corner
      ctx.beginPath();
      ctx.moveTo(x + width - cornerLength, y);
      ctx.lineTo(x + width, y);
      ctx.lineTo(x + width, y + cornerLength);
      ctx.stroke();

      // Bottom-left corner
      ctx.beginPath();
      ctx.moveTo(x, y + height - cornerLength);
      ctx.lineTo(x, y + height);
      ctx.lineTo(x + cornerLength, y + height);
      ctx.stroke();

      // Bottom-right corner
      ctx.beginPath();
      ctx.moveTo(x + width - cornerLength, y + height);
      ctx.lineTo(x + width, y + height);
      ctx.lineTo(x + width, y + height - cornerLength);
      ctx.stroke();
    };

    return (
      <canvas
        ref={canvasRef}
        className="absolute inset-0 pointer-events-none rounded-xl"
        style={{
          transform: 'scaleX(-1)' // Mirror canvas to match video
        }}
      />
    );
  }
);

DetectionCanvas.displayName = 'DetectionCanvas';

export default DetectionCanvas;