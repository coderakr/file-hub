export function FolderArt({ color = "green" }: { color?: string }) {
  return (
    <svg
      className={`folder-art ${color}`}
      viewBox="0 0 55 45"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M3 10a5 5 0 0 1 5-5h13l5 6h21a5 5 0 0 1 5 5v22a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V10Z"
        fill="currentColor"
        opacity=".65"
      />
      <path
        d="M3 19a5 5 0 0 1 5-5h39a5 5 0 0 1 5 5v19a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V19Z"
        fill="currentColor"
      />
      <path
        d="M8 18h39"
        stroke="white"
        strokeOpacity=".3"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}
