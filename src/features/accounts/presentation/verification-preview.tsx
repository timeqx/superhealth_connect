"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { ZoomIn, ZoomOut } from "lucide-react";
import { Button } from "@/shared/ui/button";

export function VerificationPreview({ documentId }: { documentId: string }) {
  const [preview, setPreview] = useState<{ url: string; type: string } | null>(null);
  const [failed, setFailed] = useState(false);
  const [zoom, setZoom] = useState(100);

  useEffect(() => {
    const controller = new AbortController();
    let url: string | undefined;
    async function load() {
      try {
        const response = await fetch(`/admin/reviews/document/${documentId}`, {
          signal: controller.signal,
          cache: "no-store",
        });
        if (!response.ok) throw new Error("Document unavailable");
        const file = await response.blob();
        if (controller.signal.aborted) return;
        url = URL.createObjectURL(file);
        setPreview({ url, type: file.type });
      } catch {
        if (!controller.signal.aborted) setFailed(true);
      }
    }
    void load();
    return () => {
      controller.abort();
      if (url) URL.revokeObjectURL(url);
    };
  }, [documentId]);

  if (failed) {
    return <p role="alert">The QC ID could not be displayed. Close and reopen the review to try again.</p>;
  }
  if (!preview) return <p role="status">Loading QC ID…</p>;
  if (preview.type === "application/pdf") {
    const fallback = <p>This browser cannot preview PDFs. Open this review in a browser with a PDF viewer.</p>;
    return navigator.pdfViewerEnabled ? (
      <object data={preview.url} type="application/pdf" aria-label="Submitted QC ID PDF" className="h-[55dvh] w-full shrink-0">
        {fallback}
      </object>
    ) : fallback;
  }

  return (
    <div className="grid gap-2">
      <div className="flex items-center justify-center gap-3">
        <Button variant="outline" size="icon" aria-label="Zoom out" disabled={zoom <= 100} onClick={() => setZoom(zoom - 50)}>
          <ZoomOut />
        </Button>
        <output className="min-w-12 text-center tabular-nums">{zoom}%</output>
        <Button variant="outline" size="icon" aria-label="Zoom in" disabled={zoom >= 300} onClick={() => setZoom(zoom + 50)}>
          <ZoomIn />
        </Button>
      </div>
      <div role="region" aria-label="QC ID image" tabIndex={0} className="h-[min(48dvh,26rem)] overflow-auto rounded-md border bg-muted">
        <div className="relative" style={{ width: `${zoom}%`, height: `${zoom}%` }}>
          <Image src={preview.url} alt="Submitted QC ID" fill unoptimized loading="eager" className="object-contain" onError={() => setFailed(true)} />
        </div>
      </div>
    </div>
  );
}
