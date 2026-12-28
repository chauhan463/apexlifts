import { useRef, useState, useEffect } from "react";
import { loadCardFonts } from "../utils/cardCanvas";
import styles from "./CardPreview.module.css";

const isMobile = typeof navigator !== "undefined" && /Mobi|Android/i.test(navigator.userAgent);

const download = (blob, name) => {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.download = name;
  link.href = url;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

// A share image with a post/story switch. `draw(canvas, format, data)` paints it.
export default function CardPreview({ label, draw, data, fileName, shareLabel, title, text }) {
  const canvasRef = useRef(null);
  const [format, setFormat] = useState("post"); // "post" | "story"
  const [failed, setFailed] = useState(false);
  const isStory = format === "story";
  const version = JSON.stringify(data); // redraw when the content changes, not on every render

  useEffect(() => {
    let cancelled = false;
    loadCardFonts().then(() => {
      if (!cancelled && canvasRef.current) draw(canvasRef.current, format, data);
    });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draw, format, version]);

  const handleShare = () => {
    setFailed(false);
    canvasRef.current.toBlob(async (blob) => {
      if (!blob) { setFailed(true); return; }
      const name = `${fileName}-${format}.png`;
      const files = [new File([blob], name, { type: "image/png" })];
      if (!isMobile || !navigator.canShare?.({ files })) { download(blob, name); return; }
      try {
        await navigator.share({ files, title, text });
      } catch (e) {
        if (e.name !== "AbortError") download(blob, name); // AbortError: they closed the share sheet
      }
    });
  };

  return (
    <div className={styles.wrap}>
      <div className={styles.topBar}>
        <div className="section-label" style={{ marginBottom: 0, flex: 1 }}>{label}</div>
        <div className={styles.formatToggle} role="group" aria-label="Card format">
          {[["post", "Post 1:1"], ["story", "Story 9:16"]].map(([id, name]) => (
            <button
              key={id}
              type="button"
              aria-pressed={format === id}
              className={`${styles.fmtBtn} ${format === id ? styles.fmtActive : ""}`}
              onClick={() => setFormat(id)}
            >
              {name}
            </button>
          ))}
        </div>
      </div>

      <div className={`${styles.previewFrame} ${isStory ? styles.storyFrame : ""}`}>
        <canvas ref={canvasRef} className={styles.canvasPreview} role="img" aria-label={`${title}. ${text}`} />
      </div>

      <button type="button" className={`btn btn-primary ${styles.shareBtn}`} onClick={handleShare}>
        <span aria-hidden="true">{isMobile ? "📲" : "⬇️"}</span>{" "}
        {isMobile ? shareLabel : `Download ${isStory ? "story" : "post"} card`}
      </button>
      {failed && <p className={styles.hint} role="alert">Couldn&apos;t make the image. Try again.</p>}
      <p className={styles.hint}>
        {isStory ? "1080×1920px · Instagram Stories & Reels" : "1080×1080px · Square post & WhatsApp"}
      </p>
    </div>
  );
}
