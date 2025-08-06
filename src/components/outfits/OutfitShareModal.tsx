import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { Outfit } from '../../types';
import { outfitService } from '../../services/api/outfitService';
import { Button } from '../ui/Button';

interface OutfitShareModalProps {
  outfit: Outfit | null;
  isOpen: boolean;
  onClose: () => void;
}

export const OutfitShareModal: React.FC<OutfitShareModalProps> = ({
  outfit,
  isOpen,
  onClose,
}) => {
  const [shareData, setShareData] = useState<{ shareUrl: string; shareId: string } | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const handleShare = async () => {
    if (!outfit) return;

    try {
      setIsLoading(true);
      setError(null);
      
      const result = await outfitService.shareOutfit(outfit._id);
      setShareData(result);
    } catch (error) {
      console.error('Failed to share outfit:', error);
      setError(error instanceof Error ? error.message : 'Failed to share outfit');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopyLink = async () => {
    if (!shareData?.shareUrl) return;

    try {
      await navigator.clipboard.writeText(shareData.shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      console.error('Failed to copy link:', error);
      // Fallback for browsers that don't support clipboard API
      const textArea = document.createElement('textarea');
      textArea.value = shareData.shareUrl;
      document.body.appendChild(textArea);
      textArea.select();
      document.execCommand('copy');
      document.body.removeChild(textArea);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleExportJSON = () => {
    if (!outfit) return;

    const exportData = {
      name: outfit.name,
      items: outfit.items,
      metadata: outfit.metadata,
      aiGenerated: outfit.aiGenerated,
      aiReasoning: outfit.aiReasoning,
      createdAt: outfit.createdAt,
    };

    const dataStr = JSON.stringify(exportData, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    
    const link = document.createElement('a');
    link.href = url;
    link.download = `${outfit.name.replace(/[^a-z0-9]/gi, '_').toLowerCase()}_outfit.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleClose = () => {
    setShareData(null);
    setError(null);
    setCopied(false);
    onClose();
  };

  if (!isOpen || !outfit) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-md">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.9 }}
          className="bg-white rounded-md max-w-md w-full"
        >
          {/* Header */}
          <div className="bg-background border-b border-border px-lg py-md">
            <div className="flex items-center justify-between">
              <h2 className="font-heading text-xl text-primary">
                Share Outfit
              </h2>
              <button
                onClick={handleClose}
                className="p-2 text-secondary hover:text-primary hover:bg-white rounded-sm transition-colors duration-200"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1.5}
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </button>
            </div>
          </div>

          {/* Content */}
          <div className="p-lg">
            {/* Outfit Preview */}
            <div className="text-center mb-lg">
              <h3 className="font-medium text-primary mb-2">{outfit.name}</h3>
              <div className="flex items-center justify-center gap-2 text-sm text-secondary">
                <span>{outfit.items.length} items</span>
                {outfit.metadata.occasion && (
                  <>
                    <span>•</span>
                    <span className="capitalize">{outfit.metadata.occasion}</span>
                  </>
                )}
                {outfit.aiGenerated && (
                  <>
                    <span>•</span>
                    <span className="text-accent">AI Generated</span>
                  </>
                )}
              </div>
            </div>

            {/* Error Message */}
            {error && (
              <div className="bg-danger/10 border border-danger/20 text-danger px-md py-3 rounded-md mb-lg">
                <div className="flex items-center gap-2">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={1.5}
                      d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                    />
                  </svg>
                  {error}
                </div>
              </div>
            )}

            {/* Share Options */}
            {!shareData ? (
              <div className="space-y-md">
                <p className="text-sm text-secondary text-center mb-lg">
                  Generate a shareable link for this outfit that others can view
                </p>

                <Button
                  onClick={handleShare}
                  disabled={isLoading}
                  isLoading={isLoading}
                  className="w-full"
                >
                  <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={1.5}
                      d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.367 2.684 3 3 0 00-5.367-2.684z"
                    />
                  </svg>
                  Generate Share Link
                  </Button>

                <div className="relative">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-border" />
                  </div>
                  <div className="relative flex justify-center text-sm">
                    <span className="px-2 bg-white text-secondary">or</span>
                  </div>
                </div>

                <Button
                  onClick={handleExportJSON}
                  variant="outline"
                  className="w-full"
                >
                  <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={1.5}
                      d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                    />
                  </svg>
                  Export as JSON
                </Button>
              </div>
            ) : (
              <div className="space-y-md">
                <div className="bg-success/10 border border-success/20 text-success px-md py-3 rounded-md">
                  <div className="flex items-center gap-2">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={1.5}
                        d="M5 13l4 4L19 7"
                      />
                    </svg>
                    Share link generated successfully!
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-primary mb-2">
                    Share URL
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={shareData.shareUrl}
                      readOnly
                      className="flex-1 border border-border rounded-sm px-3 py-2 bg-background text-primary text-sm"
                    />
                    <Button
                      onClick={handleCopyLink}
                      variant="outline"
                      className={copied ? 'bg-success text-white border-success' : ''}
                    >
                      {copied ? (
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={1.5}
                            d="M5 13l4 4L19 7"
                          />
                        </svg>
                      ) : (
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={1.5}
                            d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"
                          />
                        </svg>
                      )}
                    </Button>
                  </div>
                  <p className="text-xs text-secondary mt-1">
                    Anyone with this link can view your outfit
                  </p>
                </div>

                <div className="pt-md border-t border-border">
                  <Button
                    onClick={handleExportJSON}
                    variant="outline"
                    className="w-full"
                  >
                    <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={1.5}
                        d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                      />
                    </svg>
                    Export as JSON
                  </Button>
                </div>
              </div>
            )}

            {/* Actions */}
            <div className="flex justify-end pt-lg border-t border-border mt-lg">
              <Button
                onClick={handleClose}
                variant="outline"
              >
                Close
              </Button>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};