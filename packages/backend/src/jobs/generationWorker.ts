import { resolve } from 'path';
import { prisma } from '../config/database.js';
import { openai } from '../config/openai.js';
import { env } from '../config/env.js';
import { SYSTEM_PROMPT } from '../prompts/systemPrompt.js';
import { buildUserPrompt } from '../prompts/buildUserPrompt.js';
import { validateGeneration } from '../services/validationService.js';
import { generatePdf, generateDocx } from '../services/documentBuilder.js';
import { buildFileName } from '@sparks/shared';
import { logger } from '../utils/logger.js';
import type { ParsedResume } from '@sparks/shared';

export async function processGeneration(generationId: string): Promise<void> {
  try {
    // Set PROCESSING
    await prisma.generation.update({
      where: { id: generationId },
      data: { status: 'PROCESSING' },
    });

    // Load data
    const generation = await prisma.generation.findUniqueOrThrow({
      where: { id: generationId },
      include: {
        baseResume: true,
        jobPost: true,
        user: { select: { firstName: true, lastName: true } },
      },
    });

    const parsedContent = generation.baseResume.parsedContent as ParsedResume | null;
    if (!parsedContent) {
      throw new Error('Resume has no parsed content');
    }

    // Build prompts and call LLM
    const userPrompt = buildUserPrompt(
      parsedContent,
      generation.baseResume.rawText || '',
      generation.jobPost.title,
      generation.jobPost.company,
      generation.jobPost.description,
    );

    const response = await openai.chat.completions.create({
      model: 'gpt-4o',
      temperature: 0.3,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: userPrompt },
      ],
    });

    const llmRawResponse = response.choices[0]?.message?.content;
    if (!llmRawResponse) {
      throw new Error('No response from LLM');
    }

    const generatedResume: ParsedResume = JSON.parse(llmRawResponse);
    const usage = response.usage;

    // Set VALIDATING
    await prisma.generation.update({
      where: { id: generationId },
      data: {
        status: 'VALIDATING',
        llmRawResponse,
        promptTokens: usage?.prompt_tokens ?? null,
        completionTokens: usage?.completion_tokens ?? null,
        totalTokens: usage?.total_tokens ?? null,
        modelUsed: 'gpt-4o',
      },
    });

    // Run validation
    const validationResult = validateGeneration(generatedResume, parsedContent);
    const validationPassed =
      validationResult.placeholderScan.passed &&
      validationResult.consistencyCheck.passed &&
      validationResult.atsFormatCheck.passed;

    if (!validationPassed) {
      const issues = [
        ...validationResult.placeholderScan.issues,
        ...validationResult.consistencyCheck.issues,
        ...validationResult.atsFormatCheck.issues,
      ];
      await prisma.generation.update({
        where: { id: generationId },
        data: {
          status: 'FAILED',
          validationResult: JSON.parse(JSON.stringify(validationResult)),
          validationPassed: false,
          errorMessage: `Validation failed: ${issues.join('; ')}`,
        },
      });
      return;
    }

    // Generate documents
    const fileName = buildFileName(
      generation.user.firstName,
      generation.user.lastName,
      generation.jobPost.company,
      generation.jobPost.title,
    );

    const outputDir = resolve(env.STORAGE_PATH, 'generated', generation.userId, generationId);
    const pdfPath = resolve(outputDir, `${fileName}.pdf`);
    const docxPath = resolve(outputDir, `${fileName}.docx`);

    await Promise.all([
      generatePdf(generatedResume, pdfPath),
      generateDocx(generatedResume, docxPath),
    ]);

    // Set COMPLETED
    await prisma.generation.update({
      where: { id: generationId },
      data: {
        status: 'COMPLETED',
        generatedPdfPath: pdfPath,
        generatedDocxPath: docxPath,
        generatedFileName: fileName,
        validationResult: JSON.parse(JSON.stringify(validationResult)),
        validationPassed: true,
        completedAt: new Date(),
      },
    });

    logger.info(`Generation ${generationId} completed successfully`);
  } catch (error) {
    logger.error(`Generation ${generationId} failed:`, error);
    await prisma.generation.update({
      where: { id: generationId },
      data: {
        status: 'FAILED',
        errorMessage: error instanceof Error ? error.message : 'Unknown error',
      },
    });
  }
}
