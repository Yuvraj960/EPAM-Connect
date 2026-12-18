import { z } from 'zod';
import {
  DISCUSSION_CATEGORIES,
  FOOD_PREFERENCES,
  OFFER_ROLES,
  ROOM_TYPES,
  type OfferRole,
} from './locations.js';

// Accepts Indian 10-digit mobile numbers (6-9 start), +91 prefixed, or international E.164 (+[1-9]...)
const PHONE_REGEX = /^(?:\+91[\s-]?)?[6-9]\d{9}$|^\+[1-9]\d{7,14}$/;
const LINKEDIN_REGEX = /^https?:\/\/(www\.)?linkedin\.com\/(in|pub)\/[A-Za-z0-9_-]+\/?(\?.*)?$/i;
const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z\d]).{8,128}$/;

export function normalizePhone(raw: string): string {
  const cleaned = raw.replace(/[\s-()]/g, '');
  if (/^[6-9]\d{9}$/.test(cleaned)) {
    return `+91${cleaned}`;
  }
  return cleaned;
}

export const phoneSchema = z
  .string()
  .trim()
  .transform((val) => val.replace(/[\s-()]/g, ''))
  .refine((val) => PHONE_REGEX.test(val), {
    message: 'Enter a valid Indian mobile number (10 digits or +91) or international E.164 number.',
  })
  .transform(normalizePhone);

export const optionalLinkedinSchema = z
  .string()
  .trim()
  .optional()
  .default('')
  .refine((val) => val === '' || LINKEDIN_REGEX.test(val), {
    message: 'Enter a valid LinkedIn profile URL (e.g. https://www.linkedin.com/in/username).',
  });

export const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters long.')
  .max(128, 'Password cannot exceed 128 characters.')
  .regex(
    PASSWORD_REGEX,
    'Password must include uppercase, lowercase, a number, and a special character.'
  );

const offerRoleField = z
  .enum(OFFER_ROLES)
  .or(z.literal(''))
  .optional()
  .default('');

function validateOfferRoleRequirement(
  data: { hasReceivedOfferLetter: boolean; offerRole?: string },
  ctx: z.RefinementCtx
) {
  if (data.hasReceivedOfferLetter && !OFFER_ROLES.includes(data.offerRole as OfferRole)) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'Please select your offered role.',
      path: ['offerRole'],
    });
  }
}

export const registerSchema = z
  .object({
    fullName: z.string().trim().min(2, 'Full name must be at least 2 characters.').max(80),
    email: z.string().trim().toLowerCase().email('Enter a valid email address.'),
    phoneNumber: phoneSchema,
    linkedinUrl: optionalLinkedinSchema,
    collegeName: z.string().trim().min(2, 'College name is required.').max(120),
    joiningBatch: z
      .string()
      .trim()
      .regex(/^\d{4}$/, 'Joining batch must be a 4-digit year.')
      .optional()
      .default('2027'),
    hasReceivedOfferLetter: z.boolean({
      required_error: 'Please select whether you have received the offer letter.',
      invalid_type_error: 'Please select whether you have received the offer letter.',
    }),
    offerRole: offerRoleField,
    password: passwordSchema,
    confirmPassword: z.string(),
    acceptedTerms: z.literal(true, {
      errorMap: () => ({ message: 'You must accept the Terms of Service and Privacy Policy.' }),
    }),
  })
  .superRefine((data, ctx) => {
    if (data.password !== data.confirmPassword) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Passwords do not match.',
        path: ['confirmPassword'],
      });
    }
    validateOfferRoleRequirement(data, ctx);
  });

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid email address.'),
  password: z.string().min(1, 'Password is required.'),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid email address.'),
});

export const resetPasswordSchema = z
  .object({
    token: z.string().min(10, 'Invalid reset token.'),
    password: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match.',
    path: ['confirmPassword'],
  });

export const updateProfileSchema = z
  .object({
    fullName: z.string().trim().min(2, 'Full name must be at least 2 characters.').max(80),
    phoneNumber: phoneSchema,
    linkedinUrl: optionalLinkedinSchema,
    collegeName: z.string().trim().min(2, 'College name is required.').max(120),
    avatarUrl: z
      .string()
      .trim()
      .optional()
      .default('')
      .refine((val) => val === '' || /^https?:\/\/.+/i.test(val), {
        message: 'Avatar URL must start with http:// or https://',
      }),
    hasReceivedOfferLetter: z.boolean().optional().default(false),
    offerRole: offerRoleField,
  })
  .superRefine((data, ctx) => {
    validateOfferRoleRequirement(data, ctx);
  });

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required.'),
    newPassword: passwordSchema,
    confirmNewPassword: z.string(),
  })
  .refine((data) => data.newPassword === data.confirmNewPassword, {
    message: 'New passwords do not match.',
    path: ['confirmNewPassword'],
  });

export const contactVisibilitySchema = z
  .object({
    linkedin: z.boolean().default(true),
    email: z.boolean().default(false),
    phone: z.boolean().default(false),
  })
  .refine((v) => v.linkedin || v.email || v.phone, {
    message: 'Select at least one contact method to share.',
  });

export const shareJoiningSchema = z.object({
  joiningDate: z
    .string()
    .trim()
    .refine((val) => !Number.isNaN(Date.parse(val)), { message: 'Valid joining date is required.' }),
  location: z.string().trim().min(2, 'Joining location is required.').max(64),
  joiningBatch: z
    .string()
    .trim()
    .regex(/^\d{4}$/, 'Joining batch must be a 4-digit year.')
    .optional()
    .default('2027'),
  linkedinUrl: optionalLinkedinSchema,
  contactVisibility: contactVisibilitySchema,
  consentConfirmed: z.literal(true, {
    errorMap: () => ({
      message: 'You must confirm explicit consent to display your selected contact details.',
    }),
  }),
});

export const createReportSchema = z.object({
  targetType: z.enum(['user', 'post', 'comment', 'roommate']),
  targetId: z.string().trim().min(1, 'Target ID is required.'),
  reason: z.string().trim().min(3, 'Please provide a reason.').max(120),
  details: z.string().trim().max(1000).optional().default(''),
});

export const createPostSchema = z.object({
  title: z.string().trim().min(4, 'Title must be at least 4 characters.').max(140),
  content: z.string().trim().min(10, 'Post content must be at least 10 characters.').max(3000),
  location: z.string().trim().min(2).max(64).default('all'),
  category: z.enum(DISCUSSION_CATEGORIES).default('general'),
});

export const createCommentSchema = z.object({
  content: z.string().trim().min(2, 'Comment cannot be empty.').max(1000),
});

export const roommateProfileSchema = z.object({
  location: z.string().trim().min(2, 'Location is required.').max(64),
  preferredLocality: z.string().trim().min(2, 'Preferred locality is required.').max(120),
  monthlyBudget: z.number().int().min(2000, 'Budget must be at least 2,000 INR.').max(100000),
  roomType: z.enum(ROOM_TYPES),
  moveInDate: z
    .string()
    .trim()
    .refine((val) => !Number.isNaN(Date.parse(val)), { message: 'Valid move-in date is required.' }),
  foodPreference: z.enum(FOOD_PREFERENCES).default('no_preference'),
  notes: z.string().trim().max(500).optional().default(''),
  contactVisibility: contactVisibilitySchema,
  consentConfirmed: z.literal(true, {
    errorMap: () => ({
      message: 'You must consent to displaying selected contact methods on the roommate board.',
    }),
  }),
});

export const createLocationSchema = z.object({
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9_]+$/, 'Slug can contain lowercase letters, numbers, and underscores only.'),
  name: z.string().trim().min(2).max(80),
  city: z.string().trim().min(2).max(60),
  officeCode: z.string().trim().min(2).max(40).optional().default('New office'),
  description: z.string().trim().max(300).optional().default(''),
  addressHint: z.string().trim().max(160).optional().default(''),
  order: z.number().int().min(1).max(100).optional().default(10),
});

export const createAnnouncementSchema = z.object({
  title: z.string().trim().min(3).max(140),
  body: z.string().trim().min(5).max(2000),
  location: z.string().trim().default('all'),
  joiningBatch: z.string().trim().regex(/^\d{4}$/).default('2027'),
  isPinned: z.boolean().optional().default(false),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
export type ShareJoiningInput = z.infer<typeof shareJoiningSchema>;
export type CreatePostInput = z.infer<typeof createPostSchema>;
export type RoommateProfileInput = z.infer<typeof roommateProfileSchema>;
