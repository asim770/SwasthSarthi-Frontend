import React, { useState, useEffect } from "react";
import { Dialog } from "../ui/Dialog";
import { Button } from "../ui/Button";
import {
  Stethoscope,
  Plus,
  Trash2,
  AlertCircle,
  CheckCircle2,
  Pill,
  FlaskConical,
} from "lucide-react";
import { createDoctorConsultation } from "../../api/client";
import type { DoctorConsultationInput } from "../../types/api";

interface DoctorConsultationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  defaultPatientId?: string;
}

interface MedicineItem {
  name: string;
  dosage: string;
  frequency: string;
  durationDays: number;
  instructions: string;
}

export const DoctorConsultationModal: React.FC<DoctorConsultationModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  defaultPatientId = "",
}) => {
  const [patientId, setPatientId] = useState<string>(defaultPatientId);

  useEffect(() => {
    if (defaultPatientId) {
      setPatientId(defaultPatientId);
    }
  }, [defaultPatientId, isOpen]);

  const [consultationDate, setConsultationDate] = useState<string>(
    new Date().toISOString().split("T")[0]
  );
  const [symptoms, setSymptoms] = useState<string>("");
  const [clinicalFindings, setClinicalFindings] = useState<string>("");
  const [diagnosis, setDiagnosis] = useState<string>("");
  const [treatmentPlan, setTreatmentPlan] = useState<string>("");
  
  // Prescribed Medicines list (empty by default)
  const [medicines, setMedicines] = useState<MedicineItem[]>([]);

  // Recommended Tests list (empty by default)
  const [tests, setTests] = useState<string[]>([]);
  const [newTestInput, setNewTestInput] = useState<string>("");

  const [followUpDate, setFollowUpDate] = useState<string>("");
  const [clinicalNotes, setClinicalNotes] = useState<string>("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const resetForm = () => {
    setSymptoms("");
    setClinicalFindings("");
    setDiagnosis("");
    setTreatmentPlan("");
    setMedicines([]);
    setTests([]);
    setNewTestInput("");
    setFollowUpDate("");
    setClinicalNotes("");
    setError(null);
    setSuccess(false);
  };

  React.useEffect(() => {
    if (defaultPatientId) {
      setPatientId(defaultPatientId);
    }
  }, [defaultPatientId]);

  const handleAddMedicine = () => {
    setMedicines((prev) => [
      ...prev,
      {
        name: "",
        dosage: "",
        frequency: "Once daily",
        durationDays: 14,
        instructions: "",
      },
    ]);
  };

  const handleRemoveMedicine = (index: number) => {
    setMedicines((prev) => prev.filter((_, i) => i !== index));
  };

  const handleMedicineChange = (
    index: number,
    field: keyof MedicineItem,
    val: string | number
  ) => {
    setMedicines((prev) =>
      prev.map((med, i) => (i === index ? { ...med, [field]: val } : med))
    );
  };

  const handleAddTest = () => {
    if (!newTestInput.trim()) return;
    setTests((prev) => [...prev, newTestInput.trim()]);
    setNewTestInput("");
  };

  const handleRemoveTest = (index: number) => {
    setTests((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!patientId.trim()) {
      setError("Patient ID is required.");
      return;
    }
    if (!diagnosis.trim()) {
      setError("Clinical diagnosis is required.");
      return;
    }
    if (!treatmentPlan.trim()) {
      setError("Treatment plan is required.");
      return;
    }

    setLoading(true);

    try {
      const validMedicines = medicines
        .filter((m) => m.name.trim())
        .map((m) => ({
          name: m.name.trim(),
          dosage: m.dosage.trim(),
          frequency: m.frequency.trim(),
          durationDays: Number(m.durationDays) || 30,
          instructions: m.instructions.trim(),
        }));

      const payload: DoctorConsultationInput = {
        patientId: patientId.trim(),
        consultationDate,
        symptoms: symptoms.trim(),
        clinicalFindings: clinicalFindings.trim(),
        diagnosis: diagnosis.trim(),
        treatmentPlan: treatmentPlan.trim(),
        prescribedMedicines: validMedicines.length > 0 ? validMedicines : undefined,
        recommendedTests: tests.length > 0 ? tests : undefined,
        followUpDate: followUpDate || undefined,
        clinicalNotes: clinicalNotes.trim() || undefined,
      };

      await createDoctorConsultation(payload);

      setSuccess(true);
      setTimeout(() => {
        onSuccess();
        onClose();
        resetForm();
      }, 1500);
    } catch (err: any) {
      setError(
        err.message || "Failed to record consultation report. Please check authorization."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog
      isOpen={isOpen}
      onClose={() => {
        resetForm();
        onClose();
      }}
      title="Add Doctor Consultation Report"
      description="Record clinical findings, diagnoses, e-prescriptions, and recommended tests linked to the patient's unique Patient ID."
      maxWidth="xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4 font-sans text-xs">
        {error && (
          <div className="p-3 bg-red-50 border border-red-300 text-red-900 rounded-none flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div className="p-3 bg-emerald-50 border border-emerald-300 text-emerald-900 rounded-none flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>Consultation report and unified records saved successfully!</span>
          </div>
        )}

        {/* Patient ID and Consultation Date */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 bg-[#F8FBFA] border border-[#D0E5E1] rounded-[2px]">
          <div>
            <label className="ss-label">
              Patient ID <span className="text-red-600">*</span>
            </label>
            <input
              type="text"
              required
              value={patientId}
              onChange={(e) => setPatientId(e.target.value)}
              placeholder="Patient ID"
              className="ss-input font-mono font-semibold"
            />
          </div>

          <div>
            <label className="ss-label">
              Consultation Date <span className="text-red-600">*</span>
            </label>
            <input
              type="date"
              required
              value={consultationDate}
              onChange={(e) => setConsultationDate(e.target.value)}
              className="ss-input"
            />
          </div>
        </div>

        {/* Symptoms & Clinical Findings */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="ss-label">
              Symptoms / Presenting Complaints <span className="text-red-600">*</span>
            </label>
            <textarea
              required
              rows={2}
              value={symptoms}
              onChange={(e) => setSymptoms(e.target.value)}
              placeholder="Reported symptoms"
              className="ss-textarea"
            />
          </div>

          <div>
            <label className="ss-label">
              Clinical Findings / Vitals <span className="text-red-600">*</span>
            </label>
            <textarea
              required
              rows={2}
              value={clinicalFindings}
              onChange={(e) => setClinicalFindings(e.target.value)}
              placeholder="Examination findings and vitals"
              className="ss-textarea"
            />
          </div>
        </div>

        {/* Diagnosis & Treatment Plan */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="ss-label">
              Diagnosis / Clinical Assessment <span className="text-red-600">*</span>
            </label>
            <input
              type="text"
              required
              value={diagnosis}
              onChange={(e) => setDiagnosis(e.target.value)}
              placeholder="Primary diagnosis"
              className="ss-input font-semibold"
            />
          </div>

          <div>
            <label className="ss-label">
              Treatment Plan <span className="text-red-600">*</span>
            </label>
            <input
              type="text"
              required
              value={treatmentPlan}
              onChange={(e) => setTreatmentPlan(e.target.value)}
              placeholder="Treatment plan"
              className="ss-input"
            />
          </div>
        </div>

        {/* Prescribed Medicines Section */}
        <div className="border border-[#D0E5E1] rounded-[2px] p-3.5 bg-white space-y-2.5">
          <div className="flex items-center justify-between pb-2 border-b border-[#D0E5E1]">
            <div className="flex items-center gap-1.5 font-medium text-[#0F172A] text-xs">
              <Pill className="w-3.5 h-3.5 text-[#0F766E]" />
              <span>Prescribed Medications</span>
            </div>
            <button
              type="button"
              onClick={handleAddMedicine}
              className="flex items-center gap-1 px-2.5 py-1 bg-[#F0F7F6] hover:bg-[#D0E5E1] text-[#0F766E] border border-[#D0E5E1] rounded-[2px] text-xs font-medium cursor-pointer"
            >
              <Plus className="w-3 h-3" />
              <span>Add Medicine</span>
            </button>
          </div>

          {medicines.length === 0 ? (
            <div className="py-2 text-center text-[#64748B] text-xs bg-[#F8FBFA] border border-dashed border-[#D0E5E1] rounded-[2px]">
              No medications added. Select &ldquo;Add Medicine&rdquo; to prescribe a drug.
            </div>
          ) : (
            medicines.map((med, index) => (
              <div
                key={index}
                className="grid grid-cols-1 sm:grid-cols-12 gap-2 p-2.5 bg-[#F8FBFA] border border-[#D0E5E1] rounded-[2px] items-center"
              >
                <div className="sm:col-span-3">
                  <input
                    type="text"
                    placeholder="Medication name"
                    value={med.name}
                    onChange={(e) => handleMedicineChange(index, "name", e.target.value)}
                    className="ss-input font-medium"
                  />
                </div>
                <div className="sm:col-span-2">
                  <input
                    type="text"
                    placeholder="Dosage"
                    value={med.dosage}
                    onChange={(e) => handleMedicineChange(index, "dosage", e.target.value)}
                    className="ss-input"
                  />
                </div>
                <div className="sm:col-span-3">
                  <input
                    type="text"
                    placeholder="Frequency"
                    value={med.frequency}
                    onChange={(e) => handleMedicineChange(index, "frequency", e.target.value)}
                    className="ss-input"
                  />
                </div>
                <div className="sm:col-span-3">
                  <input
                    type="text"
                    placeholder="Instructions"
                    value={med.instructions}
                    onChange={(e) => handleMedicineChange(index, "instructions", e.target.value)}
                    className="ss-input"
                  />
                </div>
                <div className="sm:col-span-1 text-center">
                  <button
                    type="button"
                    onClick={() => handleRemoveMedicine(index)}
                    className="text-[#64748B] hover:text-red-700 p-1 cursor-pointer"
                    aria-label="Remove medication"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Recommended Laboratory Tests */}
        <div className="border border-[#D0E5E1] rounded-[2px] p-3.5 bg-white space-y-2">
          <div className="flex items-center justify-between pb-2 border-b border-[#D0E5E1]">
            <div className="flex items-center gap-1.5 font-medium text-[#0F172A] text-xs">
              <FlaskConical className="w-3.5 h-3.5 text-[#0F766E]" />
              <span>Recommended Diagnostic Orders</span>
            </div>
          </div>

          <div className="flex gap-2">
            <input
              type="text"
              placeholder="Diagnostic test name"
              value={newTestInput}
              onChange={(e) => setNewTestInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  handleAddTest();
                }
              }}
              className="ss-input flex-1"
            />
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={handleAddTest}
            >
              Add Test
            </Button>
          </div>

          {tests.length === 0 ? (
            <div className="py-1 text-[#64748B] text-xs">
              No diagnostic tests ordered.
            </div>
          ) : (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {tests.map((testName, i) => (
                <span
                  key={i}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#F0F7F6] border border-[#D0E5E1] rounded-[2px] text-[#0F766E] text-xs font-medium"
                >
                  <span>{testName}</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveTest(i)}
                    className="text-[#0F766E] hover:text-red-700 cursor-pointer font-semibold"
                    aria-label={`Remove ${testName}`}
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Follow-up Date and Clinical Notes */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="ss-label">
              Follow-Up Date <span className="text-[#64748B] font-normal">(Optional)</span>
            </label>
            <input
              type="date"
              value={followUpDate}
              onChange={(e) => setFollowUpDate(e.target.value)}
              className="ss-input"
            />
          </div>

          <div>
            <label className="ss-label">
              Clinical Notes <span className="text-[#64748B] font-normal">(Optional)</span>
            </label>
            <input
              type="text"
              value={clinicalNotes}
              onChange={(e) => setClinicalNotes(e.target.value)}
              placeholder="Clinical notes and precautions"
              className="ss-input"
            />
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2 border-t border-[#D0E5E1]">
          <Button
            type="button"
            variant="secondary"
            size="md"
            onClick={onClose}
            className="rounded-none"
          >
            Cancel
          </Button>
          <Button
            type="submit"
            variant="primary"
            size="md"
            isLoading={loading}
            className="rounded-none"
            rightIcon={<Stethoscope className="w-4 h-4" />}
          >
            Submit Consultation Report
          </Button>
        </div>
      </form>
    </Dialog>
  );
};
