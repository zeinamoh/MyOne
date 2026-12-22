import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

export interface PdfReportConfig {
  title: string;
  subtitle?: string;
  columns: string[];
  rows: (string | number)[][];
  filename: string;
}

export function exportSectionPdf(config: PdfReportConfig): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.setTextColor(15, 23, 42);
  doc.text(`MyOne — ${config.title}`, 40, 48);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(100, 116, 139);
  const metaText = config.subtitle
    ? `${config.subtitle}  ·  Generated ${new Date().toLocaleString()}`
    : `Generated ${new Date().toLocaleString()}`;
  doc.text(metaText, 40, 66);

  doc.setDrawColor(226, 232, 240);
  doc.line(40, 76, pageWidth - 40, 76);

  autoTable(doc, {
    startY: 92,
    head: [config.columns],
    body: config.rows.length > 0 ? config.rows : [['No records available', ...config.columns.slice(1).map(() => '')]],
    margin: { left: 40, right: 40, bottom: 48 },
    styles: {
      font: 'helvetica',
      fontSize: 9,
      cellPadding: 7,
      textColor: [30, 41, 59],
      lineColor: [226, 232, 240],
      lineWidth: 0.5,
      valign: 'top',
    },
    headStyles: {
      fillColor: [37, 99, 235],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
  });

  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(148, 163, 184);
    doc.text(
      `Page ${i} of ${totalPages}`,
      pageWidth - 40,
      doc.internal.pageSize.getHeight() - 24,
      { align: 'right' }
    );
  }

  doc.save(config.filename.endsWith('.pdf') ? config.filename : `${config.filename}.pdf`);
}
