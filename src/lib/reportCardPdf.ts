export interface ReportCardMaterialRow {
  topic: string;
  jp: string;
  score: number;
  finalResult: string;
}

export interface ReportCardPdfPayload {
  studentName: string;
  studentCode: string;
  classGroup: string;
  semester: string;
  items: ReportCardMaterialRow[];
  totalHadir: number;
  totalIzin: number;
  totalAlpha: number;
  attendancePct: number;
  totalPoints: number;
  activeTitle?: string | null;
  averageScore: number;
  overallPredicate: string;
  teacherNote?: string | null;
  publishedAt?: string | Date;
}

export async function downloadReportCardPdfA4(data: ReportCardPdfPayload) {
  const jsPDFModule = await import("jspdf");
  const autoTableModule = await import("jspdf-autotable");
  const jsPDF = jsPDFModule.default;
  const autoTable = autoTableModule.default;

  // Ukuran resmi A4 Portrait (210mm x 297mm)
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  const pageWidth = doc.internal.pageSize.getWidth();

  // Header Kop Rapor
  doc.setFillColor(255, 56, 92); // #ff385c
  doc.rect(0, 0, pageWidth, 6, "F");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.setTextColor(34, 34, 34);
  doc.text("SDN 231 SUKAASIH", pageWidth / 2, 16, { align: "center" });

  doc.setFontSize(12);
  doc.setTextColor(255, 56, 92);
  doc.text(
    "LAPORAN PROGRES BELAJAR EKSTRAKURIKULER TIK",
    pageWidth / 2,
    22,
    { align: "center" }
  );

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(106, 106, 106);
  doc.text(
    "Coding, Desain Grafis, Kecerdasan Artifisial (KKA) & Literasi Digital",
    pageWidth / 2,
    27,
    { align: "center" }
  );

  doc.setDrawColor(221, 221, 221);
  doc.setLineWidth(0.5);
  doc.line(14, 31, pageWidth - 14, 31);

  // Kotak Identitas Peserta Didik
  doc.setFillColor(247, 247, 247);
  doc.roundedRect(14, 35, pageWidth - 28, 28, 3, 3, "F");

  doc.setFontSize(9.5);
  doc.setTextColor(34, 34, 34);

  // Kolom Kiri Identitas
  doc.setFont("helvetica", "bold");
  doc.text("Nama Lengkap", 18, 42);
  doc.text("NIS / Kode Siswa", 18, 48.5);
  doc.text("Kelas", 18, 55);

  doc.setFont("helvetica", "normal");
  doc.text(`: ${data.studentName}`, 52, 42);
  doc.text(`: ${data.studentCode}`, 52, 48.5);
  doc.text(`: Kelas ${data.classGroup}`, 52, 55);

  // Kolom Kanan Identitas
  doc.setFont("helvetica", "bold");
  doc.text("Periode / Semester", 112, 42);
  doc.text("Total Poin Ekskul", 112, 48.5);
  doc.text("Gelar Prestasi", 112, 55);

  doc.setFont("helvetica", "normal");
  doc.text(`: ${data.semester}`, 148, 42);
  doc.text(`: ${data.totalPoints} Poin`, 148, 48.5);
  doc.text(`: ${data.activeTitle || "Peserta Aktif TIK"}`, 148, 55);

  // Judul Bagian A: Capaian Materi
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10.5);
  doc.setTextColor(34, 34, 34);
  doc.text("A. PENILAIAN MATERI & PRAKTIK PEMBELAJARAN", 14, 72);

  const tableRows = data.items.map((item, idx) => [
    String(idx + 1),
    item.topic || "-",
    item.jp || "-",
    String(item.score ?? 0),
    item.finalResult || "-",
  ]);

  autoTable(doc, {
    startY: 76,
    head: [["No", "Materi Pembelajaran", "Jam Pelajaran", "Nilai", "Hasil Akhir"]],
    body: tableRows.length > 0 ? tableRows : [["1", "Belum ada data materi", "-", "-", "-"]],
    theme: "grid",
    headStyles: {
      fillColor: [34, 34, 34],
      textColor: [255, 255, 255],
      fontStyle: "bold",
      fontSize: 9.5,
      halign: "center",
    },
    styles: {
      fontSize: 9,
      cellPadding: 3.5,
      textColor: [34, 34, 34],
      lineColor: [221, 221, 221],
      lineWidth: 0.25,
    },
    columnStyles: {
      0: { halign: "center", cellWidth: 12 },
      1: { halign: "left", cellWidth: 82 },
      2: { halign: "center", cellWidth: 28 },
      3: { halign: "center", cellWidth: 20, fontStyle: "bold" },
      4: { halign: "center", cellWidth: 40 },
    },
    margin: { left: 14, right: 14 },
  });

  const finalY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY || 120;

  // Bagian B: Rekapitulasi Kehadiran & Hasil Akhir Keseluruhan
  const boxY = Math.min(finalY + 10, 215);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10.5);
  doc.setTextColor(34, 34, 34);
  doc.text("B. REKAPITULASI KEHADIRAN, POIN & HASIL AKHIR", 14, boxY);

  autoTable(doc, {
    startY: boxY + 4,
    body: [
      [
        "Total Kehadiran Keseluruhan",
        `Hadir: ${data.totalHadir}   |   Izin: ${data.totalIzin}   |   Alpha: ${data.totalAlpha}   (${data.attendancePct}%)`,
      ],
      [
        "Akumulasi Poin Gamifikasi",
        `${data.totalPoints} Poin (Gelar: ${data.activeTitle || "Peserta Aktif TIK"})`,
      ],
      [
        "Nilai Rata-Rata & Predikat Akhir",
        `${data.averageScore.toFixed(1)}  —  ${data.overallPredicate}`,
      ],
    ],
    theme: "grid",
    styles: {
      fontSize: 9.5,
      cellPadding: 3.5,
      textColor: [34, 34, 34],
      lineColor: [221, 221, 221],
    },
    columnStyles: {
      0: { fontStyle: "bold", fillColor: [247, 247, 247], cellWidth: 65 },
      1: { fontStyle: "bold", textColor: [34, 34, 34] },
    },
    margin: { left: 14, right: 14 },
  });

  const afterSummaryY =
    (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY || boxY + 35;

  // Bagian C: Catatan Pembina
  const noteY = afterSummaryY + 8;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10.5);
  doc.text("C. CATATAN PEMBINA EKSKUL TIK", 14, noteY);

  doc.setDrawColor(221, 221, 221);
  doc.setFillColor(255, 250, 251);
  doc.roundedRect(14, noteY + 3, pageWidth - 28, 22, 2.5, 2.5, "FD");

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(63, 63, 63);
  const noteText =
    data.teacherNote && data.teacherNote.trim().length > 0
      ? data.teacherNote
      : "Ananda menunjukkan antusiasme yang baik dalam mempelajari teknologi digital, desain kreatif, dan logika pemrograman.";
  const splitNote = doc.splitTextToSize(noteText, pageWidth - 36);
  doc.text(splitNote, 18, noteY + 9.5);

  // Bagian Tanda Tangan
  const signY = Math.max(noteY + 36, 242);
  const dateObj = data.publishedAt ? new Date(data.publishedAt) : new Date();
  const formattedDate = dateObj.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(34, 34, 34);

  doc.text("Mengetahui,", 22, signY);
  doc.text("Orang Tua / Wali Murid", 22, signY + 5);
  doc.text("(..............................................)", 20, signY + 26);

  doc.text(`Bandung, ${formattedDate}`, 132, signY);
  doc.text("Koordinator / Pembina Ekskul TIK", 132, signY + 5);
  doc.setFont("helvetica", "bold");
  doc.text("SDN 231 Sukaasih", 132, signY + 26);

  // Footer
  doc.setFont("helvetica", "italic");
  doc.setFontSize(8);
  doc.setTextColor(146, 146, 146);
  doc.text(
    "Dokumen ini diterbitkan secara digital melalui Sistem LMS Ekskul TIK SDN 231 Sukaasih",
    pageWidth / 2,
    290,
    { align: "center" }
  );

  const safeName = data.studentName.replace(/[^a-zA-Z0-9]/g, "_");
  doc.save(`Rapor_Ekskul_TIK_${safeName}_Kelas${data.classGroup}.pdf`);
}
