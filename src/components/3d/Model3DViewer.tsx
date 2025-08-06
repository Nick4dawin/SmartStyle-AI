import React, { Suspense, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, useGLTF, Html, Environment } from '@react-three/drei';
import { motion, AnimatePresence } from 'framer-motion';
import * as THREE from 'three';

interface Model3DViewerProps {
  modelUrl: string;
  isOpen: boolean;
  onClose: () => void;
  itemName: string;
  fallbackImageUrl?: string;
}

interface Model3DProps {
  url: string;
  onLoad?: () => void;
  onError?: (error: Error) => void;
}

const Model3D: React.FC<Model3DProps> = ({ url, onLoad, onError }) => {
  const meshRef = useRef<THREE.Group>(null);
  
  try {
    const { scene } = useGLTF(url);
    
    // Auto-rotate the model
    useFrame((_, delta) => {
      if (meshRef.current) {
        meshRef.current.rotation.y += delta * 0.2;
      }
    });

    React.useEffect(() => {
      if (scene && onLoad) {
        onLoad();
      }
    }, [scene, onLoad]);

    return (
      <group ref={meshRef}>
        <primitive object={scene} scale={[2, 2, 2]} />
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

const LoadingSpinner: React.FC = () => (
  <Html center>
    <div className="flex flex-col items-center justify-center text-white">
      <div className="w-8 h-8 border-2 border-white border-t-transparent rounded-full animate-spin mb-2" />
      <p className="text-sm">Loading 3D model...</p>
    </div>
  </Html>
);

const ErrorFallback: React.FC<{ 
  error: string; 
  fallbackImageUrl?: string; 
  onRetry: () => void;
}> = ({ error, fallbackImageUrl: _, onRetry }) => (
  <Html center>
    <div className="flex flex-col items-center justify-center text-white max-w-xs text-center">
      <div className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center mb-4">
        <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.5}
            d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
          />
        </svg>
      </div>
      <p className="text-sm mb-4">Failed to load 3D model</p>
      <p className="text-xs text-white/70 mb-4">{error}</p>
      <button
        onClick={onRetry}
        className="bg-white/20 hover:bg-white/30 px-4 py-2 rounded-sm text-sm transition-colors duration-200"
      >
        Retry
      </button>
    </div>
  </Html>
);

export const Model3DViewer: React.FC<Model3DViewerProps> = ({
  modelUrl,
  isOpen,
  onClose,
  itemName,
  fallbackImageUrl,
}) => {
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showControls, setShowControls] = useState(true);
  const [autoRotate, setAutoRotate] = useState(true);
  const controlsRef = useRef<any>(null);

  const handleModelLoad = () => {
    setIsLoading(false);
    setError(null);
  };

  const handleModelError = (error: Error) => {
    setIsLoading(false);
    setError(error.message);
  };

  const handleRetry = () => {
    setIsLoading(true);
    setError(null);
  };

  const resetView = () => {
    if (controlsRef.current) {
      controlsRef.current.reset();
    }
  };

  const toggleAutoRotate = () => {
    setAutoRotate(!autoRotate);
  };

  const handleControlsHide = () => {
    setShowControls(false);
    setTimeout(() => setShowControls(true), 3000);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 bg-black">
          {/* Header */}
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: showControls ? 1 : 0, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="absolute top-0 left-0 right-0 z-10 bg-gradient-to-b from-black/80 to-transparent p-md"
          >
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-white font-heading text-xl">{itemName}</h2>
                <p className="text-white/70 text-sm">3D Model View</p>
              </div>
              <button
                onClick={onClose}
                className="text-white hover:text-white/70 p-2 rounded-sm transition-colors duration-200"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1.5}
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </button>
            </div>
          </motion.div>

          {/* 3D Canvas */}
          <div 
            className="w-full h-full"
            onClick={handleControlsHide}
          >
            <Canvas
              camera={{ position: [0, 0, 5], fov: 50 }}
              gl={{ antialias: true, alpha: true }}
              onCreated={({ gl }) => {
                gl.setClearColor('#000000', 1);
              }}
            >
              {/* Lighting */}
              <ambientLight intensity={0.4} />
              <directionalLight position={[10, 10, 5]} intensity={1} />
              <pointLight position={[-10, -10, -5]} intensity={0.5} />

              {/* Environment */}
              <Environment preset="studio" />

              {/* Controls */}
              <OrbitControls
                ref={controlsRef}
                enablePan={true}
                enableZoom={true}
                enableRotate={true}
                autoRotate={autoRotate}
                autoRotateSpeed={1}
                minDistance={2}
                maxDistance={10}
                minPolarAngle={0}
                maxPolarAngle={Math.PI}
                touches={{
                  ONE: THREE.TOUCH.ROTATE,
                  TWO: THREE.TOUCH.DOLLY_PAN,
                }}
              />

              {/* 3D Model */}
              <Suspense fallback={<LoadingSpinner />}>
                {!error && (
                  <Model3D
                    url={modelUrl}
                    onLoad={handleModelLoad}
                    onError={handleModelError}
                  />
                )}
                {error && (
                  <ErrorFallback
                    error={error}
                    fallbackImageUrl={fallbackImageUrl}
                    onRetry={handleRetry}
                  />
                )}
              </Suspense>
            </Canvas>
          </div>

          {/* Controls Panel */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: showControls ? 1 : 0, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="absolute bottom-0 left-0 right-0 z-10 bg-gradient-to-t from-black/80 to-transparent p-md"
          >
            <div className="flex items-center justify-center gap-md">
              <button
                onClick={resetView}
                className="bg-white/20 hover:bg-white/30 text-white px-4 py-2 rounded-sm text-sm transition-colors duration-200 flex items-center gap-2"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1.5}
                    d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                  />
                </svg>
                Reset View
              </button>

              <button
                onClick={toggleAutoRotate}
                className={`px-4 py-2 rounded-sm text-sm transition-colors duration-200 flex items-center gap-2 ${
                  autoRotate
                    ? 'bg-white/30 text-white'
                    : 'bg-white/20 hover:bg-white/30 text-white/70'
                }`}
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1.5}
                    d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                  />
                </svg>
                Auto Rotate
              </button>
            </div>

            {/* Touch Instructions */}
            <div className="mt-md text-center">
              <p className="text-white/50 text-xs">
                Touch: Rotate • Pinch: Zoom • Two fingers: Pan
              </p>
            </div>
          </motion.div>

          {/* Loading Overlay */}
          {isLoading && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/50 flex items-center justify-center z-20"
            >
              <div className="text-center text-white">
                <div className="w-12 h-12 border-2 border-white border-t-transparent rounded-full animate-spin mx-auto mb-4" />
                <p className="text-lg font-medium">Loading 3D Model</p>
                <p className="text-sm text-white/70 mt-2">This may take a moment...</p>
              </div>
            </motion.div>
          )}
        </div>
      )}
    </AnimatePresence>
  );
};