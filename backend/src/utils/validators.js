const { z } = require('zod');

// Auth schemas
const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  fullName: z.string().min(2).max(255),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

const idSchema = z.string().trim().min(1);

// Fund schemas
const fundCreateSchema = z.object({
  name: z.string().min(3).max(255),
  description: z.string().max(1000).optional(),
  category: z.string().min(2).max(50),
  goal_amount: z.number().positive(),
});

const donationCreateSchema = z.object({
  fund_id: idSchema,
  amount: z.number().positive(),
});

const requestCreateSchema = z.object({
  fund_id: idSchema,
  title: z.string().min(5).max(255),
  description: z.string().max(2000),
  requested_amount: z.number().positive(),
  attachments: z.array(z.string().url()).optional(),
});

const voteSchema = z.object({
  request_id: idSchema,
  vote: z.boolean(),
  reason: z.string().max(500).optional(),
});

const validateRequest = (schema, data) => {
  const result = schema.safeParse(data);
  return result;
};

module.exports = {
  registerSchema,
  loginSchema,
  fundCreateSchema,
  donationCreateSchema,
  requestCreateSchema,
  voteSchema,
  validateRequest,
};
