import { Check, Cloud, Image as ImageIcon } from "lucide-react";

export function BannerArt() {
  return (
    <div className="banner-art" aria-hidden="true">
      <div className="art-orbit one" />
      <div className="art-orbit two" />
      <div className="art-spark spark-one">✦</div>
      <div className="art-spark spark-two">✧</div>
      <div className="art-paper paper-back">
        <span />
        <span />
        <span />
      </div>
      <div className="art-paper paper-front">
        <ImageIcon size={26} />
        <span />
        <span />
      </div>
      <div className="art-folder-back" />
      <div className="art-folder-front">
        <Cloud size={41} strokeWidth={1.25} />
      </div>
      <div className="art-check">
        <Check size={18} />
      </div>
    </div>
  );
}
