import { useId } from "react";
import type { PlaceholderId } from "@/lib/placeholders";

interface PlaceholderIllustrationProps {
  id: PlaceholderId;
  className?: string;
  compact?: boolean;
}

function IllustrationArtwork({
  id,
  compact,
}: {
  id: PlaceholderId;
  compact: boolean;
}) {
  switch (id) {
    case "web-app":
      return (
        <g>
          {/* Browser window frame */}
          <rect
            x="88"
            y="48"
            width="464"
            height="304"
            rx="14"
            fill="#FAFAF9"
            stroke="#D6D3D1"
            strokeWidth="2"
          />
          {/* Top chrome bar */}
          <path
            d="M88 62C88 54.268 94.268 48 102 48H538C545.732 48 552 54.268 552 62V82H88V62Z"
            fill="#F5F5F4"
          />
          <line
            x1="88"
            y1="82"
            x2="552"
            y2="82"
            stroke="#E7E5E4"
            strokeWidth="2"
          />
          <circle cx="112" cy="65" r="4" fill="#A8A29E" />
          <circle cx="126" cy="65" r="4" fill="#D6D3D1" />
          <circle cx="140" cy="65" r="4" fill="#D6D3D1" />
          <rect
            x="210"
            y="58"
            width="220"
            height="14"
            rx="7"
            fill="#FFFFFF"
            stroke="#E7E5E4"
            strokeWidth="1.5"
          />

          {/* Navbar inside page */}
          <rect x="116" y="102" width="44" height="10" rx="5" fill="#111110" />
          <rect x="412" y="104" width="32" height="6" rx="3" fill="#D6D3D1" />
          <rect x="454" y="104" width="32" height="6" rx="3" fill="#D6D3D1" />
          <rect x="496" y="100" width="28" height="14" rx="7" fill="#111110" />

          {/* Hero split */}
          <rect x="116" y="138" width="164" height="14" rx="4" fill="#111110" />
          <rect x="116" y="160" width="128" height="14" rx="4" fill="#292524" />
          <rect x="116" y="186" width="186" height="8" rx="4" fill="#A8A29E" />
          <rect x="116" y="200" width="152" height="8" rx="4" fill="#D6D3D1" />
          <rect x="116" y="222" width="76" height="22" rx="11" fill="#111110" />
          <rect
            x="200"
            y="222"
            width="64"
            height="22"
            rx="11"
            fill="#FFFFFF"
            stroke="#D6D3D1"
            strokeWidth="1.5"
          />

          {/* Hero preview box */}
          <rect
            x="332"
            y="134"
            width="192"
            height="112"
            rx="10"
            fill="#FFFFFF"
            stroke="#D6D3D1"
            strokeWidth="1.5"
          />
          <path
            d="M352 222L392 184L426 212L464 170L504 222H352Z"
            fill="#E7E5E4"
          />
          <circle cx="376" cy="162" r="10" fill="#111110" />

          {/* Three-column feature cards */}
          <rect
            x="116"
            y="268"
            width="126"
            height="62"
            rx="8"
            fill="#FFFFFF"
            stroke="#E7E5E4"
            strokeWidth="1.5"
          />
          <rect x="130" y="282" width="24" height="8" rx="4" fill="#111110" />
          <rect x="130" y="298" width="90" height="6" rx="3" fill="#D6D3D1" />
          <rect x="130" y="310" width="70" height="6" rx="3" fill="#E7E5E4" />

          <rect
            x="257"
            y="268"
            width="126"
            height="62"
            rx="8"
            fill="#FFFFFF"
            stroke="#E7E5E4"
            strokeWidth="1.5"
          />
          <rect x="271" y="282" width="24" height="8" rx="4" fill="#78716C" />
          <rect x="271" y="298" width="90" height="6" rx="3" fill="#D6D3D1" />
          <rect x="271" y="310" width="70" height="6" rx="3" fill="#E7E5E4" />

          <rect
            x="398"
            y="268"
            width="126"
            height="62"
            rx="8"
            fill="#FFFFFF"
            stroke="#E7E5E4"
            strokeWidth="1.5"
          />
          <rect x="412" y="282" width="24" height="8" rx="4" fill="#78716C" />
          <rect x="412" y="298" width="90" height="6" rx="3" fill="#D6D3D1" />
          <rect x="412" y="310" width="70" height="6" rx="3" fill="#E7E5E4" />
        </g>
      );

    case "ui-ux":
      return (
        <g>
          {/* Artboard canvas */}
          <rect
            x="92"
            y="50"
            width="456"
            height="300"
            rx="14"
            fill="#FAFAF9"
            stroke="#D6D3D1"
            strokeWidth="2"
          />
          {/* Guide hairlines */}
          {!compact && (
            <g stroke="#E7E5E4" strokeWidth="1" strokeDasharray="4 4">
              <line x1="316" y1="50" x2="316" y2="350" />
              <line x1="92" y1="196" x2="548" y2="196" />
            </g>
          )}

          {/* Typography specimen card */}
          <rect
            x="118"
            y="76"
            width="178"
            height="102"
            rx="10"
            fill="#FFFFFF"
            stroke="#D6D3D1"
            strokeWidth="1.5"
          />
          <text
            x="138"
            y="134"
            fill="#111110"
            fontSize="44"
            fontWeight="700"
            fontFamily="sans-serif"
          >
            Aa
          </text>
          <rect x="210" y="98" width="64" height="8" rx="4" fill="#111110" />
          <rect x="210" y="114" width="52" height="6" rx="3" fill="#A8A29E" />
          <rect x="210" y="128" width="40" height="6" rx="3" fill="#D6D3D1" />
          <rect x="138" y="152" width="136" height="6" rx="3" fill="#E7E5E4" />

          {/* Button & control tokens */}
          <rect
            x="336"
            y="76"
            width="186"
            height="102"
            rx="10"
            fill="#FFFFFF"
            stroke="#D6D3D1"
            strokeWidth="1.5"
          />
          <rect x="356" y="96" width="76" height="26" rx="13" fill="#111110" />
          <rect x="372" y="106" width="44" height="6" rx="3" fill="#FAFAF9" />
          <rect
            x="442"
            y="96"
            width="60"
            height="26"
            rx="13"
            fill="#FAFAF9"
            stroke="#111110"
            strokeWidth="1.5"
          />
          {/* Toggle switch & slider */}
          <rect x="356" y="138" width="42" height="22" rx="11" fill="#111110" />
          <circle cx="387" cy="149" r="7" fill="#FAFAF9" />
          <rect x="412" y="146" width="90" height="6" rx="3" fill="#E7E5E4" />
          <rect x="412" y="146" width="54" height="6" rx="3" fill="#78716C" />
          <circle cx="466" cy="149" r="6" fill="#111110" />

          {/* Color swatch tokens */}
          <rect
            x="118"
            y="214"
            width="234"
            height="110"
            rx="10"
            fill="#FFFFFF"
            stroke="#D6D3D1"
            strokeWidth="1.5"
          />
          <rect x="136" y="232" width="38" height="54" rx="6" fill="#111110" />
          <rect x="182" y="232" width="38" height="54" rx="6" fill="#57534E" />
          <rect x="228" y="232" width="38" height="54" rx="6" fill="#A8A29E" />
          <rect x="274" y="232" width="38" height="54" rx="6" fill="#E7E5E4" />
          <rect x="136" y="298" width="176" height="8" rx="4" fill="#E7E5E4" />

          {/* Spacing / grid ruler card */}
          <rect
            x="372"
            y="214"
            width="150"
            height="110"
            rx="10"
            fill="#FFFFFF"
            stroke="#D6D3D1"
            strokeWidth="1.5"
          />
          <rect
            x="394"
            y="236"
            width="106"
            height="66"
            rx="6"
            fill="#F5F5F4"
            stroke="#A8A29E"
            strokeWidth="1.5"
            strokeDasharray="4 3"
          />
          <rect x="414" y="252" width="66" height="34" rx="4" fill="#111110" />
        </g>
      );

    case "cms-dashboard":
      return (
        <g>
          {/* App shell */}
          <rect
            x="84"
            y="48"
            width="472"
            height="304"
            rx="14"
            fill="#FAFAF9"
            stroke="#D6D3D1"
            strokeWidth="2"
          />
          {/* Sidebar */}
          <path
            d="M84 62C84 54.268 90.268 48 98 48H186V352H98C90.268 352 84 345.732 84 338V62Z"
            fill="#F5F5F4"
          />
          <line
            x1="186"
            y1="48"
            x2="186"
            y2="352"
            stroke="#E7E5E4"
            strokeWidth="2"
          />
          <rect x="104" y="70" width="22" height="22" rx="6" fill="#111110" />
          <rect x="134" y="77" width="34" height="8" rx="4" fill="#111110" />

          {/* Sidebar nav items */}
          <rect x="104" y="114" width="64" height="22" rx="6" fill="#111110" />
          <rect x="104" y="148" width="54" height="8" rx="4" fill="#A8A29E" />
          <rect x="104" y="170" width="60" height="8" rx="4" fill="#D6D3D1" />
          <rect x="104" y="192" width="48" height="8" rx="4" fill="#D6D3D1" />
          <rect x="104" y="214" width="58" height="8" rx="4" fill="#D6D3D1" />

          {/* Top search / action bar */}
          <rect
            x="208"
            y="68"
            width="196"
            height="24"
            rx="8"
            fill="#FFFFFF"
            stroke="#E7E5E4"
            strokeWidth="1.5"
          />
          <circle cx="222" cy="80" r="4" fill="#A8A29E" />
          <rect x="466" y="68" width="68" height="24" rx="8" fill="#111110" />

          {/* 3 KPI metric cards */}
          <rect
            x="208"
            y="108"
            width="102"
            height="62"
            rx="8"
            fill="#FFFFFF"
            stroke="#E7E5E4"
            strokeWidth="1.5"
          />
          <rect x="222" y="122" width="42" height="6" rx="3" fill="#A8A29E" />
          <rect x="222" y="138" width="56" height="14" rx="4" fill="#111110" />

          <rect
            x="320"
            y="108"
            width="102"
            height="62"
            rx="8"
            fill="#FFFFFF"
            stroke="#E7E5E4"
            strokeWidth="1.5"
          />
          <rect x="334" y="122" width="48" height="6" rx="3" fill="#A8A29E" />
          <rect x="334" y="138" width="48" height="14" rx="4" fill="#111110" />

          <rect
            x="432"
            y="108"
            width="102"
            height="62"
            rx="8"
            fill="#FFFFFF"
            stroke="#E7E5E4"
            strokeWidth="1.5"
          />
          <rect x="446" y="122" width="38" height="6" rx="3" fill="#A8A29E" />
          <rect x="446" y="138" width="52" height="14" rx="4" fill="#57534E" />

          {/* Data table */}
          <rect
            x="208"
            y="186"
            width="326"
            height="144"
            rx="10"
            fill="#FFFFFF"
            stroke="#D6D3D1"
            strokeWidth="1.5"
          />
          <line
            x1="208"
            y1="216"
            x2="534"
            y2="216"
            stroke="#E7E5E4"
            strokeWidth="1.5"
          />
          <line
            x1="208"
            y1="254"
            x2="534"
            y2="254"
            stroke="#F5F5F4"
            strokeWidth="1.5"
          />
          <line
            x1="208"
            y1="292"
            x2="534"
            y2="292"
            stroke="#F5F5F4"
            strokeWidth="1.5"
          />

          {/* Table rows */}
          <circle cx="228" cy="235" r="5" fill="#111110" />
          <rect x="244" y="231" width="110" height="8" rx="4" fill="#111110" />
          <rect x="384" y="231" width="60" height="8" rx="4" fill="#D6D3D1" />
          <rect x="470" y="227" width="46" height="16" rx="8" fill="#E7E5E4" />

          <circle cx="228" cy="273" r="5" fill="#78716C" />
          <rect x="244" y="269" width="92" height="8" rx="4" fill="#57534E" />
          <rect x="384" y="269" width="68" height="8" rx="4" fill="#D6D3D1" />
          <rect x="470" y="265" width="46" height="16" rx="8" fill="#111110" />

          <circle cx="228" cy="311" r="5" fill="#A8A29E" />
          <rect x="244" y="307" width="124" height="8" rx="4" fill="#57534E" />
          <rect x="384" y="307" width="52" height="8" rx="4" fill="#D6D3D1" />
          <rect x="470" y="303" width="46" height="16" rx="8" fill="#E7E5E4" />
        </g>
      );

    case "mobile-app":
      return (
        <g>
          {/* Flanking ghost screens for editorial balance */}
          <rect
            x="114"
            y="84"
            width="124"
            height="232"
            rx="20"
            fill="#FAFAF9"
            stroke="#E7E5E4"
            strokeWidth="1.5"
          />
          <rect x="132" y="114" width="88" height="52" rx="8" fill="#F5F5F4" />
          <rect x="132" y="180" width="70" height="8" rx="4" fill="#E7E5E4" />
          <rect x="132" y="196" width="88" height="8" rx="4" fill="#E7E5E4" />

          <rect
            x="402"
            y="84"
            width="124"
            height="232"
            rx="20"
            fill="#FAFAF9"
            stroke="#E7E5E4"
            strokeWidth="1.5"
          />
          <rect x="420" y="114" width="88" height="34" rx="8" fill="#F5F5F4" />
          <rect x="420" y="160" width="88" height="34" rx="8" fill="#F5F5F4" />
          <rect x="420" y="206" width="88" height="34" rx="8" fill="#F5F5F4" />

          {/* Primary centered phone */}
          <rect
            x="230"
            y="38"
            width="180"
            height="324"
            rx="28"
            fill="#FFFFFF"
            stroke="#111110"
            strokeWidth="2.5"
          />
          {/* Dynamic island / speaker */}
          <rect x="292" y="54" width="56" height="10" rx="5" fill="#111110" />

          {/* App header */}
          <rect x="252" y="82" width="76" height="10" rx="5" fill="#111110" />
          <circle cx="378" cy="87" r="10" fill="#E7E5E4" />

          {/* Featured card */}
          <rect x="252" y="110" width="136" height="84" rx="12" fill="#111110" />
          <rect x="268" y="128" width="60" height="8" rx="4" fill="#FAFAF9" />
          <rect x="268" y="144" width="96" height="6" rx="3" fill="#A8A29E" />
          <rect x="268" y="166" width="46" height="14" rx="7" fill="#FAFAF9" />

          {/* List items */}
          <rect
            x="252"
            y="208"
            width="136"
            height="42"
            rx="10"
            fill="#FAFAF9"
            stroke="#E7E5E4"
            strokeWidth="1.5"
          />
          <rect x="264" y="220" width="18" height="18" rx="5" fill="#D6D3D1" />
          <rect x="292" y="222" width="68" height="6" rx="3" fill="#111110" />
          <rect x="292" y="233" width="48" height="5" rx="2.5" fill="#A8A29E" />

          <rect
            x="252"
            y="260"
            width="136"
            height="42"
            rx="10"
            fill="#FAFAF9"
            stroke="#E7E5E4"
            strokeWidth="1.5"
          />
          <rect x="264" y="272" width="18" height="18" rx="5" fill="#D6D3D1" />
          <rect x="292" y="274" width="74" height="6" rx="3" fill="#111110" />
          <rect x="292" y="285" width="40" height="5" rx="2.5" fill="#A8A29E" />

          {/* Bottom tab bar */}
          <line
            x1="230"
            y1="318"
            x2="410"
            y2="318"
            stroke="#E7E5E4"
            strokeWidth="1.5"
          />
          <circle cx="272" cy="338" r="5" fill="#111110" />
          <circle cx="320" cy="338" r="5" fill="#D6D3D1" />
          <circle cx="368" cy="338" r="5" fill="#D6D3D1" />
        </g>
      );

    case "backend-api":
      return (
        <g>
          {/* Connection orthogonal paths */}
          <path
            d="M174 200H234M374 172H414V116H442M374 200H442M374 228H414V286H442"
            fill="none"
            stroke="#A8A29E"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="234" cy="200" r="4" fill="#111110" />
          <circle cx="442" cy="116" r="4" fill="#111110" />
          <circle cx="442" cy="200" r="4" fill="#111110" />
          <circle cx="442" cy="286" r="4" fill="#111110" />

          {/* Client node */}
          <rect
            x="78"
            y="162"
            width="96"
            height="76"
            rx="12"
            fill="#FFFFFF"
            stroke="#D6D3D1"
            strokeWidth="2"
          />
          <rect x="96" y="182" width="44" height="8" rx="4" fill="#111110" />
          <rect x="96" y="198" width="60" height="6" rx="3" fill="#A8A29E" />
          <rect x="96" y="212" width="40" height="6" rx="3" fill="#D6D3D1" />

          {/* API Gateway box */}
          <rect
            x="234"
            y="120"
            width="140"
            height="160"
            rx="14"
            fill="#FAFAF9"
            stroke="#111110"
            strokeWidth="2"
          />
          <rect x="252" y="140" width="76" height="8" rx="4" fill="#111110" />

          {/* Endpoint method pills */}
          <rect
            x="252"
            y="166"
            width="104"
            height="24"
            rx="6"
            fill="#FFFFFF"
            stroke="#E7E5E4"
            strokeWidth="1.5"
          />
          <rect x="260" y="172" width="28" height="12" rx="4" fill="#111110" />
          <rect x="296" y="175" width="48" height="6" rx="3" fill="#A8A29E" />

          <rect
            x="252"
            y="198"
            width="104"
            height="24"
            rx="6"
            fill="#FFFFFF"
            stroke="#E7E5E4"
            strokeWidth="1.5"
          />
          <rect x="260" y="204" width="32" height="12" rx="4" fill="#78716C" />
          <rect x="300" y="207" width="44" height="6" rx="3" fill="#A8A29E" />

          <rect
            x="252"
            y="230"
            width="104"
            height="24"
            rx="6"
            fill="#FFFFFF"
            stroke="#E7E5E4"
            strokeWidth="1.5"
          />
          <rect x="260" y="236" width="24" height="12" rx="4" fill="#D6D3D1" />
          <rect x="292" y="239" width="52" height="6" rx="3" fill="#A8A29E" />

          {/* Service 1 */}
          <rect
            x="442"
            y="84"
            width="116"
            height="64"
            rx="12"
            fill="#FFFFFF"
            stroke="#D6D3D1"
            strokeWidth="1.5"
          />
          <rect x="460" y="104" width="54" height="8" rx="4" fill="#111110" />
          <rect x="460" y="120" width="76" height="6" rx="3" fill="#D6D3D1" />

          {/* Service 2 (Cache / Queue) */}
          <rect
            x="442"
            y="168"
            width="116"
            height="64"
            rx="12"
            fill="#FFFFFF"
            stroke="#D6D3D1"
            strokeWidth="1.5"
          />
          <rect x="460" y="188" width="64" height="8" rx="4" fill="#57534E" />
          <rect x="460" y="204" width="70" height="6" rx="3" fill="#D6D3D1" />

          {/* Database cylinder */}
          <path
            d="M446 266C446 257.163 469.729 250 499 250C528.271 250 552 257.163 552 266V312C552 320.837 528.271 328 499 328C469.729 328 446 320.837 446 312V266Z"
            fill="#FFFFFF"
            stroke="#111110"
            strokeWidth="2"
          />
          <ellipse
            cx="499"
            cy="266"
            rx="53"
            ry="16"
            fill="#F5F5F4"
            stroke="#111110"
            strokeWidth="2"
          />
          <path
            d="M446 289C446 297.837 469.729 305 499 305C528.271 305 552 297.837 552 289"
            fill="none"
            stroke="#D6D3D1"
            strokeWidth="1.5"
          />
        </g>
      );

    case "ecommerce":
      return (
        <g>
          {/* Storefront container */}
          <rect
            x="84"
            y="50"
            width="472"
            height="300"
            rx="14"
            fill="#FAFAF9"
            stroke="#D6D3D1"
            strokeWidth="2"
          />
          {/* Store header */}
          <rect x="110" y="74" width="64" height="10" rx="5" fill="#111110" />
          <rect x="274" y="76" width="38" height="6" rx="3" fill="#A8A29E" />
          <rect x="322" y="76" width="38" height="6" rx="3" fill="#A8A29E" />
          <line
            x1="84"
            y1="102"
            x2="556"
            y2="102"
            stroke="#E7E5E4"
            strokeWidth="1.5"
          />

          {/* Product cards */}
          <rect
            x="110"
            y="122"
            width="126"
            height="100"
            rx="10"
            fill="#FFFFFF"
            stroke="#E7E5E4"
            strokeWidth="1.5"
          />
          <rect x="122" y="134" width="102" height="48" rx="6" fill="#F5F5F4" />
          <rect x="122" y="192" width="60" height="7" rx="3.5" fill="#111110" />
          <rect x="192" y="190" width="32" height="12" rx="6" fill="#111110" />
          <rect x="122" y="206" width="44" height="5" rx="2.5" fill="#D6D3D1" />

          <rect
            x="248"
            y="122"
            width="126"
            height="100"
            rx="10"
            fill="#FFFFFF"
            stroke="#E7E5E4"
            strokeWidth="1.5"
          />
          <rect x="260" y="134" width="102" height="48" rx="6" fill="#F5F5F4" />
          <rect x="260" y="192" width="54" height="7" rx="3.5" fill="#111110" />
          <rect x="330" y="190" width="32" height="12" rx="6" fill="#78716C" />
          <rect x="260" y="206" width="48" height="5" rx="2.5" fill="#D6D3D1" />

          {/* Second row preview cards */}
          <rect
            x="110"
            y="234"
            width="126"
            height="92"
            rx="10"
            fill="#FFFFFF"
            stroke="#E7E5E4"
            strokeWidth="1.5"
          />
          <rect x="122" y="246" width="102" height="44" rx="6" fill="#F5F5F4" />
          <rect x="122" y="300" width="66" height="7" rx="3.5" fill="#57534E" />

          <rect
            x="248"
            y="234"
            width="126"
            height="92"
            rx="10"
            fill="#FFFFFF"
            stroke="#E7E5E4"
            strokeWidth="1.5"
          />
          <rect x="260" y="246" width="102" height="44" rx="6" fill="#F5F5F4" />
          <rect x="260" y="300" width="58" height="7" rx="3.5" fill="#57534E" />

          {/* Cart / Checkout summary panel */}
          <rect
            x="392"
            y="122"
            width="140"
            height="204"
            rx="12"
            fill="#FFFFFF"
            stroke="#111110"
            strokeWidth="1.75"
          />
          <rect x="410" y="142" width="64" height="8" rx="4" fill="#111110" />
          <rect x="410" y="166" width="104" height="28" rx="6" fill="#F5F5F4" />
          <rect x="410" y="202" width="104" height="28" rx="6" fill="#F5F5F4" />
          <line
            x1="410"
            y1="248"
            x2="514"
            y2="248"
            stroke="#E7E5E4"
            strokeWidth="1.5"
          />
          <rect x="410" y="262" width="44" height="7" rx="3.5" fill="#A8A29E" />
          <rect x="478" y="262" width="36" height="7" rx="3.5" fill="#111110" />
          <rect x="410" y="286" width="104" height="24" rx="12" fill="#111110" />
        </g>
      );

    case "data-ai":
      return (
        <g>
          {/* Main analytics / AI pipeline card */}
          <rect
            x="84"
            y="50"
            width="472"
            height="300"
            rx="14"
            fill="#FAFAF9"
            stroke="#D6D3D1"
            strokeWidth="2"
          />

          {/* Trend chart panel */}
          <rect
            x="110"
            y="76"
            width="268"
            height="172"
            rx="10"
            fill="#FFFFFF"
            stroke="#E7E5E4"
            strokeWidth="1.5"
          />
          <rect x="130" y="96" width="76" height="8" rx="4" fill="#111110" />
          <rect x="130" y="110" width="44" height="6" rx="3" fill="#A8A29E" />
          {/* Chart gridlines */}
          <line
            x1="130"
            y1="146"
            x2="358"
            y2="146"
            stroke="#F5F5F4"
            strokeWidth="1.5"
          />
          <line
            x1="130"
            y1="180"
            x2="358"
            y2="180"
            stroke="#F5F5F4"
            strokeWidth="1.5"
          />
          <line
            x1="130"
            y1="214"
            x2="358"
            y2="214"
            stroke="#E7E5E4"
            strokeWidth="1.5"
          />
          {/* Area under curve */}
          <path
            d="M132 208L184 184L232 194L286 144L352 126V214H132V208Z"
            fill="#F5F5F4"
          />
          {/* Trend line */}
          <path
            d="M132 208L184 184L232 194L286 144L352 126"
            fill="none"
            stroke="#111110"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="184" cy="184" r="4.5" fill="#FFFFFF" stroke="#111110" strokeWidth="2" />
          <circle cx="232" cy="194" r="4.5" fill="#FFFFFF" stroke="#111110" strokeWidth="2" />
          <circle cx="286" cy="144" r="4.5" fill="#FFFFFF" stroke="#111110" strokeWidth="2" />
          <circle cx="352" cy="126" r="5" fill="#111110" />

          {/* Neural / pipeline node graph */}
          <rect
            x="394"
            y="76"
            width="136"
            height="172"
            rx="10"
            fill="#FFFFFF"
            stroke="#E7E5E4"
            strokeWidth="1.5"
          />
          {/* Edges */}
          <g stroke="#D6D3D1" strokeWidth="1.5">
            <line x1="424" y1="120" x2="462" y2="140" />
            <line x1="424" y1="120" x2="462" y2="182" />
            <line x1="424" y1="162" x2="462" y2="140" />
            <line x1="424" y1="162" x2="462" y2="182" />
            <line x1="424" y1="204" x2="462" y2="182" />
            <line x1="462" y1="140" x2="500" y2="162" />
            <line x1="462" y1="182" x2="500" y2="162" />
          </g>
          {/* Input nodes */}
          <circle cx="424" cy="120" r="7" fill="#FAFAF9" stroke="#78716C" strokeWidth="2" />
          <circle cx="424" cy="162" r="7" fill="#FAFAF9" stroke="#78716C" strokeWidth="2" />
          <circle cx="424" cy="204" r="7" fill="#FAFAF9" stroke="#78716C" strokeWidth="2" />
          {/* Hidden nodes */}
          <circle cx="462" cy="140" r="8" fill="#E7E5E4" stroke="#111110" strokeWidth="2" />
          <circle cx="462" cy="182" r="8" fill="#E7E5E4" stroke="#111110" strokeWidth="2" />
          {/* Output node */}
          <circle cx="500" cy="162" r="9" fill="#111110" />

          {/* Bottom data matrix / token strip */}
          <rect
            x="110"
            y="264"
            width="420"
            height="62"
            rx="10"
            fill="#FFFFFF"
            stroke="#E7E5E4"
            strokeWidth="1.5"
          />
          <rect x="130" y="282" width="52" height="10" rx="5" fill="#111110" />
          <rect x="130" y="300" width="84" height="6" rx="3" fill="#D6D3D1" />

          <rect x="250" y="282" width="64" height="10" rx="5" fill="#57534E" />
          <rect x="250" y="300" width="96" height="6" rx="3" fill="#D6D3D1" />

          <rect x="382" y="282" width="48" height="10" rx="5" fill="#A8A29E" />
          <rect x="382" y="300" width="124" height="6" rx="3" fill="#E7E5E4" />
        </g>
      );
  }
}

export function PlaceholderIllustration({
  id,
  className = "",
  compact = false,
}: PlaceholderIllustrationProps) {
  const patternId = useId();

  return (
    <div
      className={`relative flex h-full w-full items-center justify-center overflow-hidden bg-[#F5F5F4] ${className}`}
    >
      <svg
        viewBox="0 0 640 400"
        className="h-full w-full"
        aria-hidden="true"
        role="presentation"
        preserveAspectRatio="xMidYMid meet"
      >
        {!compact && (
          <>
            <defs>
              <pattern
                id={patternId}
                width="24"
                height="24"
                patternUnits="userSpaceOnUse"
              >
                <circle cx="2" cy="2" r="1" fill="#E7E5E4" />
              </pattern>
            </defs>
            <rect width="640" height="400" fill={`url(#${patternId})`} />
          </>
        )}
        <IllustrationArtwork id={id} compact={compact} />
      </svg>
    </div>
  );
}
