interface BrandMarkProps {
  onClick?: () => void;
  light?: boolean;
}

export function BrandMark({ onClick, light = false }: BrandMarkProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex items-center gap-2.5 whitespace-nowrap shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#124d8c] rounded-lg"
      aria-label="MediNova Home"
    >
      <svg
        width="34"
        height="34"
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0"
      >
        <defs>
          <linearGradient id="medinova-grad-v2" x1="0" y1="0" x2="36" y2="36" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#0d9488" />
            <stop offset="100%" stopColor="#124d8c" />
          </linearGradient>
        </defs>
        <path
          d="M14 5C14 3.89543 14.8954 3 16 3H20C21.1046 3 22 3.89543 22 5V14H31C32.1046 14 33 14.8954 33 16V20C33 21.1046 32.1046 22 31 22H22V31C22 32.1046 21.1046 33 20 33H16C14.8954 33 14 32.1046 14 31V22H5C3.89543 22 3 21.1046 3 20V16C3 14.8954 3.89543 14 5 14H14V5Z"
          fill="url(#medinova-grad-v2)"
        />
        <path
          d="M8 18H13.5L15.8 13.5L19 22.5L21.5 18H28"
          stroke="white"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span
        className={`font-display text-[20px] font-extrabold tracking-[-0.03em] ${
          light ? 'text-white' : 'text-[#0b1f3a] dark:text-white'
        }`}
      >
        Medi<span className={light ? 'text-[#2dd4bf]' : 'text-[#124d8c] dark:text-[#60a5fa]'}>Nova</span>
      </span>
    </button>
  );
}
