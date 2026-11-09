"use client";
import { Download } from "lucide-react";

export default function PrintButton() {
  return <button type="button" onClick={() => window.print()} className="btn no-print"><Download size={16} aria-hidden /> Download PDF</button>;
}
