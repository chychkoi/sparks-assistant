import { prisma } from '../config/database.js';
import { NotFoundError } from '../utils/errors.js';

interface PaginationParams {
  page: number;
  limit: number;
  sortBy: string;
  order: string;
}

export async function listGenerations(userId: string, params: PaginationParams) {
  const { page, limit, sortBy, order } = params;
  const skip = (page - 1) * limit;

  const [generations, total] = await Promise.all([
    prisma.generation.findMany({
      where: { userId },
      include: {
        jobPost: { select: { title: true, company: true, source: true } },
      },
      orderBy: { [sortBy]: order },
      skip,
      take: limit,
    }),
    prisma.generation.count({ where: { userId } }),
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
