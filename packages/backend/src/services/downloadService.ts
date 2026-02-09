import { prisma } from '../config/database.js';
import { NotFoundError } from '../utils/errors.js';

export async function getDownloadFile(token: string) {
  const download = await prisma.download.findUnique({
    where: { downloadToken: token },
    include: { generation: true },
  });

  if (!download) throw new NotFoundError('Download not found');
  if (download.expiresAt < new Date()) throw new NotFoundError('Download link expired');

  const filePath = download.fileFormat === 'PDF'
    ? download.generation.generatedPdfPath
    : download.generation.generatedDocxPath;

  if (!filePath) throw new NotFoundError('File not found');

  const mimeType = download.fileFormat === 'PDF'
    ? 'application/pdf'
    : 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

  const ext = download.fileFormat.toLowerCase();
  const fileName = `${download.generation.generatedFileName || 'Resume'}.${ext}`;

  // Mark as downloaded
  await prisma.download.update({
    where: { id: download.id },
    data: { downloadedAt: new Date() },
  });

  return { filePath, fileName, mimeType };
}
