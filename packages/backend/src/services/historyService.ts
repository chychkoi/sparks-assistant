import { prisma } from '../config/database.js';
import { NotFoundError } from '../utils/errors.js';

interface PaginationParams {
  page: number;
  limit: number;
  sortBy: string;
  order: string;
  search?: string;
  status?: string;
}

export async function listGenerations(userId: string, params: PaginationParams) {
  const { page, limit, sortBy, order, search, status } = params;
  const skip = (page - 1) * limit;

  const where: any = { userId };

  if (search) {
    where.OR = [
      { jobPost: { title: { contains: search, mode: 'insensitive' } } },
      { jobPost: { company: { contains: search, mode: 'insensitive' } } },
    ];
  }

  if (status) {
    where.status = status;
  }

  const [generations, total] = await Promise.all([
    prisma.generation.findMany({
      where,
      include: {
        jobPost: { select: { title: true, company: true, source: true, description: true, url: true } },
      },
      orderBy: { [sortBy]: order },
      skip,
      take: limit,
    }),
    prisma.generation.count({ where }),
  ]);

  return {
    generations,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}

export async function getGeneration(userId: string, generationId: string) {
  const generation = await prisma.generation.findFirst({
    where: { id: generationId, userId },
    include: {
      jobPost: true,
      baseResume: {
        select: { id: true, originalName: true, fileFormat: true },
      },
    },
  });

  if (!generation) throw new NotFoundError('Generation not found');
  return generation;
}
