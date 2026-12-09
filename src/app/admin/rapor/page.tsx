"use client";

import { useEffect, useMemo, useState } from "react";
import {
  FileText,
  Plus,
  Trash2,
  Download,
  CheckCircle2,
  Award,
  Calendar,
  Search,
  Save,
  BookOpen,
  UserCheck,
  Clock,
} from "lucide-react";
import { useNotificationModal } from "@/providers/NotificationProvider";
import {
  getReportCardsOverview,
  upsertStudentReportCard,
  deleteStudentReportCard,
} from "../actions";
import {
  downloadReportCardPdfA4,
  ReportCardMaterialRow,
} from "@/lib/reportCardPdf";

interface StudentReportOverview {
  id: string;
  name: string;
  username: string;
  studentCode: string;
  classGroup: string;
  points: number;
  activeTitle: string | null;
  totalHadir: number;
  totalIzin: number;
  totalAlpha: number;
  attendancePct: number;
  reportCard: {
    id: string;
    semester: string;
    itemsJson: string;
    averageScore: number;
    overallPredicate: string;
    teacherNote: string | null;
    status: string;
    publishedAt: Date | string;
  } | null;
}

interface ResourceTemplateItem {
  id: string;
  title: string;
  category: string;
}

const MATERIAL_SEGMENT_TEMPLATES: Record<string, { label: string; items: { topic: string; jp: string }[] }> = {
  canva: {
    label: "Canva",
    items: [
      { topic: "Canva Part 1 : memahami dan mengenal elemen", jp: "2 JP" },
      { topic: "Canva Part 2 : mendesain poster edukasi & tipografi", jp: "2 JP" },
      { topic: "Canva Part 3 : presentasi interaktif & animasi", jp: "2 JP" },
      { topic: "Canva Part 4 : membuat kartu ucapan & komik digital", jp: "2 JP" },
    ],
  },
  coding: {
    label: "Coding & Scratch",
    items: [
      { topic: "Scratch Part 1 : pengenalan blok kode & gerakan sprite", jp: "2 JP" },
      { topic: "Scratch Part 2 : logika percabangan & perulangan", jp: "2 JP" },
      { topic: "Scratch Part 3 : membuat game edukasi sederhana", jp: "4 JP" },
    ],
  },
  ai: {
    label: "AI & KKA",
    items: [
      { topic: "KKA Part 1 : pengenalan kecerdasan artifisial & klasifikasi data", jp: "2 JP" },
      { topic: "KKA Part 2 : berpikir komputasional & pemecahan masalah", jp: "2 JP" },
    ],
  },
  office: {
    label: "Dasar TIK & Office",
    items: [
      { topic: "Dasar Komputer : mengenal perangkat keras & lunak", jp: "2 JP" },
      { topic: "Pengolah Kata : mengetik rapi & menyisipkan gambar", jp: "2 JP" },
    ],
  },
};

function computePredicateFromScore(score: number): string {
  if (score >= 90) return "A (Sangat Baik)";
  if (score >= 80) return "B (Baik)";
  if (score >= 70) return "C (Cukup)";
  return "D (Perlu Bimbingan)";
}

export default function AdminReportCardPage() {
  const { show } = useNotificationModal();

  const [students, setStudents] = useState<StudentReportOverview[]>([]);
  const [lmsResources, setLmsResources] = useState<ResourceTemplateItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterClass, setFilterClass] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [semester, setSemester] = useState("Semester Ganjil 2026/2027");

  const [selectedStudentId, setSelectedStudentId] = useState<string>("");
  const [activeSegment, setActiveSegment] = useState<string>("canva");

  // Form Rapor State
  const [rows, setRows] = useState<ReportCardMaterialRow[]>([
    { topic: "", jp: "2 JP", score: 90, finalResult: "A (Sangat Baik)" },
  ]);
  const [overallPredicate, setOverallPredicate] = useState("A (Sangat Baik)");
  const [teacherNote, setTeacherNote] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const selectStudentIntoForm = (student: StudentReportOverview) => {
    setSelectedStudentId(student.id);
    if (student.reportCard) {
      try {
        const parsed = JSON.parse(student.reportCard.itemsJson) as ReportCardMaterialRow[];
        setRows(
          parsed.length > 0
            ? parsed
            : [{ topic: "", jp: "2 JP", score: 90, finalResult: "A (Sangat Baik)" }]
        );
      } catch {
        setRows([{ topic: "", jp: "2 JP", score: 90, finalResult: "A (Sangat Baik)" }]);
      }
      setOverallPredicate(student.reportCard.overallPredicate || "A (Sangat Baik)");
      setTeacherNote(student.reportCard.teacherNote || "");
    } else {
      setRows([{ topic: "", jp: "2 JP", score: 90, finalResult: "A (Sangat Baik)" }]);
      setOverallPredicate("A (Sangat Baik)");
      setTeacherNote("");
    }
  };

  const loadOverview = async (keepSelection = true) => {
    setLoading(true);
    try {
      const data = await getReportCardsOverview(filterClass, semester);
      setStudents(data.students);
      setLmsResources(data.resources);

      if (data.students.length > 0) {
        const stillExists = keepSelection && data.students.some((s) => s.id === selectedStudentId);
        const nextStudent = stillExists
          ? data.students.find((s) => s.id === selectedStudentId)!
          : data.students[0];
        selectStudentIntoForm(nextStudent);
      } else {
        setSelectedStudentId("");
      }
    } catch {
      show({
        type: "error",
        title: "Gagal Memuat",
        description: "Terjadi kesalahan saat mengambil data rapor siswa.",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOverview(false);
  }, [filterClass, semester]);

  const selectedStudent = useMemo(
    () => students.find((s) => s.id === selectedStudentId) || null,
    [students, selectedStudentId]
  );

  const filteredStudents = useMemo(() => {
    if (!searchQuery.trim()) return students;
    const q = searchQuery.toLowerCase();
    return students.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.studentCode.toLowerCase().includes(q) ||
        s.username.toLowerCase().includes(q)
    );
  }, [students, searchQuery]);

  const averageScore = useMemo(() => {
    const valid = rows.filter((r) => r.topic.trim() !== "");
    if (valid.length === 0) return 0;
    const total = valid.reduce((sum, r) => sum + (Number(r.score) || 0), 0);
    return Math.round((total / valid.length) * 10) / 10;
  }, [rows]);

  const handleAddRow = () => {
    setRows((prev) => [
      ...prev,
      { topic: "", jp: "2 JP", score: 90, finalResult: "A (Sangat Baik)" },
    ]);
  };

  const handleRemoveRow = (index: number) => {
    if (rows.length <= 1) {
      setRows([{ topic: "", jp: "2 JP", score: 90, finalResult: "A (Sangat Baik)" }]);
      return;
    }
    setRows((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleRowChange = (
    index: number,
    field: keyof ReportCardMaterialRow,
    value: string | number
  ) => {
    setRows((prev) =>
      prev.map((row, idx) => {
        if (idx !== index) return row;
        if (field === "score") {
          const numVal = Math.max(0, Math.min(100, Number(value) || 0));
          return {
            ...row,
            score: numVal,
            finalResult: computePredicateFromScore(numVal),
          };
        }
        return { ...row, [field]: value };
      })
    );
  };

  const handleApplyTemplate = (topic: string, jp: string = "2 JP") => {
    setRows((prev) => {
      const emptyIndex = prev.findIndex((r) => r.topic.trim() === "");
      if (emptyIndex !== -1) {
        return prev.map((r, idx) =>
          idx === emptyIndex ? { ...r, topic, jp } : r
        );
      }
      return [
        ...prev,
        { topic, jp, score: 90, finalResult: "A (Sangat Baik)" },
      ];
    });
  };

  const handleSaveAndPublish = async () => {
    if (!selectedStudent) return;
    const validItems = rows.filter((r) => r.topic.trim() !== "");
    if (validItems.length === 0) {
      show({
        type: "error",
        title: "Materi Kosong",
        description: "Tambahkan minimal 1 kolom materi pembelajaran sebelum menerbitkan rapor.",
      });
      return;
    }

    setIsSaving(true);
    try {
      await upsertStudentReportCard({
        studentId: selectedStudent.id,
        semester,
        items: validItems,
        overallPredicate,
        teacherNote,
        status: "PUBLISHED",
      });

      show({
        type: "success",
        title: "Rapor Diterbitkan!",
        description: `Rapor Ekskul TIK untuk ${selectedStudent.name} berhasil disimpan dan kini muncul pada akun siswa.`,
        autoCloseDelay: 2200,
      });

      await loadOverview(true);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Gagal menyimpan rapor";
      show({
        type: "error",
        title: "Gagal Menyimpan",
        description: message,
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleDownloadPdf = async () => {
    if (!selectedStudent) return;
    const validItems = rows.filter((r) => r.topic.trim() !== "");
    if (validItems.length === 0) {
      show({
        type: "error",
        title: "Materi Kosong",
        description: "Isi minimal 1 materi sebelum mengunduh PDF A4.",
      });
      return;
    }

    await downloadReportCardPdfA4({
      studentName: selectedStudent.name,
      studentCode: selectedStudent.studentCode,
      classGroup: selectedStudent.classGroup,
      semester,
      items: validItems,
      totalHadir: selectedStudent.totalHadir,
      totalIzin: selectedStudent.totalIzin,
      totalAlpha: selectedStudent.totalAlpha,
      attendancePct: selectedStudent.attendancePct,
      totalPoints: selectedStudent.points,
      activeTitle: selectedStudent.activeTitle,
      averageScore,
      overallPredicate,
      teacherNote,
      publishedAt: selectedStudent.reportCard?.publishedAt || new Date(),
    });

    show({
      type: "success",
      title: "PDF A4 Diunduh",
      description: `Rapor A4 untuk ${selectedStudent.name} berhasil dibuat.`,
      autoCloseDelay: 1800,
    });
  };

  const handleDeleteReport = async () => {
    if (!selectedStudent?.reportCard) return;
    try {
      await deleteStudentReportCard(selectedStudent.reportCard.id);
      show({
        type: "success",
        title: "Rapor Dihapus",
        description: `Data rapor ${selectedStudent.name} berhasil dihapus.`,
        autoCloseDelay: 1600,
      });
      await loadOverview(true);
    } catch {
      show({
        type: "error",
        title: "Gagal Menghapus",
        description: "Tidak dapat menghapus data rapor.",
      });
    }
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Header Banner */}
      <div className="bg-white border border-[#dddddd] rounded-2xl p-5 sm:p-6 airbnb-shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <span className="inline-block bg-[#fff8f6] text-[#ff385c] text-xs font-bold px-3 py-1 rounded-full border border-[#ff385c]/20 mb-2">
            Penilaian Progres Belajar
          </span>
          <h1 className="text-2xl font-bold text-[#222222]">
            Input Rapor Ekskul TIK (Format A4)
          </h1>
          <p className="text-sm text-[#6a6a6a] mt-1">
            Input nilai materi, jam pelajaran, dan hasil akhir siswa. Kehadiran & poin otomatis terintegrasi dari database.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            value={filterClass}
            onChange={(e) => setFilterClass(e.target.value)}
            className="px-3.5 py-2.5 text-sm font-semibold bg-[#f7f7f7] border border-[#dddddd] rounded-xl text-[#222222] outline-none focus:border-[#ff385c]"
          >
            <option value="ALL">Semua Kelas (5 & 6)</option>
            <option value="5">Kelas 5</option>
            <option value="6">Kelas 6</option>
          </select>

          <select
            value={semester}
            onChange={(e) => setSemester(e.target.value)}
            className="px-3.5 py-2.5 text-sm font-semibold bg-[#f7f7f7] border border-[#dddddd] rounded-xl text-[#222222] outline-none focus:border-[#ff385c]"
          >
            <option value="Semester Ganjil 2026/2027">Semester Ganjil 2026/2027</option>
            <option value="Semester Genap 2026/2027">Semester Genap 2026/2027</option>
            <option value="Semester Ganjil 2025/2026">Semester Ganjil 2025/2026</option>
          </select>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-[#ff385c]" />
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* PANEL KIRI: DAFTAR SISWA */}
          <div className="lg:col-span-4 bg-white border border-[#dddddd] rounded-2xl p-4 sm:p-5 airbnb-shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-[#222222]">
                Daftar Siswa ({filteredStudents.length})
              </h2>
              <span className="text-xs font-semibold text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-full">
                {students.filter((s) => s.reportCard).length} Terbit
              </span>
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-[#929292] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari nama atau NIS siswa..."
                className="w-full pl-10 pr-4 py-2.5 text-sm bg-[#f7f7f7] border border-[#dddddd] rounded-xl outline-none focus:border-[#ff385c]"
              />
            </div>

            <div className="space-y-2 max-h-[540px] overflow-y-auto pr-1">
              {filteredStudents.length === 0 ? (
                <p className="text-sm text-[#6a6a6a] text-center py-8">
                  Tidak ada siswa ditemukan.
                </p>
              ) : (
                filteredStudents.map((st) => {
                  const isSelected = st.id === selectedStudentId;
                  return (
                    <button
                      key={st.id}
                      onClick={() => selectStudentIntoForm(st)}
                      className={`w-full text-left p-3.5 rounded-xl border transition-all cursor-pointer flex items-center justify-between gap-2 ${
                        isSelected
                          ? "bg-[#fff8f6] border-[#ff385c] shadow-sm"
                          : "bg-white border-[#ebebeb] hover:bg-[#f7f7f7]"
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-[#222222] truncate">
                          {st.name}
                        </p>
                        <p className="text-xs text-[#6a6a6a] truncate">
                          Kelas {st.classGroup} • NIS: {st.studentCode}
                        </p>
                      </div>
                      {st.reportCard ? (
                        <span className="shrink-0 inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-100 px-2 py-1 rounded-full">
                          <CheckCircle2 className="w-3 h-3" />
                          Terbit
                        </span>
                      ) : (
                        <span className="shrink-0 text-[10px] font-semibold text-[#6a6a6a] bg-[#f2f2f2] px-2 py-1 rounded-full">
                          Belum
                        </span>
                      )}
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* PANEL KANAN: FORM RAPOR SISWA TERPILIH */}
          <div className="lg:col-span-8 space-y-6">
            {!selectedStudent ? (
              <div className="bg-white border border-[#dddddd] rounded-2xl p-10 text-center text-[#6a6a6a]">
                Pilih siswa di sebelah kiri untuk mulai mengisi rapor.
              </div>
            ) : (
              <div className="bg-white border border-[#dddddd] rounded-2xl p-5 sm:p-7 airbnb-shadow-sm space-y-6">
                {/* Identitas & Integrasi Otomatis */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#ebebeb]">
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider text-[#ff385c]">
                      {semester}
                    </span>
                    <h2 className="text-xl sm:text-2xl font-extrabold text-[#222222] mt-0.5">
                      {selectedStudent.name}
                    </h2>
                    <p className="text-sm text-[#6a6a6a]">
                      Kelas {selectedStudent.classGroup} • NIS: {selectedStudent.studentCode} • Username: @{selectedStudent.username}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={handleDownloadPdf}
                      className="inline-flex items-center gap-2 px-4 py-2.5 bg-white border border-[#222222] hover:bg-[#f7f7f7] text-[#222222] font-bold text-xs sm:text-sm rounded-xl transition-colors cursor-pointer"
                    >
                      <Download className="w-4 h-4 text-[#ff385c]" />
                      <span>Download PDF (A4)</span>
                    </button>
                    <button
                      onClick={handleSaveAndPublish}
                      disabled={isSaving}
                      className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#ff385c] hover:bg-[#e00b41] disabled:opacity-60 text-white font-bold text-xs sm:text-sm rounded-xl transition-colors airbnb-shadow-sm cursor-pointer"
                    >
                      <Save className="w-4 h-4" />
                      <span>{isSaving ? "Menyimpan..." : "Simpan & Terbitkan"}</span>
                    </button>
                  </div>
                </div>

                {/* Data Otomatis dari Database */}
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
                        {selectedStudent.totalHadir} Hadir ({selectedStudent.attendancePct}%)
                      </p>
                      <p className="text-[11px] text-[#6a6a6a]">
                        Izin: {selectedStudent.totalIzin} • Alpha: {selectedStudent.totalAlpha}
                      </p>
                    </div>
                  </div>

                  <div className="p-4 bg-[#f7f7f7] rounded-xl border border-[#ebebeb] flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-[#fff8f6] text-[#ff385c] border border-[#ff385c]/20 flex items-center justify-center shrink-0">
                      <Award className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-[11px] font-bold text-[#6a6a6a] uppercase">
                        Poin & Gelar Otomatis
                      </p>
                      <p className="text-base font-extrabold text-[#ff385c]">
                        {selectedStudent.points} Poin
                      </p>
                      <p className="text-[11px] text-[#6a6a6a] truncate max-w-[160px]">
                        {selectedStudent.activeTitle || "Peserta Aktif TIK"}
                      </p>
                    </div>
                  </div>

                  <div className="p-4 bg-[#f7f7f7] rounded-xl border border-[#ebebeb] flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center shrink-0">
                      <UserCheck className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-[11px] font-bold text-[#6a6a6a] uppercase">
                        Rata-Rata Nilai Materi
                      </p>
                      <p className="text-base font-extrabold text-[#222222]">
                        {averageScore.toFixed(1)} / 100
                      </p>
                      <p className="text-[11px] text-[#6a6a6a]">
                        {overallPredicate}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Template Kolom Segmen Materi */}
                <div className="p-4 sm:p-5 bg-[#fff8f6] border border-[#ff385c]/20 rounded-2xl space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <BookOpen className="w-4 h-4 text-[#ff385c]" />
                      <h3 className="text-sm font-bold text-[#222222]">
                        Template Kolom Materi (Klik untuk Mengisi Otomatis)
                      </h3>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {Object.entries(MATERIAL_SEGMENT_TEMPLATES).map(([key, seg]) => (
                        <button
                          key={key}
                          type="button"
                          onClick={() => setActiveSegment(key)}
                          className={`px-3 py-1 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                            activeSegment === key
                              ? "bg-[#ff385c] text-white"
                              : "bg-white text-[#222222] border border-[#dddddd] hover:border-[#ff385c]"
                          }`}
                        >
                          {seg.label}
                        </button>
                      ))}
                      {lmsResources.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setActiveSegment("lms")}
                          className={`px-3 py-1 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                            activeSegment === "lms"
                              ? "bg-[#ff385c] text-white"
                              : "bg-white text-[#222222] border border-[#dddddd] hover:border-[#ff385c]"
                          }`}
                        >
                          Modul LMS ({lmsResources.length})
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2 pt-1">
                    {activeSegment === "lms"
                      ? lmsResources.map((res) => (
                          <button
                            key={res.id}
                            type="button"
                            onClick={() => handleApplyTemplate(`${res.category} : ${res.title}`, "2 JP")}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-[#ff385c] hover:text-white text-[#222222] border border-[#dddddd] rounded-xl text-xs font-semibold transition-all cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>{res.category} : {res.title}</span>
                          </button>
                        ))
                      : MATERIAL_SEGMENT_TEMPLATES[activeSegment]?.items.map((item, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => handleApplyTemplate(item.topic, item.jp)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-[#ff385c] hover:text-white text-[#222222] border border-[#dddddd] rounded-xl text-xs font-semibold transition-all cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>{item.topic}</span>
                          </button>
                        ))}
                  </div>
                </div>

                {/* Daftar Kolom Materi Dinamis */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-[#222222] flex items-center gap-2">
                      <FileText className="w-4 h-4 text-[#ff385c]" />
                      <span>Daftar Penilaian Materi & Jam Pelajaran</span>
                    </h3>
                    <button
                      type="button"
                      onClick={handleAddRow}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#222222] hover:bg-[#ff385c] text-white text-xs font-bold rounded-xl transition-colors cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Tambah Kolom Materi</span>
                    </button>
                  </div>

                  <div className="space-y-3">
                    {rows.map((row, index) => (
                      <div
                        key={index}
                        className="p-3.5 bg-[#f7f7f7] border border-[#ebebeb] rounded-xl grid grid-cols-1 md:grid-cols-12 gap-3 items-end"
                      >
                        <div className="md:col-span-5 space-y-1">
                          <label className="text-[11px] font-bold text-[#6a6a6a] uppercase">
                            Materi #{index + 1}
                          </label>
                          <input
                            type="text"
                            value={row.topic}
                            onChange={(e) => handleRowChange(index, "topic", e.target.value)}
                            placeholder="Contoh: Canva Part 1 : memahami dan mengenal elemen"
                            className="w-full px-3 py-2 text-sm bg-white border border-[#dddddd] rounded-lg outline-none focus:border-[#ff385c]"
                          />
                        </div>

                        <div className="md:col-span-2 space-y-1">
                          <label className="text-[11px] font-bold text-[#6a6a6a] uppercase flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            <span>Jam (JP)</span>
                          </label>
                          <input
                            type="text"
                            value={row.jp}
                            onChange={(e) => handleRowChange(index, "jp", e.target.value)}
                            placeholder="2 JP"
                            className="w-full px-3 py-2 text-sm bg-white border border-[#dddddd] rounded-lg outline-none focus:border-[#ff385c]"
                          />
                        </div>

                        <div className="md:col-span-2 space-y-1">
                          <label className="text-[11px] font-bold text-[#6a6a6a] uppercase">
                            Nilai (0-100)
                          </label>
                          <input
                            type="number"
                            min={0}
                            max={100}
                            value={row.score}
                            onChange={(e) => handleRowChange(index, "score", e.target.value)}
                            className="w-full px-3 py-2 text-sm font-bold bg-white border border-[#dddddd] rounded-lg outline-none focus:border-[#ff385c]"
                          />
                        </div>

                        <div className="md:col-span-2 space-y-1">
                          <label className="text-[11px] font-bold text-[#6a6a6a] uppercase">
                            Hasil Akhir
                          </label>
                          <input
                            type="text"
                            value={row.finalResult}
                            onChange={(e) => handleRowChange(index, "finalResult", e.target.value)}
                            placeholder="A (Sangat Baik)"
                            className="w-full px-3 py-2 text-sm bg-white border border-[#dddddd] rounded-lg outline-none focus:border-[#ff385c]"
                          />
                        </div>

                        <div className="md:col-span-1 flex justify-end">
                          <button
                            type="button"
                            onClick={() => handleRemoveRow(index)}
                            className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                            title="Hapus baris"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Tombol + Bawah agar mudah klik setelah mengetik */}
                  <button
                    type="button"
                    onClick={handleAddRow}
                    className="w-full py-2.5 border-2 border-dashed border-[#dddddd] hover:border-[#ff385c] hover:text-[#ff385c] text-[#6a6a6a] font-bold text-xs rounded-xl flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>+ Tambah Baris Materi Lagi ke Bawah</span>
                  </button>
                </div>

                {/* Hasil Akhir Keseluruhan & Catatan Pembina */}
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 pt-4 border-t border-[#ebebeb]">
                  <div className="sm:col-span-4 space-y-1.5">
                    <label className="text-xs font-bold text-[#222222] uppercase">
                      Predikat Hasil Akhir
                    </label>
                    <select
                      value={overallPredicate}
                      onChange={(e) => setOverallPredicate(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm font-bold bg-[#f7f7f7] border border-[#dddddd] rounded-xl outline-none focus:border-[#ff385c]"
                    >
                      <option value="A (Sangat Baik)">A (Sangat Baik)</option>
                      <option value="B (Baik)">B (Baik)</option>
                      <option value="C (Cukup)">C (Cukup)</option>
                      <option value="D (Perlu Bimbingan)">D (Perlu Bimbingan)</option>
                    </select>
                  </div>

                  <div className="sm:col-span-8 space-y-1.5">
                    <label className="text-xs font-bold text-[#222222] uppercase">
                      Catatan Pembina untuk Orang Tua / Siswa
                    </label>
                    <textarea
                      rows={2}
                      value={teacherNote}
                      onChange={(e) => setTeacherNote(e.target.value)}
                      placeholder="Contoh: Ananda sangat aktif dalam membuat desain Canva dan menyelesaikan tugas coding tepat waktu."
                      className="w-full px-3.5 py-2 text-sm bg-[#f7f7f7] border border-[#dddddd] rounded-xl outline-none focus:border-[#ff385c]"
                    />
                  </div>
                </div>

                {/* Footer Aksi */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#ebebeb]">
                  {selectedStudent.reportCard ? (
                    <button
                      type="button"
                      onClick={handleDeleteReport}
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-red-600 hover:text-red-700 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                      <span>Hapus Rapor Terbit</span>
                    </button>
                  ) : (
                    <span className="text-xs text-[#6a6a6a]">
                      Klik &quot;Simpan &amp; Terbitkan&quot; agar rapor muncul di akun siswa.
                    </span>
                  )}

                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={handleDownloadPdf}
                      className="inline-flex items-center gap-2 px-4 py-2.5 bg-white border border-[#dddddd] hover:border-[#222222] text-[#222222] font-bold text-xs sm:text-sm rounded-xl transition-colors cursor-pointer"
                    >
                      <Download className="w-4 h-4 text-[#ff385c]" />
                      <span>Download PDF (A4)</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleSaveAndPublish}
                      disabled={isSaving}
                      className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#ff385c] hover:bg-[#e00b41] disabled:opacity-60 text-white font-bold text-xs sm:text-sm rounded-xl transition-colors airbnb-shadow-sm cursor-pointer"
                    >
                      <Save className="w-4 h-4" />
                      <span>{isSaving ? "Menyimpan..." : "Simpan & Terbitkan Rapor"}</span>
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
