import { prisma } from '../config/database';
import { supabaseAdmin } from '../config/supabase';
import { ApiError } from '../utils/apiResponse';

interface RegisterInput {
  email: string;
  password: string;
  fullName: string;
}

interface LoginInput {
  email: string;
  password: string;
}

/**
 * Register a new user via Supabase Auth + create DB record
 */
export async function register(input: RegisterInput) {
  const { email, password, fullName } = input;

  // Check if user already exists in our DB
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    throw new ApiError(409, 'Email sudah terdaftar.');
  }

  // Create user in Supabase Auth
  const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: fullName },
  });

  if (authError) {
    throw new ApiError(400, `Gagal membuat akun: ${authError.message}`);
  }

  // Create user in our database
  const user = await prisma.user.create({
    data: {
      supabaseId: authData.user.id,
      email,
      fullName,
    },
  });

  return user;
}

/**
 * Login user via Supabase Auth
 */
export async function login(input: LoginInput) {
  const { email, password } = input;

  const { data, error } = await supabaseAdmin.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    throw new ApiError(401, 'Email atau password salah.');
  }

  // Get or create user record in our DB
  let user = await prisma.user.findUnique({
    where: { supabaseId: data.user.id },
  });

  if (!user) {
    user = await prisma.user.create({
      data: {
        supabaseId: data.user.id,
        email: data.user.email!,
        fullName: data.user.user_metadata?.full_name || email.split('@')[0],
      },
    });
  }

  return {
    user,
    session: {
      accessToken: data.session.access_token,
      refreshToken: data.session.refresh_token,
      expiresAt: data.session.expires_at,
    },
  };
}

/**
 * Get user profile by ID
 */
export async function getProfile(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      fullName: true,
      avatarUrl: true,
      role: true,
      createdAt: true,
    },
  });

  if (!user) {
    throw new ApiError(404, 'User tidak ditemukan.');
  }

  return user;
}

/**
 * Update user profile
 */
export async function updateProfile(userId: string, data: { fullName?: string; avatarUrl?: string }) {
  const user = await prisma.user.update({
    where: { id: userId },
    data: {
      ...(data.fullName && { fullName: data.fullName }),
      ...(data.avatarUrl !== undefined && { avatarUrl: data.avatarUrl }),
    },
    select: {
      id: true,
      email: true,
      fullName: true,
      avatarUrl: true,
      role: true,
    },
  });

  return user;
}
