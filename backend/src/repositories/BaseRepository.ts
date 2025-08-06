import mongoose, { Document, Model, FilterQuery, UpdateQuery, QueryOptions } from 'mongoose';

export interface PaginationOptions {
  page?: number;
  limit?: number;
  sort?: Record<string, 1 | -1>;
}

export interface PaginatedResult<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
}

export abstract class BaseRepository<T extends Document> {
  protected model: Model<T>;

  constructor(model: Model<T>) {
    this.model = model;
  }

  async create(data: Partial<T>): Promise<T> {
    try {
      const document = new this.model(data);
      return await document.save();
    } catch (error) {
      this.handleError(error, 'create');
      throw error;
    }
  }

  async findById(id: string, options?: QueryOptions): Promise<T | null> {
    try {
      if (!mongoose.Types.ObjectId.isValid(id)) {
        return null;
      }
      return await this.model.findById(id, undefined, options);
    } catch (error) {
      this.handleError(error, 'findById');
      throw error;
    }
  }

  async findOne(filter: FilterQuery<T>, options?: QueryOptions): Promise<T | null> {
    try {
      return await this.model.findOne(filter, undefined, options);
    } catch (error) {
      this.handleError(error, 'findOne');
      throw error;
    }
  }

  async find(filter: FilterQuery<T> = {}, options?: QueryOptions): Promise<T[]> {
    try {
      return await this.model.find(filter, undefined, options);
    } catch (error) {
      this.handleError(error, 'find');
      throw error;
    }
  }

  async findWithPagination(
    filter: FilterQuery<T> = {},
    paginationOptions: PaginationOptions = {}
  ): Promise<PaginatedResult<T>> {
    try {
      const { page = 1, limit = 10, sort = { createdAt: -1 } } = paginationOptions;
      const skip = (page - 1) * limit;

      const [data, total] = await Promise.all([
        this.model.find(filter).sort(sort).skip(skip).limit(limit),
        this.model.countDocuments(filter),
      ]);

      const pages = Math.ceil(total / limit);

      return {
        data,
        pagination: {
          page,
          limit,
          total,
          pages,
          hasNext: page < pages,
          hasPrev: page > 1,
        },
      };
    } catch (error) {
      this.handleError(error, 'findWithPagination');
      throw error;
    }
  }

  async updateById(id: string, update: UpdateQuery<T>, options?: QueryOptions): Promise<T | null> {
    try {
      if (!mongoose.Types.ObjectId.isValid(id)) {
        return null;
      }
      return await this.model.findByIdAndUpdate(id, update, { 
        new: true, 
        runValidators: true,
        ...options 
      });
    } catch (error) {
      this.handleError(error, 'updateById');
      throw error;
    }
  }

  async updateOne(
    filter: FilterQuery<T>,
    update: UpdateQuery<T>,
    options?: QueryOptions
  ): Promise<T | null> {
    try {
      return await this.model.findOneAndUpdate(filter, update, {
        new: true,
        runValidators: true,
        ...options,
      });
    } catch (error) {
      this.handleError(error, 'updateOne');
      throw error;
    }
  }

  async updateMany(
    filter: FilterQuery<T>,
    update: UpdateQuery<T>,
    options?: QueryOptions
  ): Promise<{ matchedCount: number; modifiedCount: number }> {
    try {
      const result = await this.model.updateMany(filter, update, options);
      return {
        matchedCount: result.matchedCount,
        modifiedCount: result.modifiedCount,
      };
    } catch (error) {
      this.handleError(error, 'updateMany');
      throw error;
    }
  }

  async deleteById(id: string): Promise<T | null> {
    try {
      if (!mongoose.Types.ObjectId.isValid(id)) {
        return null;
      }
      return await this.model.findByIdAndDelete(id);
    } catch (error) {
      this.handleError(error, 'deleteById');
      throw error;
    }
  }

  async deleteOne(filter: FilterQuery<T>): Promise<T | null> {
    try {
      return await this.model.findOneAndDelete(filter);
    } catch (error) {
      this.handleError(error, 'deleteOne');
      throw error;
    }
  }

  async deleteMany(filter: FilterQuery<T>): Promise<{ deletedCount: number }> {
    try {
      const result = await this.model.deleteMany(filter);
      return { deletedCount: result.deletedCount };
    } catch (error) {
      this.handleError(error, 'deleteMany');
      throw error;
    }
  }

  // Alias for deleteById for backward compatibility
  async delete(id: string): Promise<T | null> {
    return this.deleteById(id);
  }

  // Alias for updateById for backward compatibility
  async update(id: string, update: UpdateQuery<T>, options?: QueryOptions): Promise<T | null> {
    return this.updateById(id, update, options);
  }

  async count(filter: FilterQuery<T> = {}): Promise<number> {
    try {
      return await this.model.countDocuments(filter);
    } catch (error) {
      this.handleError(error, 'count');
      throw error;
    }
  }

  async exists(filter: FilterQuery<T>): Promise<boolean> {
    try {
      const result = await this.model.exists(filter);
      return !!result;
    } catch (error) {
      this.handleError(error, 'exists');
      throw error;
    }
  }

  async aggregate(pipeline: any[]): Promise<any[]> {
    try {
      return await this.model.aggregate(pipeline);
    } catch (error) {
      this.handleError(error, 'aggregate');
      throw error;
    }
  }

  async transaction<R>(callback: (session: mongoose.ClientSession) => Promise<R>): Promise<R> {
    const session = await mongoose.startSession();
    
    try {
      session.startTransaction();
      const result = await callback(session);
      await session.commitTransaction();
      return result;
    } catch (error) {
      await session.abortTransaction();
      this.handleError(error, 'transaction');
      throw error;
    } finally {
      await session.endSession();
    }
  }

  protected handleError(error: any, operation: string): void {
    console.error(`Repository error in ${this.model.modelName}.${operation}:`, error);
    
    // You can add custom error handling logic here
    // For example, logging to external services, transforming errors, etc.
  }

  protected validateObjectId(id: string): boolean {
    return mongoose.Types.ObjectId.isValid(id);
  }

  protected createObjectId(id?: string): mongoose.Types.ObjectId {
    return id ? new mongoose.Types.ObjectId(id) : new mongoose.Types.ObjectId();
  }
}