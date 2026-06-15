import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { prisma } from '../config/database';
import { ApiError } from '../utils/apiResponse';
import { env } from '../config/env';

interface RegisterInput {
  email: string;
  password: string;
  fullName: string;
  // Optional student profile fields (diisi saat registrasi)
  phone?: string;
  school?: string;
  grade?: string;
  birthDate?: string; // ISO date string, e.g. "2005-08-15"
}

interface LoginInput {
  email: string;
  password: string;
}

/**
 * Generate a signed JWT for a user
 */
function generateToken(userId: string): string {
  return jwt.sign({ sub: userId }, env.JWT_SECRET, { expiresIn: '7d' });
}

/**
 * Register a new STUDENT user.
 * Secara otomatis membuat record student_profiles bersamaan dengan users.
 */
export async function register(input: RegisterInput) {
  const { email, password, fullName, phone, school, grade, birthDate } = input;

  // Check if user already exists
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    throw new ApiError(409, 'Email sudah terdaftar.');
  }

  const hashedPassword = await bcrypt.hash(password, 10);

  // Gunakan transaction supaya user + student_profile terbuat bersamaan
  const user = await prisma.$transaction(async (tx) => {
    const newUser = await tx.user.create({
      data: {
        email,
        fullName,
        password: hashedPassword,
        role: 'STUDENT',
        // Buat student_profile sekaligus (nested create)
        studentProfile: {
          create: {
            phone: phone ?? null,
            school: school ?? null,
            grade: grade ?? null,
            birthDate: birthDate ? new Date(birthDate) : null,
          },
        },
      },
      select: {
        id: true,
        email: true,
        fullName: true,
        avatarUrl: true,
        role: true,
        createdAt: true,
        studentProfile: {
          select: {
            id: true,
            phone: true,
            school: true,
            grade: true,
            birthDate: true,
          },
        },
      },
    });

    return newUser;
  });

  return user;
}

/**
 * Login user — verify password & return JWT
 */
export async function login(input: LoginInput) {
  const { email, password } = input;

  const user = await prisma.user.findUnique({ 
    where: { email },
    include: {
      studentProfile: {
        select: {
          id: true,
          phone: true,
          school: true,
          city: true,
          grade: true,
          birthDate: true,
        },
      },
    },
  });

  if (!user) {
    throw new ApiError(401, 'Email atau password salah.');
  }

  const valid = await bcrypt.compare(password, user.password);
  if (!valid) {
    throw new ApiError(401, 'Email atau password salah.');
  }

  const token = generateToken(user.id);

  const { password: _pwd, ...safeUser } = user;

  return {
    user: safeUser,
    session: {
      accessToken: token,
      refreshToken: token, // single-token setup; refresh can be extended later
      expiresAt: Math.floor(Date.now() / 1000) + 7 * 24 * 60 * 60,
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
      studentProfile: {
        select: {
          id: true,
          phone: true,
          school: true,
          city: true,
          grade: true,
          birthDate: true,
        },
      },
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
export async function updateProfile(
  userId: string,
  data: {
    fullName?: string;
    avatarUrl?: string;
    phone?: string | null;
    school?: string | null;
    city?: string | null;
    grade?: string | null;
    birthDate?: string | null;
  }
) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { role: true },
  });

  if (!user) throw new ApiError(404, 'User tidak ditemukan.');

  const updatedUser = await prisma.$transaction(async (tx) => {
    // Update main user table
    const mainUpdate = await tx.user.update({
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
        createdAt: true,
      },
    });

    // Update student_profiles if user is STUDENT
    let studentProfileUpdate = null;
    if (user.role === 'STUDENT') {
      const spData: any = {};
      if (data.phone !== undefined) spData.phone = data.phone;
      if (data.school !== undefined) spData.school = data.school;
      if (data.city !== undefined) spData.city = data.city;
      if (data.grade !== undefined) spData.grade = data.grade;
      if (data.birthDate !== undefined) {
        spData.birthDate = data.birthDate ? new Date(data.birthDate) : null;
      }

      if (Object.keys(spData).length > 0) {
        studentProfileUpdate = await tx.studentProfile.upsert({
          where: { userId },
          create: { userId, ...spData },
          update: spData,
          select: {
            id: true,
            phone: true,
            school: true,
            city: true,
            grade: true,
            birthDate: true,
          },
        });
      } else {
        // Just fetch existing
        studentProfileUpdate = await tx.studentProfile.findUnique({
          where: { userId },
          select: {
            id: true,
            phone: true,
            school: true,
            city: true,
            grade: true,
            birthDate: true,
          },
        });
      }
    }

    return {
      ...mainUpdate,
      ...(user.role === 'STUDENT' ? { studentProfile: studentProfileUpdate } : {}),
    };
  });

  return updatedUser;
}

/**
 * Change user password
 */
export async function changePassword(userId: string, oldPassword: string, newPassword: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
  });

  if (!user) throw new ApiError(404, 'User tidak ditemukan.');

  const isValidPassword = await bcrypt.compare(oldPassword, user.password);
  if (!isValidPassword) {
    throw new ApiError(401, 'Password saat ini salah.');
  }

  const hashedNewPassword = await bcrypt.hash(newPassword, 10);
  
  await prisma.user.update({
    where: { id: userId },
    data: { password: hashedNewPassword },
  });
}
