#!/usr/bin/env python3
"""Generate 32 cohesive flat geometric business SVG illustrations in public/assets/illustrations/.

Shared visual language matching Milo & our 6 TOEIC cast characters:
- viewBox="0 0 96 96"
- Soft circular pastel backdrop matching the category
- Chunky rounded shapes with subtle bottom 3D shadow tone
- Brand palette: #58CC02, #1CB0F6, #FF9600, #CE82FF, #FF4B4B, #FFC800, #00CD9C, #334155
"""

from __future__ import annotations

from pathlib import Path

OUT_DIR = Path("public/assets/illustrations")


def wrap_svg(title: str, bg: str, body: str) -> str:
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96" '
        f'fill="none" role="img" aria-label="{title}">\n'
        f'  <circle cx="48" cy="48" r="42" fill="{bg}"/>\n'
        f'  {body}\n'
        f'</svg>\n'
    )


ILLUSTRATIONS: dict[str, tuple[str, str, str]] = {
    # --- Bureau / RH (8) ---
    "laptop": (
        "Laptop",
        "#DDF4FF",
        """<rect x="20" y="26" width="56" height="36" rx="6" fill="#334155"/>
  <rect x="24" y="30" width="48" height="28" rx="3" fill="#1CB0F6"/>
  <rect x="28" y="35" width="22" height="5" rx="2.5" fill="#FFFFFF" opacity="0.9"/>
  <rect x="28" y="43" width="38" height="4" rx="2" fill="#DDF4FF"/>
  <rect x="28" y="50" width="28" height="4" rx="2" fill="#DDF4FF"/>
  <path d="M12 64h72c0 4.4-3.6 8-8 8H20c-4.4 0-8-3.6-8-8Z" fill="#64748B"/>
  <rect x="38" y="64" width="20" height="3.5" rx="1.75" fill="#CBD5E1"/>""",
    ),
    "contract": (
        "Contract",
        "#FFF3D6",
        """<rect x="24" y="18" width="46" height="60" rx="6" fill="#FFFFFF" stroke="#E07B00" stroke-width="3"/>
  <rect x="32" y="28" width="24" height="5" rx="2.5" fill="#FF9600"/>
  <rect x="32" y="38" width="30" height="4" rx="2" fill="#CBD5E1"/>
  <rect x="32" y="46" width="30" height="4" rx="2" fill="#CBD5E1"/>
  <rect x="32" y="54" width="20" height="4" rx="2" fill="#CBD5E1"/>
  <path d="M32 67c4-4 8 3 12-1s6-2 10 0" stroke="#1899D6" stroke-width="3" stroke-linecap="round"/>
  <path d="M58 58l14-14 6 6-14 14-8 2 2-8Z" fill="#FFC800" stroke="#B45309" stroke-width="2" stroke-linejoin="round"/>""",
    ),
    "meeting": (
        "Meeting",
        "#E8F9D4",
        """<rect x="18" y="52" width="60" height="10" rx="5" fill="#8D6E63"/>
  <rect x="24" y="62" width="6" height="16" rx="3" fill="#6D4C41"/>
  <rect x="66" y="62" width="6" height="16" rx="3" fill="#6D4C41"/>
  <circle cx="32" cy="36" r="9" fill="#F3C5A2"/>
  <path d="M22 52c1-8 5-12 10-12s9 4 10 12H22Z" fill="#1CB0F6"/>
  <circle cx="64" cy="36" r="9" fill="#E8B38E"/>
  <path d="M54 52c1-8 5-12 10-12s9 4 10 12H54Z" fill="#CE82FF"/>
  <rect x="38" y="18" width="20" height="13" rx="6.5" fill="#FFFFFF" stroke="#58CC02" stroke-width="3"/>
  <circle cx="44" cy="24.5" r="2" fill="#58CC02"/>
  <circle cx="52" cy="24.5" r="2" fill="#58CC02"/>""",
    ),
    "calendar": (
        "Calendar",
        "#FFE4EE",
        """<rect x="18" y="24" width="60" height="52" rx="8" fill="#FFFFFF" stroke="#EA2B2B" stroke-width="3"/>
  <path d="M18 32a8 8 0 0 1 8-8h44a8 8 0 0 1 8 8v10H18V32Z" fill="#FF4B4B"/>
  <rect x="30" y="17" width="6" height="14" rx="3" fill="#334155"/>
  <rect x="60" y="17" width="6" height="14" rx="3" fill="#334155"/>
  <rect x="27" y="50" width="10" height="8" rx="2" fill="#E2E8F0"/>
  <rect x="43" y="50" width="10" height="8" rx="2" fill="#FFC800"/>
  <rect x="59" y="50" width="10" height="8" rx="2" fill="#E2E8F0"/>
  <rect x="27" y="62" width="10" height="8" rx="2" fill="#E2E8F0"/>
  <rect x="43" y="62" width="10" height="8" rx="2" fill="#58CC02"/>
  <rect x="59" y="62" width="10" height="8" rx="2" fill="#E2E8F0"/>""",
    ),
    "badge": (
        "ID Badge",
        "#F3E8FF",
        """<path d="M40 16h16v10H40V16Z" fill="#A560E8"/>
  <rect x="26" y="24" width="44" height="54" rx="8" fill="#FFFFFF" stroke="#CE82FF" stroke-width="3"/>
  <circle cx="48" cy="44" r="10" fill="#1CB0F6"/>
  <circle cx="48" cy="41" r="4" fill="#FFFFFF"/>
  <path d="M40 50c1.5-3.5 4.2-5 8-5s6.5 1.5 8 5" fill="#FFFFFF"/>
  <rect x="34" y="60" width="28" height="4.5" rx="2.25" fill="#334155"/>
  <rect x="38" y="67.5" width="20" height="3.5" rx="1.75" fill="#CBD5E1"/>""",
    ),
    "resume": (
        "Resume",
        "#D7F9F0",
        """<rect x="24" y="16" width="48" height="64" rx="7" fill="#FFFFFF" stroke="#00A881" stroke-width="3"/>
  <circle cx="38" cy="31" r="7" fill="#00CD9C"/>
  <rect x="49" y="26" width="16" height="4.5" rx="2.25" fill="#334155"/>
  <rect x="49" y="33" width="12" height="3.5" rx="1.75" fill="#94A3B8"/>
  <rect x="31" y="45" width="34" height="4" rx="2" fill="#CBD5E1"/>
  <rect x="31" y="53" width="30" height="4" rx="2" fill="#CBD5E1"/>
  <rect x="31" y="61" width="34" height="4" rx="2" fill="#CBD5E1"/>
  <rect x="31" y="69" width="22" height="4" rx="2" fill="#58CC02"/>""",
    ),
    "briefcase": (
        "Briefcase",
        "#FFF3D6",
        """<path d="M36 28v-5a5 5 0 0 1 5-5h14a5 5 0 0 1 5 5v5" stroke="#B45309" stroke-width="5" stroke-linecap="round"/>
  <rect x="16" y="28" width="64" height="44" rx="9" fill="#FF9600"/>
  <rect x="16" y="50" width="64" height="22" rx="9" fill="#E07B00" opacity="0.35"/>
  <path d="M16 42h64v6H16v-6Z" fill="#E07B00"/>
  <rect x="42" y="40" width="12" height="10" rx="3" fill="#FFC800" stroke="#B45309" stroke-width="2"/>""",
    ),
    "presentation": (
        "Presentation",
        "#DDF4FF",
        """<rect x="16" y="22" width="64" height="40" rx="6" fill="#FFFFFF" stroke="#1899D6" stroke-width="3.5"/>
  <rect x="44" y="62" width="8" height="12" fill="#64748B"/>
  <rect x="30" y="72" width="36" height="6" rx="3" fill="#334155"/>
  <rect x="26" y="44" width="8" height="11" rx="2" fill="#FF9600"/>
  <rect x="38" y="37" width="8" height="18" rx="2" fill="#1CB0F6"/>
  <rect x="50" y="30" width="8" height="25" rx="2" fill="#58CC02"/>
  <path d="M26 37l14-8 14-4 12-5" stroke="#CE82FF" stroke-width="3" stroke-linecap="round"/>""",
    ),
    # --- Voyage / Logistique (8) ---
    "airplane": (
        "Airplane",
        "#DDF4FF",
        """<path d="M18 53l12-6 18 2 18-16c4-3 10-2 12 2 2 4 0 10-5 12L54 57l-2 18-8 4-2-16-14 4-6 8-6-2 3-11-9-4 8-5Z" fill="#1CB0F6" stroke="#1899D6" stroke-width="2.5" stroke-linejoin="round"/>
  <path d="M56 35l-24-8-6 4 20 12 10-8Z" fill="#FFFFFF" opacity="0.75"/>""",
    ),
    "suitcase": (
        "Suitcase",
        "#FFE4EE",
        """<path d="M38 24v-6a4 4 0 0 1 4-4h12a4 4 0 0 1 4 4v6" stroke="#334155" stroke-width="4.5" stroke-linecap="round"/>
  <rect x="24" y="24" width="48" height="48" rx="9" fill="#FF4B4B"/>
  <rect x="34" y="24" width="6" height="48" fill="#FFFFFF" opacity="0.28"/>
  <rect x="56" y="24" width="6" height="48" fill="#FFFFFF" opacity="0.28"/>
  <rect x="40" y="38" width="16" height="10" rx="3" fill="#FFC800"/>
  <circle cx="34" cy="75" r="4.5" fill="#334155"/>
  <circle cx="62" cy="75" r="4.5" fill="#334155"/>""",
    ),
    "train": (
        "Train",
        "#E8F9D4",
        """<rect x="24" y="18" width="48" height="50" rx="12" fill="#58CC02"/>
  <rect x="31" y="26" width="34" height="19" rx="5" fill="#DDF4FF"/>
  <rect x="35" y="54" width="8" height="6" rx="3" fill="#FFC800"/>
  <rect x="53" y="54" width="8" height="6" rx="3" fill="#FFC800"/>
  <path d="M32 68l-8 10M64 68l8 10M28 74h40" stroke="#334155" stroke-width="4" stroke-linecap="round"/>""",
    ),
    "hotel": (
        "Hotel",
        "#F3E8FF",
        """<rect x="22" y="18" width="52" height="58" rx="6" fill="#CE82FF"/>
  <rect x="30" y="26" width="10" height="8" rx="2" fill="#FFFBEB"/>
  <rect x="43" y="26" width="10" height="8" rx="2" fill="#FFFBEB"/>
  <rect x="56" y="26" width="10" height="8" rx="2" fill="#FFFBEB"/>
  <rect x="30" y="40" width="10" height="8" rx="2" fill="#FFFBEB"/>
  <rect x="43" y="40" width="10" height="8" rx="2" fill="#FFFBEB"/>
  <rect x="56" y="40" width="10" height="8" rx="2" fill="#FFFBEB"/>
  <rect x="41" y="56" width="14" height="20" rx="3" fill="#FFFFFF"/>
  <rect x="16" y="74" width="64" height="6" rx="3" fill="#A560E8"/>""",
    ),
    "delivery-box": (
        "Delivery Box",
        "#FFF3D6",
        """<path d="M48 16L76 30v36L48 80 20 66V30l28-14Z" fill="#FF9600"/>
  <path d="M48 16L76 30 48 44 20 30l28-14Z" fill="#FFC800"/>
  <path d="M48 44v36l28-14V30L48 44Z" fill="#E07B00"/>
  <path d="M34 23l28 14v10l-8-4v-9l-20-11Z" fill="#FFF3D6"/>""",
    ),
    "warehouse": (
        "Warehouse",
        "#D7F9F0",
        """<path d="M16 40L48 20l32 20v36H16V40Z" fill="#00CD9C"/>
  <path d="M14 42L48 18l34 24" stroke="#00896A" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
  <rect x="28" y="46" width="40" height="30" rx="3" fill="#FFFFFF"/>
  <line x1="28" y1="56" x2="68" y2="56" stroke="#CBD5E1" stroke-width="3"/>
  <line x1="28" y1="66" x2="68" y2="66" stroke="#CBD5E1" stroke-width="3"/>
  <rect x="33" y="60" width="10" height="10" rx="2" fill="#FF9600"/>
  <rect x="52" y="60" width="11" height="10" rx="2" fill="#FFC800"/>""",
    ),
    "map-pin": (
        "Map Pin",
        "#FFE4EE",
        """<ellipse cx="48" cy="76" rx="20" ry="6" fill="#CBD5E1"/>
  <path d="M48 18c-14 0-24 10-24 23 0 16 24 35 24 35s24-19 24-35c0-13-10-23-24-23Z" fill="#FF4B4B"/>
  <circle cx="48" cy="41" r="10" fill="#FFFFFF"/>
  <circle cx="48" cy="41" r="4.5" fill="#FF4B4B"/>""",
    ),
    "passport": (
        "Passport",
        "#DDF4FF",
        """<rect x="24" y="16" width="48" height="64" rx="7" fill="#1D4ED8"/>
  <rect x="24" y="16" width="9" height="64" rx="4" fill="#1E3A8A"/>
  <circle cx="52" cy="44" r="13" stroke="#FFC800" stroke-width="3"/>
  <ellipse cx="52" cy="44" rx="6" ry="13" stroke="#FFC800" stroke-width="2.2"/>
  <line x1="39" y1="44" x2="65" y2="44" stroke="#FFC800" stroke-width="2.2"/>
  <rect x="40" y="64" width="24" height="4.5" rx="2.25" fill="#FFC800"/>""",
    ),
    # --- Finance / Achats (8) ---
    "invoice": (
        "Invoice",
        "#E8F9D4",
        """<rect x="24" y="16" width="48" height="64" rx="6" fill="#FFFFFF" stroke="#46A302" stroke-width="3"/>
  <rect x="32" y="25" width="18" height="6" rx="3" fill="#58CC02"/>
  <rect x="56" y="25" width="8" height="6" rx="3" fill="#FFC800"/>
  <rect x="32" y="38" width="32" height="4" rx="2" fill="#CBD5E1"/>
  <rect x="32" y="46" width="24" height="4" rx="2" fill="#CBD5E1"/>
  <rect x="32" y="54" width="32" height="4" rx="2" fill="#CBD5E1"/>
  <rect x="32" y="64" width="32" height="8" rx="3" fill="#E8F9D4"/>
  <rect x="46" y="66.5" width="14" height="3" rx="1.5" fill="#46A302"/>""",
    ),
    "credit-card": (
        "Credit Card",
        "#DDF4FF",
        """<rect x="14" y="26" width="68" height="44" rx="9" fill="#1CB0F6"/>
  <rect x="14" y="36" width="68" height="10" fill="#0F4C81"/>
  <rect x="24" y="53" width="14" height="10" rx="3" fill="#FFC800"/>
  <rect x="44" y="56" width="24" height="4.5" rx="2.25" fill="#FFFFFF" opacity="0.85"/>""",
    ),
    "chart-up": (
        "Chart Up",
        "#E8F9D4",
        """<rect x="20" y="56" width="12" height="20" rx="3" fill="#1CB0F6"/>
  <rect x="42" y="44" width="12" height="32" rx="3" fill="#FF9600"/>
  <rect x="64" y="30" width="12" height="46" rx="3" fill="#58CC02"/>
  <path d="M22 44l18-12 16 4 18-18" stroke="#46A302" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M62 18h12v12" stroke="#46A302" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>""",
    ),
    "calculator": (
        "Calculator",
        "#F3E8FF",
        """<rect x="24" y="16" width="48" height="64" rx="9" fill="#334155"/>
  <rect x="31" y="24" width="34" height="14" rx="4" fill="#D7FFB8"/>
  <circle cx="36" cy="48" r="4.5" fill="#94A3B8"/>
  <circle cx="48" cy="48" r="4.5" fill="#94A3B8"/>
  <circle cx="60" cy="48" r="4.5" fill="#FF9600"/>
  <circle cx="36" cy="60" r="4.5" fill="#94A3B8"/>
  <circle cx="48" cy="60" r="4.5" fill="#94A3B8"/>
  <rect x="55.5" y="55.5" width="9" height="17" rx="4.5" fill="#58CC02"/>
  <circle cx="36" cy="70" r="4.5" fill="#94A3B8"/>
  <circle cx="48" cy="70" r="4.5" fill="#94A3B8"/>""",
    ),
    "receipt": (
        "Receipt",
        "#FFF3D6",
        """<path d="M26 16h44v60l-7-5-7 5-8-5-8 5-7-5-7 5V16Z" fill="#FFFFFF" stroke="#FF9600" stroke-width="3" stroke-linejoin="round"/>
  <rect x="34" y="26" width="28" height="4.5" rx="2.25" fill="#FF9600"/>
  <rect x="34" y="37" width="18" height="4" rx="2" fill="#CBD5E1"/>
  <rect x="56" y="37" width="8" height="4" rx="2" fill="#94A3B8"/>
  <rect x="34" y="46" width="16" height="4" rx="2" fill="#CBD5E1"/>
  <rect x="54" y="46" width="10" height="4" rx="2" fill="#94A3B8"/>
  <rect x="34" y="56" width="28" height="5" rx="2.5" fill="#58CC02"/>""",
    ),
    "piggy-bank": (
        "Piggy Bank",
        "#FFE4EE",
        """<circle cx="52" cy="24" r="7" fill="#FFC800" stroke="#E5A800" stroke-width="2"/>
  <ellipse cx="48" cy="52" rx="26" ry="20" fill="#FF6B9D"/>
  <ellipse cx="22" cy="52" rx="6" ry="8" fill="#E04D7F"/>
  <rect x="31" y="64" width="8" height="12" rx="4" fill="#E04D7F"/>
  <rect x="55" y="64" width="8" height="12" rx="4" fill="#E04D7F"/>
  <circle cx="34" cy="46" r="3" fill="#242029"/>
  <rect x="42" y="35" width="14" height="4" rx="2" fill="#9D174D"/>""",
    ),
    "shopping-bag": (
        "Shopping Bag",
        "#F3E8FF",
        """<path d="M36 34v-6a12 12 0 0 1 24 0v6" stroke="#A560E8" stroke-width="4.5" stroke-linecap="round"/>
  <path d="M24 34h48l5 42H19l5-42Z" fill="#CE82FF"/>
  <circle cx="38" cy="43" r="3" fill="#FFFFFF"/>
  <circle cx="58" cy="43" r="3" fill="#FFFFFF"/>
  <path d="M41 56l7 7 11-12" stroke="#FFFFFF" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>""",
    ),
    "discount-tag": (
        "Discount Tag",
        "#FFF3D6",
        """<path d="M20 44V22h22l34 34-22 22-34-34Z" fill="#FF9600"/>
  <circle cx="33" cy="35" r="5" fill="#FFFFFF"/>
  <circle cx="48" cy="50" r="4" fill="#FFF3D6"/>
  <circle cx="60" cy="60" r="4" fill="#FFF3D6"/>
  <line x1="60" y1="48" x2="47" y2="61" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round"/>""",
    ),
    # --- Quotidien / Tech / Restau (8) ---
    "coffee-cup": (
        "Coffee Cup",
        "#FFF3D6",
        """<path d="M36 22c0-4 3-5 3-8M48 22c0-4 3-5 3-8M60 22c0-4 3-5 3-8" stroke="#E07B00" stroke-width="3" stroke-linecap="round"/>
  <path d="M22 32h44v26a18 18 0 0 1-18 18h-8a18 18 0 0 1-18-18V32Z" fill="#FF9600"/>
  <path d="M66 38h6a8 8 0 0 1 0 16h-6" stroke="#E07B00" stroke-width="5" stroke-linecap="round"/>
  <rect x="18" y="72" width="52" height="6" rx="3" fill="#CBD5E1"/>""",
    ),
    "restaurant-menu": (
        "Restaurant Menu",
        "#FFE4EE",
        """<rect x="20" y="18" width="56" height="60" rx="7" fill="#FF4B4B"/>
  <rect x="26" y="24" width="44" height="48" rx="4" fill="#FFFFFF"/>
  <path d="M38 34v18M34 34v8c0 3 4 3 4 3s4 0 4-3v-8M56 34v18M56 34c4 0 6 4 6 9h-6" stroke="#EA2B2B" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
  <rect x="34" y="60" width="28" height="4" rx="2" fill="#CBD5E1"/>""",
    ),
    "wrench": (
        "Wrench",
        "#DDF4FF",
        """<path d="M60 20a14 14 0 0 0-16 17L24 57a6 6 0 0 0 8 8l20-20a14 14 0 0 0 17-16l-9 9-8-8 8-10Z" fill="#64748B" stroke="#334155" stroke-width="2.5" stroke-linejoin="round"/>
  <circle cx="30" cy="61" r="2.5" fill="#FFFFFF"/>""",
    ),
    "server": (
        "Server",
        "#D7F9F0",
        """<rect x="20" y="18" width="56" height="17" rx="5" fill="#334155"/>
  <rect x="20" y="40" width="56" height="17" rx="5" fill="#334155"/>
  <rect x="20" y="62" width="56" height="17" rx="5" fill="#334155"/>
  <circle cx="31" cy="26.5" r="3.5" fill="#58CC02"/>
  <circle cx="31" cy="48.5" r="3.5" fill="#1CB0F6"/>
  <circle cx="31" cy="70.5" r="3.5" fill="#FFC800"/>
  <rect x="42" y="24.5" width="24" height="4" rx="2" fill="#94A3B8"/>
  <rect x="42" y="46.5" width="24" height="4" rx="2" fill="#94A3B8"/>
  <rect x="42" y="68.5" width="24" height="4" rx="2" fill="#94A3B8"/>""",
    ),
    "headphones-desk": (
        "Headphones",
        "#F3E8FF",
        """<path d="M24 52V46a24 24 0 0 1 48 0v6" stroke="#334155" stroke-width="7" stroke-linecap="round"/>
  <rect x="18" y="46" width="14" height="24" rx="7" fill="#CE82FF"/>
  <rect x="64" y="46" width="14" height="24" rx="7" fill="#CE82FF"/>
  <path d="M70 68c0 6-6 9-16 9" stroke="#334155" stroke-width="3.5" stroke-linecap="round"/>
  <circle cx="52" cy="77" r="4" fill="#1CB0F6"/>""",
    ),
    "megaphone": (
        "Megaphone",
        "#FFF3D6",
        """<path d="M22 40h14l26-14v38L36 50H22a5 5 0 0 1-5-5v0a5 5 0 0 1 5-5Z" fill="#FF9600"/>
  <rect x="28" y="50" width="9" height="18" rx="4" fill="#E07B00"/>
  <path d="M68 38l8-4M70 46h8M68 54l8 4" stroke="#1CB0F6" stroke-width="4" stroke-linecap="round"/>""",
    ),
    "building": (
        "Building",
        "#DDF4FF",
        """<rect x="26" y="16" width="44" height="62" rx="5" fill="#1CB0F6"/>
  <rect x="34" y="25" width="9" height="8" rx="2" fill="#DDF4FF"/>
  <rect x="53" y="25" width="9" height="8" rx="2" fill="#DDF4FF"/>
  <rect x="34" y="39" width="9" height="8" rx="2" fill="#DDF4FF"/>
  <rect x="53" y="39" width="9" height="8" rx="2" fill="#DDF4FF"/>
  <rect x="34" y="53" width="9" height="8" rx="2" fill="#DDF4FF"/>
  <rect x="53" y="53" width="9" height="8" rx="2" fill="#DDF4FF"/>
  <rect x="42" y="65" width="12" height="13" rx="2" fill="#FFFFFF"/>""",
    ),
    "safety-helmet": (
        "Safety Helmet",
        "#FFF3D6",
        """<path d="M20 56a28 28 0 0 1 56 0v4H20v-4Z" fill="#FFC800"/>
  <rect x="42" y="24" width="12" height="32" rx="4" fill="#E5A800"/>
  <rect x="14" y="58" width="68" height="9" rx="4.5" fill="#E07B00"/>
  <circle cx="48" cy="40" r="3" fill="#FFFFFF" opacity="0.7"/>""",
    ),
}


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    for name, (title, bg, body) in ILLUSTRATIONS.items():
        path = OUT_DIR / f"{name}.svg"
        path.write_text(wrap_svg(title, bg, body), encoding="utf-8")
    print(f"Generated {len(ILLUSTRATIONS)} business SVG illustrations in {OUT_DIR}")


if __name__ == "__main__":
    main()
