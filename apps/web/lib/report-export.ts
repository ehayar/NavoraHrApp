/* eslint-disable @typescript-eslint/no-explicit-any */
'use client';

import { toPng } from 'html-to-image';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function xmlEscape(v: any) {
  return String(v ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

type TableSheet = {
  sheetName?: string;
  columns: string[];
  rows: Array<Array<string | number | null | undefined>>;
};

type PdfSection =
  | {
      heading?: string;
      type: 'kv';
      rows: Array<[string, string | number | null | undefined]>;
    }
  | {
      heading?: string;
      type: 'table';
      columns: string[];
      rows: Array<Array<string | number | null | undefined>>;
    };

export function exportToExcelXml(opts: {
  filename: string;
  sheetName?: string;
  columns?: string[];
  rows?: Array<Array<string | number | null | undefined>>;
  sheets?: TableSheet[];
}) {
  const sheets = (
    opts.sheets?.length
      ? opts.sheets
      : [
          {
            sheetName: opts.sheetName ?? 'Report',
            columns: opts.columns ?? [],
            rows: opts.rows ?? [],
          },
        ]
  ).map((sheet) => ({
    ...sheet,
    sheetName: (sheet.sheetName ?? 'Report').replace(/[\/:*?\[\]]/g, ' '),
  }));

  const worksheets = sheets
    .map((sheet) => {
      const header = sheet.columns
        .map(
          (c) => `<Cell><Data ss:Type="String">${xmlEscape(c)}</Data></Cell>`,
        )
        .join('');

      const body = sheet.rows
        .map(
          (r) =>
            `<Row>${r
              .map((cell) => {
                const isNumber =
                  typeof cell === 'number' && Number.isFinite(cell);
                const type = isNumber ? 'Number' : 'String';
                return `<Cell><Data ss:Type="${type}">${xmlEscape(cell)}</Data></Cell>`;
              })
              .join('')}</Row>`,
        )
        .join('');

      return `<Worksheet ss:Name="${xmlEscape(sheet.sheetName)}"><Table><Row>${header}</Row>${body}</Table></Worksheet>`;
    })
    .join('');

  const xml = `<?xml version="1.0"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:o="urn:schemas-microsoft-com:office:office"
 xmlns:x="urn:schemas-microsoft-com:office:excel"
 xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
 ${worksheets}
</Workbook>`;

  downloadBlob(
    new Blob([xml], { type: 'application/vnd.ms-excel;charset=utf-8' }),
    opts.filename.endsWith('.xls') ? opts.filename : `${opts.filename}.xls`,
  );
}

export function exportToPdf(opts: {
  filename: string;
  title: string;
  columns?: string[];
  rows?: Array<Array<string | number | null | undefined>>;
  sections?: PdfSection[];
}) {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'pt' });

  doc.setFontSize(14);
  doc.text(opts.title, 40, 40);

  const sections = opts.sections?.length
    ? opts.sections
    : [
        {
          type: 'table' as const,
          columns: opts.columns ?? [],
          rows: opts.rows ?? [],
        },
      ];

  let currentY = 60;

  sections.forEach((section, index) => {
    if (index > 0) currentY += 12;

    if (section.heading) {
      doc.setFontSize(11);
      doc.text(section.heading, 40, currentY);
      currentY += 10;
    }

    if (section.type === 'kv') {
      autoTable(doc, {
        startY: currentY,
        head: [['Metric', 'Value']],
        body: section.rows.map(([k, v]) => [String(k ?? ''), String(v ?? '')]),
        styles: { fontSize: 9, cellPadding: 6 },
        headStyles: { fillColor: [15, 23, 42], textColor: [255, 255, 255] },
        theme: 'grid',
      });
    } else {
      autoTable(doc, {
        startY: currentY,
        head: [section.columns],
        body: section.rows.map((r) => r.map((c) => (c ?? '').toString())),
        styles: { fontSize: 9, cellPadding: 6 },
        headStyles: { fillColor: [15, 23, 42], textColor: [255, 255, 255] },
        theme: 'grid',
      });
    }

    currentY = (doc as any).lastAutoTable?.finalY ?? currentY + 20;
  });

  const pdf = doc.output('blob');

  downloadBlob(
    pdf,
    opts.filename.endsWith('.pdf') ? opts.filename : `${opts.filename}.pdf`,
  );
}

export async function exportElementToPdf(opts: {
  element: HTMLElement;
  filename: string;
  margin?: number;
  backgroundColor?: string;
  orientation?: 'portrait' | 'landscape';
  pixelRatio?: number;
}) {
  const {
    element,
    filename,
    margin = 20,
    backgroundColor = '#ffffff',
    orientation = 'portrait',
    pixelRatio = 2,
  } = opts;

  try {
    const dataUrl = await toPng(element, {
      cacheBust: true,
      pixelRatio,
      backgroundColor,
      skipFonts: false,
    });

    if (!dataUrl) {
      throw new Error('Failed to generate image for PDF export.');
    }

    const pdf = new jsPDF({
      orientation,
      unit: 'pt',
      format: 'a4',
    });

    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();

    const usableWidth = pageWidth - margin * 2;
    const usableHeight = pageHeight - margin * 2;

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = dataUrl;

    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () =>
        reject(new Error('Failed to load generated image for PDF export.'));
    });

    const imgWidth = usableWidth;
    const imgHeight = (img.height * imgWidth) / img.width;

    if (!Number.isFinite(imgHeight) || imgHeight <= 0) {
      throw new Error('Invalid generated image size.');
    }

    if (imgHeight <= usableHeight) {
      pdf.addImage(dataUrl, 'PNG', margin, margin, imgWidth, imgHeight);
    } else {
      let remainingHeight = imgHeight;
      let offsetY = 0;

      while (remainingHeight > 0) {
        if (offsetY > 0) pdf.addPage();

        pdf.addImage(
          dataUrl,
          'PNG',
          margin,
          margin - offsetY,
          imgWidth,
          imgHeight,
        );

        offsetY += usableHeight;
        remainingHeight -= usableHeight;
      }
    }

    const blob = pdf.output('blob');

    downloadBlob(
      blob,
      filename.endsWith('.pdf') ? filename : `${filename}.pdf`,
    );
  } catch (error: unknown) {
    console.error('exportElementToPdf raw error:', error);

    if (error instanceof Error) {
      throw error;
    }

    if (
      error &&
      typeof error === 'object' &&
      'message' in error &&
      typeof (error as { message?: unknown }).message === 'string'
    ) {
      throw new Error((error as { message: string }).message);
    }

    throw new Error('Failed to export PDF.');
  }
}
