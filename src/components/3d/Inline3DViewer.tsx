import React, { Suspense, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, useGLTF, Html } from '@react-three/drei';
import * as THREE from 'three';

interface Inline3DViewerProps {
  modelUrl: string;
  className?: string;
  autoRotate?: boolean;
  showControls?: boolean;
  onLoad?: () => void;
  onError?: (error: Error) => void;
  onExpand?: () => void;
}

interface SimpleModel3DProps {
  url: string;
  onLoad?: () => void;
  onError?: (error: Error) => void;
}

const SimpleModel3D: React.FC<SimpleModel3DProps> = ({ url, onLoad, onError }) => {
  const meshRef = useRef<THREE.Group>(null);
  
  try {
    const { scene } = useGLTF(url);
    
    // Gentle auto-rotation
    useFrame((_, delta) => {
      if (meshRef.current) {
        meshRef.current.rotation.y += delta * 0.1;
      }
    });

    React.useEffect(() => {
      if (scene && onLoad) {
        onLoad();
      }
    }, [scene, onLoad]);

    return (
      <group ref={meshRef}>
        <primitive object={scene} scale={[1.5, 1.5, 1.5]} />
      </group>
    );
  } catch (error) {
    React.useEffect(() => {
      if (onError) {
        onError(error as Error);
      }
    }, [error, onError]);

    return null;
  }
};

const InlineLoadingSpinner: React.FC = () => (
  <Html center>
    <div className="flex flex-col items-center justify-center text-secondary">
      <div className="w-6 h-6 border-2 border-secondary border-t-transparent rounded-full animate-spin mb-2" />
      <p className="text-xs">Loading...</p>
    </div>
  </Html>
);

const InlineErrorFallback: React.FC<{ error: string }> = ({ error: _ }) => (
  <Html center>
    <div className="flex flex-col items-center justify-center text-secondary max-w-xs text-center">
      <div className="w-8 h-8 bg-background rounded-full flex items-center justify-center mb-2">
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.5}
            d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
          />
        </svg>
      </div>
      <p className="text-xs">3D model unavailable</p>
    </div>
  </Html>
);

export const Inline3DViewer: React.FC<Inline3DViewerProps> = ({
  modelUrl,
  className = '',
  autoRotate = true,
  showControls = true,
  onLoad,
  onError,
  onExpand,
}) => {
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const handleModelLoad = () => {
    setIsLoading(false);
    setError(null);
    onLoad?.();
  };

  const handleModelError = (error: Error) => {
    setIsLoading(false);
    setError(error.message);
    onError?.(error);
  };

  return (
    <div className={`relative bg-background rounded-md overflow-hidden ${className}`}>
      {/* 3D Canvas */}
      <Canvas
        camera={{ position: [0, 0, 4], fov: 50 }}
        gl={{ antialias: true, alpha: true }}
        onCreated={({ gl }) => {
          gl.setClearColor('#FAFAFA', 1);
        }}
      >
        {/* Lighting */}
        <ambientLight intensity={0.6} />
        <directionalLight position={[5, 5, 5]} intensity={0.8} />
        <pointLight position={[-5, -5, -5]} intensity={0.3} />

        {/* Controls */}
        {showControls && (
          <OrbitControls
            enablePan={false}
            enableZoom={true}
            enableRotate={true}
            autoRotate={autoRotate}
            autoRotateSpeed={0.5}
            minDistance={2}
            maxDistance={6}
            minPolarAngle={Math.PI / 6}
            maxPolarAngle={Math.PI - Math.PI / 6}
            touches={{
              ONE: THREE.TOUCH.ROTATE,
              TWO: THREE.TOUCH.DOLLY_PAN,
            }}
          />
        )}

        {/* 3D Model */}
        <Suspense fallback={<InlineLoadingSpinner />}>
          {!error && (
            <SimpleModel3D
              url={modelUrl}
              onLoad={handleModelLoad}
              onError={handleModelError}
            />
          )}
          {error && <InlineErrorFallback error={error} />}
        </Suspense>
      </Canvas>

      {/* Expand Button */}
      {onExpand && !error && (
        <button
          onClick={onExpand}
          className="absolute top-2 right-2 bg-white/90 hover:bg-white text-primary p-2 rounded-sm shadow-subtle transition-colors duration-200"
          title="View in full screen"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1.5}
              d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4"
            />
          </svg>
        </button>
      )}

      {/* 3D Indicator */}
      {!error && (
        <div className="absolute bottom-2 left-2">
          <div className="bg-primary text-white text-xs px-2 py-1 rounded-sm font-medium">
            3D
          </div>
        </div>
      )}

      {/* Loading Overlay */}
      {isLoading && (
        <div className="absolute inset-0 bg-background/80 flex items-center justify-center">
          <div className="text-center text-secondary">
            <div className="w-8 h-8 border-2 border-secondary border-t-transparent rounded-full animate-spin mx-auto mb-2" />
            <p className="text-sm">Loading 3D model...</p>
          </div>
        </div>
      )}
    </div>
  );
};