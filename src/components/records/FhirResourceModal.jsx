import React from "react";
import { Dialog } from "../ui/Dialog";
import { Button } from "../ui/Button";
import { Calendar, Building2, User, ShieldCheck, FlaskConical, FileText, Stethoscope, Pill, ClipboardList, Paperclip, ExternalLink, Download } from "lucide-react";
import { cleanDisplay, formatFieldLabel, extractLabObservations, isSafeAttachmentDataUrl, openDataUrlInNewTab } from "./reportUtils";

const INTERPRETATION_STYLE_MAP = {
    critical: "bg-red-100 text-red-900 border-red-300",
    high: "bg-rose-50 text-rose-800 border-rose-300",
    low: "bg-amber-50 text-amber-800 border-amber-300",
    abnormal: "bg-rose-50 text-rose-800 border-rose-300",
    borderline: "bg-amber-50 text-amber-800 border-amber-300",
    "borderline high": "bg-amber-50 text-amber-800 border-amber-300",
    normal: "bg-emerald-50 text-emerald-800 border-emerald-200",
};

export const InterpretationBadge = ({ value }) => {
    const label = cleanDisplay(value || "Normal") || "Normal";
    const normalized = label.trim().toLowerCase();
    const cls = INTERPRETATION_STYLE_MAP[normalized] || "bg-[#F0F7F6] text-[#0F766E] border-[#D0E5E1]";
    return (<span className={`inline-block px-2 py-0.5 text-[10px] font-mono font-bold uppercase border rounded-none ${cls}`}>
      {label}
    </span>);
};

const HANDLED_DETAIL_KEYS = new Set([
    "observations",
    "results",
    "testResults",
    "testName",
    "testCategory",
    "testDate",
    "technicianName",
    "laboratoryName",
    "patientId",
    "patientName",
    "notes",
    "clinicalNotes",
    "documentAttachment",
    "pdfAttachment",
    "uploadedFile",
    "symptoms",
    "clinicalFindings",
    "diagnosis",
    "treatmentPlan",
    "followUpDate",
    "prescribedMedicines",
    "medications",
    "recommendedTests",
    "supportingDocuments",
    "doctorName",
    "doctorSpecialization",
    "doctorFacility",
]);

function extractAttachments(details, record) {
    const items = [];
    const docAtt = details.documentAttachment || record?.documentAttachment;
    if (docAtt && typeof docAtt === "object" && (docAtt.title || docAtt.name)) {
        items.push({
            name: cleanDisplay(docAtt.title || docAtt.name),
            mimeType: docAtt.mimeType,
            size: docAtt.size,
            dataUrl: isSafeAttachmentDataUrl(docAtt.dataUrl) ? docAtt.dataUrl : undefined,
        });
    }
    if (typeof details.pdfAttachment === "string" && details.pdfAttachment.trim()) {
        const pdfName = cleanDisplay(details.pdfAttachment.trim());
        if (!items.some((i) => i.name === pdfName)) {
            items.push({ name: pdfName, mimeType: "application/pdf" });
        }
    }
    if (details.uploadedFile && typeof details.uploadedFile === "object" && details.uploadedFile.name) {
        const uploadedName = cleanDisplay(details.uploadedFile.name);
        if (!items.some((i) => i.name === uploadedName)) {
            items.push({
                name: uploadedName,
                mimeType: details.uploadedFile.type,
                size: details.uploadedFile.size,
                dataUrl: isSafeAttachmentDataUrl(details.uploadedFile.dataUrl) ? details.uploadedFile.dataUrl : undefined,
            });
        }
    }
    if (Array.isArray(details.supportingDocuments)) {
        details.supportingDocuments.forEach((doc) => {
            if (typeof doc === "string" && doc.trim()) {
                items.push({ name: cleanDisplay(doc.trim()) });
            }
            else if (doc && typeof doc === "object" && (doc.title || doc.name)) {
                items.push({
                    name: cleanDisplay(doc.title || doc.name),
                    mimeType: doc.mimeType,
                    size: doc.size,
                    dataUrl: isSafeAttachmentDataUrl(doc.dataUrl) ? doc.dataUrl : undefined,
                });
            }
        });
    }
    return items;
}

/**
 * Shared full-detail clinical & laboratory report layout used across report modals.
 */
export const ClinicalReportSections = ({ record }) => {
    const details = record?.details && typeof record.details === "object"
        ? record.details
        : record?.clinicalData && typeof record.clinicalData === "object"
            ? record.clinicalData
            : {};
    const resourceType = record?.resourceType || record?.category || "";
    const observations = extractLabObservations(details, record);
    const testResultEntries = details.testResults && typeof details.testResults === "object" && !Array.isArray(details.testResults)
        ? Object.entries(details.testResults).filter(([, v]) => v !== null && v !== undefined && String(v).trim() !== "" && typeof v !== "object")
        : [];
    const summaryText = cleanDisplay(record?.summary || "");
    const notesText = cleanDisplay(details.notes || details.clinicalNotes || "");
    const showDistinctNotes = Boolean(notesText && notesText !== summaryText);
    const displayDate = cleanDisplay(details.testDate || record?.date || "—");
    const displayFacility = cleanDisplay(details.laboratoryName ||
        record?.sourceInstitution ||
        record?.providerFacility ||
        record?.provider ||
        "Healthcare Facility");
    const displayClinician = details.technicianName
        ? `${cleanDisplay(details.technicianName)} (Lab Technician)`
        : cleanDisplay(record?.doctorName || record?.submittedBy || details.doctorName || "Attending Clinician");
    const hasConsultationFields = Boolean(details.symptoms ||
        details.clinicalFindings ||
        details.diagnosis ||
        details.treatmentPlan ||
        details.followUpDate);
    const medicines = Array.isArray(details.prescribedMedicines) && details.prescribedMedicines.length > 0
        ? details.prescribedMedicines
        : Array.isArray(details.medications) && details.medications.length > 0
            ? details.medications
            : [];
    const recommendedTests = Array.isArray(details.recommendedTests) ? details.recommendedTests : [];
    const attachments = extractAttachments(details, record);
    const additionalEntries = Object.entries(details).filter(([k, v]) => {
        if (HANDLED_DETAIL_KEYS.has(k))
            return false;
        if (v === null || v === undefined || typeof v === "object")
            return false;
        return String(v).trim() !== "";
    });
    return (<div className="space-y-4 text-xs">
      {/* Clinical Summary / Lab Impression */}
      <div className="p-4 bg-[#F0F7F6] rounded-none border border-[#D0E5E1]">
        <span className="text-[11px] font-bold uppercase tracking-wider text-[#69655E] block mb-1 font-mono">
          Clinical Summary &amp; Impression
        </span>
        <p className="text-[#1A1918] leading-relaxed font-sans text-xs sm:text-[13px]">
          {summaryText || "Verified clinical record on file."}
        </p>
      </div>

      {/* Laboratory / Clinical Notes */}
      {showDistinctNotes && (<div className="p-3.5 bg-white rounded-none border border-[#D0E5E1]">
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#0F766E] block mb-1 font-mono">
            Laboratory / Clinical Notes
          </span>
          <p className="text-[#1A1918] leading-relaxed text-xs">{notesText}</p>
        </div>)}

      {/* Attributes Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="p-3 bg-white border border-[#D0E5E1] rounded-none flex items-center gap-3 shadow-none">
          <div className="w-8 h-8 rounded-none bg-[#F0F7F6] border border-[#D0E5E1] flex items-center justify-center text-[#0F766E] shrink-0">
            <Calendar className="w-4 h-4"/>
          </div>
          <div>
            <span className="text-[10px] text-[#69655E] uppercase font-semibold block font-mono">Record / Test Date</span>
            <span className="font-semibold text-[#1A1918] font-mono">{displayDate}</span>
          </div>
        </div>

        <div className="p-3 bg-white border border-[#D0E5E1] rounded-none flex items-center gap-3 shadow-none">
          <div className="w-8 h-8 rounded-none bg-[#F0F7F6] border border-[#D0E5E1] flex items-center justify-center text-[#0F766E] shrink-0">
            <Building2 className="w-4 h-4"/>
          </div>
          <div className="min-w-0">
            <span className="text-[10px] text-[#69655E] uppercase font-semibold block font-mono">Laboratory / Source Facility</span>
            <span className="font-semibold text-[#1A1918] truncate block">
              {displayFacility}
            </span>
          </div>
        </div>

        <div className="p-3 bg-white border border-[#D0E5E1] rounded-none flex items-center gap-3 shadow-none">
          <div className="w-8 h-8 rounded-none bg-[#F0F7F6] border border-[#D0E5E1] flex items-center justify-center text-[#0F766E] shrink-0">
            <User className="w-4 h-4"/>
          </div>
          <div>
            <span className="text-[10px] text-[#69655E] uppercase font-semibold block font-mono">Technician / Attending Clinician</span>
            <span className="font-semibold text-[#1A1918]">{displayClinician}</span>
          </div>
        </div>

        <div className="p-3 bg-white border border-[#D0E5E1] rounded-none flex items-center gap-3 shadow-none">
          <div className="w-8 h-8 rounded-none bg-[#F0F7F6] border border-[#D0E5E1] flex items-center justify-center text-[#0F766E] shrink-0">
            <ShieldCheck className="w-4 h-4"/>
          </div>
          <div>
            <span className="text-[10px] text-[#69655E] uppercase font-semibold block font-mono">Verification Status</span>
            <span className="font-semibold text-[#1A1918] capitalize">{cleanDisplay(record?.status || "final")} (Verified)</span>
          </div>
        </div>

        {(details.testName || details.testCategory) && (<div className="p-3 bg-white border border-[#D0E5E1] rounded-none flex items-center gap-3 shadow-none">
            <div className="w-8 h-8 rounded-none bg-[#F0F7F6] border border-[#D0E5E1] flex items-center justify-center text-[#0F766E] shrink-0">
              <FlaskConical className="w-4 h-4"/>
            </div>
            <div>
              <span className="text-[10px] text-[#69655E] uppercase font-semibold block font-mono">Test &amp; Category</span>
              <span className="font-semibold text-[#1A1918]">
                {cleanDisplay(details.testName || record?.title || "Diagnostic Test")}
                {details.testCategory ? ` • ${cleanDisplay(details.testCategory)}` : ""}
              </span>
            </div>
          </div>)}

        {(details.patientName || details.patientId) && (<div className="p-3 bg-white border border-[#D0E5E1] rounded-none flex items-center gap-3 shadow-none">
            <div className="w-8 h-8 rounded-none bg-[#F0F7F6] border border-[#D0E5E1] flex items-center justify-center text-[#0F766E] shrink-0">
              <FileText className="w-4 h-4"/>
            </div>
            <div>
              <span className="text-[10px] text-[#69655E] uppercase font-semibold block font-mono">Patient Identity</span>
              <span className="font-semibold text-[#1A1918]">
                {cleanDisplay(details.patientName || "Verified Patient")}
                {details.patientId ? ` (${cleanDisplay(details.patientId)})` : ""}
              </span>
            </div>
          </div>)}
      </div>

      {/* Laboratory Observations Table */}
      {observations.length > 0 ? (<div className="border border-[#D0E5E1] bg-white rounded-none overflow-hidden">
          <div className="px-3.5 py-2.5 bg-[#F0F7F6] border-b border-[#D0E5E1] flex items-center justify-between">
            <span className="text-[11px] font-bold text-[#1A1918] font-mono uppercase tracking-wider flex items-center gap-1.5">
              <FlaskConical className="w-3.5 h-3.5 text-[#0F766E]"/>
              Laboratory Test Results ({observations.length})
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#F8FBFA] border-b border-[#D0E5E1] text-[#69655E] uppercase font-mono text-[10px]">
                  <th className="py-2 px-3 font-bold">Parameter / Analyte</th>
                  <th className="py-2 px-3 font-bold">Observed Value</th>
                  <th className="py-2 px-3 font-bold">Unit</th>
                  <th className="py-2 px-3 font-bold">Reference Range</th>
                  <th className="py-2 px-3 font-bold">Interpretation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D0E5E1]">
                {observations.map((obs, idx) => (<tr key={idx} className="hover:bg-[#F8FBFA]">
                    <td className="py-2 px-3 font-semibold text-[#1A1918]">
                      <div>{obs.name}</div>
                      {obs.code && <div className="text-[10px] font-mono text-[#69655E]">{obs.code}</div>}
                    </td>
                    <td className="py-2 px-3 font-mono font-bold text-[#1A1918]">{obs.value}</td>
                    <td className="py-2 px-3 font-mono text-[#5C574F]">{obs.unit}</td>
                    <td className="py-2 px-3 text-[#5C574F]">{obs.referenceRange}</td>
                    <td className="py-2 px-3">
                      <InterpretationBadge value={obs.interpretation}/>
                    </td>
                  </tr>))}
              </tbody>
            </table>
          </div>
        </div>) : testResultEntries.length > 0 ? (<div className="p-3.5 bg-[#F0F7F6] border border-[#D0E5E1] rounded-none">
          <span className="text-[11px] font-bold text-[#1A1918] block mb-2 font-mono uppercase tracking-wider">
            Laboratory Test Results
          </span>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {testResultEntries.map(([k, v]) => (<div key={k} className="p-2.5 bg-white rounded-none border border-[#D0E5E1] text-[11px]">
                <span className="text-[#69655E] block text-[10px] font-mono">{formatFieldLabel(k)}</span>
                <span className="font-semibold text-[#1A1918] font-mono">{cleanDisplay(v)}</span>
              </div>))}
          </div>
        </div>) : resourceType === "DiagnosticReport" ? (<div className="p-3.5 bg-[#F8FBFA] border border-[#D0E5E1] rounded-none text-[11px] text-[#69655E]">
          No individual analyte measurements were recorded on this report.
        </div>) : null}

      {/* Doctor Consultation Details */}
      {hasConsultationFields && (<div className="p-3.5 bg-[#F8FBFA] border border-[#D0E5E1] rounded-none space-y-2.5">
          <span className="text-[11px] font-bold text-[#1A1918] font-mono uppercase tracking-wider flex items-center gap-1.5">
            <Stethoscope className="w-3.5 h-3.5 text-[#0F766E]"/>
            Consultation Details
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {details.diagnosis && (<div className="p-2.5 bg-white border border-[#D0E5E1]">
                <span className="text-[10px] font-mono text-[#0F766E] font-bold uppercase block">Diagnosis</span>
                <span className="text-[#1A1918] font-semibold">{cleanDisplay(details.diagnosis)}</span>
              </div>)}
            {details.symptoms && (<div className="p-2.5 bg-white border border-[#D0E5E1]">
                <span className="text-[10px] font-mono text-[#69655E] font-bold uppercase block">Symptoms</span>
                <span className="text-[#1A1918]">{cleanDisplay(details.symptoms)}</span>
              </div>)}
            {details.clinicalFindings && (<div className="p-2.5 bg-white border border-[#D0E5E1]">
                <span className="text-[10px] font-mono text-[#69655E] font-bold uppercase block">Clinical Findings</span>
                <span className="text-[#1A1918]">{cleanDisplay(details.clinicalFindings)}</span>
              </div>)}
            {details.treatmentPlan && (<div className="p-2.5 bg-white border border-[#D0E5E1]">
                <span className="text-[10px] font-mono text-[#69655E] font-bold uppercase block">Treatment Plan</span>
                <span className="text-[#1A1918]">{cleanDisplay(details.treatmentPlan)}</span>
              </div>)}
            {details.followUpDate && (<div className="p-2.5 bg-white border border-[#D0E5E1]">
                <span className="text-[10px] font-mono text-[#69655E] font-bold uppercase block">Follow-Up Date</span>
                <span className="text-[#1A1918] font-mono font-semibold">{cleanDisplay(details.followUpDate)}</span>
              </div>)}
          </div>
        </div>)}

      {/* Prescribed Medicines Table */}
      {medicines.length > 0 && (<div className="border border-[#D0E5E1] bg-white rounded-none overflow-hidden">
          <div className="px-3.5 py-2.5 bg-[#F0F7F6] border-b border-[#D0E5E1] flex items-center gap-1.5">
            <Pill className="w-3.5 h-3.5 text-[#0F766E]"/>
            <span className="text-[11px] font-bold text-[#1A1918] font-mono uppercase tracking-wider">
              Prescribed Medications ({medicines.length})
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#F8FBFA] border-b border-[#D0E5E1] text-[#69655E] uppercase font-mono text-[10px]">
                  <th className="py-2 px-3 font-bold">Medicine</th>
                  <th className="py-2 px-3 font-bold">Dosage</th>
                  <th className="py-2 px-3 font-bold">Frequency</th>
                  <th className="py-2 px-3 font-bold">Duration / Instructions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D0E5E1]">
                {medicines.map((med, idx) => (<tr key={idx} className="hover:bg-[#F8FBFA]">
                    <td className="py-2 px-3 font-semibold text-[#1A1918]">{cleanDisplay(med.name || "Medication")}</td>
                    <td className="py-2 px-3 font-mono text-[#1A1918]">{cleanDisplay(med.dosage || "—")}</td>
                    <td className="py-2 px-3 text-[#5C574F]">{cleanDisplay(med.frequency || "—")}</td>
                    <td className="py-2 px-3 text-[#5C574F]">
                      {med.durationDays ? `${med.durationDays} days` : ""}
                      {med.durationDays && med.instructions ? " • " : ""}
                      {cleanDisplay(med.instructions || (!med.durationDays ? "—" : ""))}
                    </td>
                  </tr>))}
              </tbody>
            </table>
          </div>
        </div>)}

      {/* Recommended Diagnostic Tests */}
      {recommendedTests.length > 0 && (<div className="p-3.5 bg-white border border-[#D0E5E1] rounded-none space-y-2">
          <span className="text-[11px] font-bold text-[#1A1918] font-mono uppercase tracking-wider flex items-center gap-1.5">
            <ClipboardList className="w-3.5 h-3.5 text-[#0F766E]"/>
            Recommended Diagnostic Tests
          </span>
          <div className="flex flex-wrap gap-2">
            {recommendedTests.map((t, idx) => (<span key={idx} className="px-2.5 py-1 bg-[#F0F7F6] border border-[#D0E5E1] text-[11px] text-[#1A1918]">
                <strong>{cleanDisplay(typeof t === "string" ? t : t.testName || "Diagnostic Test")}</strong>
                {typeof t === "object" && t.priority ? ` (${cleanDisplay(t.priority)})` : ""}
                {typeof t === "object" && t.instructions ? ` — ${cleanDisplay(t.instructions)}` : ""}
              </span>))}
          </div>
        </div>)}

      {/* Attached Report Document(s) */}
      {attachments.length > 0 && (<div className="p-3.5 bg-[#F0F7F6] border border-[#D0E5E1] rounded-none space-y-3">
          <span className="text-[11px] font-bold text-[#1A1918] font-mono uppercase tracking-wider flex items-center gap-1.5">
            <Paperclip className="w-3.5 h-3.5 text-[#0F766E]"/>
            Attached Report Document{attachments.length > 1 ? "s" : ""}
          </span>
          <div className="space-y-3">
            {attachments.map((att, idx) => {
                const isImage = typeof att.mimeType === "string" && att.mimeType.toLowerCase().startsWith("image/");
                const isPdf = att.mimeType === "application/pdf" || (att.dataUrl && att.dataUrl.toLowerCase().startsWith("data:application/pdf"));
                return (<div key={idx} className="p-3 bg-white border border-[#D0E5E1] text-[11px] text-[#1A1918] space-y-2.5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <FileText className="w-3.5 h-3.5 text-[#0F766E] shrink-0"/>
                      <span className="font-mono font-semibold truncate">{att.name}</span>
                      {att.mimeType && <span className="text-[10px] text-[#69655E]">({att.mimeType})</span>}
                      {typeof att.size === "number" && att.size > 0 && (<span className="text-[10px] text-[#69655E] font-mono">
                          {Math.max(1, Math.round(att.size / 1024))} KB
                        </span>)}
                    </div>
                    {att.dataUrl && (<div className="flex items-center gap-2 shrink-0">
                        <button type="button" onClick={() => openDataUrlInNewTab(att.dataUrl)} className="inline-flex items-center gap-1 px-2.5 py-1 bg-white hover:bg-[#F0F7F6] border border-[#B6D6D0] hover:border-[#0F766E] text-[#1A1918] font-semibold cursor-pointer transition-colors">
                          <ExternalLink className="w-3 h-3 text-[#0F766E]"/>
                          <span>Open Full File</span>
                        </button>
                        <a href={att.dataUrl} download={att.name} className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#0F766E] hover:bg-[#0D655E] text-white font-semibold border border-[#0F766E] transition-colors">
                          <Download className="w-3 h-3"/>
                          <span>Download</span>
                        </a>
                      </div>)}
                  </div>

                  {att.dataUrl && isImage && (<div className="border border-[#D0E5E1] bg-[#F8FBFA] p-2">
                      <img src={att.dataUrl} alt={att.name} className="max-h-96 mx-auto object-contain"/>
                    </div>)}

                  {att.dataUrl && isPdf && (<iframe src={att.dataUrl} title={att.name} className="w-full h-96 border border-[#D0E5E1] bg-white"/>)}
                </div>);
            })}
          </div>
        </div>)}

      {/* Additional Primitive Details */}
      {additionalEntries.length > 0 && (<div className="p-3.5 bg-[#F0F7F6] border border-[#D0E5E1] rounded-none">
          <span className="text-[11px] font-bold text-[#1A1918] block mb-2 font-mono uppercase tracking-wider">
            Additional Report Details
          </span>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {additionalEntries.map(([k, v]) => (<div key={k} className="p-2.5 bg-white rounded-none border border-[#D0E5E1] text-[11px] shadow-none">
                <span className="text-[#69655E] block text-[10px] font-mono">{formatFieldLabel(k)}</span>
                <span className="font-semibold text-[#1A1918] font-mono">{cleanDisplay(v)}</span>
              </div>))}
          </div>
        </div>)}
    </div>);
};

export const FhirResourceModal = ({ record, onClose, }) => {
    if (!record)
        return null;
    const footer = (<Button variant="secondary" size="sm" onClick={onClose}>
      Close
    </Button>);
    const recordIdDisplay = record.recordId || record.id || "—";
    const careContextDisplay = record.careContextId || "—";
    return (<Dialog isOpen={Boolean(record)} onClose={onClose} title={cleanDisplay(record.title)} description={`Record ID: ${recordIdDisplay} • Care Context: ${careContextDisplay}`} footer={footer} maxWidth="xl">
      <div className="py-1">
        <ClinicalReportSections record={record}/>
      </div>
    </Dialog>);
};
