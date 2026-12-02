import React, { useState, useRef } from "react";
import { Dialog } from "../ui/Dialog";
import { Button } from "../ui/Button";
import {
  UploadCloud,
  FileText,
  CheckCircle2,
  X,
} from "lucide-react";

interface UploadRecordModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (newRecord: {
    title: string;
    resourceType: "DiagnosticReport" | "Encounter" | "Immunization";
    provider: string;
    doctor: string;
    summary: string;
  }) => void;
}

interface FormErrors {
  title?: string;
  provider?: string;
  recordDate?: string;
}

export const UploadRecordModal: React.FC<UploadRecordModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
}) => {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [title, setTitle] = useState("");
  const [resourceType, setResourceType] = useState<"DiagnosticReport" | "Encounter" | "Immunization">("DiagnosticReport");
  const [provider, setProvider] = useState("");
  const [doctor, setDoctor] = useState("");
  const [recordDate, setRecordDate] = useState(new Date().toISOString().split("T")[0]);
  const [summary, setSummary] = useState("");
  const [errors, setErrors] = useState<FormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setSelectedFile(file);
      if (!title.trim()) {
        const cleanName = file.name
          .replace(/\.[^/.]+$/, "")
          .replace(/[_-]/g, " ")
          .trim();
        setTitle(cleanName.charAt(0).toUpperCase() + cleanName.slice(1));
        setErrors((prev) => ({ ...prev, title: undefined }));
      }
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      setSelectedFile(file);
      if (!title.trim()) {
        const cleanName = file.name
          .replace(/\.[^/.]+$/, "")
          .replace(/[_-]/g, " ")
          .trim();
        setTitle(cleanName.charAt(0).toUpperCase() + cleanName.slice(1));
        setErrors((prev) => ({ ...prev, title: undefined }));
      }
    }
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
  };

  const handleRemoveFile = () => {
    setSelectedFile(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const validate = (): boolean => {
    const nextErrors: FormErrors = {};
    if (!title.trim()) {
      nextErrors.title = "This field is required.";
    }
    if (!provider.trim()) {
      nextErrors.provider = "This field is required.";
    }
    if (recordDate) {
      const parsed = new Date(recordDate);
      if (Number.isNaN(parsed.getTime()) || parsed > new Date(Date.now() + 86400000)) {
        nextErrors.recordDate = "The selected date is invalid.";
      }
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setIsSubmitting(true);
    setTimeout(() => {
      setIsSubmitting(false);
      setSubmitted(true);
      setTimeout(() => {
        onSuccess({
          title: title.trim(),
          resourceType,
          provider: provider.trim(),
          doctor: doctor.trim() || "Attending Physician",
          summary: summary.trim() || "Clinical document added to patient health timeline.",
        });
        setSubmitted(false);
        setSelectedFile(null);
        setTitle("");
        setProvider("");
        setDoctor("");
        setSummary("");
        setErrors({});
        onClose();
      }, 650);
    }, 400);
  };

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      title="Upload Health Record"
      description="Add a diagnostic report, consultation summary, or immunization document."
      maxWidth="lg"
      footer={
        <>
          <Button
            type="button"
            variant="secondary"
            size="md"
            onClick={onClose}
            disabled={isSubmitting}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="primary"
            size="md"
            onClick={handleSubmit}
            isLoading={isSubmitting}
          >
            {submitted ? "Saved" : "Upload Record"}
          </Button>
        </>
      }
    >
      {submitted ? (
        <div className="py-10 flex flex-col items-center justify-center text-center space-y-2.5">
          <div className="w-11 h-11 bg-[#F0F7F6] border border-[#D0E5E1] rounded-[2px] flex items-center justify-center">
            <CheckCircle2 className="w-6 h-6 text-[#0F766E]" />
          </div>
          <h4 className="text-base font-semibold text-[#0F172A]">
            Record Uploaded
          </h4>
          <p className="text-xs text-[#64748B] max-w-xs">
            The document has been added to your health timeline.
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {/* File Upload Dropzone */}
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.png,.jpg,.jpeg,.doc,.docx"
            onChange={handleFileChange}
            className="hidden"
          />

          {!selectedFile ? (
            <div
              onClick={() => fileInputRef.current?.click()}
              onDrop={handleDrop}
              onDragOver={handleDragOver}
              className="border border-dashed border-[#CBD5E1] hover:border-[#0F766E] py-4 px-4 text-center bg-[#F8FBFA] hover:bg-[#F0F7F6]/60 transition-colors cursor-pointer group rounded-[2px]"
            >
              <div className="w-9 h-9 bg-white border border-[#D0E5E1] group-hover:border-[#0F766E] text-[#0F766E] transition-colors flex items-center justify-center mx-auto mb-2 rounded-[2px]">
                <UploadCloud className="w-4 h-4" />
              </div>
              <span className="text-xs font-medium text-[#0F172A] block">
                Drop file here or <span className="text-[#0F766E] underline">browse</span>
              </span>
              <span className="text-[11px] text-[#64748B] block mt-0.5">
                PDF, JPG, PNG, or DOCX (max 10 MB)
              </span>
            </div>
          ) : (
            <div className="flex items-center justify-between p-3 bg-[#F8FBFA] border border-[#D0E5E1] rounded-[2px]">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 bg-white border border-[#D0E5E1] text-[#0F766E] flex items-center justify-center shrink-0 rounded-[2px]">
                  <FileText className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="font-medium text-xs text-[#0F172A] truncate">{selectedFile.name}</p>
                  <p className="text-[11px] text-[#64748B]">
                    {(selectedFile.size / 1024 / 1024).toFixed(2)} MB
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleRemoveFile}
                className="p-1.5 text-[#64748B] hover:text-[#DC2626] hover:bg-white border border-transparent hover:border-[#D0E5E1] rounded-[2px] transition-colors cursor-pointer shrink-0"
                aria-label="Remove selected file"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Document Title */}
          <div>
            <label htmlFor="upload-record-title" className="ss-label">
              Document Title <span className="text-red-600">*</span>
            </label>
            <input
              id="upload-record-title"
              type="text"
              required
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (errors.title) setErrors((prev) => ({ ...prev, title: undefined }));
              }}
              placeholder="Document name"
              className={`ss-input ${errors.title ? "border-red-400 focus:border-red-600 focus:ring-red-600/15" : ""}`}
            />
            {errors.title && <p role="alert" className="ss-error">{errors.title}</p>}
          </div>

          {/* Record Type & Hospital/Facility */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="upload-record-type" className="ss-label">
                Record Type <span className="text-red-600">*</span>
              </label>
              <select
                id="upload-record-type"
                value={resourceType}
                onChange={(e) => setResourceType(e.target.value as "DiagnosticReport" | "Encounter" | "Immunization")}
                className="ss-select cursor-pointer"
              >
                <option value="DiagnosticReport">Laboratory &amp; Diagnostic Report</option>
                <option value="Encounter">Consultation / Encounter</option>
                <option value="Immunization">Vaccination &amp; Immunization</option>
              </select>
            </div>

            <div>
              <label htmlFor="upload-record-provider" className="ss-label">
                Hospital / Clinic Facility <span className="text-red-600">*</span>
              </label>
              <input
                id="upload-record-provider"
                type="text"
                required
                value={provider}
                onChange={(e) => {
                  setProvider(e.target.value);
                  if (errors.provider) setErrors((prev) => ({ ...prev, provider: undefined }));
                }}
                placeholder="Healthcare facility name"
                className={`ss-input ${errors.provider ? "border-red-400 focus:border-red-600 focus:ring-red-600/15" : ""}`}
              />
              {errors.provider && <p role="alert" className="ss-error">{errors.provider}</p>}
            </div>
          </div>

          {/* Doctor Name & Document Date */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="upload-record-doctor" className="ss-label">
                Doctor / Clinician <span className="text-[#64748B] font-normal">(Optional)</span>
              </label>
              <input
                id="upload-record-doctor"
                type="text"
                value={doctor}
                onChange={(e) => setDoctor(e.target.value)}
                placeholder="Clinician name"
                className="ss-input"
              />
            </div>

            <div>
              <label htmlFor="upload-record-date" className="ss-label">
                Document Date
              </label>
              <input
                id="upload-record-date"
                type="date"
                value={recordDate}
                onChange={(e) => {
                  setRecordDate(e.target.value);
                  if (errors.recordDate) setErrors((prev) => ({ ...prev, recordDate: undefined }));
                }}
                className={`ss-input ${errors.recordDate ? "border-red-400 focus:border-red-600 focus:ring-red-600/15" : ""}`}
              />
              {errors.recordDate && <p role="alert" className="ss-error">{errors.recordDate}</p>}
            </div>
          </div>

          {/* Notes / Summary */}
          <div>
            <label htmlFor="upload-record-summary" className="ss-label">
              Notes or Summary <span className="text-[#64748B] font-normal">(Optional)</span>
            </label>
            <textarea
              id="upload-record-summary"
              rows={3}
              placeholder="Add clinical notes or summary"
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              className="ss-textarea resize-y min-h-[76px]"
            />
          </div>
        </form>
      )}
    </Dialog>
  );
};

export default UploadRecordModal;
