import type { ParsedResume } from '@sparks/shared';

export function buildUserPrompt(
  parsedResume: ParsedResume,
  rawText: string,
  jobTitle: string,
  company: string,
  jobDescription: string,
): string {
  return `## CANDIDATE'S CURRENT RESUME (Structured Data)
${JSON.stringify(parsedResume, null, 2)}

## CANDIDATE'S CURRENT RESUME (Raw Text)
${rawText}

## TARGET JOB POSTING
**Position:** ${jobTitle}
**Company:** ${company}

**Job Description:**
${jobDescription}

---

Please generate an optimized, ATS-friendly resume tailored for this specific job posting. Maintain all factual details from the original resume while optimizing the presentation for this role.`;
}
