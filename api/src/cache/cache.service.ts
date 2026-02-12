import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';

@Injectable()
export class CacheService {
  private redis: Redis | null = null;
  private isConnected = false;

  constructor(private configService: ConfigService) {
    // Lazy initialize Redis on first use
  }

  private async ensureConnected(): Promise<void> {
    if (this.redis && this.isConnected) return;

    try {
      if (!this.redis) {
        this.redis = new Redis({
          host: this.configService.get('REDIS_HOST') || 'localhost',
          port: this.configService.get('REDIS_PORT') || 6379,
          maxRetriesPerRequest: null,
          enableReadyCheck: false,
          enableOfflineQueue: false,
          retryStrategy: (times) => Math.min(times * 50, 2000),
          lazyConnect: true,
        });

        // Suppress unhandled error events
        this.redis.on('error', (err) => {
          console.warn('Redis connection warning:', err.message);
        });
      }

      if (!this.isConnected) {
        await this.redis.connect();
        this.isConnected = true;
      }
    } catch (error) {
      console.warn('Redis connection failed, cache will be unavailable:', error);
      this.redis = null;
      this.isConnected = false;
    }
  }

  async get<T>(key: string): Promise<T | null> {
    try {
      await this.ensureConnected();
      if (!this.redis) return null;
      const data = await this.redis.get(key);
      return data ? JSON.parse(data) : null;
    } catch (error) {
      console.warn(`Cache get error for key ${key}:`, error);
      return null;
    }
  }

  async set<T>(key: string, value: T, ttl: number = 3600): Promise<void> {
    try {
      await this.ensureConnected();
      if (!this.redis) return;
      await this.redis.setex(key, ttl, JSON.stringify(value));
    } catch (error) {
      console.warn(`Cache set error for key ${key}:`, error);
    }
  }

  async del(key: string | string[]): Promise<void> {
    try {
      await this.ensureConnected();
      if (!this.redis) return;
      if (Array.isArray(key)) {
        if (key.length > 0) await this.redis.del(...key);
      } else {
        await this.redis.del(key);
      }
    } catch (error) {
      console.warn(`Cache delete error for key(s):`, error);
    }
  }

  async invalidatePattern(pattern: string): Promise<void> {
    try {
      await this.ensureConnected();
      if (!this.redis) return;
      const keys = await this.redis.keys(pattern);
      if (keys.length > 0) {
        await this.redis.del(...keys);
      }
    } catch (error) {
      console.warn(`Cache pattern invalidation error:`, error);
    }
  }

  async getOrSet<T>(
    key: string,
    fn: () => Promise<T>,
    ttl: number = 3600,
  ): Promise<T> {
    try {
      const cached = await this.get<T>(key);
      if (cached) return cached;

      const data = await fn();
      await this.set(key, data, ttl);
      return data;
    } catch (error) {
      console.warn(`Cache getOrSet error:`, error);
      return fn();
    }
  }

  async incr(key: string): Promise<number> {
    try {
      await this.ensureConnected();
      if (!this.redis) return 0;
      return await this.redis.incr(key);
    } catch (error) {
      console.warn(`Cache incr error:`, error);
      return 0;
    }
  }

  async decr(key: string): Promise<number> {
    try {
      await this.ensureConnected();
      if (!this.redis) return 0;
      return await this.redis.decr(key);
    } catch (error) {
      console.warn(`Cache decr error:`, error);
      return 0;
    }
  }

  async expire(key: string, ttl: number): Promise<void> {
    try {
      await this.ensureConnected();
      if (!this.redis) return;
      await this.redis.expire(key, ttl);
    } catch (error) {
      console.warn(`Cache expire error:`, error);
    }
  }

  disconnect(): void {
    if (this.redis) {
      this.redis.disconnect();
      this.isConnected = false;
    }
  }
}
