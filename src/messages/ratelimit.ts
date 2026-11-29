// Module "messages": rate limiting logic to stop spam (R-010, S-017).
export interface RateLimitConfig {
  readonly maxRequests: number;
  readonly windowMs: number;
}

export const DEFAULT_RATE_LIMIT: RateLimitConfig = {
  maxRequests: 3,
  windowMs: 60 * 60 * 1000, // 3 messages per hour per IP
};

export interface RateLimitResult {
  readonly allowed: boolean;
  readonly remaining: number;
  readonly resetAt: number;
}

export class RateLimiter {
  private readonly hits = new Map<string, number[]>();

  constructor(private readonly config: RateLimitConfig = DEFAULT_RATE_LIMIT) {}

  public check(key: string, now: number = Date.now()): RateLimitResult {
    const timestamps = (this.hits.get(key) ?? []).filter((t) => now - t < this.config.windowMs);
    
    if (timestamps.length >= this.config.maxRequests) {
      const oldest = timestamps[0] ?? now;
      const resetAt = oldest + this.config.windowMs;
      return { allowed: false, remaining: 0, resetAt };
    }

    timestamps.push(now);
    this.hits.set(key, timestamps);

    return {
      allowed: true,
      remaining: this.config.maxRequests - timestamps.length,
      resetAt: now + this.config.windowMs,
    };
  }

  public reset(): void {
    this.hits.clear();
  }
}
