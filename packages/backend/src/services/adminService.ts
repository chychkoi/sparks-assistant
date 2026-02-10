import bcrypt from 'bcryptjs';
import { prisma } from '../config/database.js';
import { NotFoundError } from '../utils/errors.js';
import type { UserStatus } from '@sparks/shared';

export async function listUsers(statusFilter?: string) {
  const where = statusFilter ? { status: statusFilter as UserStatus } : {};
  return prisma.user.findMany({
    where,
    select: {
      id: true,
      email: true,
      firstName: true,
      lastName: true,
      role: true,
      status: true,
      statusChangedAt: true,
      createdAt: true,
      _count: {
        select: { baseResumes: true, generations: true },
      },
    },
    orderBy: { createdAt: 'desc' },
  });
}

export async function getUser(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      firstName: true,
      lastName: true,
      role: true,
      status: true,
      statusChangedAt: true,
      statusChangedBy: true,
      createdAt: true,
      updatedAt: true,
      _count: {
        select: { baseResumes: true, generations: true },
      },
    },
  });
  if (!user) throw new NotFoundError('User not found');
  return user;
}

export async function updateUserStatus(userId: string, status: 'APPROVED' | 'REJECTED', adminId: string) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new NotFoundError('User not found');

  const updated = await prisma.user.update({
    where: { id: userId },
    data: {
      status,
      statusChangedAt: new Date(),
      statusChangedBy: adminId,
    },
  });

  await prisma.auditLog.create({
    data: {
      userId: adminId,
      action: `USER_${status}`,
      details: { targetUserId: userId, newStatus: status },
    },
  });

  return updated;
}

export async function getAnalytics(startDate?: string, endDate?: string) {
  const dateFilter: { createdAt?: { gte?: Date; lte?: Date } } = {};
  if (startDate || endDate) {
    dateFilter.createdAt = {};
    if (startDate) dateFilter.createdAt.gte = new Date(startDate);
    if (endDate) dateFilter.createdAt.lte = new Date(endDate);
  }

  const [
    signups,
    approvals,
    generations,
    completedGenerations,
    downloads,
    sourceBreakdown,
    tokenUsage,
  ] = await Promise.all([
    prisma.user.count({ where: { ...dateFilter } }),
    prisma.user.count({ where: { status: 'APPROVED', ...dateFilter } }),
    prisma.generation.count({ where: { ...dateFilter } }),
    prisma.generation.count({ where: { status: 'COMPLETED', ...dateFilter } }),
    prisma.download.count({ where: { downloadedAt: { not: null }, ...dateFilter } }),
    prisma.generation.groupBy({
      by: ['jobPostId'],
      where: { ...dateFilter },
      _count: true,
    }).then(async (groups) => {
      // Get source breakdown from job posts
      const jobIds = groups.map((g) => g.jobPostId);
      const jobs = await prisma.jobPost.findMany({
        where: { id: { in: jobIds } },
        select: { id: true, source: true },
      });
      const sourceMap = new Map(jobs.map((j) => [j.id, j.source]));
      const breakdown = { indeed: 0, glassdoor: 0, wellfound: 0, manual: 0 };
      for (const g of groups) {
        const source = sourceMap.get(g.jobPostId);
        if (source === 'INDEED') breakdown.indeed += g._count;
        else if (source === 'GLASSDOOR') breakdown.glassdoor += g._count;
        else if (source === 'WELLFOUND') breakdown.wellfound += g._count;
        else breakdown.manual += g._count;
      }
      return breakdown;
    }),
    prisma.generation.aggregate({
      where: { status: 'COMPLETED', ...dateFilter },
      _sum: {
        promptTokens: true,
        completionTokens: true,
        totalTokens: true,
      },
    }),
  ]);

  return {
    signups,
    approvals,
    generations,
    completedGenerations,
    downloads,
    sourceBreakdown,
    tokenUsage: {
      totalPromptTokens: tokenUsage._sum.promptTokens || 0,
      totalCompletionTokens: tokenUsage._sum.completionTokens || 0,
      totalTokens: tokenUsage._sum.totalTokens || 0,
    },
    dailyStats: [], // Simplified for now
  };
}

export async function resetUserPassword(userId: string, newPassword: string, adminId: string) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new NotFoundError('User not found');

  const passwordHash = await bcrypt.hash(newPassword, 12);

  const updated = await prisma.user.update({
    where: { id: userId },
    data: { passwordHash },
  });

  await prisma.auditLog.create({
    data: {
      userId: adminId,
      action: 'USER_PASSWORD_RESET',
      details: { targetUserId: userId },
    },
  });

  return { message: 'Password reset successfully' };
}
