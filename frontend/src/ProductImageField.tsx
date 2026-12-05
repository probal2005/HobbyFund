import { useEffect, useRef, useState } from "react";
import { validImage } from "./planner";

const supported = new Set(["www.amazon.in", "www.amazon.com", "www.flipkart.com", "www.apple.com", "www.ikea.com"]);

export default function ProductImageField({ link, image, onImage, bn }: {
  link: string;
  image: string;
  onImage: (image: string) => void;
  bn: boolean;
}) {
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(false);
  const lastLookup = useRef("");
  const t = (en: string, bengali: string) => bn ? bengali : en;

  useEffect(() => {
    let url: URL;
    try { url = new URL(link); } catch { return; }
    if (image || lastLookup.current === url.href || url.protocol !== "https:") return;
    if (/\.(?:png|jpe?g|webp|avif)$/i.test(url.pathname)) {
      const direct = validImage(url.href);
      if (direct) onImage(direct);
      return;
    }
    if (!supported.has(url.hostname)) return;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setLoading(true);
      try {
        const response = await fetch(`/api/product-image?url=${encodeURIComponent(url.href)}`, { signal: controller.signal });
        const result = response.ok ? await response.json() : null;
        const found = validImage(result?.image);
        lastLookup.current = url.href;
        if (found) onImage(found);
        else setNotice(bn ? "লিংক থেকে ছবি পাওয়া যায়নি। ছবি আপলোড করতে পারবেন।" : "No image found from this link. You can upload one.");
      } catch {
        if (!controller.signal.aborted) setNotice(bn ? "ছবি লোড হয়নি।" : "Could not load the product image.");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 550);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [link, image, onImage, bn]);

  async function upload(file: File | undefined) {
    if (!file) return;
    setNotice("");
    try {
      if (!["image/jpeg", "image/png", "image/webp", "image/avif"].includes(file.type) || file.size > 10_000_000) throw new Error();
      const bitmap = await createImageBitmap(file);
      const scale = Math.min(1, 480 / Math.max(bitmap.width, bitmap.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      const context = canvas.getContext("2d");
      if (!context) { bitmap.close(); throw new Error(); }
      context.fillStyle = "#fff";
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      bitmap.close();
      const encoded = validImage(canvas.toDataURL("image/jpeg", 0.72));
      if (!encoded) throw new Error();
      onImage(encoded);
      setLoading(false);
    } catch {
      setNotice(t("Choose a JPEG, PNG, WebP, or AVIF image up to 10 MB.", "১০ MB পর্যন্ত JPEG, PNG, WebP বা AVIF ছবি বাছুন।"));
    }
  }

  return <div className="mb-6 space-y-2">
    <label className="block text-sm">{t("Product image", "পণ্যের ছবি")}
      <input className="planner-input" type="file" accept="image/jpeg,image/png,image/webp,image/avif"
        onChange={(event) => { void upload(event.target.files?.[0]); event.target.value = ""; }} />
    </label>
    {image && <div className="flex items-center gap-3">
      <img className="size-20 rounded-lg object-cover" src={image} referrerPolicy="no-referrer" alt={t("Product preview", "পণ্যের প্রিভিউ")} />
      <button type="button" className="planner-button" onClick={() => {
        try { lastLookup.current = new URL(link).href; } catch { lastLookup.current = link; }
        onImage(""); setLoading(false);
      }}>{t("Remove image", "ছবি সরান")}</button>
    </div>}
    <p role="status" className="text-xs text-[#acafc3]">{loading && !image ? t("Looking up product image…", "পণ্যের ছবি খোঁজা হচ্ছে…") : notice || t("Supported store links can fill the image automatically.", "সমর্থিত দোকানের লিংক থেকে ছবি স্বয়ংক্রিয়ভাবে যোগ হতে পারে।")}</p>
  </div>;
}
