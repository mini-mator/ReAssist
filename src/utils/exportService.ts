// @ts-ignore
import html2pdf from 'html2pdf.js';

export const exportToPdf = async (element: HTMLElement, filename: string) => {
  const opt = {
    margin:       [8, 8, 8, 8] as [number, number, number, number],
    filename:     filename,
    image:        { type: 'jpeg' as const, quality: 0.99 },
    html2canvas:  { scale: 2, useCORS: true, letterRendering: true, logging: false },
    jsPDF:        { unit: 'mm', format: 'a4', orientation: 'portrait' as const },
    pagebreak:    { mode: ['avoid-all', 'css', 'legacy'] }
  };

  try {
    await html2pdf().set(opt).from(element).save();
  } catch (error) {
    console.error("Failed to generate PDF", error);
    throw error;
  }
};
