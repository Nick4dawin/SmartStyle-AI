import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { connectDatabase, disconnectDatabase } from '../config/database.js';
import { User } from '../models/User.js';
import { ClothingItem } from '../models/ClothingItem.js';
import { Outfit } from '../models/Outfit.js';

// Load environment variables
dotenv.config();

interface Migration {
  version: string;
  description: string;
  up: () => Promise<void>;
  down: () => Promise<void>;
}

const migrations: Migration[] = [
  {
    version: '1.0.0',
    description: 'Initial schema setup',
    up: async () => {
      console.log('Creating initial indexes...');
      
      // Ensure all models are registered
      await User.createIndexes();
      await ClothingItem.createIndexes();
      await Outfit.createIndexes();
      
      console.log('✅ Initial indexes created');
    },
    down: async () => {
      console.log('Dropping all indexes...');
      
      await User.collection.dropIndexes();
      await ClothingItem.collection.dropIndexes();
      await Outfit.collection.dropIndexes();
      
      console.log('✅ All indexes dropped');
    },
  },
  {
    version: '1.1.0',
    description: 'Add text search indexes',
    up: async () => {
      console.log('Creating text search indexes...');
      
      // Text search for clothing items
      await ClothingItem.collection.createIndex({
        name: 'text',
        'attributes.brand': 'text',
        tags: 'text',
      }, {
        name: 'clothing_text_search',
        weights: {
          name: 10,
          'attributes.brand': 5,
          tags: 1,
        },
      });
      
      // Text search for outfits
      await Outfit.collection.createIndex({
        name: 'text',
        aiReasoning: 'text',
      }, {
        name: 'outfit_text_search',
        weights: {
          name: 10,
          aiReasoning: 1,
        },
      });
      
      console.log('✅ Text search indexes created');
    },
    down: async () => {
      console.log('Dropping text search indexes...');
      
      await ClothingItem.collection.dropIndex('clothing_text_search');
      await Outfit.collection.dropIndex('outfit_text_search');
      
      console.log('✅ Text search indexes dropped');
    },
  },
];

// Migration tracking collection
const migrationSchema = new mongoose.Schema({
  version: { type: String, required: true, unique: true },
  appliedAt: { type: Date, default: Date.now },
  description: String,
});

const Migration = mongoose.model('Migration', migrationSchema);

async function getAppliedMigrations(): Promise<string[]> {
  const applied = await Migration.find({}).sort({ appliedAt: 1 });
  return applied.map(m => m.version);
}

async function markMigrationApplied(version: string, description: string): Promise<void> {
  await Migration.create({ version, description });
}

async function markMigrationReverted(version: string): Promise<void> {
  await Migration.deleteOne({ version });
}

async function runMigrations(): Promise<void> {
  console.log('🚀 Starting database migrations...');
  
  const appliedMigrations = await getAppliedMigrations();
  console.log(`📋 Applied migrations: ${appliedMigrations.join(', ') || 'none'}`);
  
  for (const migration of migrations) {
    if (!appliedMigrations.includes(migration.version)) {
      console.log(`⬆️ Applying migration ${migration.version}: ${migration.description}`);
      
      try {
        await migration.up();
        await markMigrationApplied(migration.version, migration.description);
        console.log(`✅ Migration ${migration.version} applied successfully`);
      } catch (error) {
        console.error(`❌ Migration ${migration.version} failed:`, error);
        throw error;
      }
    } else {
      console.log(`⏭️ Migration ${migration.version} already applied`);
    }
  }
  
  console.log('🎉 All migrations completed successfully');
}

async function rollbackMigration(targetVersion?: string): Promise<void> {
  console.log('🔄 Starting migration rollback...');
  
  const appliedMigrations = await getAppliedMigrations();
  
  if (appliedMigrations.length === 0) {
    console.log('ℹ️ No migrations to rollback');
    return;
  }
  
  // Rollback migrations in reverse order
  const migrationsToRollback = targetVersion
    ? appliedMigrations.filter(v => v > targetVersion)
    : [appliedMigrations[appliedMigrations.length - 1]];
  
  for (const version of migrationsToRollback.reverse()) {
    const migration = migrations.find(m => m.version === version);
    
    if (!migration) {
      console.warn(`⚠️ Migration ${version} not found in migration files`);
      continue;
    }
    
    console.log(`⬇️ Rolling back migration ${version}: ${migration.description}`);
    
    try {
      await migration.down();
      await markMigrationReverted(version);
      console.log(`✅ Migration ${version} rolled back successfully`);
    } catch (error) {
      console.error(`❌ Rollback of migration ${version} failed:`, error);
      throw error;
    }
  }
  
  console.log('🎉 Rollback completed successfully');
}

async function main(): Promise<void> {
  const command = process.argv[2];
  const targetVersion = process.argv[3];
  
  try {
    await connectDatabase();
    
    switch (command) {
      case 'up':
        await runMigrations();
        break;
      case 'down':
        await rollbackMigration(targetVersion);
        break;
      case 'status':
        const applied = await getAppliedMigrations();
        console.log('📋 Migration Status:');
        for (const migration of migrations) {
          const status = applied.includes(migration.version) ? '✅ Applied' : '⏳ Pending';
          console.log(`  ${migration.version}: ${status} - ${migration.description}`);
        }
        break;
      default:
        console.log('Usage:');
        console.log('  npm run migrate up          - Apply all pending migrations');
        console.log('  npm run migrate down        - Rollback last migration');
        console.log('  npm run migrate down 1.0.0  - Rollback to specific version');
        console.log('  npm run migrate status      - Show migration status');
        process.exit(1);
    }
  } catch (error) {
    console.error('❌ Migration failed:', error);
    process.exit(1);
  } finally {
    await disconnectDatabase();
  }
}

// Run if called directly
if (import.meta.url === `file://${process.argv[1]}`) {
  main();
}