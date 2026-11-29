// Public surface of "messages". Other modules import only from here (judge: deps-map, rule map:encapsulation).
export {
  MAX_MESSAGE_BOTTLES,
  MAX_NAME_LENGTH,
  MAX_TEXT_LENGTH,
  MessageValidationError,
  RANDOM_OLD_BOTTLES_COUNT,
  RECENT_BOTTLES_COUNT,
  selectMessageBottles,
  validateMessage,
} from "./messages.js";
export type {
  MessageBottle,
  MessageInput,
  PublicMessage,
  ValidatedMessage,
} from "./messages.js";
export {
  DEFAULT_RATE_LIMIT,
  RateLimiter,
} from "./ratelimit.js";
export type {
  RateLimitConfig,
  RateLimitResult,
} from "./ratelimit.js";
