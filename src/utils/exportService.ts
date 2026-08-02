// @ts-ignore
import html2pdf from 'html2pdf.js';

export const exportToPdf = async (element: HTMLElement, filename: string) => {
  const opt = {
    margin:       [10, 10, 10, 10] as [number, number, number, number],
    filename:     filename,
    image:        { type: 'jpeg' as const, quality: 0.98 },
    html2canvas:  { 
      scale: 2, 
      useCORS: true, 
      letterRendering: true, 
      logging: false,
      backgroundColor: '#ffffff',
      scrollX: 0,
      scrollY: 0,
      windowWidth: 760
    },
    jsPDF:        { unit: 'mm', format: 'a4', orientation: 'portrait' as const, compress: true },
    pagebreak:    { mode: ['css', 'legacy'] }
  };

  try {
    await html2pdf().set(opt).from(element).save();
  } catch (error) {
    console.error("Failed to generate PDF", error);
    throw error;
  }
};
