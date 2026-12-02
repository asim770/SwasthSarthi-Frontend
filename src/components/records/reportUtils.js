/**
 * Shared formatting and normalization helpers for clinical and laboratory reports.
 */
const SAFE_ATTACHMENT_DATA_URL_REGEX = /^data:(application\/pdf|image\/(?:png|jpeg|jpg|webp));base64,[A-Za-z0-9+/=]+$/i;

export function isSafeAttachmentDataUrl(url) {
    return typeof url === "string" && SAFE_ATTACHMENT_DATA_URL_REGEX.test(url.trim());
}

export function openDataUrlInNewTab(dataUrl) {
    if (!isSafeAttachmentDataUrl(dataUrl) || typeof window === "undefined")
        return;
    const commaIndex = dataUrl.indexOf(",");
    if (commaIndex === -1)
        return;
    const header = dataUrl.slice(0, commaIndex);
    const base64 = dataUrl.slice(commaIndex + 1);
    const mimeMatch = header.match(/^data:([^;]+);base64$/i);
    const mimeType = mimeMatch ? mimeMatch[1] : "application/pdf";
    const binary = window.atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
    }
    const blob = new Blob([bytes], { type: mimeType });
    const blobUrl = URL.createObjectURL(blob);
    window.open(blobUrl, "_blank", "noopener,noreferrer");
    setTimeout(() => URL.revokeObjectURL(blobUrl), 60_000);
}

export function cleanDisplay(str) {
    if (!str && str !== 0)
        return "";
    return String(str)
        .replace(/&amp;/g, "&")
        .replace(/&quot;/g, '"')
        .replace(/&#039;/g, "'")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">");
}

export function formatFieldLabel(key) {
    return String(key || "")
        .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
        .replace(/[_-]+/g, " ")
        .replace(/^\w/, (c) => c.toUpperCase());
}

/**
 * Extracts normalized discrete laboratory observations from varied record/clinicalData shapes.
 */
export function extractLabObservations(source, fallbackRecord) {
    const data = source && typeof source === "object" ? source : {};
    const candidates = [
        data.observations,
        data.results,
        fallbackRecord?.observations,
        fallbackRecord?.results,
    ];
    const rawList = candidates.find((arr) => Array.isArray(arr) && arr.length > 0) || [];
    return rawList
        .filter((item) => item && typeof item === "object")
        .map((item) => ({
        name: cleanDisplay(item.name || item.test || item.parameter || item.analyte || item.code || "Parameter"),
        code: item.code ? cleanDisplay(item.code) : "",
        value: item.value !== undefined && item.value !== null ? cleanDisplay(item.value) : "—",
        unit: item.unit ? cleanDisplay(item.unit) : "—",
        referenceRange: cleanDisplay(item.referenceRange || item.refRange || "") || "—",
        interpretation: cleanDisplay(item.interpretation || item.flag || item.status || "Normal"),
    }));
}
