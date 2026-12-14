"use client";

import { useSearchParams } from "next/navigation";
import { PageHeader } from "@/components/ui/primitives";
import { GradingExplainer } from "@/components/tools/grading-explainer";
import { GradingTool } from "@/components/tools/grading-tool";

// /grading — size chart + grade rules for konstruktor and fabrika texnologi.
// ?preset=ayollar-koylak|erkaklar-koylak|shim|palto|futbolka|bolalar opens that garment.

export function GradingView() {
  const preset = useSearchParams().get("preset");
  return (
    <div className="rise">
      <div className="print:hidden">
        <PageHeader
          eyebrow="Konstruktor asbobi"
          title="Grading: o‘lcham jadvali"
          description="Asosiy o‘lchamdagi qiymat va har bir nuqtaning qadamini kiriting: butun o‘lcham qatori o‘zi hisoblanadi. Fabrika bilan bir xil jadvalda ishlang."
        />
        <GradingExplainer />
      </div>
      <div className="mt-6">
        {/* a new ?preset= link opens that garment fresh */}
        <GradingTool key={preset ?? ""} preset={preset} />
      </div>
    </div>
  );
}
