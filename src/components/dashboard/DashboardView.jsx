import React, { useState, useEffect, useMemo, useCallback } from "react";
import { Clock, Copy, Check, Search, AlertCircle, ShieldCheck, FlaskConical, Stethoscope, Activity, FileText, Download, Upload, ChevronRight, Pill, Lock, Paperclip, ExternalLink, } from "lucide-react";
import { Button } from "../ui/Button";
import { Dialog } from "../ui/Dialog";
import { useAuth } from "../../context/AuthContext";
import { fetchPatientComprehensiveInfo, approveConsent, denyConsent, } from "../../api/client";
import { ClinicalReportSections } from "../records/FhirResourceModal";
import { extractLabObservations, isSafeAttachmentDataUrl, openDataUrlInNewTab } from "../records/reportUtils";
export const DashboardView = ({ onOpenUpload, onSelectRecord: _onSelectRecord, onSelectConsent: _onSelectConsent, onNavigateRoute, records: _fallbackRecords, consents: _fallbackConsents, }) => {
    const { user } = useAuth();
    const [activeTab, setActiveTab] = useState("labs");
    const displayName = user?.name || "Patient";
    const currentPatientId = user?.patientId || "";
    const [copiedPid, setCopiedPid] = useState(false);
    // Live Patient Comprehensive Info State
    const [liveInfo, setLiveInfo] = useState(null);
    const [loadingLiveInfo, setLoadingLiveInfo] = useState(false);
    const [liveInfoError, setLiveInfoError] = useState(null);
    // Filters & Search for Health Records Tab
    const [searchQuery, setSearchQuery] = useState("");
    const [selectedCategory, setSelectedCategory] = useState("ALL");
    const [sortBy, setSortBy] = useState("newest");
    // Selected Record Modal Detail (Internal Preview)
    const [activeDetailRecord, setActiveDetailRecord] = useState(null);
    // Load Patient Comprehensive Medical Records
    const loadPatientData = useCallback(async () => {
        const pidToFetch = user?.patientId || user?.id;
        if (!pidToFetch) {
            setLiveInfo(null);
            setLiveInfoError(null);
            return;
        }
        setLoadingLiveInfo(true);
        setLiveInfoError(null);
        try {
            const data = await fetchPatientComprehensiveInfo(pidToFetch);
            setLiveInfo(data);
        }
        catch (err) {
            setLiveInfo(null);
            setLiveInfoError(err instanceof Error ? err.message : "Unable to load patient medical records.");
        }
        finally {
            setLoadingLiveInfo(false);
        }
    }, [user]);
    useEffect(() => {
        loadPatientData();
        const handleUploaded = () => {
            loadPatientData();
        };
        window.addEventListener("swaasthsaarthi-record-uploaded", handleUploaded);
        return () => {
            window.removeEventListener("swaasthsaarthi-record-uploaded", handleUploaded);
        };
    }, [loadPatientData]);
    const pendingConsents = useMemo(() => {
        const list = liveInfo?.consents || [];
        const now = new Date();
        return list.filter((c) => (c.status === "PENDING" || c.status === "REQUESTED") &&
            (!c.expiresAt || new Date(c.expiresAt) > now));
    }, [liveInfo]);
    const [consentActionId, setConsentActionId] = useState(null);
    const [consentFeedback, setConsentFeedback] = useState(null);
    const handleQuickConsentDecision = async (consentId, decision) => {
        setConsentActionId(consentId);
        setConsentFeedback(null);
        try {
            if (decision === "approve") {
                await approveConsent(consentId);
                setConsentFeedback(`Consent ${consentId} approved. Doctor can now view your records.`);
            }
            else {
                await denyConsent(consentId, "Denied by patient from dashboard");
                setConsentFeedback(`Consent ${consentId} denied.`);
            }
            await loadPatientData();
            window.dispatchEvent(new CustomEvent("swaasthsaarthi-notification-update"));
        }
        catch (err) {
            setConsentFeedback(err instanceof Error ? err.message : "Failed to update consent decision.");
        }
        finally {
            setConsentActionId(null);
        }
    };
    const handleDownloadLabReport = (report) => {
        const esc = (val) => String(val ?? "")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;");
        const results = extractLabObservations(report?.clinicalData, report);
        const testCategory = report?.clinicalData?.testCategory || "";
        const technician = report?.clinicalData?.technicianName || report?.submittedBy || "";
        const notes = report?.clinicalData?.notes || "";
        const attachmentName = report?.clinicalData?.documentAttachment?.title || report?.clinicalData?.pdfAttachment || report?.documentAttachment?.title || "";
        const rowsHtml = results
            .map((r) => `<tr><td>${esc(r.name)}${r.code ? ` <small style="color:#69655E">(${esc(r.code)})</small>` : ""}</td><td><strong>${esc(r.value)}</strong></td><td>${esc(r.unit || "—")}</td><td>${esc(r.referenceRange || "—")}</td><td>${esc(r.interpretation || "Normal")}</td></tr>`)
            .join("");
        const html = `<!doctype html><html><head><meta charset="utf-8"><title>${esc(report.title)}</title><style>body{font-family:system-ui,sans-serif;padding:32px;color:#191817;max-width:860px;margin:auto}h1{margin:0 0 6px;color:#0F766E}table{width:100%;border-collapse:collapse;margin-top:16px}th,td{border:1px solid #D0E5E1;padding:8px 10px;text-align:left;font-size:13px}th{background:#F0F7F6}.meta{font-size:13px;color:#5C574F;margin-bottom:16px;line-height:1.6}.notes{margin-top:12px;padding:10px 12px;background:#F8FBFA;border:1px solid #D0E5E1;font-size:13px}</style></head><body><h1>SwaasthSaarthi Verified Diagnostic Report</h1><div class="meta"><div><strong>Patient:</strong> ${esc(displayName)} (${esc(currentPatientId)})</div><div><strong>Test:</strong> ${esc(report.title)}${testCategory ? ` (${esc(testCategory)})` : ""}</div><div><strong>Laboratory:</strong> ${esc(report.provider)}</div><div><strong>Technician / Verified By:</strong> ${esc(technician)}</div><div><strong>Date:</strong> ${esc(report.date)}</div>${attachmentName ? `<div><strong>Attached Document:</strong> ${esc(attachmentName)}</div>` : ""}</div><p>${esc(report.summary)}</p>${notes && notes !== report.summary ? `<div class="notes"><strong>Lab Notes:</strong> ${esc(notes)}</div>` : ""}${results.length > 0 ? `<table><thead><tr><th>Parameter</th><th>Observed Value</th><th>Unit</th><th>Reference Range</th><th>Interpretation</th></tr></thead><tbody>${rowsHtml}</tbody></table>` : ""}</body></html>`;
        const blob = new Blob([html], { type: "text/html;charset=utf-8" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = `${(report.title || "lab-report").replace(/[^a-z0-9]+/gi, "_").toLowerCase()}.html`;
        document.body.appendChild(link);
        link.click();
        link.remove();
        URL.revokeObjectURL(url);
    };
    const handleCopyPid = (pid) => {
        navigator.clipboard.writeText(pid);
        setCopiedPid(true);
        setTimeout(() => setCopiedPid(false), 2000);
    };
    // Compile Unified Records combining live MongoDB records
    const allUnifiedRecords = useMemo(() => {
        const list = [];
        if (liveInfo?.clinicalRecords && Array.isArray(liveInfo.clinicalRecords)) {
            liveInfo.clinicalRecords.forEach((r) => {
                list.push({
                    id: r.recordId || r._id,
                    title: r.title,
                    category: r.resourceType,
                    submittedBy: r.doctorName || r.providerFacility || "Healthcare Provider",
                    provider: r.providerFacility || "SwaasthSaarthi Network",
                    date: r.date ? new Date(r.date).toISOString().split("T")[0] : "2026-11-05",
                    time: r.date ? new Date(r.date).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "10:30 AM",
                    status: r.status || "final",
                    summary: r.summary || "",
                    clinicalData: r.clinicalData || {},
                    documentAttachment: r.documentAttachment,
                    isDoctorReviewed: r.resourceType === "Encounter" || r.resourceType === "Observation",
                    raw: r,
                });
            });
        }
        // Add Prescriptions
        if (liveInfo?.prescriptions && Array.isArray(liveInfo.prescriptions)) {
            liveInfo.prescriptions.forEach((rx) => {
                list.push({
                    id: rx.prescriptionId,
                    title: `Prescription: ${rx.medications?.map((m) => m.name).join(", ")}`,
                    category: "MedicationRequest",
                    submittedBy: rx.doctorName || "Treating Physician",
                    provider: rx.facility || "Healthcare Facility",
                    date: rx.prescribedAt ? new Date(rx.prescribedAt).toISOString().split("T")[0] : "",
                    time: rx.prescribedAt ? new Date(rx.prescribedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "11:00 AM",
                    status: rx.status || "ACTIVE",
                    summary: `Medications prescribed: ${rx.medications?.map((m) => `${m.name} ${m.dosage}`).join("; ")}`,
                    clinicalData: { medications: rx.medications, instructions: rx.medications?.[0]?.instructions },
                    isDoctorReviewed: true,
                    raw: rx,
                });
            });
        }
        return list;
    }, [liveInfo]);
    // Filtered Unified Records
    const filteredRecords = useMemo(() => {
        return allUnifiedRecords
            .filter((rec) => {
            if (selectedCategory !== "ALL" && rec.category !== selectedCategory)
                return false;
            if (searchQuery.trim()) {
                const q = searchQuery.toLowerCase();
                const matchTitle = rec.title.toLowerCase().includes(q);
                const matchSubmitted = rec.submittedBy.toLowerCase().includes(q);
                const matchProvider = rec.provider.toLowerCase().includes(q);
                const matchSummary = rec.summary.toLowerCase().includes(q);
                if (!matchTitle && !matchSubmitted && !matchProvider && !matchSummary)
                    return false;
            }
            return true;
        })
            .sort((a, b) => {
            if (sortBy === "newest")
                return new Date(b.date).getTime() - new Date(a.date).getTime();
            return new Date(a.date).getTime() - new Date(b.date).getTime();
        });
    }, [allUnifiedRecords, selectedCategory, searchQuery, sortBy]);
    // Dedicated Laboratory Reports
    const labReports = useMemo(() => {
        return allUnifiedRecords.filter((r) => r.category === "DiagnosticReport");
    }, [allUnifiedRecords]);
    // Dedicated Doctor Reports
    const doctorReports = useMemo(() => {
        return allUnifiedRecords.filter((r) => r.category === "Encounter" || r.category === "Observation");
    }, [allUnifiedRecords]);
    const getAbnormalFlagBadge = (flag) => {
        const norm = (flag || "Normal").toLowerCase();
        if (norm.includes("crit")) {
            return (<span className="px-2 py-0.5 bg-red-50 text-red-800 font-bold border border-red-200 text-[10px] tracking-wide inline-flex items-center gap-1">
          <span className="w-1.5 h-1.5 rounded-full bg-red-600"/>
          CRITICAL
        </span>);
        }
        if (norm.includes("high") || norm.includes("borderline")) {
            return (<span className="px-2 py-0.5 bg-amber-50 text-amber-900 font-bold border border-amber-200 text-[10px] tracking-wide inline-flex items-center gap-1">
          <span className="w-1.5 h-1.5 rounded-full bg-amber-600"/>
          BORDERLINE
        </span>);
        }
        if (norm.includes("low")) {
            return (<span className="px-2 py-0.5 bg-sky-50 text-sky-800 font-bold border border-sky-200 text-[10px] tracking-wide">
          LOW
        </span>);
        }
        return (<span className="px-2 py-0.5 bg-emerald-50 text-emerald-800 font-bold border border-emerald-200 text-[10px] tracking-wide inline-flex items-center gap-1">
        <Check className="w-2.5 h-2.5 text-emerald-600"/>
        NORMAL
      </span>);
    };
    const getCategoryMeta = (cat) => {
        switch (cat) {
            case "DiagnosticReport":
                return { label: "Laboratory", icon: FlaskConical, color: "text-[#0F766E] bg-[#E4F1EE] border-[#0F766E]/25" };
            case "Encounter":
                return { label: "Consultation", icon: Stethoscope, color: "text-[#0F766E] bg-[#E4F1EE] border-[#0F766E]/25" };
            case "MedicationRequest":
                return { label: "Prescription", icon: Pill, color: "text-teal-900 bg-teal-50 border-teal-200" };
            case "DocumentReference":
                return { label: "Medical Report", icon: FileText, color: "text-[#0F766E] bg-[#F0F7F6] border-[#D0E5E1]" };
            case "Immunization":
                return { label: "Immunization", icon: Activity, color: "text-sky-900 bg-sky-50 border-sky-200" };
            default:
                return { label: cat, icon: FileText, color: "text-[#5C574F] bg-white border-[#D0E5E1]" };
        }
    };
    return (<div className="space-y-4 font-editorial-sans text-xs text-[#191817]">
      {/* 1. PATIENT IDENTITY SUMMARY HEADER                                        */}
      {/* ========================================================================= */}
      <div className="relative bg-white border border-[#D0E5E1] border-t-2 border-t-[#0F766E] p-5 sm:p-6 space-y-5">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-6">
          {/* Patient Details & Avatar */}
          <div className="flex items-start gap-4 sm:gap-5">
            <div className="relative shrink-0">
              <div className="w-14 h-14 bg-[#0F766E] text-white flex items-center justify-center font-semibold text-xl border border-[#0F766E] rounded-[2px]">
                {displayName.slice(0, 2).toUpperCase()}
              </div>
              <div className="absolute -bottom-1 -right-1 bg-emerald-600 text-white p-0.5 border border-white rounded-[2px]" title="Verified Digital Record">
                <Check className="w-3 h-3 stroke-[3]"/>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center gap-2.5 flex-wrap">
                <h1 className="text-xl sm:text-2xl lg:text-3xl font-editorial-serif font-bold text-[#191817] tracking-tight">
                  {displayName}
                </h1>
                <span className="text-[10px] font-semibold tracking-wider uppercase bg-emerald-50 text-emerald-800 px-2.5 py-0.5 border border-emerald-200/90 inline-flex items-center gap-1 shadow-2xs">
                  <ShieldCheck className="w-3 h-3 text-emerald-600"/>
                  Verified Patient
                </span>
                <span className="text-[10px] font-semibold tracking-wider uppercase bg-[#E4F1EE] text-[#0F766E] px-2.5 py-0.5 border border-[#0F766E]/25 inline-flex items-center gap-1 shadow-2xs">
                  <Activity className="w-3 h-3 text-[#0F766E]"/>
                  ABDM Linked
                </span>
                <span className="text-[10px] font-mono font-medium text-[#7A746B] bg-white/80 px-2 py-0.5 border border-[#D0E5E1] hidden sm:inline-block">
                  Unified EHR Active
                </span>
              </div>

              {/* Demographic Information Strip */}
              <div className="flex items-center gap-2.5 flex-wrap text-xs text-[#5C574F] pt-0.5">
                <span className="font-medium text-[#191817]">{user?.email || "patient@swaasthsaarthi.in"}</span>
                {user?.phone && (<>
                    <span className="text-[#B6D6D0]">•</span>
                    <span>{user.phone}</span>
                  </>)}
                {user?.gender && (<>
                    <span className="text-[#B6D6D0]">•</span>
                    <span>{user.gender}</span>
                  </>)}
                {user?.dateOfBirth && (<>
                    <span className="text-[#B6D6D0]">•</span>
                    <span className="font-mono">DOB: {user.dateOfBirth}</span>
                  </>)}
                {user?.facility && (<>
                    <span className="text-[#B6D6D0]">•</span>
                    <span className="text-[#0F766E] font-medium">{user.facility}</span>
                  </>)}
              </div>
            </div>
          </div>

          {/* Right Action Hub: Permanent Patient ID & Quick Trigger Buttons */}
          <div className="flex flex-col sm:flex-row xl:flex-row items-stretch sm:items-center gap-3 shrink-0">
            {/* Permanent Patient ID Vault Box */}
            <div className="bg-[#F8FBFA] border border-[#D0E5E1] rounded-[2px] px-4 py-2.5 flex items-center justify-between sm:justify-start gap-4">
              <div>
                <div className="text-[9px] font-mono font-bold text-[#7A746B] uppercase tracking-wider flex items-center gap-1">
                  <Lock className="w-2.5 h-2.5 text-[#0F766E]"/>
                  Permanent Patient ID
                </div>
                <div className="text-sm font-mono font-bold text-[#0F766E] tracking-wider mt-0.5">
                  {currentPatientId}
                </div>
              </div>

              <button type="button" onClick={() => handleCopyPid(currentPatientId)} className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold text-[#191817] bg-[#F0F7F6] hover:bg-white border border-[#B6D6D0] cursor-pointer transition-all shadow-2xs active:scale-95" title="Copy Patient ID to clipboard">
                {copiedPid ? (<>
                    <Check className="w-3.5 h-3.5 text-emerald-600"/>
                    <span className="text-emerald-700 font-bold">Copied</span>
                  </>) : (<>
                    <Copy className="w-3.5 h-3.5 text-[#5C574F]"/>
                    <span>Copy</span>
                  </>)}
              </button>
            </div>

            {/* Quick Actions Buttons */}
            <div className="flex items-center gap-2">
              <button type="button" onClick={onOpenUpload} className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#0F766E] hover:bg-[#0D655E] text-white text-xs font-semibold tracking-wide shadow-2xs transition-all cursor-pointer active:scale-98">
                <Upload className="w-3.5 h-3.5"/>
                <span>Upload Record</span>
              </button>

              <button type="button" onClick={() => onNavigateRoute("consents")} className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 bg-white hover:bg-[#F0F7F6] text-[#0F766E] border border-[#D0E5E1] text-xs font-semibold shadow-2xs transition-all cursor-pointer" title="Manage ABDM Consent Artifacts">
                <ShieldCheck className="w-3.5 h-3.5"/>
                <span className="hidden sm:inline">Consents</span>
              </button>
            </div>
          </div>
        </div>

        {/* ========================================================================= */}
        {/* Quick Metrics Strip (3 Core Sections Only)                                */}
        {/* ========================================================================= */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
          {/* 1. Lab Reports */}
          <div onClick={() => setActiveTab("labs")} className="p-3.5 bg-white border border-[#D0E5E1] hover:border-[#0F766E] hover:shadow-[0_4px_16px_rgba(15,118,110,0.08)] transition-all cursor-pointer group flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-mono tracking-wider text-[#6E685F] uppercase font-bold">
                Lab Reports
              </span>
              <div className="w-6 h-6 bg-[#E4F1EE] text-[#0F766E] group-hover:bg-[#0F766E] group-hover:text-white transition-colors flex items-center justify-center">
                <FlaskConical className="w-3.5 h-3.5"/>
              </div>
            </div>
            <div className="my-2">
              <span className="text-2xl sm:text-3xl font-editorial-serif font-bold text-[#191817] group-hover:text-[#0F766E] transition-colors block">
                {labReports.length}
              </span>
            </div>
            <div className="text-[10px] text-[#7A746B] flex items-center justify-between border-t border-[#D0E5E1]/60 pt-1.5">
              <span>Diagnostic Tests</span>
              <span className="text-[#0F766E] font-semibold opacity-0 group-hover:opacity-100 transition-opacity">Inspect →</span>
            </div>
          </div>

          {/* 2. Doctor Encounters */}
          <div onClick={() => setActiveTab("doctors")} className="p-3.5 bg-white border border-[#D0E5E1] hover:border-[#0F766E] hover:shadow-[0_4px_16px_rgba(15,118,110,0.08)] transition-all cursor-pointer group flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-mono tracking-wider text-[#6E685F] uppercase font-bold">
                Doctor Encounters
              </span>
              <div className="w-6 h-6 bg-[#E4F1EE] text-[#0F766E] group-hover:bg-[#0F766E] group-hover:text-white transition-colors flex items-center justify-center">
                <Stethoscope className="w-3.5 h-3.5"/>
              </div>
            </div>
            <div className="my-2">
              <span className="text-2xl sm:text-3xl font-editorial-serif font-bold text-[#191817] group-hover:text-[#0F766E] transition-colors block">
                {doctorReports.length}
              </span>
            </div>
            <div className="text-[10px] text-[#7A746B] flex items-center justify-between border-t border-[#D0E5E1]/60 pt-1.5">
              <span>Clinical Consults</span>
              <span className="text-[#0F766E] font-semibold opacity-0 group-hover:opacity-100 transition-opacity">Review →</span>
            </div>
          </div>

          {/* 3. Health Records */}
          <div onClick={() => setActiveTab("unified")} className="p-3.5 bg-white border border-[#D0E5E1] hover:border-[#0F766E] hover:shadow-[0_4px_16px_rgba(15,118,110,0.08)] transition-all cursor-pointer group flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-mono tracking-wider text-[#6E685F] uppercase font-bold">
                Health Records
              </span>
              <div className="w-6 h-6 bg-[#E4F1EE] text-[#0F766E] group-hover:bg-[#0F766E] group-hover:text-white transition-colors flex items-center justify-center">
                <FileText className="w-3.5 h-3.5"/>
              </div>
            </div>
            <div className="my-2">
              <span className="text-2xl sm:text-3xl font-editorial-serif font-bold text-[#191817] group-hover:text-[#0F766E] transition-colors block">
                {allUnifiedRecords.length}
              </span>
            </div>
            <div className="text-[10px] text-[#7A746B] flex items-center justify-between border-t border-[#D0E5E1]/60 pt-1.5">
              <span>All Types &amp; Uploads</span>
              <span className="text-[#0F766E] font-semibold opacity-0 group-hover:opacity-100 transition-opacity">Explore →</span>
            </div>
          </div>
        </div>
      </div>

      {/* Loading / Error Banner */}
      {loadingLiveInfo && (<div className="p-3 bg-[#F0F7F6] border border-[#D0E5E1] text-xs text-[#0F766E] font-medium flex items-center gap-2">
          <Clock className="w-3.5 h-3.5 animate-spin"/>
          <span>Synchronizing longitudinal health records from SwaasthSaarthi gateway...</span>
        </div>)}
      {liveInfoError && (<div className="p-3 bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0"/>
            <span>{liveInfoError}</span>
          </div>
          <Button type="button" variant="secondary" size="sm" onClick={loadPatientData}>
            Retry
          </Button>
        </div>)}

      {consentFeedback && (<div className="p-3 bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0"/>
            <span className="font-medium">{consentFeedback}</span>
          </div>
          <button type="button" onClick={() => setConsentFeedback(null)} className="text-emerald-700 hover:text-emerald-900 font-semibold cursor-pointer">
            Dismiss
          </button>
        </div>)}

      {pendingConsents.length > 0 && (<div className="bg-white border border-amber-300 border-l-4 border-l-amber-500 p-4 sm:p-5 space-y-3 shadow-[0_4px_20px_rgba(26,25,24,0.04)]">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-[#D0E5E1]">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-amber-600 shrink-0"/>
              <h3 className="text-sm font-editorial-serif font-bold text-[#191817]">
                Action Required: Pending Consent Request{pendingConsents.length > 1 ? "s" : ""} ({pendingConsents.length})
              </h3>
            </div>
            <button type="button" onClick={() => onNavigateRoute("consents")} className="text-xs font-semibold text-[#0F766E] hover:underline cursor-pointer text-left sm:text-right">
              Open Consent Manager &rarr;
            </button>
          </div>

          <div className="space-y-3">
            {pendingConsents.map((c) => {
                const docObj = typeof c.requesterDoctorId === "object" ? c.requesterDoctorId : null;
                const docName = docObj?.name || "Attending Physician";
                const isBusy = consentActionId === c.consentId;
                return (<div key={c.consentId} className="p-3.5 bg-[#F0F7F6] border border-[#D0E5E1] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[11px] font-bold px-2 py-0.5 bg-white border border-[#D0E5E1] text-[#191817]">
                        {c.consentId}
                      </span>
                      <span className="text-xs font-bold text-[#191817]">
                        Dr. {docName.replace(/^Dr\.\s*/i, "")}
                      </span>
                      {c.requesterFacility && (<span className="text-xs text-[#5C574F]">• {c.requesterFacility}</span>)}
                    </div>
                    <p className="text-xs text-[#5C574F]">
                      Purpose: <strong className="text-[#191817]">{c.purpose}</strong>
                    </p>
                    {Array.isArray(c.hiTypes) && c.hiTypes.length > 0 && (<div className="flex flex-wrap gap-1 pt-0.5">
                        {c.hiTypes.map((t) => (<span key={t} className="px-1.5 py-0.5 bg-white border border-[#D0E5E1] font-mono text-[10px] text-[#0F766E]">
                            {t}
                          </span>))}
                      </div>)}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <Button type="button" variant="primary" size="sm" disabled={isBusy} onClick={() => handleQuickConsentDecision(c.consentId, "approve")}>
                      {isBusy ? "Processing..." : "Approve Access"}
                    </Button>
                    <Button type="button" variant="danger" size="sm" disabled={isBusy} onClick={() => handleQuickConsentDecision(c.consentId, "deny")}>
                      Deny
                    </Button>
                    <Button type="button" variant="secondary" size="sm" onClick={() => onNavigateRoute("consents")}>
                      Review Scope
                    </Button>
                  </div>
                </div>);
            })}
          </div>
        </div>)}

      {/* ========================================================================= */}
      {/* 2. TAB NAVIGATION SWITCHER (3 CORE SECTIONS ONLY)                         */}
      {/* ========================================================================= */}
      <div className="w-full flex bg-white border border-[#D0E5E1] p-1.5 gap-1.5 overflow-x-auto scrollbar-thin shadow-2xs">
        {[
            { id: "labs", label: "Laboratory Reports", icon: FlaskConical, count: labReports.length },
            { id: "doctors", label: "Doctor Encounters", icon: Stethoscope, count: doctorReports.length },
            { id: "unified", label: "Health Records", icon: FileText, count: allUnifiedRecords.length },
        ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (<button key={tab.id} type="button" onClick={() => setActiveTab(tab.id)} className={`flex-1 min-w-fit flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold whitespace-nowrap cursor-pointer transition-all ${isActive
                    ? "bg-[#0F766E] text-white border border-[#0F766E] shadow-2xs"
                    : "bg-transparent text-[#5C574F] hover:bg-[#E4F1EE]/70 hover:text-[#0F766E] border border-transparent"}`}>
              <Icon className={`w-3.5 h-3.5 ${isActive ? "text-white" : "text-[#7A746B]"}`}/>
              <span>{tab.label}</span>
              {tab.count !== null && (<span className={`font-mono text-[10px] px-1.5 py-0.2 ${isActive ? "bg-white/20 text-white font-bold" : "bg-[#E4F1EE] text-[#0F766E] font-bold"}`}>
                  {tab.count}
                </span>)}
            </button>);
        })}
      </div>

      {/* ========================================================================= */}
      {/* SECTION 3: HEALTH RECORDS (WITH UPLOAD ANY OTHER REPORT)                  */}
      {/* ========================================================================= */}
      {activeTab === "unified" && (<div className="p-5 bg-white border border-[#D0E5E1] space-y-4 animate-fadeIn shadow-[0_4px_20px_rgba(15,118,110,0.04)]">
          {/* Header Title & Subtitle */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#D0E5E1]">
            <div>
              <h2 className="text-base font-editorial-serif font-bold text-[#191817]">
                Unified Medical Records Repository
              </h2>
              <p className="text-[11px] text-[#5C574F]">
                Longitudinal clinical history compiled across hospitals, diagnostic laboratories, and pharmacies.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono font-bold bg-[#F0F7F6] text-[#0F766E] px-2.5 py-1 border border-[#0F766E]/25">
                {filteredRecords.length} of {allUnifiedRecords.length} Records
              </span>
              <button type="button" onClick={onOpenUpload} className="px-3 py-1 bg-[#0F766E] hover:bg-[#0D655E] text-white text-xs font-semibold shadow-2xs transition-colors cursor-pointer flex items-center gap-1.5">
                <Upload className="w-3 h-3"/>
                <span>Upload Report</span>
              </button>
            </div>
          </div>

          {/* Search, Filter, Sort Controls */}
          <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between bg-[#F8FBFA] p-3 border border-[#D0E5E1]">
            <div className="relative flex-1 max-w-md">
              <input type="text" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Search by title, clinician, or facility" className="w-full pl-8 pr-3 py-2 text-xs border border-[#B6D6D0] bg-white text-[#191817] rounded-none focus:outline-none focus:ring-1 focus:ring-[#0F766E] focus:border-[#0F766E]"/>
              <Search className="w-3.5 h-3.5 text-[#7A746B] absolute left-2.5 top-2.5"/>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {/* Filter Category Pills */}
              <div className="flex items-center gap-1 overflow-x-auto scrollbar-none">
                {[
                { id: "ALL", label: "All" },
                { id: "DiagnosticReport", label: "Labs" },
                { id: "Encounter", label: "Consults" },
                { id: "MedicationRequest", label: "Rx" },
                { id: "DocumentReference", label: "Other Reports" },
                { id: "Immunization", label: "Immunizations" },
            ].map((chip) => (<button key={chip.id} type="button" onClick={() => setSelectedCategory(chip.id)} className={`px-2.5 py-1 text-[11px] font-semibold cursor-pointer transition-all border ${selectedCategory === chip.id
                    ? "bg-[#0F766E] text-white border-[#0F766E]"
                    : "bg-white text-[#5C574F] border-[#D0E5E1] hover:bg-[#E4F1EE]"}`}>
                    {chip.label}
                  </button>))}
              </div>

              <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} className="px-2.5 py-1.5 border border-[#B6D6D0] bg-white text-[#191817] text-xs font-medium rounded-none focus:outline-none focus:ring-1 focus:ring-[#0F766E]">
                <option value="newest">Newest First</option>
                <option value="oldest">Oldest First</option>
              </select>
            </div>
          </div>

          {/* Records List Table / Cards */}
          <div className="space-y-3">
            {filteredRecords.length === 0 ? (<div className="text-center py-12 text-[#7A746B] space-y-2.5 bg-[#F8FBFA] border border-[#D0E5E1]">
                <FileText className="w-9 h-9 mx-auto text-[#B6D6D0]"/>
                <p className="font-semibold text-xs text-[#191817]">
                  {allUnifiedRecords.length === 0 ? "No medical records on file yet." : "No medical records match your criteria."}
                </p>
                <p className="text-[11px] text-[#7A746B]">
                  {allUnifiedRecords.length === 0
                    ? "Upload any external diagnostic report, discharge summary, or medical document to your health vault."
                    : "Try clearing filters or search terms."}
                </p>
                <button type="button" onClick={onOpenUpload} className="mt-1 inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-[#0F766E] hover:bg-[#0D655E] text-white text-xs font-semibold transition-colors cursor-pointer">
                  <Upload className="w-3.5 h-3.5"/>
                  <span>Upload Medical Report</span>
                </button>
              </div>) : (filteredRecords.map((rec) => {
                const meta = getCategoryMeta(rec.category);
                const MetaIcon = meta.icon;
                return (<div key={rec.id} className="p-4 border border-[#D0E5E1] border-l-4 border-l-[#0F766E] bg-white hover:border-[#0F766E] hover:shadow-[0_4px_16px_rgba(15,118,110,0.06)] transition-all space-y-2.5 group">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-xs text-[#191817] group-hover:text-[#0F766E] transition-colors">
                          {rec.title}
                        </span>
                        <span className={`text-[10px] font-mono font-bold px-2 py-0.5 border ${meta.color} inline-flex items-center gap-1`}>
                          <MetaIcon className="w-3 h-3"/>
                          {meta.label}
                        </span>
                        {rec.isDoctorReviewed && (<span className="text-[10px] bg-emerald-50 text-emerald-800 px-2 py-0.5 border border-emerald-200 font-semibold flex items-center gap-1">
                            <Check className="w-2.5 h-2.5 text-emerald-600"/>
                            <span>Physician Validated</span>
                          </span>)}
                      </div>

                      <div className="flex items-center gap-2 font-mono text-[11px] text-[#7A746B] bg-[#F8FBFA] px-2 py-0.5 border border-[#D0E5E1]">
                        <span>{rec.date}</span>
                        <span>•</span>
                        <span>{rec.time}</span>
                      </div>
                    </div>

                    <p className="text-xs text-[#5C574F] leading-relaxed">{rec.summary}</p>

                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-2.5 border-t border-[#D0E5E1] text-[11px] text-[#5C574F]">
                      <div className="flex items-center gap-3 flex-wrap">
                        <span>Submitted by: <strong className="text-[#191817]">{rec.submittedBy}</strong></span>
                        <span className="text-[#B6D6D0]">•</span>
                        <span>Facility: <strong className="text-[#191817]">{rec.provider}</strong></span>
                        <span className="text-[#B6D6D0]">•</span>
                        <span>Status: <strong className="font-mono text-[#0F766E] uppercase">{rec.status}</strong></span>
                      </div>

                      <div className="flex items-center gap-2">
                        <button type="button" onClick={() => setActiveDetailRecord(rec)} className="px-3 py-1 bg-white hover:bg-[#F0F7F6] border border-[#B6D6D0] hover:border-[#0F766E] text-[#191817] text-xs font-semibold rounded-none cursor-pointer transition-colors shadow-2xs flex items-center gap-1">
                          <span>Inspect Record</span>
                          <ChevronRight className="w-3 h-3"/>
                        </button>
                      </div>
                    </div>
                  </div>);
            }))}
          </div>
        </div>)}

      {/* ========================================================================= */}
      {/* TAB 3: DEDICATED LABORATORY REPORTS                                       */}
      {/* ========================================================================= */}
      {activeTab === "labs" && (<div className="p-5 bg-white border border-[#D0E5E1] space-y-4 animate-fadeIn shadow-[0_4px_20px_rgba(26,25,24,0.04)]">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#D0E5E1]">
            <div>
              <h2 className="text-base font-editorial-serif font-bold text-[#191817]">
                Diagnostic Laboratory Reports
              </h2>
              <p className="text-[11px] text-[#5C574F]">
                Official laboratory test findings, abnormal flags, analyte reference ranges, and verified PDF reports.
              </p>
            </div>
            <span className="text-xs font-mono font-bold bg-[#F0F7F6] text-[#0F766E] px-2.5 py-1 border border-[#0F766E]/25 shrink-0">
              {labReports.length} Reports Verified
            </span>
          </div>

          <div className="space-y-4">
            {labReports.length === 0 ? (<div className="text-center py-12 text-[#7A746B] space-y-2 bg-[#F8FBFA] border border-[#D0E5E1]">
                <FlaskConical className="w-9 h-9 mx-auto text-[#B6D6D0]"/>
                <p className="font-semibold text-xs text-[#191817]">No diagnostic laboratory reports on file.</p>
                <p className="text-[11px] text-[#7A746B]">Diagnostic reports will be synced here when uploaded by accredited laboratories.</p>
              </div>) : (labReports.map((report) => {
                const reportObs = extractLabObservations(report.clinicalData, report);
                const reportCategory = report.clinicalData?.testCategory;
                const reportTech = report.clinicalData?.technicianName;
                const reportNotes = report.clinicalData?.notes;
                const reportAttachmentObj = report.clinicalData?.documentAttachment || report.documentAttachment;
                const reportAttachment = reportAttachmentObj?.title || report.clinicalData?.pdfAttachment;
                const reportAttachmentDataUrl = isSafeAttachmentDataUrl(reportAttachmentObj?.dataUrl)
                    ? reportAttachmentObj.dataUrl
                    : null;
                return (<div key={report.id} className="p-5 border border-[#D0E5E1] bg-white space-y-4 shadow-2xs">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#D0E5E1]">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-editorial-serif font-bold text-sm sm:text-base text-[#191817]">
                          {report.title}
                        </h3>
                        {reportCategory && (<span className="px-2 py-0.5 bg-[#F0F7F6] text-[#0F766E] font-mono font-bold text-[10px] border border-[#D0E5E1] uppercase">
                            {reportCategory}
                          </span>)}
                        <span className="px-2 py-0.5 bg-emerald-50 text-emerald-800 font-bold text-[10px] border border-emerald-200 uppercase tracking-wider flex items-center gap-1">
                          <Check className="w-2.5 h-2.5 text-emerald-600"/>
                          VERIFIED LAB REPORT
                        </span>
                      </div>
                      <div className="text-[11px] text-[#5C574F]">
                        Accredited Diagnostic Facility: <strong className="text-[#191817]">{report.provider}</strong> • Sample Date: <span className="font-mono font-bold text-[#0F766E]">{report.date}</span>
                        {reportTech ? <> • Technician: <strong className="text-[#191817]">{reportTech}</strong></> : null}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 flex-wrap">
                      <button type="button" onClick={() => setActiveDetailRecord(report)} className="flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-[#F0F7F6] text-[#191817] font-semibold border border-[#B6D6D0] hover:border-[#0F766E] rounded-none cursor-pointer text-xs shadow-2xs transition-colors">
                        <span>Inspect Full Report</span>
                        <ChevronRight className="w-3.5 h-3.5"/>
                      </button>
                      <button type="button" onClick={() => handleDownloadLabReport(report)} className="flex items-center gap-1.5 px-3.5 py-1.5 bg-[#0F766E] hover:bg-[#0D655E] text-white font-semibold border border-[#0F766E] rounded-none cursor-pointer text-xs shadow-2xs transition-colors">
                        <Download className="w-3.5 h-3.5"/>
                        <span>Download Report</span>
                      </button>
                    </div>
                  </div>

                  {/* Summary & Notes */}
                  <div className="p-3.5 bg-[#F8FBFA] border border-[#D0E5E1] space-y-1.5 text-xs">
                    <span className="text-[10px] text-[#7A746B] uppercase font-mono font-bold block">
                      Diagnostic Findings &amp; Impression
                    </span>
                    <p className="text-[#191817] leading-relaxed">
                      {report.summary || "Diagnostic report verified by laboratory."}
                    </p>
                    {reportNotes && reportNotes !== report.summary && (<p className="text-[#5C574F] text-[11px] pt-1 border-t border-[#D0E5E1]/70">
                        <strong className="text-[#191817]">Lab Notes:</strong> {reportNotes}
                      </p>)}
                  </div>

                  {/* Structured Laboratory Results Table */}
                  {reportObs.length > 0 && (<div className="overflow-x-auto border border-[#D0E5E1]">
                      <table className="w-full text-left border-collapse text-xs bg-white">
                        <thead>
                          <tr className="bg-[#F0F7F6] border-b border-[#D0E5E1] text-[#7A746B] uppercase font-mono text-[10px]">
                            <th className="py-2.5 px-3 font-bold">Analyte / Test Parameter</th>
                            <th className="py-2.5 px-3 font-bold">Observed Value</th>
                            <th className="py-2.5 px-3 font-bold">Unit</th>
                            <th className="py-2.5 px-3 font-bold">Biological Reference Range</th>
                            <th className="py-2.5 px-3 font-bold">Clinical Flag</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#D0E5E1] font-editorial-sans">
                          {reportObs.map((row, rIdx) => (<tr key={rIdx} className="hover:bg-[#F8FBFA]">
                              <td className="py-2.5 px-3 font-semibold text-[#191817]">
                                <div>{row.name}</div>
                                {row.code && <div className="text-[10px] font-mono text-[#7A746B]">{row.code}</div>}
                              </td>
                              <td className="py-2.5 px-3 font-mono font-bold text-[#191817]">{row.value}</td>
                              <td className="py-2.5 px-3 font-mono text-[#5C574F]">{row.unit || "—"}</td>
                              <td className="py-2.5 px-3 text-[#5C574F]">{row.referenceRange || "—"}</td>
                              <td className="py-2.5 px-3">{getAbnormalFlagBadge(row.interpretation)}</td>
                            </tr>))}
                        </tbody>
                      </table>
                    </div>)}

                  <div className="p-3.5 bg-[#F8FBFA] border border-[#D0E5E1] text-[11px] text-[#5C574F] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-3 flex-wrap">
                      <span>Reporting Facility: <strong className="text-[#191817]">{report.provider}</strong></span>
                      {reportAttachment && (<div className="inline-flex items-center gap-1.5 flex-wrap">
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-white border border-[#D0E5E1] font-mono text-[10px] text-[#0F766E]">
                            <Paperclip className="w-3 h-3"/>
                            {reportAttachment}
                          </span>
                          {reportAttachmentDataUrl && (<>
                              <button type="button" onClick={() => openDataUrlInNewTab(reportAttachmentDataUrl)} className="inline-flex items-center gap-1 px-2 py-0.5 bg-white hover:bg-[#F0F7F6] border border-[#B6D6D0] text-[#191817] font-semibold text-[10px] cursor-pointer">
                                <ExternalLink className="w-3 h-3 text-[#0F766E]"/>
                                Open File
                              </button>
                              <a href={reportAttachmentDataUrl} download={reportAttachment} className="inline-flex items-center gap-1 px-2 py-0.5 bg-[#0F766E] hover:bg-[#0D655E] text-white font-semibold text-[10px] border border-[#0F766E]">
                                <Download className="w-3 h-3"/>
                                Download File
                              </a>
                            </>)}
                        </div>)}
                    </div>
                    <span className="font-semibold text-[#191817]">Submitted by: {report.submittedBy}</span>
                  </div>
                </div>);
            }))}
          </div>
        </div>)}

      {/* ========================================================================= */}
      {/* TAB 4: DEDICATED DOCTOR REPORTS                                           */}
      {/* ========================================================================= */}
      {activeTab === "doctors" && (<div className="p-5 bg-white border border-[#D0E5E1] space-y-4 animate-fadeIn shadow-[0_4px_20px_rgba(26,25,24,0.04)]">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#D0E5E1]">
            <div>
              <h2 className="text-base font-editorial-serif font-bold text-[#191817]">
                Doctor Consultation &amp; Clinical Encounter Reports
              </h2>
              <p className="text-[11px] text-[#5C574F]">
                Formal medical consultations, physical examinations, diagnoses, clinical notes, and follow-up guidance.
              </p>
            </div>
            <span className="text-xs font-mono font-bold bg-[#F0F7F6] text-[#0F766E] px-2.5 py-1 border border-[#0F766E]/25 shrink-0">
              {doctorReports.length} Encounters
            </span>
          </div>

          <div className="space-y-4">
            {doctorReports.length === 0 ? (<div className="text-center py-12 text-[#7A746B] space-y-2 bg-[#F8FBFA] border border-[#D0E5E1]">
                <Stethoscope className="w-9 h-9 mx-auto text-[#B6D6D0]"/>
                <p className="font-semibold text-xs text-[#191817]">No doctor consultation reports on file.</p>
                <p className="text-[11px] text-[#7A746B]">Encounter summaries, diagnoses, and physician notes will appear here once recorded by your doctors.</p>
              </div>) : (doctorReports.map((report) => (<div key={report.id} className="p-5 border border-[#D0E5E1] bg-white space-y-4 shadow-2xs">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#D0E5E1]">
                    <div>
                      <h3 className="font-editorial-serif font-bold text-sm sm:text-base text-[#191817]">
                        {report.title}
                      </h3>
                      <div className="text-[11px] text-[#5C574F] mt-0.5">
                        Consultant: <strong className="text-[#191817]">{report.submittedBy}</strong> • Hospital: <strong className="text-[#191817]">{report.provider}</strong>
                      </div>
                    </div>
                    <div className="text-xs font-mono font-bold text-[#0F766E] bg-[#F0F7F6] px-3 py-1 border border-[#0F766E]/25">
                      Consultation Date: {report.date}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 text-xs">
                    <div className="p-4 bg-[#F8FBFA] border border-[#D0E5E1] space-y-1.5">
                      <span className="text-[10px] text-[#7A746B] uppercase font-mono font-bold block">
                        Clinical Findings &amp; Summary
                      </span>
                      <p className="text-[#191817] leading-relaxed">
                        {report.summary || "Clinical encounter recorded without preliminary findings note."}
                      </p>
                    </div>

                    <div className="p-4 bg-[#F0F7F6] border border-[#0F766E]/30 space-y-1.5">
                      <span className="text-[10px] text-[#0F766E] uppercase font-mono font-bold block">
                        Formal Clinical Diagnoses
                      </span>
                      <p className="text-[#191817] font-semibold leading-relaxed">
                        {report.clinicalData?.diagnosis ? String(report.clinicalData.diagnosis) : "Recorded in clinical encounter note"}
                      </p>
                    </div>
                  </div>

                  {report.clinicalData?.treatmentPlan && (<div className="p-4 bg-[#F8FBFA] border border-[#D0E5E1] space-y-1.5 text-xs">
                      <span className="text-[10px] text-[#7A746B] uppercase font-mono font-bold block">
                        Treatment Regimen &amp; Pharmacological Plan
                      </span>
                      <p className="text-[#5C574F] leading-relaxed">
                        {String(report.clinicalData.treatmentPlan)}
                      </p>
                    </div>)}

                  {Array.isArray(report.clinicalData?.prescribedMedicines) && report.clinicalData.prescribedMedicines.length > 0 && (<div className="p-4 bg-[#F0F7F6] border border-[#D0E5E1] space-y-2 text-xs">
                      <span className="text-[10px] text-[#0F766E] uppercase font-mono font-bold block">
                        Consultation Prescribed Medicines
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {report.clinicalData.prescribedMedicines.map((med, mIdx) => (<span key={mIdx} className="px-2.5 py-1 bg-white border border-[#D0E5E1] text-[11px] text-[#191817] font-medium">
                            <strong>{med.name}</strong>{med.dosage ? ` • ${med.dosage}` : ""}{med.frequency ? ` (${med.frequency})` : ""}
                          </span>))}
                      </div>
                    </div>)}

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between text-[11px] text-[#5C574F] pt-2 border-t border-[#D0E5E1] gap-2">
                    <span>Status: <strong className="text-[#191817] uppercase font-mono">{report.status}</strong></span>
                    <button type="button" onClick={() => setActiveDetailRecord(report)} className="text-[#0F766E] font-semibold hover:underline inline-flex items-center gap-1 cursor-pointer">
                      Inspect Encounter Record →
                    </button>
                  </div>
                </div>)))}
          </div>
        </div>)}

      {/* ========================================================================= */}
      {/* 3. RECORD DETAILS MODAL                                                   */}
      {/* ========================================================================= */}
      {activeDetailRecord && (<Dialog isOpen={!!activeDetailRecord} onClose={() => setActiveDetailRecord(null)} title={activeDetailRecord.title} description={`Record ID: ${activeDetailRecord.id} • Care Context: ${activeDetailRecord.raw?.careContextId || "—"}`} maxWidth="xl">
          <div className="space-y-4 font-editorial-sans text-xs">
            <ClinicalReportSections record={{
                ...activeDetailRecord,
                resourceType: activeDetailRecord.category,
                careContextId: activeDetailRecord.raw?.careContextId,
            }}/>

            <div className="flex justify-end gap-2 pt-3 border-t border-[#D0E5E1]">
              <Button type="button" variant="secondary" size="sm" className="rounded-none" onClick={() => setActiveDetailRecord(null)}>
                Close Record
              </Button>
            </div>
          </div>
        </Dialog>)}
    </div>);
};
export default DashboardView;
