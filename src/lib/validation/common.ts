import { z } from 'zod';

// Client-side form rules only (instant feedback). The API re-validates everything.
// Messages are translation keys under `common.validation.*`.

const PK_MOBILE = /^(?:\+92|0092|92|0)?3\d{9}$/;

export const phoneField = z
  .string()
  .trim()
  .min(1, 'required')
  .refine((v) => PK_MOBILE.test(v.replace(/[\s-]/g, '')), 'phone');

export const optionalEmailField = z
  .string()
  .trim()
  .refine((v) => v === '' || z.email().safeParse(v).success, 'email');

export const newPasswordField = z.string().min(8, 'passwordMin').max(128, 'maxLength');

export const requiredText = (max = 120) =>
  z.string().trim().min(1, 'required').max(max, 'maxLength');
