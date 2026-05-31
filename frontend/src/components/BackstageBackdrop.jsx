import React, { useRef, useEffect, useState } from "react";

/**
 * <BackstageBackdrop /> — Auto-rotating muted Backstage video bed
 * behind the hero. Cycles through every Backstage master so the
 * homepage never repeats the same loop.
 */
const REEL = [
  "https://customer-assets.emergentagent.com/job_flixx-engine/artifacts/gxsnag4w_CAM%204%20SHUG%20AND%20JAMES%20BACKSTAGE.MOV",
  "https://customer-assets.emergentagent.com/job_flixx-engine/artifacts/qvisk47e_The%20binge%20tv%20awards%20OPENING%20VIDEO.mp4",
  "https://customer-assets.emergentagent.com/job_flixx-engine/artifacts/9rhtpyk5_CAM%204%20exit%20from%20sprinter.MOV",
  "https://customer-assets.emergentagent.com/job_flixx-engine/artifacts/kgybdv6t_C0013.MOV",
  "https://customer-assets.emergentagent.com/job_flixx-engine/artifacts/q1d613ya_CHAINFLOWER%20PERFORMANCE%20LIVE%20.MP4",
  "https://customer-assets.emergentagent.com/job_flixx-engine/artifacts/yerubtkv_20210730_145307.mov",
  "https://customer-assets.emergentagent.com/job_flixx-engine/artifacts/uipe7558_70s-seventies.mp4",
];

export default function BackstageBackdrop({ fallback }) {
  const ref = useRef(null);
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    v.muted = true;
    v.playsInline = true;
    const tryPlay = () => v.play().catch(() => {});
    const onEnd = () => setIdx((i) => (i + 1) % REEL.length);
    tryPlay();
    v.addEventListener("canplay", tryPlay);
    v.addEventListener("ended", onEnd);
    return () => {
      v.removeEventListener("canplay", tryPlay);
      v.removeEventListener("ended", onEnd);
    };
  }, [idx]);

  return (
    <div className="absolute inset-0 overflow-hidden" data-testid="backstage-backdrop">
      <video
        ref={ref}
        key={REEL[idx]}
        src={REEL[idx]}
        poster={fallback}
        autoPlay
        muted
        playsInline
        preload="auto"
        className="absolute inset-0 w-full h-full object-cover"
        data-testid="backstage-backdrop-video"
      />
      <div className="absolute inset-0 bg-gradient-to-r from-black/85 via-black/55 to-black/20" />
      <div className="absolute inset-0 bg-gradient-to-t from-[#0A0A0A] via-transparent to-transparent" />
    </div>
  );
}
