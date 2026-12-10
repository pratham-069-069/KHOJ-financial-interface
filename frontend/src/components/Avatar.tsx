import { useState } from "react";

/** Contact photo, or a coloured circle with the first letter if there is no photo. */
export function Avatar({ name, color, photo, size = "3.2rem" }: { name: string; color: string; photo?: string; size?: string }) {
  const [broken, setBroken] = useState(false);
  const style = { width: size, height: size };
  if (photo && !broken) {
    return <img src={photo} alt="" onError={() => setBroken(true)} style={style} className="shrink-0 rounded-full object-cover" />;
  }
  return (
    <span
      aria-hidden
      style={{ ...style, backgroundColor: color, fontSize: `calc(${size} * 0.45)` }}
      className="flex shrink-0 items-center justify-center rounded-full font-bold text-white"
    >
      {Array.from(name)[0]}
    </span>
  );
}
