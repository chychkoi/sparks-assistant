import type { ParsedResume, ValidationResult } from '@sparks/shared';

const PLACEHOLDER_PATTERNS = [
  /\[(?:INSERT|FILL|ADD|ENTER|YOUR)[^\]]*\]/gi,
  /\{(?:INSERT|FILL|ADD|ENTER|YOUR)[^}]*\}/gi,
  /\bTBD\b/gi,
  /\bINSERT\b/gi,
  /\bPLACEHOLDER\b/gi,
  /\bYOUR NAME\b/gi,
  /\bYOUR EMAIL\b/gi,
  /\bXXX\b/g,
  /\bLorem ipsum\b/gi,
];

function collectTextValues(obj: unknown): string[] {
  const texts: string[] = [];
  if (typeof obj === 'string') {
    texts.push(obj);
  } else if (Array.isArray(obj)) {
    for (const item of obj) texts.push(...collectTextValues(item));
  } else if (obj && typeof obj === 'object') {
    for (const val of Object.values(obj)) texts.push(...collectTextValues(val));
  }
  return texts;
}

export function validateGeneration(
  generated: ParsedResume,
  original: ParsedResume,
): ValidationResult {
  const result: ValidationResult = {
    placeholderScan: { passed: true, issues: [] },
    consistencyCheck: { passed: true, issues: [] },
    atsFormatCheck: { passed: true, issues: [] },
  };

  // 1. Placeholder scan - check actual text values, not JSON structure
  const allTexts = collectTextValues(generated);
  for (const text of allTexts) {
    for (const pattern of PLACEHOLDER_PATTERNS) {
      pattern.lastIndex = 0;
      const matches = text.match(pattern);
      if (matches) {
        result.placeholderScan.passed = false;
        result.placeholderScan.issues.push(`Found placeholder text: ${matches.slice(0, 3).join(', ')}`);
      }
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
  if (!generated.contactInfo?.email && original.contactInfo?.email) {
    result.atsFormatCheck.passed = false;
    result.atsFormatCheck.issues.push('Missing email address');
  }
  if (generated.experience.length === 0) {
    result.atsFormatCheck.passed = false;
    result.atsFormatCheck.issues.push('No experience section');
  }
  const skillsEmpty = Array.isArray(generated.skills) ? generated.skills.length === 0 : Object.keys(generated.skills).length === 0;
  if (skillsEmpty) {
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
