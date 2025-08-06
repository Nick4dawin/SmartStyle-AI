import { Router } from 'express';
import authRoutes from './auth.js';
import wardrobeRoutes from './wardrobe.js';
import outfitRoutes from './outfits.js';
import recommendationRoutes from './recommendations.js';
import analyticsRoutes from './analytics.js';
import analyticsRoutes from './analytics.js';

const router = Router();

// Health check endpoint
router.get('/health', async (req, res) => {
  try {
    const { getConnectionStatus, getDatabaseStats } = await import('../config/database.js');
    const { getLoggingStats } = await import('../config/logging.js');
    
    const dbStatus = getConnectionStatus();
    const dbStats = await getDatabaseStats();
    const loggingStats = getLoggingStats();
    
    res.json({
      success: true,
      message: 'SmartCloset AI API is running',
      timestamp: new Date().toISOString(),
      version: process.env.npm_package_version || '1.0.0',
      environment: process.env.NODE_ENV || 'development',
      uptime: process.uptime(),
      database: {
        status: dbStatus,
        stats: dbStats,
      },
      logging: loggingStats,
      memory: {
        used: Math.round(process.memoryUsage().heapUsed / 1024 / 1024),
        total: Math.round(process.memoryUsage().heapTotal / 1024 / 1024),
        external: Math.round(process.memoryUsage().external / 1024 / 1024),
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Health check failed',
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

// Mount route modules
router.use('/auth', authRoutes);
router.use('/wardrobe', wardrobeRoutes);
router.use('/outfits', outfitRoutes);
router.use('/recommendations', recommendationRoutes);
router.use('/analytics', analyticsRoutes);
router.use('/analytics', analyticsRoutes);

export default router;