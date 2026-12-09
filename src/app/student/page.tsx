"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  BookOpen,
  QrCode,
  Award,
  CheckCircle2,
  Calendar,
  AlertCircle,
  TrendingUp,
  ArrowRight,
  Gamepad2,
  FileText,
  Download,
} from "lucide-react";
import { useNotificationModal } from "@/providers/NotificationProvider";
import StudentQRCardModal from "@/components/ui/StudentQRCardModal";
import NotificationModal from "@/components/ui/NotificationModal";
import { useLanguage } from "@/providers/LanguageProvider";
import { getStudentDashboardData } from "./actions";

interface StudentData {
  id: string;
  name: string;
  studentCode: string;
  classGroup: string;
  points: number;
  activeTitle: string | null;
  unlockedTitles: string[];
}

interface AnnouncementItem {
  id: string;
  title: string;
  content: string;
  createdAt: Date;
}

export default function StudentDashboardPage() {
  const { show } = useNotificationModal();
  const { t } = useLanguage();

  const [data, setData] = useState<{
    student: StudentData;
    todayStatus: string;
    announcements: AnnouncementItem[];
    latestPublishedReport?: {
      id: string;
      semester: string;
      averageScore: number;
      overallPredicate: string;
    } | null;
    progressStats: {
      totalResources: number;
      completedCount: number;
      percentage: number;
    };
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [isQRModalOpen, setIsQRModalOpen] = useState(false);
  const [selectedAnnouncement, setSelectedAnnouncement] = useState<{
    title: string;
    content: string;
    date: string;
  } | null>(null);

  useEffect(() => {
    getStudentDashboardData()
      .then((res) => {
        setData({
          ...res,
          announcements: res.announcements.map((a) => ({
            ...a,
            createdAt: new Date(a.createdAt),
          })),
        });
      })
      .catch(() => show({ type: 'error', title: t('student.attention'), description: t('student.fetchError'), autoCloseDelay: 2500 }))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-[#ff385c]" />
      </div>
    );
  }

  const student = data?.student;

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Hero Banner Airbnb Style */}
      <div className="bg-[#f7f7f7] border border-[#ebebeb] rounded-2xl p-6 md:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div>
          <div className="inline-flex items-center gap-2 bg-white px-3 py-1 rounded-full mb-3 border border-[#dddddd] text-xs font-semibold text-[#222222]">
            <span>{t("student.studentEkskulClass", { class: student?.classGroup || "" })}</span>
          </div>
          <h1 className="text-2xl md:text-3xl font-bold text-[#222222] tracking-tight mb-2">
            {t("studentDashboard.welcome")}, {student?.name}! 👋
          </h1>
          <p className="text-sm text-[#6a6a6a] max-w-xl">
            {t("student.heroDescription")}
          </p>
        </div>

        {/* Action Button: Buka KTA QR Code */}
        <div className="w-full md:w-auto">
          <button
            onClick={() => setIsQRModalOpen(true)}
            className="w-full md:w-auto bg-[#ff385c] hover:bg-[#e00b41] text-white font-bold text-sm px-6 py-4 rounded-xl transition-colors airbnb-shadow flex items-center justify-center gap-3 cursor-pointer"
          >
            <QrCode className="w-5 h-5" />
            <span>{t("student.openQR")}</span>
          </button>
        </div>
      </div>

      {/* Himbauan Rapor Penilaian Ekskul TIK (Muncul otomatis jika rapor telah diterbitkan) */}
      {data?.latestPublishedReport && (
        <div className="bg-gradient-to-r from-[#fff8f6] via-white to-[#fff8f6] border-2 border-[#ff385c]/40 rounded-2xl p-5 sm:p-6 airbnb-shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-2xl bg-[#ff385c] text-white flex items-center justify-center shrink-0 shadow-md">
              <FileText className="w-6 h-6" />
            </div>
            <div>
              <span className="inline-block text-[10px] font-extrabold uppercase tracking-wider text-[#ff385c] bg-white px-2.5 py-0.5 rounded-full border border-[#ff385c]/30 mb-1">
                {data.latestPublishedReport.semester}
              </span>
              <h2 className="text-lg sm:text-xl font-extrabold text-[#222222]">
                Pemberitahuan Rapot penilaian ekskul TIK
              </h2>
              <p className="text-xs sm:text-sm text-[#6a6a6a] mt-0.5">
                Rapor hasil belajar Ananda sudah tersedia (Nilai Rata-Rata:{" "}
                <strong className="text-[#222222]">
                  {data.latestPublishedReport.averageScore.toFixed(1)}
                </strong>{" "}
                • {data.latestPublishedReport.overallPredicate}). Silakan lihat bersama Orang Tua dan unduh PDF A4.
              </p>
            </div>
          </div>

          <Link
            href="/student/rapor"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-[#ff385c] hover:bg-[#e00b41] text-white font-bold text-sm px-6 py-3.5 rounded-xl transition-colors airbnb-shadow-sm whitespace-nowrap shrink-0"
          >
            <Download className="w-4 h-4" />
            <span>Lihat &amp; Unduh Rapor</span>
          </Link>
        </div>
      )}

      {/* Grid Statistik Siswa */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        {/* Poin & Gelar */}
        <div className="bg-white border border-[#dddddd] rounded-2xl p-6 airbnb-shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-[#6a6a6a] uppercase tracking-wider">
              {t("student.gamificationPoints")}
            </span>
            <p className="text-3xl font-bold text-[#ff385c] mt-1">
              {student?.points || 0} {t("student.points")}
            </p>
            <p className="text-xs font-bold text-[#222222] mt-1 flex items-center gap-1">
              <Award className="w-3.5 h-3.5 text-[#ff385c]" />
              <span>{student?.activeTitle || t("student.digitalHero")}</span>
            </p>
          </div>
          <Link
            href="/student/gamification"
            className="p-3 bg-[#f7f7f7] hover:bg-[#ebebeb] rounded-xl text-[#222222] transition-colors"
            title={t("student.viewLeaderboard")}
          >
            <Award className="w-6 h-6 text-[#ff385c]" />
          </Link>
        </div>

        {/* Status Presensi Hari Ini (WIB) */}
        <div className="bg-white border border-[#dddddd] rounded-2xl p-6 airbnb-shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-[#6a6a6a] uppercase tracking-wider">
              {t("student.todayAttendance")}
            </span>
            <p className="text-2xl font-bold text-[#222222] mt-1">
              {data?.todayStatus || t("student.notYetAttended")}
            </p>
            <p className="text-xs text-[#6a6a6a] mt-1">
              {data?.todayStatus === "Hadir"
                ? t("student.attendanceRecorded")
                : t("student.scanQR")}
            </p>
          </div>
          <div
            className={`w-12 h-12 rounded-full flex items-center justify-center ${
              data?.todayStatus === "Hadir"
                ? "bg-green-100 text-green-600"
                : "bg-amber-100 text-amber-600"
            }`}
          >
            <Calendar className="w-6 h-6" />
          </div>
        </div>

        {/* Progres Belajar LMS */}
        <div className="bg-white border border-[#dddddd] rounded-2xl p-6 airbnb-shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-[#6a6a6a] uppercase tracking-wider">
              {t("student.moduleProgress")}
            </span>
            <p className="text-2xl font-bold text-[#222222] mt-1">
              {data?.progressStats.completedCount} /{" "}
              {data?.progressStats.totalResources} {t("student.module")}
            </p>
            <div className="w-32 bg-[#ebebeb] h-2 rounded-full mt-2 overflow-hidden">
              <div
                className="bg-[#ff385c] h-full rounded-full transition-all duration-300"
                style={{ width: `${data?.progressStats.percentage || 0}%` }}
              />
            </div>
          </div>
          <Link
            href="/student/course"
            className="p-3 bg-[#f7f7f7] hover:bg-[#ebebeb] rounded-xl text-[#222222] transition-colors"
            title={t("student.openPortal")}
          >
            <BookOpen className="w-6 h-6 text-[#ff385c]" />
          </Link>
        </div>
      </div>

      {/* Banner AI Lab (Baru) */}
      <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-100 rounded-2xl p-6 sm:p-8 airbnb-shadow-sm flex flex-col sm:flex-row items-center justify-between gap-6 mb-8">
        <div>
          <div className="inline-flex items-center gap-1.5 bg-white px-3 py-1 rounded-full mb-3 border border-blue-200">
            <span className="text-xl">🤖</span>
            <span className="text-xs font-bold text-blue-600 uppercase tracking-wider">Fitur Baru</span>
          </div>
          <h2 className="text-2xl font-bold text-[#222222] mb-2">Lab AI Klasifikasi Data</h2>
          <p className="text-sm text-[#6a6a6a] max-w-xl leading-relaxed">
            Bantu asisten robot kita belajar mengenali teknologi! Mainkan game drag-and-drop seru dan latih kecerdasan buatan ini.
          </p>
        </div>
        <Link
          href="/student/ai-lab"
          className="bg-blue-600 hover:bg-blue-700 text-white font-bold px-8 py-4 rounded-xl transition-colors whitespace-nowrap flex items-center gap-2 airbnb-shadow-sm w-full sm:w-auto justify-center"
        >
          <Gamepad2 className="w-5 h-5" />
          Main Sekarang
        </Link>
      </div>

      {/* Grid 2 Kolom: Lanjutkan Belajar & Pengumuman */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Banner Portal Belajar TIK */}
        <div className="bg-white border border-[#dddddd] rounded-2xl p-6 sm:p-8 airbnb-shadow-sm flex flex-col justify-between">
          <div>
            <div className="inline-flex items-center gap-1.5 bg-[#f7f7f7] px-3 py-1 rounded-full mb-3 border border-[#ebebeb]">
              <BookOpen className="w-3.5 h-3.5 text-[#ff385c]" />
              <span className="text-xs font-semibold text-[#222222]">
                {t("student.lmsCoreCurriculum")}
              </span>
            </div>
            <h2 className="text-xl font-bold text-[#222222] mb-2">
              {t("student.exploreModules")}
            </h2>
            <p className="text-sm text-[#6a6a6a] leading-relaxed mb-6">
              {t("student.exploreModulesDesc")}
            </p>
          </div>
          <Link
            href="/student/course"
            className="bg-[#222222] hover:bg-[#ff385c] text-white font-semibold text-sm px-6 py-3.5 rounded-xl transition-colors inline-flex items-center justify-between group"
          >
            <span>{t("student.enterLearningPortal")}</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </Link>
        </div>

        {/* Pengumuman Terbaru */}
        <div className="bg-white border border-[#dddddd] rounded-2xl p-6 airbnb-shadow-sm">
          <h2 className="text-lg font-bold text-[#222222] mb-6 flex items-center gap-2">
            <AlertCircle className="w-5 h-5 text-[#ff385c]" />
            <span>{t("student.announcementsTitle")}</span>
          </h2>

          {!data?.announcements || data.announcements.length === 0 ? (
            <p className="text-sm text-[#6a6a6a] text-center py-12">
              {t("student.noAnnouncements")}
            </p>
          ) : (
            <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
              {data.announcements.map((ann) => {
                const formattedDate = ann.createdAt.toLocaleDateString(
                  "id-ID",
                  {
                    timeZone: "Asia/Jakarta",
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  }
                );

                return (
                  <div
                    key={ann.id}
                    onClick={() =>
                      setSelectedAnnouncement({
                        title: ann.title,
                        content: ann.content,
                        date: formattedDate,
                      })
                    }
                    className="p-4 bg-[#f7f7f7] hover:bg-white rounded-xl border border-[#ebebeb] hover:border-[#ff385c] transition-all cursor-pointer airbnb-shadow-sm group"
                  >
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-bold text-[#222222] group-hover:text-[#ff385c] transition-colors">
                        {ann.title}
                      </h3>
                      <span className="text-[10px] font-semibold text-[#ff385c] bg-[#fff8f6] px-2 py-0.5 rounded-full border border-[#ffe5ed]">
                        {t("student.readDetail")}
                      </span>
                    </div>
                    <p className="text-xs text-[#3f3f3f] mt-1.5 leading-relaxed line-clamp-2">
                      {ann.content}
                    </p>
                    <p className="text-[10px] text-[#929292] mt-2 font-medium">
                      {formattedDate}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Modal KTA Digital */}
      <StudentQRCardModal
        isOpen={isQRModalOpen}
        onClose={() => setIsQRModalOpen(false)}
        student={
          student
            ? {
                name: student.name,
                studentCode: student.studentCode,
                classGroup: student.classGroup,
                activeTitle: student.activeTitle,
              }
            : null
        }
      />

      {/* Pop up Modal Pengumuman Resmi */}
      <NotificationModal
        isOpen={!!selectedAnnouncement}
        onClose={() => setSelectedAnnouncement(null)}
        type="info"
        title={selectedAnnouncement?.title || t("student.announcement")}
        description={selectedAnnouncement?.content || ""}
        badgeText={`${t("student.published")} ${
          selectedAnnouncement?.date || ""
        } ${t("student.coordinator")}`}
        primaryButtonText={t("student.understandAndClose")}
        onPrimaryClick={() => setSelectedAnnouncement(null)}
      />
    </div>
  );
}
