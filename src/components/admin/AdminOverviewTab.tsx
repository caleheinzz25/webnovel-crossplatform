import { Show } from "solid-js";
import { BookOpen, Users, Upload, Sparkles, Database } from "lucide-solid";
import type { DatabaseStatus, Novel, NovelRequest, NovelSubmission, UserProfile } from "../../services/types";

interface AdminOverviewTabProps {
  novels: Novel[];
  users: UserProfile[];
  submissions: NovelSubmission[];
  requests: NovelRequest[];
  dbStatus?: DatabaseStatus;
}

export function AdminOverviewTab(props: AdminOverviewTabProps) {
  return (
    <div class="space-y-6">
      {/* Quick Metrics Cards */}
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div class="bg-[#161c27] border border-[#232d3f] rounded-xl p-4 space-y-1 shadow-sm">
          <div class="flex items-center justify-between text-[#94a3b8]">
            <span class="text-xs font-semibold">Total Novels</span>
            <BookOpen size={16} class="text-blue-400" />
          </div>
          <div class="text-2xl font-bold text-white font-mono">{props.novels.length}</div>
          <span class="text-[10px] text-emerald-400">Tersedia di Database</span>
        </div>

        <div class="bg-[#161c27] border border-[#232d3f] rounded-xl p-4 space-y-1 shadow-sm">
          <div class="flex items-center justify-between text-[#94a3b8]">
            <span class="text-xs font-semibold">Registered Users</span>
            <Users size={16} class="text-purple-400" />
          </div>
          <div class="text-2xl font-bold text-purple-300 font-mono">{props.users.length}</div>
          <span class="text-[10px] text-purple-400">Akun Profil Aktif</span>
        </div>

        <div class="bg-[#161c27] border border-[#232d3f] rounded-xl p-4 space-y-1 shadow-sm">
          <div class="flex items-center justify-between text-[#94a3b8]">
            <span class="text-xs font-semibold">Upload Submissions</span>
            <Upload size={16} class="text-amber-400" />
          </div>
          <div class="text-2xl font-bold text-amber-400 font-mono">{props.submissions.length}</div>
          <span class="text-[10px] text-[#94a3b8]">
            {props.submissions.filter((s) => s.status === "Pending Approval").length} Menunggu Review
          </span>
        </div>

        <div class="bg-[#161c27] border border-[#232d3f] rounded-xl p-4 space-y-1 shadow-sm">
          <div class="flex items-center justify-between text-[#94a3b8]">
            <span class="text-xs font-semibold">Novel Requests</span>
            <Sparkles size={16} class="text-emerald-400" />
          </div>
          <div class="text-2xl font-bold text-emerald-400 font-mono">{props.requests.length}</div>
          <span class="text-[10px] text-[#94a3b8]">
            {props.requests.filter((r) => r.status === "Pending Review").length} Belum Diproses
          </span>
        </div>
      </div>

      {/* Supabase Connection Details Card */}
      <div class="bg-[#161c27] border border-[#232d3f] rounded-xl p-6 shadow-sm space-y-4">
        <div class="flex items-center justify-between border-b border-[#232d3f] pb-3">
          <div class="flex items-center gap-2">
            <Database size={18} class="text-blue-400" />
            <h3 class="text-sm font-bold text-white">Live Supabase Database Infrastructure</h3>
          </div>
          <span class="text-[10px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 px-2 py-0.5 rounded font-semibold">
            ONLINE & READY
          </span>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div class="p-3 bg-[#10151f] rounded-xl border border-[#1e2736] space-y-1">
            <span class="text-[#64748b] block font-bold">PROVIDER</span>
            <span class="text-white font-mono">{props.dbStatus?.provider || "Supabase PostgreSQL"}</span>
          </div>
          <div class="p-3 bg-[#10151f] rounded-xl border border-[#1e2736] space-y-1">
            <span class="text-[#64748b] block font-bold">PROJECT REFERENCE</span>
            <span class="text-white font-mono">rihnnczsnqliwvhleqlh</span>
          </div>
          <div class="p-3 bg-[#10151f] rounded-xl border border-[#1e2736] space-y-1">
            <span class="text-[#64748b] block font-bold">CONNECTION TYPE</span>
            <span class="text-emerald-400 font-semibold">AWS AP-NORTHEAST-1 (Session Pooler)</span>
          </div>
          <div class="p-3 bg-[#10151f] rounded-xl border border-[#1e2736] space-y-1">
            <span class="text-[#64748b] block font-bold">MESSAGE</span>
            <span class="text-[#cbd5e1]">{props.dbStatus?.message || "Connected to Supabase PostgreSQL database."}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
