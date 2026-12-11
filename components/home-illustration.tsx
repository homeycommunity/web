import { Lightbulb, Sun, Thermometer, Wifi, Zap } from "lucide-react"

export function HomeIllustration() {
  return (
    <svg
      aria-hidden
      viewBox="0 0 480 380"
      className="mx-auto w-full max-w-[500px]"
    >
      <defs>
        <linearGradient id="glass" x2="0.85" y2="1">
          <stop stopColor="#f4fffc" />
          <stop offset="1" stopColor="#a0decf" />
        </linearGradient>
        <linearGradient id="roof" x2="0.8" y2="1">
          <stop stopColor="#43e7bb" />
          <stop offset="1" stopColor="#159690" />
        </linearGradient>
        <pattern id="grid" width="22" height="22" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="1.1" fill="#87e5db" opacity=".24" />
        </pattern>
      </defs>
      <rect width="480" height="380" fill="url(#grid)" />
      <g fill="none" stroke="#68dbc7">
        <circle cx="240" cy="190" r="169" opacity=".2" />
        <circle cx="240" cy="190" r="139" opacity=".3" strokeDasharray="4 7" />
        <path
          d="M66 110h66l55 58m162 55h66v63M357 76h-32l-36 58M95 297h50l54-60"
          strokeWidth="2"
          strokeDasharray="5 6"
        />
      </g>
      <path d="m85 258 145-78 167 78-150 85Z" fill="#07202d" stroke="#3d817e" />
      <path d="m85 247 145-78 167 78-150 85Z" fill="#1d5257" stroke="#73dcc4" />
      <path d="M135 166v78l106 55V187l-53-81Z" fill="url(#glass)" />
      <path d="M241 187v112l103-59V133Z" fill="#58b9ab" />
      <path
        d="m112 175 74-93 111-45 74 105-126 62-59-91-58 71Z"
        fill="#096560"
      />
      <path d="m186 82 111-45 74 105-126 62Z" fill="url(#roof)" />
      <path
        d="m112 175 74-93 59 122"
        fill="none"
        stroke="#baffe7"
        strokeWidth="9"
        strokeLinejoin="round"
      />
      <path d="m169 262 36 18v-64l-36-17Z" fill="#13535b" />
      <circle cx="197" cy="248" r="2" fill="#e1fff2" />
      {[260, 301].map((left) => (
        <path
          key={left}
          transform={
            "translate(" + left + " " + (left === 260 ? 218 : 196) + ")"
          }
          d="M0 0 26-14v34L0 34Z"
          fill="#ffdb92"
          stroke="#196c69"
          strokeWidth="4"
        />
      ))}
      <Wifi x={169} y={147} width={37} height={37} color="#11645d" />
      {[
        { Icon: Lightbulb, left: 33, top: 77, color: "#ffda89" },
        { Icon: Thermometer, left: 353, top: 44, color: "#9dbdff" },
        { Icon: Zap, left: 382, top: 256, color: "#9ff4d9" },
        { Icon: Sun, left: 51, top: 263, color: "#ffb29c" },
      ].map(({ Icon, left, top, color }) => (
        <g key={left} transform={"translate(" + left + " " + top + ")"}>
          <rect
            width="62"
            height="62"
            rx="19"
            fill="#123d49"
            stroke="#4b807e"
          />
          <Icon
            x={16}
            y={16}
            width={30}
            height={30}
            color={color}
            strokeWidth={1.8}
          />
        </g>
      ))}
    </svg>
  )
}
