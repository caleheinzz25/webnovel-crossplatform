import { createSignal, createMemo, For, Show } from "solid-js";
import { Search, Plus } from "lucide-solid";
import type { UserProfile } from "../../services/types";

interface AdminUsersTabProps {
  users: UserProfile[];
  onOpenAppleModal: (u: { username: string; apples: number }) => void;
  onUpdateUserPrivilege: (username: string, role: string, level: number) => void;
}

export function AdminUsersTab(props: AdminUsersTabProps) {
  const [userSearch, setUserSearch] = createSignal("");

  const filteredUsers = createMemo(() => {
    const q = userSearch().toLowerCase().trim();
    if (!q) return props.users;
    return props.users.filter(
      (u) =>
        (u.username || "").toLowerCase().includes(q) ||
        (u.email || "").toLowerCase().includes(q) ||
        (u.role || "").toLowerCase().includes(q)
    );
  });

  return (
    <div class="bg-[#161c27] border border-[#232d3f] rounded-xl p-6 shadow-sm space-y-4">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#232d3f] pb-4">
        <div>
          <div class="flex items-center gap-2">
            <h3 class="text-sm font-bold text-white">Manajemen Akun & Hak Akses Pengguna</h3>
            <span class="text-[10px] bg-purple-500/20 text-purple-300 border border-purple-500/40 px-2 py-0.5 rounded font-mono font-bold">
              DATABASE ASLI (SUPABASE)
            </span>
          </div>
          <p class="text-xs text-[#94a3b8] mt-0.5">
            Level 1: Pembaca (0-1.999 XP) · Level 2: Voting & Upload Novel (2.000-4.999 XP) · Level 3: Kurator (5.000+ XP / Admin)
          </p>
        </div>

        <div class="flex items-center gap-2">
          <div class="relative">
            <Search size={14} class="absolute left-2.5 top-2.5 text-[#64748b]" />
            <input
              type="text"
              placeholder="Cari user / email / role..."
              value={userSearch()}
              onInput={(e) => setUserSearch(e.currentTarget.value)}
              class="bg-[#10151f] border border-[#232d3f] text-white rounded-lg pl-8 pr-3 py-1.5 text-xs focus:outline-none focus:border-purple-500 w-52 sm:w-64"
            />
          </div>
        </div>
      </div>

      <div class="overflow-x-auto">
        <table class="w-full text-left text-xs text-[#cbd5e1]">
          <thead class="bg-[#10151f] text-[#64748b] font-bold uppercase text-[10px] border-b border-[#232d3f]">
            <tr>
              <th class="py-3 px-3">Pengguna & Email</th>
              <th class="py-3 px-3">Peran (Role)</th>
              <th class="py-3 px-3">Level Tier (Max 3)</th>
              <th class="py-3 px-3">Statistik Membaca</th>
              <th class="py-3 px-3">Saldo Apple</th>
              <th class="py-3 px-3 text-right">Moderasi Akses</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-[#1e2736]">
            <For
              each={filteredUsers()}
              fallback={
                <tr>
                  <td colspan={6} class="py-8 text-center text-[#64748b]">
                    Tidak ada pengguna ditemukan.
                  </td>
                </tr>
              }
            >
              {(u) => {
                const isTargetAdmin = () =>
                  u.role.toLowerCase() === "admin" ||
                  u.username.toLowerCase() === "caleheinzz" ||
                  u.username.toLowerCase() === "maquia_2504";
                const effectiveLevel = () =>
                  isTargetAdmin() ? 3 : Math.min(3, Math.max(1, u.level));

                return (
                  <tr class={`hover:bg-[#1a2332]/50 transition-colors ${isTargetAdmin() ? "bg-purple-950/10" : ""}`}>
                    <td class="py-3 px-3 flex items-center gap-2.5">
                      <div
                        class={`w-8 h-8 rounded-full font-bold text-xs flex items-center justify-center shrink-0 border ${
                          isTargetAdmin()
                            ? "bg-purple-600 border-purple-400 text-white"
                            : "bg-blue-600/30 border-blue-500/40 text-blue-300"
                        }`}
                      >
                        {u.username.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <div class="font-bold text-white flex items-center gap-1.5">
                          <span>{u.username}</span>
                          <Show when={isTargetAdmin()}>
                            <span class="text-[9px] bg-purple-500/20 text-purple-300 border border-purple-500/40 px-1 rounded font-mono font-bold">
                              STAFF
                            </span>
                          </Show>
                        </div>
                        <div class="text-[10px] text-[#64748b] truncate max-w-44">
                          {u.email || "No email"} · {u.joined}
                        </div>
                      </div>
                    </td>

                    <td class="py-3 px-3">
                      <span
                        class={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          isTargetAdmin()
                            ? "bg-purple-500/20 text-purple-300 border border-purple-500/40"
                            : "bg-blue-500/10 text-blue-400 border border-blue-500/30"
                        }`}
                      >
                        {isTargetAdmin() ? "Admin" : u.role || "Member"}
                      </span>
                    </td>

                    <td class="py-3 px-3">
                      <div class="font-mono font-bold text-white flex items-center gap-1">
                        <span class={effectiveLevel() === 3 ? "text-purple-400" : effectiveLevel() === 2 ? "text-amber-400" : "text-blue-400"}>
                          LV {effectiveLevel()}
                        </span>
                        <span class="text-[10px] text-[#64748b] font-normal">
                          {effectiveLevel() === 3 ? "(Kurator)" : effectiveLevel() === 2 ? "(Voter)" : "(Reader)"}
                        </span>
                      </div>
                      <div class="text-[10px] text-[#64748b] font-mono">
                        {u.xp.toLocaleString()} XP
                      </div>
                    </td>

                    <td class="py-3 px-3">
                      <div class="font-mono text-white text-xs">{u.chaptersRead} Bab</div>
                      <div class="text-[10px] text-[#64748b]">{u.novelsRead} Novel Dibaca</div>
                    </td>

                    <td class="py-3 px-3">
                      <div class="flex items-center gap-1.5 flex-wrap">
                        <span class="font-mono text-amber-400 font-bold">{u.apples.toLocaleString()} 🍎</span>
                        <button
                          onClick={() => props.onOpenAppleModal(u)}
                          class="px-1.5 py-0.5 bg-amber-500/10 hover:bg-amber-500/25 text-amber-400 hover:text-amber-300 border border-amber-500/30 rounded text-[10px] font-semibold flex items-center gap-0.5 transition-colors cursor-pointer"
                          title="Tambah / Ubah Saldo Apple"
                        >
                          <Plus size={10} />
                          <span>Apple</span>
                        </button>
                      </div>
                    </td>

                    <td class="py-3 px-3 text-right">
                      <div class="flex items-center justify-end gap-1.5 flex-wrap">
                        <button
                          onClick={() => props.onOpenAppleModal(u)}
                          class="px-2 py-1 bg-amber-500/15 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 rounded text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                          title="Kelola Saldo Apple Pengguna"
                        >
                          <span>+ Apple</span>
                        </button>

                        <Show
                          when={isTargetAdmin()}
                          fallback={
                            <button
                              onClick={() => props.onUpdateUserPrivilege(u.username, "Admin", 3)}
                              class="px-2 py-1 bg-purple-600/20 hover:bg-purple-600/40 text-purple-300 border border-purple-500/30 rounded text-[11px] font-semibold cursor-pointer"
                              title="Jadikan Admin (Level 3)"
                            >
                              Promote Admin
                            </button>
                          }
                        >
                          <button
                            onClick={() => props.onUpdateUserPrivilege(u.username, "Member", 2)}
                            class="px-2 py-1 bg-amber-600/20 hover:bg-amber-600/40 text-amber-300 border border-amber-500/30 rounded text-[11px] font-semibold cursor-pointer"
                            title="Turunkan ke Member (Level 2)"
                          >
                            Demote Member
                          </button>
                        </Show>

                        <button
                          onClick={() => props.onUpdateUserPrivilege(u.username, u.role, effectiveLevel() === 3 ? 2 : effectiveLevel() + 1)}
                          class="px-2 py-1 bg-[#10151f] hover:bg-[#1f293b] text-[#cbd5e1] border border-[#232d3f] rounded text-[11px] font-semibold cursor-pointer"
                          title="Ubah Level Tier"
                        >
                          {effectiveLevel() === 3 ? "Set Lv 2" : `Set Lv ${effectiveLevel() + 1}`}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              }}
            </For>
          </tbody>
        </table>
      </div>
    </div>
  );
}
