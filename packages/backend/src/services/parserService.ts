import pdf from 'pdf-parse';
import mammoth from 'mammoth';
import { openai } from '../config/openai.js';
import { logger } from '../utils/logger.js';
import type { ParsedResume, FileFormat } from '@sparks/shared';

export async function parseResumeText(buffer: Buffer, format: FileFormat): Promise<string> {
  if (format === 'PDF') {
    const result = await pdf(buffer);
    return result.text;
  } else {
    const result = await mammoth.extractRawText({ buffer });
    return result.value;
  }
}

export async function extractStructuredData(rawText: string): Promise<ParsedResume> {
  const response = await openai.chat.completions.create({
    model: 'gpt-4o',
    temperature: 0,
    response_format: { type: 'json_object' },
    messages: [
      {
        role: 'system',
        content: `You are a resume parser. Extract structured data from the resume text into the following JSON format:
{
  "contactInfo": { "name": "", "email": "", "phone": "", "location": "", "linkedin": "", "website": "" },
  "summary": "",
  "experience": [{ "company": "", "title": "", "startDate": "", "endDate": "", "location": "", "bullets": [] }],
  "education": [{ "institution": "", "degree": "", "field": "", "startDate": "", "endDate": "", "gpa": "" }],
  "skills": [],
  "certifications": [],
  "projects": [{ "name": "", "description": "", "technologies": [], "url": "" }]
}
Fill in all fields you can find. Use empty strings for missing fields. Return valid JSON only.`,
      },
      {
        role: 'user',
        content: rawText,
      },
    ],
  });

  const content = response.choices[0]?.message?.content;
  if (!content) {
    throw new Error('No response from OpenAI');
  }

  logger.debug('Parsed resume structure from OpenAI');
  return JSON.parse(content) as ParsedResume;
}
