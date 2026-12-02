import * as Joi from 'joi';

export const validationSchema = Joi.object({
  NODE_ENV: Joi.string()
    .valid('development', 'production', 'test')
    .default('development'),
  PORT: Joi.number().port().default(3000),
  API_PREFIX: Joi.string().default('/api/v1'),
  ALLOWED_ORIGINS: Joi.string().required(),

  JWT_ACCESS_SECRET: Joi.string().min(32).required(),
  JWT_ACCESS_EXPIRES_IN: Joi.string().default('15m'),
  REFRESH_TOKEN_TTL_DAYS: Joi.number().default(7),
  OTP_MAX_ATTEMPTS: Joi.number().default(5),

  MAIL_FROM: Joi.string().default('onboarding@resend.dev'),
  MAIL_API_KEY: Joi.string().required(),
  MAIL_DRIVER: Joi.string().required(),

  DATABASE_URL: Joi.string().required(),
  DIRECT_URL: Joi.string().required(),

  OTP_TTL_SECONDS: Joi.number().default(300),
  OTP_RESEND_COOLDOWN_SECONDS: Joi.number().less(Joi.ref('OTP_TTL_SECONDS')),
  OTP_MAX_ISSUES_PER_HOUR: Joi.number().default(5),
  OTP_HMAC_SECRET: Joi.string().min(32).required(),
  LOGIN_MAX_FAILED_ATTEMPTS: Joi.number().default(5),
  LOGIN_LOCK_MINUTES: Joi.number().default(15),

  OTP_TRANSFER_MAX_PER_TRANSFER: Joi.number().integer().min(1).default(3),
  OTP_TRANSFER_MAX_PER_HOUR: Joi.number().integer().min(1).default(20),
});
