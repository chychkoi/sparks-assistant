import PDFDocument from 'pdfkit';
import { Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType, BorderStyle } from 'docx';
import { createWriteStream } from 'fs';
import { mkdir } from 'fs/promises';
import { resolve, dirname } from 'path';
import type { ParsedResume } from '@sparks/shared';

function isSkillsCategorized(skills: string[] | Record<string, string[]>): skills is Record<string, string[]> {
  return !Array.isArray(skills) && typeof skills === 'object' && skills !== null;
}

export async function generatePdf(resume: ParsedResume, outputPath: string): Promise<void> {
  await mkdir(dirname(outputPath), { recursive: true });

  return new Promise((resolvePromise, reject) => {
    const doc = new PDFDocument({ size: 'LETTER', margins: { top: 50, bottom: 50, left: 60, right: 60 } });
    const stream = createWriteStream(outputPath);
    const pageWidth = doc.page.width - doc.page.margins.left - doc.page.margins.right;
    doc.pipe(stream);

    // Name
    doc.fontSize(16).font('Helvetica-Bold').text(resume.contactInfo.name, { align: 'center' });

    // Contact info
    const contactParts = [
      resume.contactInfo.email,
      resume.contactInfo.phone,
      resume.contactInfo.location,
      resume.contactInfo.linkedin,
    ].filter(Boolean);
    if (contactParts.length > 0) {
      doc.fontSize(9).font('Helvetica').text(contactParts.join('  |  '), { align: 'center' });
    }
    doc.moveDown(0.5);

    // Summary
    if (resume.summary) {
      addSectionHeader(doc, 'PROFESSIONAL SUMMARY', pageWidth);
      doc.fontSize(10).font('Helvetica').text(resume.summary);
      doc.moveDown(0.5);
    }

    // Skills (before experience)
    if (resume.skills && (Array.isArray(resume.skills) ? resume.skills.length > 0 : Object.keys(resume.skills).length > 0)) {
      addSectionHeader(doc, 'CORE SKILLS', pageWidth);
      if (isSkillsCategorized(resume.skills)) {
        for (const [category, items] of Object.entries(resume.skills)) {
          doc.fontSize(10).font('Helvetica-Bold').text(`${category}: `, { continued: true });
          doc.font('Helvetica').text(items.join(', '));
        }
      } else {
        doc.fontSize(10).font('Helvetica').text(resume.skills.join('  \u2022  '));
      }
      doc.moveDown(0.5);
    }

    // Experience
    if (resume.experience.length > 0) {
      addSectionHeader(doc, 'PROFESSIONAL EXPERIENCE', pageWidth);
      for (const exp of resume.experience) {
        doc.fontSize(11).font('Helvetica-Bold').text(exp.title, { continued: true });
        doc.font('Helvetica').text(` \u2014 ${exp.company}${exp.location ? '  |  ' + exp.location : ''}`);
        doc.fontSize(9).font('Helvetica-Oblique').text(`${exp.startDate} - ${exp.endDate}`);
        for (const bullet of exp.bullets) {
          doc.fontSize(10).font('Helvetica').text(`\u2022  ${bullet}`, { indent: 15 });
        }
        doc.moveDown(0.4);
      }
    }

    // Education
    if (resume.education.length > 0) {
      addSectionHeader(doc, 'EDUCATION', pageWidth);
      for (const edu of resume.education) {
        doc.fontSize(11).font('Helvetica-Bold').text(`${edu.degree}${edu.field ? ' in ' + edu.field : ''}`, { continued: true });
        doc.font('Helvetica').text(`  |  ${edu.institution}`);
        const dateParts = [
          edu.startDate && edu.endDate ? `${edu.startDate} - ${edu.endDate}` : '',
          edu.gpa ? `GPA: ${edu.gpa}` : '',
        ].filter(Boolean);
        if (dateParts.length > 0) {
          doc.fontSize(9).font('Helvetica-Oblique').text(dateParts.join('  |  '));
        }
        doc.moveDown(0.3);
      }
    }

    // Certifications
    if (resume.certifications.length > 0) {
      addSectionHeader(doc, 'CERTIFICATIONS', pageWidth);
      for (const cert of resume.certifications) {
        doc.fontSize(10).font('Helvetica').text(`\u2022  ${cert}`, { indent: 15 });
      }
      doc.moveDown(0.4);
    }

    // Projects
    if (resume.projects.length > 0) {
      addSectionHeader(doc, 'PROJECTS', pageWidth);
      for (const proj of resume.projects) {
        doc.fontSize(11).font('Helvetica-Bold').text(proj.name);
        doc.fontSize(10).font('Helvetica').text(proj.description);
        if (proj.technologies.length > 0) {
          doc.fontSize(9).font('Helvetica-Oblique').text(`Technologies: ${proj.technologies.join(', ')}`);
        }
        doc.moveDown(0.4);
      }
    }

    doc.end();
    stream.on('finish', resolvePromise);
    stream.on('error', reject);
  });
}

function addSectionHeader(doc: PDFKit.PDFDocument, title: string, pageWidth: number): void {
  doc.moveDown(0.3);
  doc.fontSize(12).font('Helvetica-Bold').text(title);
  doc.moveTo(doc.page.margins.left, doc.y).lineTo(doc.page.margins.left + pageWidth, doc.y).lineWidth(0.5).stroke('#333333');
  doc.moveDown(0.2);
}

export async function generateDocx(resume: ParsedResume, outputPath: string): Promise<void> {
  await mkdir(dirname(outputPath), { recursive: true });

  const children: Paragraph[] = [];

  // Name
  children.push(new Paragraph({
    children: [new TextRun({ text: resume.contactInfo.name, bold: true, size: 32 })],
    alignment: AlignmentType.CENTER,
  }));

  // Contact
  const contactParts = [
    resume.contactInfo.email,
    resume.contactInfo.phone,
    resume.contactInfo.location,
    resume.contactInfo.linkedin,
  ].filter(Boolean);
  children.push(new Paragraph({
    children: [new TextRun({ text: contactParts.join('  |  '), size: 18 })],
    alignment: AlignmentType.CENTER,
    spacing: { after: 200 },
  }));

  // Summary
  if (resume.summary) {
    children.push(createSectionHeading('PROFESSIONAL SUMMARY'));
    children.push(new Paragraph({
      children: [new TextRun({ text: resume.summary, size: 20 })],
      spacing: { after: 200 },
    }));
  }

  // Skills (before experience)
  if (resume.skills && (Array.isArray(resume.skills) ? resume.skills.length > 0 : Object.keys(resume.skills).length > 0)) {
    children.push(createSectionHeading('CORE SKILLS'));
    if (isSkillsCategorized(resume.skills)) {
      for (const [category, items] of Object.entries(resume.skills)) {
        children.push(new Paragraph({
          children: [
            new TextRun({ text: `${category}: `, bold: true, size: 20 }),
            new TextRun({ text: items.join(', '), size: 20 }),
          ],
          bullet: { level: 0 },
        }));
      }
    } else {
      children.push(new Paragraph({
        children: [new TextRun({ text: resume.skills.join('  \u2022  '), size: 20 })],
      }));
    }
    children.push(new Paragraph({ spacing: { after: 200 } }));
  }

  // Experience
  if (resume.experience.length > 0) {
    children.push(createSectionHeading('PROFESSIONAL EXPERIENCE'));
    for (const exp of resume.experience) {
      children.push(new Paragraph({
        children: [
          new TextRun({ text: exp.title, bold: true, size: 22 }),
          new TextRun({ text: ` \u2014 ${exp.company}`, size: 22 }),
          exp.location ? new TextRun({ text: `  |  ${exp.location}`, size: 22 }) : new TextRun(''),
        ],
      }));
      children.push(new Paragraph({
        children: [new TextRun({ text: `${exp.startDate} - ${exp.endDate}`, italics: true, size: 18 })],
      }));
      for (const bullet of exp.bullets) {
        children.push(new Paragraph({
          children: [new TextRun({ text: bullet, size: 20 })],
          bullet: { level: 0 },
        }));
      }
      children.push(new Paragraph({ spacing: { after: 100 } }));
    }
  }

  // Education
  if (resume.education.length > 0) {
    children.push(createSectionHeading('EDUCATION'));
    for (const edu of resume.education) {
      children.push(new Paragraph({
        children: [
          new TextRun({ text: `${edu.degree}${edu.field ? ' in ' + edu.field : ''}`, bold: true, size: 22 }),
          new TextRun({ text: `  |  ${edu.institution}`, size: 22 }),
        ],
      }));
      const dateParts = [
        edu.startDate && edu.endDate ? `${edu.startDate} - ${edu.endDate}` : '',
        edu.gpa ? `GPA: ${edu.gpa}` : '',
      ].filter(Boolean);
      if (dateParts.length > 0) {
        children.push(new Paragraph({
          children: [new TextRun({ text: dateParts.join('  |  '), italics: true, size: 18 })],
        }));
      }
    }
  }

  // Certifications
  if (resume.certifications.length > 0) {
    children.push(createSectionHeading('CERTIFICATIONS'));
    for (const cert of resume.certifications) {
      children.push(new Paragraph({
        children: [new TextRun({ text: cert, size: 20 })],
        bullet: { level: 0 },
      }));
    }
  }

  // Projects
  if (resume.projects.length > 0) {
    children.push(createSectionHeading('PROJECTS'));
    for (const proj of resume.projects) {
      children.push(new Paragraph({
        children: [new TextRun({ text: proj.name, bold: true, size: 22 })],
      }));
      children.push(new Paragraph({
        children: [new TextRun({ text: proj.description, size: 20 })],
      }));
      if (proj.technologies.length > 0) {
        children.push(new Paragraph({
          children: [new TextRun({ text: `Technologies: ${proj.technologies.join(', ')}`, italics: true, size: 18 })],
        }));
      }
      children.push(new Paragraph({ spacing: { after: 100 } }));
    }
  }

  const doc = new Document({
    sections: [{ children }],
  });

  const buffer = await Packer.toBuffer(doc);
  const { writeFile } = await import('fs/promises');
  await writeFile(outputPath, buffer);
}

function createSectionHeading(title: string): Paragraph {
  return new Paragraph({
    children: [new TextRun({ text: title, bold: true, size: 24 })],
    heading: HeadingLevel.HEADING_2,
    spacing: { before: 300, after: 100 },
    border: {
      bottom: { style: BorderStyle.SINGLE, size: 1, color: '333333' },
    },
  });
}
