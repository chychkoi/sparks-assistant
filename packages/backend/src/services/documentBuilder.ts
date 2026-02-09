import PDFDocument from 'pdfkit';
import { Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType, BorderStyle } from 'docx';
import { createWriteStream } from 'fs';
import { mkdir } from 'fs/promises';
import { resolve, dirname } from 'path';
import type { ParsedResume } from '@sparks/shared';

export async function generatePdf(resume: ParsedResume, outputPath: string): Promise<void> {
  await mkdir(dirname(outputPath), { recursive: true });

  return new Promise((resolvePromise, reject) => {
    const doc = new PDFDocument({ size: 'LETTER', margins: { top: 50, bottom: 50, left: 60, right: 60 } });
    const stream = createWriteStream(outputPath);
    doc.pipe(stream);

    // Name
    doc.fontSize(20).font('Helvetica-Bold').text(resume.contactInfo.name, { align: 'center' });
    doc.moveDown(0.3);

    // Contact info
    const contactParts = [
      resume.contactInfo.email,
      resume.contactInfo.phone,
      resume.contactInfo.location,
      resume.contactInfo.linkedin,
    ].filter(Boolean);
    doc.fontSize(9).font('Helvetica').text(contactParts.join('  |  '), { align: 'center' });
    doc.moveDown(0.5);

    // Summary
    if (resume.summary) {
      addSectionHeader(doc, 'PROFESSIONAL SUMMARY');
      doc.fontSize(10).font('Helvetica').text(resume.summary);
      doc.moveDown(0.5);
    }

    // Experience
    if (resume.experience.length > 0) {
      addSectionHeader(doc, 'EXPERIENCE');
      for (const exp of resume.experience) {
        doc.fontSize(11).font('Helvetica-Bold').text(exp.title, { continued: true });
        doc.font('Helvetica').text(`  |  ${exp.company}`, { continued: true });
        if (exp.location) doc.text(`  |  ${exp.location}`, { continued: true });
        doc.text('');
        doc.fontSize(9).font('Helvetica-Oblique').text(`${exp.startDate} - ${exp.endDate}`);
        for (const bullet of exp.bullets) {
          doc.fontSize(10).font('Helvetica').text(`• ${bullet}`, { indent: 15 });
        }
        doc.moveDown(0.3);
      }
    }

    // Education
    if (resume.education.length > 0) {
      addSectionHeader(doc, 'EDUCATION');
      for (const edu of resume.education) {
        doc.fontSize(11).font('Helvetica-Bold').text(`${edu.degree} in ${edu.field}`, { continued: true });
        doc.font('Helvetica').text(`  |  ${edu.institution}`);
        const dateLine = [edu.startDate && edu.endDate ? `${edu.startDate} - ${edu.endDate}` : '', edu.gpa ? `GPA: ${edu.gpa}` : ''].filter(Boolean).join('  |  ');
        if (dateLine) doc.fontSize(9).font('Helvetica-Oblique').text(dateLine);
        doc.moveDown(0.3);
      }
    }

    // Skills
    if (resume.skills.length > 0) {
      addSectionHeader(doc, 'SKILLS');
      doc.fontSize(10).font('Helvetica').text(resume.skills.join('  •  '));
      doc.moveDown(0.3);
    }

    // Certifications
    if (resume.certifications.length > 0) {
      addSectionHeader(doc, 'CERTIFICATIONS');
      for (const cert of resume.certifications) {
        doc.fontSize(10).font('Helvetica').text(`• ${cert}`);
      }
      doc.moveDown(0.3);
    }

    // Projects
    if (resume.projects.length > 0) {
      addSectionHeader(doc, 'PROJECTS');
      for (const proj of resume.projects) {
        doc.fontSize(11).font('Helvetica-Bold').text(proj.name);
        doc.fontSize(10).font('Helvetica').text(proj.description);
        if (proj.technologies.length > 0) {
          doc.fontSize(9).font('Helvetica-Oblique').text(`Technologies: ${proj.technologies.join(', ')}`);
        }
        doc.moveDown(0.3);
      }
    }

    doc.end();
    stream.on('finish', resolvePromise);
    stream.on('error', reject);
  });
}

function addSectionHeader(doc: PDFKit.PDFDocument, title: string): void {
  doc.moveDown(0.2);
  doc.moveTo(doc.x, doc.y).lineTo(doc.x + 490, doc.y).lineWidth(1).stroke('#333333');
  doc.moveDown(0.2);
  doc.fontSize(12).font('Helvetica-Bold').text(title);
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

  // Experience
  if (resume.experience.length > 0) {
    children.push(createSectionHeading('EXPERIENCE'));
    for (const exp of resume.experience) {
      children.push(new Paragraph({
        children: [
          new TextRun({ text: exp.title, bold: true, size: 22 }),
          new TextRun({ text: `  |  ${exp.company}`, size: 22 }),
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
          new TextRun({ text: `${edu.degree} in ${edu.field}`, bold: true, size: 22 }),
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

  // Skills
  if (resume.skills.length > 0) {
    children.push(createSectionHeading('SKILLS'));
    children.push(new Paragraph({
      children: [new TextRun({ text: resume.skills.join('  •  '), size: 20 })],
      spacing: { after: 200 },
    }));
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
