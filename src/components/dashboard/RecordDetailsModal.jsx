import React from "react";
import { Dialog } from "../ui/Dialog";
import { Badge } from "../ui/Badge";
import { Button } from "../ui/Button";
import { ClinicalReportSections } from "../records/FhirResourceModal";
export const RecordDetailsModal = ({ record, onClose }) => {
    if (!record)
        return null;
    const getBadgeVariant = (type) => {
        switch (type) {
            case "DiagnosticReport":
                return "info";
            case "Encounter":
                return "teal";
            case "Immunization":
                return "success";
            case "MedicationRequest":
                return "warning";
            default:
                return "neutral";
        }
    };
    const recordIdDisplay = record.recordId || record.id || "—";
    const careContextDisplay = record.careContextId || "—";
    return (<Dialog isOpen={Boolean(record)} onClose={onClose} title={record.title} description={`Record ID: ${recordIdDisplay} • Care Context: ${careContextDisplay}`} maxWidth="xl" footer={<Button variant="primary" size="sm" onClick={onClose}>
          Close
        </Button>}>
      <div className="space-y-4 font-editorial-sans">
        {/* Meta Header */}
        <div className="flex flex-wrap items-center gap-2 pb-3 border-b border-[#D0E5E1]">
          <Badge variant={getBadgeVariant(record.resourceType)} size="md">
            {record.resourceType}
          </Badge>
          <Badge variant={record.status === "final" || record.status === "completed" ? "success" : "neutral"} size="md" dot>
            Status: {record.status}
          </Badge>
          {record.careContextId && (<span className="text-xs text-[#7A746B] font-mono ml-auto">
              Care Context: {record.careContextId}
            </span>)}
        </div>

        <ClinicalReportSections record={record}/>
      </div>
    </Dialog>);
};
