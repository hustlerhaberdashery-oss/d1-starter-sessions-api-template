import React, { useRef, useEffect } from "react";

/**
 * <BackstageBackdrop /> — Auto-playing muted Backstage video as a hero
 * background layer. First Sovereign Cinema master (Cam 4 Shug + James)
 * loops behind any hero content. Falls back to a still image if the
 * video can't load.
 */
const PRIMARY = "https://customer-assets.emergentagent.com/job_flixx-engine/artifacts/gxsnag4w_CAM%204%20SHUG%20AND%20JAMES%20BACKSTAGE.MOV";

export default function BackstageBackdrop({ fallback }) {
  const ref = useRef(null);

  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    v.muted = true;
    v.playsInline = true;
    const tryPlay = () => v.play().catch(() => {});
    tryPlay();
    v.addEventListener("canplay", tryPlay);
    return () => v.removeEventListener("canplay", tryPlay);
  }, []);

  return (
    <div className="absolute inset-0 overflow-hidden" data-testid="backstage-backdrop">
      <video
        ref={ref}
        src={PRIMARY}
        poster={fallback}
        autoPlay
        muted
        loop
        playsInline
        preload="auto"
        className="absolute inset-0 w-full h-full object-cover"
        data-testid="backstage-backdrop-video"
      />
      {/* Cinematic grading + bottom gradient so hero copy stays readable */}
      <div className="absolute inset-0 bg-gradient-to-r from-black/85 via-black/55 to-black/20" />
      <div className="absolute inset-0 bg-gradient-to-t from-[#0A0A0A] via-transparent to-transparent" />
    </div>
  );
}
