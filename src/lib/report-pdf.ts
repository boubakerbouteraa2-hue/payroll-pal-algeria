/** Browser-only PDF rendering: capture Arabic as displayed, without uploading payroll. */
export async function createReportPdf(report: HTMLElement, month: string): Promise<File> {
  const [{ default: html2canvas }, { jsPDF }] = await Promise.all([
    import("html2canvas-pro"), import("jspdf"),
  ]);
  await document.fonts.ready;
  const clone = report.cloneNode(true) as HTMLElement;
  clone.classList.add("pdf-report");
  clone.setAttribute("dir", "rtl");
  document.body.appendChild(clone);
  try {
    const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
    pdf.setProperties({ title: `تقرير أجور ${month} — مزرعة حميدي` });
    let y = 12;
    for (const block of Array.from(clone.children)) {
      if (!(block instanceof HTMLElement)) continue;
      const canvas = await html2canvas(block, { scale: 2, backgroundColor: null, logging: false });
      const width = 186;
      const height = Math.min(canvas.height * width / canvas.width, 273);
      if (y + height > 285) { pdf.addPage(); y = 12; }
      pdf.addImage(canvas.toDataURL("image/png"), "PNG", 12, y, width, height);
      y += height + 4;
    }
    return new File([pdf.output("arraybuffer")], `مزرعة-حميدي-تقرير-${month}.pdf`, { type: "application/pdf" });
  } finally {
    clone.remove();
  }
}

export function saveReportPdf(file: File) {
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = file.name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

export async function shareReportPdf(file: File): Promise<"shared" | "downloaded" | "cancelled"> {
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: "تقرير الأجور — مزرعة حميدي" });
      return "shared";
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") return "cancelled";
    }
  }
  saveReportPdf(file);
  return "downloaded";
}