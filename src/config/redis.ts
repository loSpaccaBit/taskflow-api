import { Redis } from 'ioredis';
import RedisMock from 'ioredis-mock';
import { env } from './env.js';

function createRedis() {
  if (process.env.TEST_USE_MOCK === 'true') {
    return new RedisMock();
  }
  return new Redis(env.REDIS_URL);
}

export const redis = createRedis();
