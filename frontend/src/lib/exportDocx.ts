import { Document, Packer, Paragraph, TextRun, HeadingLevel } from 'docx';
import { saveAs } from 'file-saver';
import { api } from './api';

export function downloadAsTxt(text: string, filename = 'naturalwrite-revised.txt'): void {
  const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
  saveAs(blob, filename);
}

export async function downloadAsPdf(
  text: string,
  title = 'NaturalWrite Revised Document',
  filename = 'naturalwrite-revised.pdf'
): Promise<void> {
  const blob = await api.exportPdf({ text, title });
  saveAs(blob, filename);
}

export async function downloadAsDocx(
  text: string,
  title = 'NaturalWrite Revised Document',
  filename = 'naturalwrite-revised.docx'
): Promise<void> {
  const paragraphs = text
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);

  const doc = new Document({
    sections: [
      {
        properties: {},
        children: [
          new Paragraph({
            text: title,
            heading: HeadingLevel.HEADING_2,
            spacing: { after: 240 },
          }),
          ...paragraphs.map(
            (para) =>
              new Paragraph({
                children: [
                  new TextRun({
                    text: para,
                    size: 24, // 12pt
                    font: 'Calibri',
                  }),
                ],
                spacing: { after: 200, line: 276 },
              })
          ),
        ],
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  saveAs(blob, filename);
}
