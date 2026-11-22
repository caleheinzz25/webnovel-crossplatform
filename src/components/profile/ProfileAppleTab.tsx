import { Sparkles, TrendingUp, History } from "lucide-solid";
import type { UserProfile } from "../../services/types";

interface ProfileAppleTabProps {
  user: UserProfile;
}

export function ProfileAppleTab(props: ProfileAppleTabProps) {
  return (
    <div class="space-y-6">
      <div class="bg-gradient-to-br from-[#1b1f2e] via-[#161c28] to-[#121620] border border-amber-500/30 rounded-2xl p-6 shadow-xl space-y-4">
        <div class="flex items-center justify-between">
          <div class="flex items-center gap-3">
            <div class="w-12 h-12 rounded-2xl bg-amber-500/20 border border-amber-500/40 text-amber-400 flex items-center justify-center text-2xl">
              🍎
            </div>
            <div>
              <h3 class="text-lg font-bold text-white">Saldo Apple Komunitas</h3>
              <p class="text-xs text-[#94a3b8]">Mata uang apresiasi pembaca Autheria</p>
            </div>
          </div>
          <div class="text-right">
            <span class="text-2xl sm:text-3xl font-black font-mono text-amber-400">
              {props.user.apples.toLocaleString()} 🍎
            </span>
          </div>
        </div>

        <div class="p-4 rounded-xl bg-[#10151f] border border-[#232d3f] text-xs text-[#cbd5e1] leading-relaxed">
          Apple digunakan untuk memberikan suara voting pada rilisan karya baru mingguan, mendukung kurasi komunitas, dan berpartisipasi dalam event mingguan Autheria.
        </div>
      </div>
    </div>
  );
}
