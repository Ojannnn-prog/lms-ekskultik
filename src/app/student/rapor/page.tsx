"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  FileText,
  Download,
  Award,
  Calendar,
  ArrowLeft,
  CheckCircle2,
  User,
  BookOpen,
} from "lucide-react";
import { useNotificationModal } from "@/providers/NotificationProvider";
import { getStudentReportCards } from "../actions";
import {
  downloadReportCardPdfA4,
  ReportCardMaterialRow,
} from "@/lib/reportCardPdf";

interface StudentProfile {
  id: string;
  name: string;
  studentCode: string;
  classGroup: string;
  points: number;
  activeTitle: string | null;
}

interface PublishedReportItem {
  id: string;
  semester: string;
  itemsJson: string;
  totalHadir: number;
  totalIzin: number;
  totalAlpha: number;
  attendancePct: number;
  totalPoints: number;
  activeTitle: string | null;
  averageScore: number;
  overallPredicate: string;
  teacherNote: string | null;
  publishedAt: string | Date;
}

export default function StudentReportCardPage() {
  const { show } = useNotificationModal();
  const [loading, setLoading] = useState(true);
  const [student, setStudent] = useState<StudentProfile | null>(null);
  const [reports, setReports] = useState<PublishedReportItem[]>([]);

  useEffect(() => {
    getStudentReportCards()
      .then((res) => {
        setStudent(res.student);
        setReports(res.reports);
      })
      .catch(() => {
        show({
          type: "error",
          title: "Gagal Memuat",
          description: "Tidak dapat mengambil data rapor Ekskul TIK.",
        });
      })
      .finally(() => setLoading(false));
  }, []);

  const handleDownloadPdf = async (report: PublishedReportItem) => {
    if (!student) return;
    let parsedItems: ReportCardMaterialRow[] = [];
    try {
      parsedItems = JSON.parse(report.itemsJson);
    } catch {
      parsedItems = [];
    }

    await downloadReportCardPdfA4({
      studentName: student.name,
      studentCode: student.studentCode,
      classGroup: student.classGroup,
      semester: report.semester,
      items: parsedItems,
      totalHadir: report.totalHadir,
      totalIzin: report.totalIzin,
      totalAlpha: report.totalAlpha,
      attendancePct: report.attendancePct,
      totalPoints: report.totalPoints,
      activeTitle: report.activeTitle || student.activeTitle,
      averageScore: report.averageScore,
      overallPredicate: report.overallPredicate,
      teacherNote: report.teacherNote,
      publishedAt: report.publishedAt,
    });

    show({
      type: "success",
      title: "Rapor PDF Diunduh",
      description: "File Rapor A4 berhasil disimpan ke perangkat Anda.",
      autoCloseDelay: 1800,
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-[#ff385c]" />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Header */}
      <div className="bg-white border border-[#dddddd] rounded-2xl p-5 sm:p-6 airbnb-shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Link
            href="/student"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#6a6a6a] hover:text-[#ff385c] mb-2 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Kembali ke Beranda</span>
          </Link>
          <h1 className="text-2xl font-bold text-[#222222]">
            Rapor Penilaian Ekskul TIK
          </h1>
          <p className="text-sm text-[#6a6a6a] mt-1">
            Laporan resmi perkembangan belajar Ekskul TIK untuk siswa dan orang tua / wali murid (Ukuran Cetak A4).
          </p>
        </div>

        {student && (
          <div className="flex items-center gap-3 bg-[#f7f7f7] px-4 py-3 rounded-xl border border-[#ebebeb]">
            <div className="w-10 h-10 rounded-full bg-[#ff385c] text-white flex items-center justify-center font-bold">
              <User className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-[#222222]">{student.name}</p>
              <p className="text-xs text-[#6a6a6a]">
                Kelas {student.classGroup} • NIS: {student.studentCode}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Daftar Rapor */}
      {reports.length === 0 ? (
        <div className="bg-white border border-[#dddddd] rounded-2xl p-10 sm:p-14 text-center airbnb-shadow-sm space-y-3">
          <div className="w-14 h-14 rounded-2xl bg-[#fff8f6] text-[#ff385c] flex items-center justify-center mx-auto border border-[#ff385c]/20">
            <FileText className="w-7 h-7" />
          </div>
          <h2 className="text-lg font-bold text-[#222222]">
            Belum Ada Rapor yang Diterbitkan
          </h2>
          <p className="text-sm text-[#6a6a6a] max-w-md mx-auto">
            Pembina / Admin Ekskul TIK belum menerbitkan rapor penilaian untuk akun Anda. Silakan cek kembali secara berkala ya!
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {reports.map((report) => {
            let parsedItems: ReportCardMaterialRow[] = [];
            try {
              parsedItems = JSON.parse(report.itemsJson);
            } catch {
              parsedItems = [];
            }

            const publishedDateStr = new Date(report.publishedAt).toLocaleDateString(
              "id-ID",
              {
                day: "numeric",
                month: "long",
                year: "numeric",
              }
            );

            return (
              <div
                key={report.id}
                className="bg-white border border-[#dddddd] rounded-2xl p-5 sm:p-8 airbnb-shadow-sm space-y-6"
              >
                {/* Kop Card Rapor */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#ebebeb]">
                  <div>
                    <div className="inline-flex items-center gap-1.5 bg-emerald-50 text-emerald-700 px-3 py-1 rounded-full text-xs font-bold border border-emerald-200 mb-2">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Resmi Diterbitkan • {publishedDateStr}</span>
                    </div>
                    <h2 className="text-xl font-extrabold text-[#222222]">
                      {report.semester}
                    </h2>
                    <p className="text-xs text-[#6a6a6a]">
                      SDN 231 Sukaasih — Ekstrakurikuler TIK &amp; KKA
                    </p>
                  </div>

                  <button
                    onClick={() => handleDownloadPdf(report)}
                    className="inline-flex items-center justify-center gap-2.5 bg-[#ff385c] hover:bg-[#e00b41] text-white font-bold text-sm px-6 py-3.5 rounded-xl transition-all airbnb-shadow-sm cursor-pointer shadow-md shadow-[#ff385c]/20"
                  >
                    <Download className="w-4 h-4" />
                    <span>Download Rapor PDF (A4)</span>
                  </button>
                </div>

                {/* Ringkasan Kehadiran, Poin, dan Rata-rata */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="p-4 bg-[#f7f7f7] rounded-xl border border-[#ebebeb] flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                      <Calendar className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-[11px] font-bold text-[#6a6a6a] uppercase">
                        Total Kehadiran Ekskul
                      </p>
                      <p className="text-base font-extrabold text-[#222222]">
                        {report.totalHadir} Hadir ({report.attendancePct}%)
                      </p>
                      <p className="text-[11px] text-[#6a6a6a]">
                        Izin: {report.totalIzin} • Alpha: {report.totalAlpha}
                      </p>
                    </div>
                  </div>

                  <div className="p-4 bg-[#f7f7f7] rounded-xl border border-[#ebebeb] flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-[#fff8f6] text-[#ff385c] border border-[#ff385c]/20 flex items-center justify-center shrink-0">
                      <Award className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-[11px] font-bold text-[#6a6a6a] uppercase">
                        Total Poin Ekskul
                      </p>
                      <p className="text-base font-extrabold text-[#ff385c]">
                        {report.totalPoints} Poin
                      </p>
                      <p className="text-[11px] text-[#6a6a6a]">
                        {report.activeTitle || student?.activeTitle || "Peserta Aktif TIK"}
                      </p>
                    </div>
                  </div>

                  <div className="p-4 bg-[#f7f7f7] rounded-xl border border-[#ebebeb] flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center shrink-0">
                      <BookOpen className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-[11px] font-bold text-[#6a6a6a] uppercase">
                        Hasil Akhir Keseluruhan
                      </p>
                      <p className="text-base font-extrabold text-[#222222]">
                        {report.averageScore.toFixed(1)} — {report.overallPredicate}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Tabel Materi & Nilai */}
                <div className="overflow-x-auto border border-[#ebebeb] rounded-xl">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-[#222222] text-white text-xs uppercase tracking-wider">
                        <th className="py-3 px-4 w-12 text-center">No</th>
                        <th className="py-3 px-4">Materi Pembelajaran</th>
                        <th className="py-3 px-4 text-center">Jam Pelajaran</th>
                        <th className="py-3 px-4 text-center">Nilai</th>
                        <th className="py-3 px-4 text-center">Hasil Akhir</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#ebebeb] text-sm">
                      {parsedItems.map((item, idx) => (
                        <tr key={idx} className="hover:bg-[#f7f7f7] transition-colors">
                          <td className="py-3 px-4 text-center font-semibold text-[#6a6a6a]">
                            {idx + 1}
                          </td>
                          <td className="py-3 px-4 font-bold text-[#222222]">
                            {item.topic}
                          </td>
                          <td className="py-3 px-4 text-center text-[#6a6a6a]">
                            {item.jp}
                          </td>
                          <td className="py-3 px-4 text-center font-extrabold text-[#ff385c]">
                            {item.score}
                          </td>
                          <td className="py-3 px-4 text-center font-semibold text-[#222222]">
                            {item.finalResult}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Catatan Pembina */}
                {report.teacherNote && (
                  <div className="p-4 sm:p-5 bg-[#fff8f6] border border-[#ff385c]/20 rounded-xl space-y-1">
                    <p className="text-xs font-extrabold uppercase tracking-wider text-[#ff385c]">
                      Catatan Pembina untuk Orang Tua / Peserta Didik
                    </p>
                    <p className="text-sm text-[#222222] leading-relaxed">
                      {report.teacherNote}
                    </p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
