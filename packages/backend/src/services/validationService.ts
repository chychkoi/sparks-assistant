import type { ParsedResume, ValidationResult } from '@sparks/shared';

const PLACEHOLDER_PATTERNS = [
  /\[.*?\]/g,
  /\{.*?\}/g,
  /\bTBD\b/gi,
  /\bINSERT\b/gi,
  /\bPLACEHOLDER\b/gi,
  /\bYOUR NAME\b/gi,
  /\bYOUR EMAIL\b/gi,
  /\bXXX\b/g,
  /\bLorem ipsum\b/gi,
];

export function validateGeneration(
  generated: ParsedResume,
  original: ParsedResume,
): ValidationResult {
  const result: ValidationResult = {
    placeholderScan: { passed: true, issues: [] },
    consistencyCheck: { passed: true, issues: [] },
    atsFormatCheck: { passed: true, issues: [] },
  };

  // 1. Placeholder scan
  const allText = JSON.stringify(generated);
  for (const pattern of PLACEHOLDER_PATTERNS) {
    const matches = allText.match(pattern);
    if (matches) {
      result.placeholderScan.passed = false;
      result.placeholderScan.issues.push(`Found placeholder text: ${matches.slice(0, 3).join(', ')}`);
    }
  }

  // 2. Consistency check - verify company names and dates match
  for (const genExp of generated.experience) {
    const originalMatch = original.experience.find(
      (o) => o.company.toLowerCase().trim() === genExp.company.toLowerCase().trim(),
    );
    if (!originalMatch) {
      result.consistencyCheck.passed = false;
      result.consistencyCheck.issues.push(`Company "${genExp.company}" not found in original resume`);
    }
  }

  for (const genEdu of generated.education) {
    const originalMatch = original.education.find(
      (o) => o.institution.toLowerCase().trim() === genEdu.institution.toLowerCase().trim(),
    );
    if (!originalMatch) {
      result.consistencyCheck.passed = false;
      result.consistencyCheck.issues.push(`Institution "${genEdu.institution}" not found in original resume`);
    }
  }

  // 3. ATS format check
  if (!generated.contactInfo?.name) {
    result.atsFormatCheck.passed = false;
    result.atsFormatCheck.issues.push('Missing candidate name');
  }
  if (!generated.contactInfo?.email) {
    result.atsFormatCheck.passed = false;
    result.atsFormatCheck.issues.push('Missing email address');
  }
  if (generated.experience.length === 0) {
    result.atsFormatCheck.passed = false;
    result.atsFormatCheck.issues.push('No experience section');
  }
  if (generated.skills.length === 0) {
    result.atsFormatCheck.passed = false;
    result.atsFormatCheck.issues.push('No skills listed');
  }

  // Check bullet length
  for (const exp of generated.experience) {
    for (const bullet of exp.bullets) {
      if (bullet.length > 300) {
        result.atsFormatCheck.passed = false;
        result.atsFormatCheck.issues.push(`Bullet too long (${bullet.length} chars) in ${exp.company}`);
      }
    }
  }

  return result;
}
