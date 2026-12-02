import React, { useState, useEffect } from "react";
import { Dialog } from "../ui/Dialog";
import { Button } from "../ui/Button";
import { FlaskConical, Plus, Trash2, AlertCircle, CheckCircle2, FileCheck2, Upload, X, } from "lucide-react";
import { uploadDirectLabReport } from "../../api/client";
import { useAuth } from "../../context/AuthContext";
const MAX_ATTACHMENT_BYTES = 4 * 1024 * 1024;
const ALLOWED_ATTACHMENT_TYPES = new Set([
    "application/pdf",
    "image/png",
    "image/jpeg",
    "image/jpg",
    "image/webp",
]);
export const DirectLabUploadModal = ({ isOpen, onClose, onSuccess, defaultPatientId = "", defaultLabName = "", }) => {
    const { user } = useAuth();
    const [patientId, setPatientId] = useState(defaultPatientId);
    const [testName, setTestName] = useState("");
    const [testCategory, setTestCategory] = useState("");
    const [testDate, setTestDate] = useState(new Date().toISOString().split("T")[0]);
    const [technicianName, setTechnicianName] = useState(user?.name || "");
    const [laboratoryName, setLaboratoryName] = useState(defaultLabName || user?.facility || user?.organizationName || user?.name || "");
    const [notes, setNotes] = useState("");
    const [attachmentTitle, setAttachmentTitle] = useState("");
    const [attachmentFile, setAttachmentFile] = useState(null);
    const [results, setResults] = useState([
        {
            name: "",
            value: "",
            unit: "mg/dL",
            referenceRange: "",
            interpretation: "Normal",
        },
    ]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [success, setSuccess] = useState(false);
    // Reset form to blank when opened so lab technician can manually enter fresh records
    useEffect(() => {
        if (isOpen) {
            setPatientId(defaultPatientId || "");
            setTestName("");
            setTestCategory("");
            setTestDate(new Date().toISOString().split("T")[0]);
            setTechnicianName(user?.name || "");
            setLaboratoryName(defaultLabName || user?.facility || user?.organizationName || user?.name || "");
            setNotes("");
            setAttachmentTitle("");
            setAttachmentFile(null);
            setResults([
                {
                    name: "",
                    value: "",
                    unit: "mg/dL",
                    referenceRange: "",
                    interpretation: "Normal",
                },
            ]);
            setError(null);
            setSuccess(false);
        }
    }, [isOpen, defaultPatientId, defaultLabName, user]);
    const handleAddResult = () => {
        setResults((prev) => [
            ...prev,
            {
                name: "",
                value: "",
                unit: "mg/dL",
                referenceRange: "",
                interpretation: "Normal",
            },
        ]);
    };
    const handleRemoveResult = (index) => {
        setResults((prev) => {
            const updated = prev.filter((_, i) => i !== index);
            return updated.length > 0
                ? updated
                : [
                    {
                        name: "",
                        value: "",
                        unit: "mg/dL",
                        referenceRange: "",
                        interpretation: "Normal",
                    },
                ];
        });
    };
    const handleResultChange = (index, field, val) => {
        setResults((prev) => prev.map((row, i) => (i === index ? { ...row, [field]: val } : row)));
    };
    const handleSubmit = async (e) => {
        e.preventDefault();
        setError(null);
        if (!patientId.trim()) {
            setError("Patient ID is required.");
            return;
        }
        if (!testName.trim()) {
            setError("Test name is required.");
            return;
        }
        const validResults = results.filter((r) => r.name.trim() && r.value.trim());
        if (validResults.length === 0) {
            setError("Please add at least one test measurement with a parameter name and result value.");
            return;
        }
        setLoading(true);
        try {
            const formattedResults = validResults.map((r, idx) => ({
                code: r.code || `PARAM-${idx + 1}`,
                name: r.name.trim(),
                value: isNaN(Number(r.value)) ? r.value.trim() : Number(r.value),
                unit: r.unit.trim() || undefined,
                referenceRange: r.referenceRange.trim() || undefined,
                interpretation: r.interpretation || "Normal",
            }));
            const payload = {
                patientId: patientId.trim(),
                testName: testName.trim(),
                testCategory: testCategory.trim() || "Diagnostic",
                testDate,
                observations: formattedResults,
                technicianName: technicianName.trim() || undefined,
                laboratoryName: laboratoryName.trim() || undefined,
                notes: notes.trim() || undefined,
                pdfAttachment: attachmentTitle.trim() || attachmentFile?.title || undefined,
                documentAttachment: attachmentFile
                    ? {
                        ...attachmentFile,
                        title: attachmentTitle.trim() || attachmentFile.title,
                    }
                    : attachmentTitle.trim()
                        ? {
                            title: attachmentTitle.trim(),
                            mimeType: "application/pdf",
                        }
                        : undefined,
            };
            await uploadDirectLabReport(payload);
            setSuccess(true);
            setTimeout(() => {
                onSuccess();
                onClose();
                setSuccess(false);
            }, 1500);
        }
        catch (err) {
            setError(err instanceof Error ? err.message : "Failed to upload laboratory report. Please check authorization.");
        }
        finally {
            setLoading(false);
        }
    };
    return (<Dialog isOpen={isOpen} onClose={onClose} title="Upload Diagnostic Laboratory Report" description="Upload structured clinical test observations, units, reference ranges, and abnormal flags linked to a unique Patient ID." maxWidth="xl">
      <form onSubmit={handleSubmit} className="space-y-4 font-sans text-xs">
        {error && (<div className="p-3 bg-red-50 border border-red-300 text-red-900 rounded-none flex items-center gap-2 font-mono">
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0"/>
            <span>{error}</span>
          </div>)}

        {success && (<div className="p-3 bg-emerald-50 border border-emerald-300 text-emerald-900 rounded-none flex items-center gap-2 font-mono">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0"/>
            <span>Laboratory report submitted and added to patient medical records!</span>
          </div>)}

        {/* Patient ID and Test Information */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3.5 bg-[#F8FBFA] border border-[#D0E5E1] rounded-[2px]">
          <div>
            <label className="ss-label">
              Patient ID <span className="text-red-600">*</span>
            </label>
            <input type="text" required value={patientId} onChange={(e) => setPatientId(e.target.value)} placeholder="Patient ID" className="ss-input font-mono font-semibold"/>
          </div>

          <div>
            <label className="ss-label">
              Test Name <span className="text-red-600">*</span>
            </label>
            <input type="text" required value={testName} onChange={(e) => setTestName(e.target.value)} placeholder="Test name" className="ss-input font-medium"/>
          </div>

          <div>
            <label className="ss-label">
              Test Category <span className="text-[#64748B] font-normal">(Optional)</span>
            </label>
            <input type="text" value={testCategory} onChange={(e) => setTestCategory(e.target.value)} placeholder="Test category" className="ss-input"/>
          </div>
        </div>

        {/* Date, Technician, Lab Name */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="ss-label">
              Test Date <span className="text-red-600">*</span>
            </label>
            <input type="date" required value={testDate} onChange={(e) => setTestDate(e.target.value)} className="ss-input"/>
          </div>

          <div>
            <label className="ss-label">
              Laboratory Name <span className="text-[#64748B] font-normal">(Optional)</span>
            </label>
            <input type="text" value={laboratoryName} onChange={(e) => setLaboratoryName(e.target.value)} placeholder="Laboratory name" className="ss-input"/>
          </div>

          <div>
            <label className="ss-label">
              Technician Name <span className="text-[#64748B] font-normal">(Optional)</span>
            </label>
            <input type="text" value={technicianName} onChange={(e) => setTechnicianName(e.target.value)} placeholder="Technician name" className="ss-input"/>
          </div>
        </div>

        {/* Structured Results Table */}
        <div className="border border-[#D0E5E1] rounded-[2px] p-3.5 bg-white space-y-2.5">
          <div className="flex items-center justify-between pb-2 border-b border-[#D0E5E1]">
            <div className="flex items-center gap-1.5 font-medium text-[#0F172A] text-xs">
              <FlaskConical className="w-3.5 h-3.5 text-[#0F766E]"/>
              <span>Observation Measurements</span>
            </div>
            <button type="button" onClick={handleAddResult} className="flex items-center gap-1 px-2.5 py-1 bg-[#0F766E] text-white rounded-[2px] text-xs font-medium hover:bg-[#0D655E] cursor-pointer">
              <Plus className="w-3 h-3"/>
              <span>Add Parameter</span>
            </button>
          </div>

          <div className="space-y-2">
            {results.map((row, index) => (<div key={index} className="grid grid-cols-1 sm:grid-cols-12 gap-2 p-2.5 bg-[#F8FBFA] border border-[#D0E5E1] rounded-[2px] items-center">
                <div className="sm:col-span-3">
                  <input type="text" placeholder="Parameter" value={row.name} onChange={(e) => handleResultChange(index, "name", e.target.value)} className="ss-input font-medium"/>
                </div>
                <div className="sm:col-span-2">
                  <input type="text" placeholder="Result" value={row.value} onChange={(e) => handleResultChange(index, "value", e.target.value)} className="ss-input font-mono font-medium"/>
                </div>
                <div className="sm:col-span-2">
                  <input type="text" placeholder="Unit" value={row.unit} onChange={(e) => handleResultChange(index, "unit", e.target.value)} className="ss-input"/>
                </div>
                <div className="sm:col-span-3">
                  <input type="text" placeholder="Reference range" value={row.referenceRange} onChange={(e) => handleResultChange(index, "referenceRange", e.target.value)} className="ss-input"/>
                </div>
                <div className="sm:col-span-1">
                  <select value={row.interpretation} onChange={(e) => handleResultChange(index, "interpretation", e.target.value)} className="ss-select px-1.5 text-[11px] font-medium">
                    <option value="Normal">Normal</option>
                    <option value="Borderline High">Borderline</option>
                    <option value="High">High</option>
                    <option value="Low">Low</option>
                    <option value="Critical">Critical</option>
                  </select>
                </div>
                <div className="sm:col-span-1 text-center">
                  <button type="button" onClick={() => handleRemoveResult(index)} className="text-red-500 hover:text-red-700 p-1 cursor-pointer" aria-label="Remove parameter">
                    <Trash2 className="w-3.5 h-3.5"/>
                  </button>
                </div>
              </div>))}
          </div>
        </div>

        {/* Report Notes & Attachment */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="ss-label">
              Clinical Report Notes <span className="text-[#64748B] font-normal">(Optional)</span>
            </label>
            <input type="text" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Clinical notes and method" className="ss-input"/>
          </div>

          <div>
            <label className="ss-label">
              Report Document <span className="text-[#64748B] font-normal">(PDF/Image, max 4 MB, Optional)</span>
            </label>
            <div className="flex items-center gap-2">
              <input type="text" value={attachmentTitle} onChange={(e) => setAttachmentTitle(e.target.value)} placeholder="Attachment filename" className="ss-input font-mono flex-1"/>
              {attachmentFile && (<button type="button" onClick={() => {
                setAttachmentFile(null);
                setAttachmentTitle("");
            }} className="shrink-0 h-9 px-2.5 bg-white border border-[#CBD5E1] text-[#64748B] hover:text-red-600 rounded-[2px] flex items-center gap-1 text-xs cursor-pointer" title="Clear selected file">
                  <X className="w-3.5 h-3.5"/>
                </button>)}
              <label className="shrink-0 h-9 flex items-center gap-1 text-xs bg-[#0F766E] text-white px-3 rounded-[2px] font-medium cursor-pointer hover:bg-[#0D655E] transition-colors">
                <Upload className="w-3.5 h-3.5"/>
                <span>Browse</span>
                <input type="file" accept=".pdf,.png,.jpg,.jpeg,.webp" className="hidden" onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (!file)
                return;
            const mime = file.type || (file.name.toLowerCase().endsWith(".pdf") ? "application/pdf" : "");
            if (!ALLOWED_ATTACHMENT_TYPES.has(mime.toLowerCase())) {
                setError("Only PDF, PNG, JPG, or WEBP report attachments are supported.");
                return;
            }
            if (file.size > MAX_ATTACHMENT_BYTES) {
                setError("Report attachment must be 4 MB or smaller.");
                return;
            }
            setError(null);
            setAttachmentTitle(file.name);
            const reader = new FileReader();
            reader.onload = () => {
                if (typeof reader.result === "string") {
                    setAttachmentFile({
                        title: file.name,
                        mimeType: mime,
                        size: file.size,
                        dataUrl: reader.result,
                    });
                }
            };
            reader.readAsDataURL(file);
        }}/>
              </label>
            </div>
            {attachmentFile && (<p className="mt-1 text-[10px] font-mono text-[#0F766E]">
                Attached: {attachmentFile.title} ({Math.max(1, Math.round(attachmentFile.size / 1024))} KB)
              </p>)}
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2 border-t border-[#D0E5E1]">
          <Button type="button" variant="secondary" size="md" onClick={onClose} className="rounded-none">
            Cancel
          </Button>
          <Button type="submit" variant="primary" size="md" isLoading={loading} className="rounded-none" rightIcon={<FileCheck2 className="w-4 h-4"/>}>
            Upload Laboratory Report
          </Button>
        </div>
      </form>
    </Dialog>);
};
