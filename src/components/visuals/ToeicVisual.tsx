import React from 'react';
import { MiloMascot } from '../ui/MiloMascot';

interface ToeicVisualProps {
  visualId: string;
  className?: string;
  /** Highlights the exact answer element after submission (non-exam mode). */
  revealed?: boolean;
  /** Strict exam mode: hides Milo pointer callouts. */
  examMode?: boolean;
  /** Optional custom callout text for Milo's pointer. */
  highlightHint?: string;
}

const MiloCallout: React.FC<{ text: string }> = ({ text }) => (
  <div className="flex items-center gap-2.5 border-t-2 border-[#E5E5E5] bg-[#FFF8DC] px-3 py-2 dark:border-slate-700 dark:bg-amber-950/40">
    <MiloMascot mood="thinking" size={38} />
    <div className="text-[11px] font-extrabold leading-snug text-[#7A5200] dark:text-amber-200">
      <span className="uppercase tracking-wider text-[#E07B00] mr-1">Milo pointe :</span>
      {text}
    </div>
  </div>
);

/**
 * Crisp inline SVG illustrations for Part 1 scenes (100% aligned word-for-word
 * with the correct description in exam-1-listening.json) and data-driven
 * React/SVG charts, schedules, floor plans & pricing tables for Parts 3/4.
 */
export const ToeicVisual: React.FC<ToeicVisualProps> = ({
  visualId,
  className = '',
  revealed = false,
  examMode = false,
  highlightHint,
}) => {
  const wrapClass = `w-full overflow-hidden rounded-2xl border-2 border-[#E5E5E5] dark:border-slate-700 bg-white dark:bg-slate-900 shadow-sm ${className}`;
  const showPointer = revealed && !examMode;

  switch (visualId) {
    // ── PART 1 SCENES (Image-First verified against correct answer) ───────────
    case 'p1-office':
      // Correct answer: "A woman is typing on a computer near a window."
      return (
        <div className={wrapClass} role="img" aria-label="A woman typing on a computer near a bright window">
          <svg viewBox="0 0 400 240" className="w-full h-auto block">
            <rect width="400" height="240" fill="#E8F4FA" />
            <rect y="182" width="400" height="58" fill="#CBD5E1" />
            {/* Large Window directly beside the desk */}
            <rect x="20" y="18" width="136" height="118" rx="6" fill="#BAE6FD" stroke="#64748B" strokeWidth="4" />
            <line x1="88" y1="18" x2="88" y2="136" stroke="#64748B" strokeWidth="3" />
            <line x1="20" y1="77" x2="156" y2="77" stroke="#64748B" strokeWidth="3" />
            <path d="M36 44 Q52 34 68 44" stroke="#FFFFFF" strokeWidth="5" strokeLinecap="round" fill="none" opacity="0.7" />
            {/* Bookshelf on the right (clean, no one cleaning) */}
            <rect x="292" y="24" width="88" height="148" rx="4" fill="#92400E" />
            <rect x="300" y="34" width="72" height="36" fill="#FEF3C7" />
            <rect x="305" y="42" width="11" height="28" fill="#1CB0F6" />
            <rect x="319" y="38" width="12" height="32" fill="#58CC02" />
            <rect x="334" y="44" width="10" height="26" fill="#FF9600" />
            <rect x="300" y="78" width="72" height="36" fill="#FEF3C7" />
            <rect x="306" y="88" width="22" height="26" fill="#64748B" />
            <rect x="336" y="84" width="14" height="30" fill="#EF4444" />
            <rect x="300" y="122" width="72" height="40" fill="#FEF3C7" />
            <rect x="310" y="132" width="52" height="30" fill="#D97706" rx="2" />
            {/* Desk */}
            <rect x="68" y="146" width="205" height="13" rx="3" fill="#B45309" />
            <rect x="78" y="159" width="10" height="54" fill="#78350F" />
            <rect x="252" y="159" width="10" height="54" fill="#78350F" />
            {/* Computer monitor & keyboard */}
            <rect x="174" y="92" width="76" height="46" rx="4" fill="#1E293B" />
            <rect x="179" y="97" width="66" height="36" fill="#38BDF8" />
            <rect x="186" y="106" width="38" height="4" rx="2" fill="#FFFFFF" opacity="0.85" />
            <rect x="186" y="114" width="50" height="4" rx="2" fill="#FFFFFF" opacity="0.65" />
            <rect x="206" y="138" width="12" height="8" fill="#475569" />
            <rect x="150" y="141" width="44" height="5" rx="2" fill="#334155" />
            {/* Chair on floor */}
            <rect x="82" y="120" width="11" height="52" rx="5" fill="#334155" />
            <rect x="82" y="164" width="48" height="9" rx="4" fill="#334155" />
            <line x1="106" y1="173" x2="106" y2="206" stroke="#334155" strokeWidth="5" />
            <line x1="86" y1="206" x2="126" y2="206" stroke="#334155" strokeWidth="5" />
            {/* Woman with long dark hair seated facing monitor, typing */}
            <path d="M101 94 C101 76 135 76 135 94 L137 120 C130 124 102 124 98 118 Z" fill="#451A03" />
            <circle cx="120" cy="96" r="14" fill="#FCD34D" />
            <path d="M106 94 C108 79 132 79 134 94 Z" fill="#451A03" />
            <rect x="103" y="112" width="34" height="50" rx="10" fill="#1CB0F6" />
            {/* Arm & hands clearly on keyboard */}
            <path d="M128 122 L156 139" stroke="#1CB0F6" strokeWidth="9" strokeLinecap="round" />
            <circle cx="158" cy="140" r="4.5" fill="#FCD34D" />
            {/* Coffee mug */}
            <rect x="254" y="131" width="14" height="15" rx="2" fill="#FFFFFF" stroke="#64748B" strokeWidth="2" />
            {/* Potted plant */}
            <rect x="30" y="156" width="24" height="32" rx="4" fill="#D97706" />
            <circle cx="42" cy="144" r="14" fill="#58CC02" />
            <circle cx="33" cy="148" r="9" fill="#46A302" />
          </svg>
        </div>
      );

    case 'p1-meeting':
      // Correct answer: "A presenter is pointing at a whiteboard."
      return (
        <div className={wrapClass} role="img" aria-label="A presenter pointing at a whiteboard during a meeting">
          <svg viewBox="0 0 400 240" className="w-full h-auto block">
            <rect width="400" height="240" fill="#F1F5F9" />
            <rect y="182" width="400" height="58" fill="#94A3B8" />
            {/* Whiteboard */}
            <rect x="115" y="18" width="225" height="96" rx="6" fill="#FFFFFF" stroke="#475569" strokeWidth="5" />
            <polyline points="140,92 178,70 222,78 268,46 314,54" fill="none" stroke="#58CC02" strokeWidth="4.5" strokeLinecap="round" />
            <circle cx="268" cy="46" r="5" fill="#FF9600" />
            <rect x="136" y="32" width="66" height="8" rx="3" fill="#CBD5E1" />
            <rect x="136" y="46" width="44" height="6" rx="3" fill="#E2E8F0" />
            {/* Presenter standing and clearly pointing at the chart on whiteboard */}
            <circle cx="82" cy="72" r="14" fill="#FDE68A" />
            <path d="M68 69 C68 55 96 55 96 69 Z" fill="#1E293B" />
            <rect x="67" y="88" width="30" height="56" rx="8" fill="#0F172A" />
            <rect x="70" y="142" width="10" height="44" rx="3" fill="#334155" />
            <rect x="84" y="142" width="10" height="44" rx="3" fill="#334155" />
            {/* Extended pointing arm + pointer stick */}
            <line x1="94" y1="98" x2="128" y2="74" stroke="#0F172A" strokeWidth="8" strokeLinecap="round" />
            <line x1="128" y1="74" x2="162" y2="54" stroke="#FF9600" strokeWidth="3.5" strokeLinecap="round" />
            {/* Conference Table */}
            <ellipse cx="235" cy="172" rx="130" ry="24" fill="#78350F" />
            <rect x="175" y="192" width="14" height="30" fill="#451A03" />
            <rect x="282" y="192" width="14" height="30" fill="#451A03" />
            {/* Laptops & notes */}
            <rect x="166" y="152" width="30" height="14" rx="2" fill="#E2E8F0" />
            <rect x="266" y="152" width="28" height="14" rx="2" fill="#CBD5E1" />
            <rect x="218" y="159" width="26" height="9" rx="1" fill="#FFFFFF" />
            {/* 3 seated attendees facing the board */}
            <circle cx="172" cy="120" r="12" fill="#FED7AA" />
            <rect x="159" y="133" width="26" height="24" rx="6" fill="#FF9600" />
            <circle cx="236" cy="118" r="12" fill="#E2E8F0" />
            <rect x="223" y="131" width="26" height="26" rx="6" fill="#1CB0F6" />
            <circle cx="300" cy="122" r="12" fill="#FDE68A" />
            <rect x="287" y="135" width="26" height="24" rx="6" fill="#58CC02" />
          </svg>
        </div>
      );

    case 'p1-warehouse':
      // Correct answer: "Boxes have been arranged on metal shelves."
      return (
        <div className={wrapClass} role="img" aria-label="Boxes neatly arranged on metal warehouse shelves">
          <svg viewBox="0 0 400 240" className="w-full h-auto block">
            <rect width="400" height="240" fill="#E2E8F0" />
            <rect y="182" width="400" height="58" fill="#64748B" />
            {/* Metal Shelving Unit */}
            <rect x="20" y="24" width="132" height="158" fill="none" stroke="#334155" strokeWidth="6" />
            <line x1="20" y1="76" x2="152" y2="76" stroke="#334155" strokeWidth="5" />
            <line x1="20" y1="128" x2="152" y2="128" stroke="#334155" strokeWidth="5" />
            {/* Neatly arranged cardboard boxes on every shelf */}
            <rect x="28" y="40" width="46" height="34" fill="#D97706" stroke="#92400E" strokeWidth="2" />
            <rect x="82" y="44" width="60" height="30" fill="#F59E0B" stroke="#92400E" strokeWidth="2" />
            <rect x="28" y="90" width="60" height="36" fill="#F59E0B" stroke="#92400E" strokeWidth="2" />
            <rect x="96" y="94" width="46" height="32" fill="#D97706" stroke="#92400E" strokeWidth="2" />
            <rect x="28" y="140" width="52" height="38" fill="#B45309" stroke="#78350F" strokeWidth="2" />
            <rect x="88" y="146" width="54" height="32" fill="#D97706" stroke="#78350F" strokeWidth="2" />
            {/* Forklift parked inside */}
            <rect x="236" y="136" width="66" height="34" rx="5" fill="#FF9600" />
            <rect x="242" y="100" width="44" height="36" rx="4" fill="none" stroke="#1E293B" strokeWidth="5" />
            <circle cx="248" cy="176" r="14" fill="#1E293B" />
            <circle cx="292" cy="176" r="12" fill="#1E293B" />
            <rect x="208" y="88" width="8" height="92" fill="#334155" />
            <rect x="174" y="170" width="40" height="7" fill="#334155" />
            <rect x="176" y="138" width="32" height="32" fill="#D97706" stroke="#78350F" strokeWidth="2" />
            {/* Worker with hard hat inspecting clipboard */}
            <circle cx="348" cy="96" r="12" fill="#FDE68A" />
            <path d="M334 92 C334 78 362 78 362 92 Z" fill="#FACC15" />
            <rect x="334" y="110" width="28" height="44" rx="6" fill="#58CC02" />
            <rect x="336" y="154" width="10" height="32" fill="#1E293B" />
            <rect x="350" y="154" width="10" height="32" fill="#1E293B" />
            <rect x="318" y="120" width="18" height="24" rx="2" fill="#FFFFFF" stroke="#475569" strokeWidth="2" />
          </svg>
        </div>
      );

    case 'p1-cafe':
      // Correct answer: "Customers are seated under an outdoor umbrella."
      return (
        <div className={wrapClass} role="img" aria-label="Customers seated at an outdoor cafe table under an umbrella">
          <svg viewBox="0 0 400 240" className="w-full h-auto block">
            <rect width="400" height="165" fill="#FEF3C7" />
            <rect y="165" width="400" height="75" fill="#CBD5E1" />
            {/* Extended cafe awning */}
            <rect x="0" y="0" width="400" height="34" fill="#FF4B4B" />
            <path d="M0,34 L40,34 L40,48 L0,48 Z M80,34 L120,34 L120,48 L80,48 Z M160,34 L200,34 L200,48 L160,48 Z M240,34 L280,34 L280,48 L240,48 Z M320,34 L360,34 L360,48 L320,48 Z" fill="#FFFFFF" />
            {/* Large open outdoor umbrella */}
            <path d="M98 92 Q200 32 302 92 Z" fill="#1CB0F6" />
            <line x1="200" y1="92" x2="200" y2="188" stroke="#475569" strokeWidth="5" />
            {/* Round patio table */}
            <ellipse cx="200" cy="156" rx="58" ry="12" fill="#92400E" />
            <rect x="174" y="140" width="12" height="14" rx="2" fill="#FFFFFF" stroke="#475569" strokeWidth="1.5" />
            <rect x="214" y="142" width="12" height="12" rx="2" fill="#FFFFFF" stroke="#475569" strokeWidth="1.5" />
            {/* Chairs */}
            <rect x="118" y="146" width="24" height="44" rx="4" fill="#334155" />
            <rect x="258" y="146" width="24" height="44" rx="4" fill="#334155" />
            {/* Two customers seated under the umbrella */}
            <circle cx="144" cy="112" r="13" fill="#FDE68A" />
            <rect x="131" y="126" width="26" height="32" rx="6" fill="#58CC02" />
            <circle cx="256" cy="112" r="13" fill="#FED7AA" />
            <rect x="243" y="126" width="26" height="32" rx="6" fill="#FF9600" />
            {/* Potted plants */}
            <rect x="34" y="156" width="28" height="32" rx="4" fill="#B45309" />
            <circle cx="48" cy="142" r="18" fill="#58CC02" />
            <rect x="338" y="156" width="28" height="32" rx="4" fill="#B45309" />
            <circle cx="352" cy="142" r="18" fill="#46A302" />
          </svg>
        </div>
      );

    case 'p1-airport':
      // Correct answer: "A traveler is standing near a departure board."
      return (
        <div className={wrapClass} role="img" aria-label="A traveler with a suitcase standing near a departure board">
          <svg viewBox="0 0 400 240" className="w-full h-auto block">
            <rect width="400" height="240" fill="#DBEAFE" />
            <rect y="182" width="400" height="58" fill="#94A3B8" />
            {/* Departure board */}
            <rect x="24" y="22" width="156" height="78" rx="6" fill="#0F172A" />
            <text x="38" y="44" fill="#FACC15" fontSize="12" fontWeight="bold" fontFamily="monospace">DEPARTURES</text>
            <text x="38" y="64" fill="#FFFFFF" fontSize="10" fontFamily="monospace">LH402  FRA  14:20</text>
            <text x="38" y="82" fill="#58CC02" fontSize="10" fontFamily="monospace">AF118  CDG  15:05</text>
            {/* Large terminal window with airplane */}
            <rect x="202" y="22" width="174" height="118" rx="6" fill="#BAE6FD" stroke="#475569" strokeWidth="4" />
            <path d="M236 92 L322 92 L340 78 L352 78 L338 92 L347 102 L246 102 Z" fill="#FFFFFF" />
            <rect x="276" y="72" width="12" height="20" fill="#1CB0F6" />
            {/* Traveler standing near departure board with red suitcase */}
            <circle cx="96" cy="112" r="12" fill="#FDE68A" />
            <path d="M84 109 C84 96 108 96 108 109 Z" fill="#1E293B" />
            <rect x="83" y="126" width="26" height="40" rx="6" fill="#1CB0F6" />
            <rect x="86" y="166" width="8" height="32" fill="#1E293B" />
            <rect x="98" y="166" width="8" height="32" fill="#1E293B" />
            <rect x="118" y="156" width="26" height="38" rx="4" fill="#FF4B4B" />
            <line x1="131" y1="138" x2="131" y2="156" stroke="#334155" strokeWidth="3" />
            {/* Empty waiting benches */}
            <rect x="208" y="156" width="144" height="14" rx="4" fill="#334155" />
            <rect x="218" y="170" width="8" height="26" fill="#1E293B" />
            <rect x="334" y="170" width="8" height="26" fill="#1E293B" />
          </svg>
        </div>
      );

    case 'p1-construction':
      // Correct answer: "A crane is positioned beside a building frame."
      return (
        <div className={wrapClass} role="img" aria-label="A yellow crane beside a gray building frame">
          <svg viewBox="0 0 400 240" className="w-full h-auto block">
            <rect width="400" height="175" fill="#E0F2FE" />
            <rect y="175" width="400" height="65" fill="#D6D3D1" />
            {/* Unpainted gray building frame */}
            <rect x="180" y="54" width="176" height="121" fill="#E2E8F0" stroke="#475569" strokeWidth="4" />
            <line x1="238" y1="54" x2="238" y2="175" stroke="#475569" strokeWidth="3" />
            <line x1="296" y1="54" x2="296" y2="175" stroke="#475569" strokeWidth="3" />
            <line x1="180" y1="94" x2="356" y2="94" stroke="#475569" strokeWidth="3" />
            <line x1="180" y1="134" x2="356" y2="134" stroke="#475569" strokeWidth="3" />
            {/* Tall yellow crane beside the building frame */}
            <rect x="76" y="20" width="13" height="155" fill="#FACC15" stroke="#CA8A04" strokeWidth="2" />
            <rect x="38" y="24" width="154" height="10" fill="#FACC15" stroke="#CA8A04" strokeWidth="2" />
            <line x1="168" y1="34" x2="168" y2="80" stroke="#334155" strokeWidth="2" />
            <rect x="154" y="80" width="28" height="18" fill="#64748B" />
            {/* Standing worker in hard hat */}
            <circle cx="132" cy="126" r="11" fill="#FDE68A" />
            <path d="M120 123 C120 110 144 110 144 123 Z" fill="#FACC15" />
            <rect x="120" y="138" width="24" height="36" rx="5" fill="#FF9600" />
            <rect x="122" y="174" width="8" height="26" fill="#1E293B" />
            <rect x="134" y="174" width="8" height="26" fill="#1E293B" />
            {/* Safety cones on the ground */}
            <polygon points="36,192 48,162 60,192" fill="#FF4B4B" />
            <polygon points="282,194 294,164 306,194" fill="#FF4B4B" />
          </svg>
        </div>
      );

    // ── PART 3/4 DATA-DRIVEN CHARTS, TABLES & FLOOR PLANS ─────────────────────
    case 'p3-chart-sales': {
      const bars = [
        { label: 'Q1', val: 120, color: '#1CB0F6' },
        { label: 'Q2', val: 165, color: '#1CB0F6' },
        { label: 'Q3', val: 140, color: '#FF9600' },
        { label: 'Q4', val: 210, color: '#58CC02' },
      ];
      const maxVal = 240;
      return (
        <div className={wrapClass} role="img" aria-label="Quarterly Sales Bar Chart">
          <svg viewBox="0 0 400 220" className="w-full h-auto block">
            <rect width="400" height="220" fill="#FFFFFF" />
            <text x="24" y="26" fill="#0F172A" fontSize="14" fontWeight="800">
              Quarterly Revenue ($K)
            </text>
            {[0, 60, 120, 180, 240].map((tick) => {
              const y = 176 - (tick / maxVal) * 124;
              return (
                <g key={tick}>
                  <line
                    x1="56"
                    y1={y}
                    x2="370"
                    y2={y}
                    stroke={tick === 0 ? '#64748B' : '#E2E8F0'}
                    strokeWidth={tick === 0 ? 2 : 1}
                    strokeDasharray={tick === 0 ? undefined : '4 3'}
                  />
                  <text x="48" y={y + 4} textAnchor="end" fill="#64748B" fontSize="10" fontWeight="700">
                    {tick}
                  </text>
                </g>
              );
            })}
            <line x1="56" y1="48" x2="56" y2="176" stroke="#64748B" strokeWidth="2" />
            {bars.map((bar, idx) => {
              const h = (bar.val / maxVal) * 124;
              const x = 82 + idx * 72;
              const y = 176 - h;
              const isFocus = revealed && bar.label === 'Q4';
              return (
                <g key={bar.label}>
                  {isFocus && (
                    <rect
                      x={x - 5}
                      y={y - 5}
                      width="54"
                      height={h + 10}
                      rx="9"
                      fill="#D7FFB8"
                      stroke="#58CC02"
                      strokeWidth="2.5"
                    />
                  )}
                  <rect x={x} y={y} width="44" height={h} rx="6" fill={bar.color} />
                  <text x={x + 22} y={y - 8} textAnchor="middle" fill="#0F172A" fontSize="12" fontWeight="800">
                    ${bar.val}K
                  </text>
                  <text x={x + 22} y="196" textAnchor="middle" fill="#334155" fontSize="12" fontWeight="800">
                    {bar.label}
                  </text>
                </g>
              );
            })}
          </svg>
          {showPointer && (
            <MiloCallout
              text={
                highlightHint ??
                'Q4 atteint $210K — c’est la barre la plus haute (record après le creux de Q3).'
              }
            />
          )}
        </div>
      );
    }

    case 'p3-schedule-rooms': {
      const rows = [
        { time: '09:00', roomA: 'Budget Review', roomB: 'Available', availB: true },
        { time: '11:00', roomA: 'Client Pitch', roomB: 'HR Interviews' },
        { time: '14:00', roomA: 'Available', roomB: 'IT Security', availA: true, focus: true },
        { time: '16:00', roomA: 'Product Sync', roomB: 'Available', availB: true },
      ];
      return (
        <div className={wrapClass} role="img" aria-label="Conference Room Booking Schedule">
          <div className="p-3 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100">
            <div className="text-xs font-black uppercase tracking-wider text-slate-500 mb-2">
              Tuesday Conference Schedule
            </div>
            <div className="overflow-x-auto max-w-full">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="bg-slate-100 dark:bg-slate-800 text-left">
                  <th className="p-2 border border-slate-200 dark:border-slate-700 font-black">Time</th>
                  <th className="p-2 border border-slate-200 dark:border-slate-700 font-black">Room A</th>
                  <th className="p-2 border border-slate-200 dark:border-slate-700 font-black">Room B</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => {
                  const isFocus = revealed && r.focus;
                  return (
                    <tr
                      key={r.time}
                      className={
                        isFocus
                          ? 'bg-[#FFF8DC] font-black ring-2 ring-[#FFC800] ring-inset'
                          : i % 2 === 1
                            ? 'bg-slate-50 dark:bg-slate-800/50'
                            : ''
                      }
                    >
                      <td className="p-2 border border-slate-200 dark:border-slate-700 font-mono font-bold">
                        {r.time}
                      </td>
                      <td
                        className={`p-2 border border-slate-200 dark:border-slate-700 ${
                          r.availA ? 'text-emerald-600 font-black' : ''
                        }`}
                      >
                        {r.roomA}
                      </td>
                      <td
                        className={`p-2 border border-slate-200 dark:border-slate-700 ${
                          r.availB ? 'text-emerald-600 font-black' : ''
                        }`}
                      >
                        {r.roomB}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            </div>
          </div>
          {showPointer && (
            <MiloCallout
              text={
                highlightHint ??
                'À 14:00, Room B est prise par IT Security — seule Room A est disponible !'
              }
            />
          )}
        </div>
      );
    }

    case 'p4-floorplan':
      return (
        <div className={wrapClass} role="img" aria-label="Exhibition Hall Floor Plan">
          <svg viewBox="0 0 400 220" className="w-full h-auto block">
            <rect width="400" height="220" fill="#F8FAFC" />
            <text x="16" y="24" fill="#0F172A" fontSize="13" fontWeight="800">
              Expo Hall — Ground Floor
            </text>
            <rect x="20" y="38" width="110" height="68" rx="6" fill="#DBEAFE" stroke="#1CB0F6" strokeWidth="3" />
            <text x="75" y="76" textAnchor="middle" fill="#0369A1" fontSize="12" fontWeight="700">
              Keynote Hall
            </text>
            <rect x="145" y="38" width="110" height="68" rx="6" fill="#DCFCE7" stroke="#58CC02" strokeWidth="3" />
            <text x="200" y="76" textAnchor="middle" fill="#15803D" fontSize="12" fontWeight="700">
              Booth Area A
            </text>
            <rect x="270" y="38" width="110" height="68" rx="6" fill="#FFEDD5" stroke="#FF9600" strokeWidth="3" />
            <text x="325" y="76" textAnchor="middle" fill="#C2410C" fontSize="12" fontWeight="700">
              Food Court
            </text>
            <rect x="20" y="130" width="145" height="68" rx="6" fill="#F1F5F9" stroke="#64748B" strokeWidth="3" />
            <text x="92" y="168" textAnchor="middle" fill="#334155" fontSize="12" fontWeight="700">
              Registration Desk
            </text>
            <rect
              x="180"
              y="130"
              width="200"
              height="68"
              rx="6"
              fill={revealed ? '#FFE4E6' : '#FEE2E2'}
              stroke={revealed ? '#EA2B2B' : '#FF4B4B'}
              strokeWidth={revealed ? '5' : '3'}
            />
            <text x="280" y="168" textAnchor="middle" fill="#B91C1C" fontSize="12" fontWeight="800">
              Booth Area B (Robotics)
            </text>
          </svg>
          {showPointer && (
            <MiloCallout
              text={
                highlightHint ??
                'Repère Booth Area B (Robotics) en bas à droite, face au Registration Desk.'
              }
            />
          )}
        </div>
      );

    case 'p4-table-pricing': {
      const tiers = [
        { name: '1-Day Pass', early: '$120', std: '$160' },
        { name: 'Full 3-Day', early: '$280', std: '$350', focusStd: true },
        { name: 'Team (5+)', early: '$220 / ea', std: '$270 / ea', focusEarly: true },
      ];
      return (
        <div className={wrapClass} role="img" aria-label="Workshop Pricing Table">
          <div className="p-3 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100">
            <div className="text-xs font-black uppercase tracking-wider text-slate-500 mb-2">
              Annual Summit Registration Fees
            </div>
            <div className="overflow-x-auto max-w-full">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="bg-slate-100 dark:bg-slate-800 text-left">
                  <th className="p-2 border border-slate-200 dark:border-slate-700 font-black">Pass Type</th>
                  <th className="p-2 border border-slate-200 dark:border-slate-700 font-black">Early Bird</th>
                  <th className="p-2 border border-slate-200 dark:border-slate-700 font-black">Standard</th>
                </tr>
              </thead>
              <tbody>
                {tiers.map((t, i) => (
                  <tr key={t.name} className={i % 2 === 1 ? 'bg-slate-50 dark:bg-slate-800/50' : ''}>
                    <td className="p-2 border border-slate-200 dark:border-slate-700 font-bold">
                      {t.name}
                    </td>
                    <td
                      className={`p-2 border border-slate-200 dark:border-slate-700 font-mono ${
                        revealed && t.focusEarly ? 'bg-[#D7FFB8] font-black text-[#2D6803]' : ''
                      }`}
                    >
                      {t.early}
                    </td>
                    <td
                      className={`p-2 border border-slate-200 dark:border-slate-700 font-mono ${
                        revealed && t.focusStd ? 'bg-[#FFF8DC] font-black text-[#8A5A00]' : ''
                      }`}
                    >
                      {t.std}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
          </div>
          {showPointer && (
            <MiloCallout
              text={
                highlightHint ??
                'Full 3-Day Standard = $350 · Team (5+) Early Bird = $220 / personne.'
              }
            />
          )}
        </div>
      );
    }

    default:
      return (
        <div className={`${wrapClass} p-6 flex items-center justify-center text-slate-400 text-sm font-bold`}>
          Document visuel ({visualId})
        </div>
      );
  }
};
