import { API_BASE_URL } from "./config";
export class ApiError extends Error {
    code;
    status;
    details;
    constructor(message, status, code = "API_ERROR", details) {
        super(message);
        this.name = "ApiError";
        this.status = status;
        this.code = code;
        this.details = details;
    }
}
// In-memory anti-CSRF token storage (never storing session tokens or passwords in localStorage/sessionStorage)
let memoryCsrfToken = null;
export function setCsrfToken(token) {
    memoryCsrfToken = token;
}
export function getCsrfToken() {
    return memoryCsrfToken;
}
/**
 * Standard typed fetch wrapper for SwasthSaarthi API with credentials: "include" and CSRF verification
 */
export async function apiRequest(endpoint, options = {}) {
    const url = `${API_BASE_URL}${endpoint.startsWith("/") ? endpoint : `/${endpoint}`}`;
    const headers = new Headers(options.headers || {});
    if (!headers.has("Content-Type") && !(options.body instanceof FormData)) {
        headers.set("Content-Type", "application/json");
    }
    headers.set("Accept", "application/json");
    // Attach anti-CSRF token for state-changing HTTP methods
    const method = (options.method || "GET").toUpperCase();
    if (["POST", "PUT", "PATCH", "DELETE"].includes(method) && memoryCsrfToken) {
        headers.set("x-csrf-token", memoryCsrfToken);
    }
    try {
        const response = await fetch(url, {
            ...options,
            credentials: "include", // Ensures HttpOnly cookies are attached across localhost ports
            headers,
        });
        const body = await response.json().catch(() => ({
            success: false,
            timestamp: new Date().toISOString(),
            error: {
                code: "INVALID_JSON_RESPONSE",
                message: `Server returned HTTP ${response.status}`,
            },
        }));
        if (!response.ok || !body.success) {
            throw new ApiError(body.error?.message || `Request failed with HTTP status ${response.status}`, response.status, body.error?.code || "HTTP_ERROR", body.error?.details);
        }
        return body.data;
    }
    catch (err) {
        if (err instanceof ApiError) {
            throw err;
        }
        throw new ApiError(err instanceof Error ? err.message : "Failed to connect to SwasthSaarthi API Gateway", 0, "NETWORK_ERROR");
    }
}
/**
 * Fetch health status from /api/v1/health
 */
export async function checkSystemHealth() {
    return apiRequest("/health");
}
/**
 * Fetch supported OTP delivery channels from /api/v1/auth/channels
 */
export async function fetchDeliveryChannels() {
    return apiRequest("/auth/channels");
}
/**
 * Step 1: Create an OTP challenge (SMS, Email, or Mock) for simulated ABHA login
 */
export async function createAuthChallenge(identifier, channel, contact) {
    return apiRequest("/auth/challenge", {
        method: "POST",
        body: JSON.stringify({ identifier, channel, contact }),
    });
}
/**
 * Step 2: Verify OTP and establish server-managed session
 */
export async function verifyAuthOtp(challengeId, otp) {
    const data = await apiRequest("/auth/verify", {
        method: "POST",
        body: JSON.stringify({ challengeId, otp }),
    });
    if (data.csrfToken) {
        setCsrfToken(data.csrfToken);
    }
    return data;
}
/**
 * Register a new patient account with email & password, assigning a unique Patient ID
 */
export async function signUpPatient(payload) {
    const data = await apiRequest("/auth/signup", {
        method: "POST",
        body: JSON.stringify(payload),
    });
    if (data.csrfToken) {
        setCsrfToken(data.csrfToken);
    }
    return data;
}
/**
 * Sign in using Patient ID or registered email + password
 */
export async function loginWithPassword(identifier, password) {
    const data = await apiRequest("/auth/login", {
        method: "POST",
        body: JSON.stringify({ identifier, password }),
    });
    if (data.csrfToken) {
        setCsrfToken(data.csrfToken);
    }
    return data;
}
/**
 * Retrieve current authenticated user profile and refresh CSRF token
 */
export async function fetchCurrentUser() {
    const data = await apiRequest("/auth/me");
    if (data.csrfToken) {
        setCsrfToken(data.csrfToken);
    }
    return data;
}
/**
 * Fast session check on application startup
 */
export async function checkSessionStatus() {
    return apiRequest("/auth/session");
}
/**
 * Logout and clear server session
 */
export async function logoutUser() {
    const res = await apiRequest("/auth/logout", {
        method: "POST",
    });
    setCsrfToken(null);
    return res;
}
/**
 * Development-only: fetch delivered mock OTP via isolated test channel
 */
export async function fetchMockDevOtp(challengeId) {
    return apiRequest(`/auth/mock-otp?challengeId=${encodeURIComponent(challengeId)}`);
}
/**
 * Fetch Google OAuth public configuration (Client ID and status)
 */
export async function fetchGoogleConfig() {
    return apiRequest("/auth/google");
}
/**
 * Sign in or register using Google OAuth (ID token credential or authorization code)
 */
export async function authenticateWithGoogle(params) {
    const data = await apiRequest("/auth/google", {
        method: "POST",
        body: JSON.stringify(params),
    });
    if (data.csrfToken) {
        setCsrfToken(data.csrfToken);
    }
    return data;
}
export async function loginWithGoogle(credential) {
    return authenticateWithGoogle({ credential, mode: "login" });
}
export async function registerWithGoogle(credential) {
    return authenticateWithGoogle({ credential, mode: "register" });
}
export async function registerUser(payload) {
    return apiRequest("/auth/signup", {
        method: "POST",
        body: JSON.stringify(payload),
    });
}
/**
 * Register a new patient account with manual details
 */
export async function registerPatient(payload) {
    return registerUser({ ...payload, role: "patient" });
}
/**
 * Verify email OTP to activate a newly registered patient account
 */
export async function verifyEmailOtp(payload) {
    const data = await apiRequest("/auth/verify-email", {
        method: "POST",
        body: JSON.stringify(payload),
    });
    if (data.csrfToken) {
        setCsrfToken(data.csrfToken);
    }
    return data;
}
/**
 * Resend email verification code
 */
export async function resendEmailVerification(payload) {
    return apiRequest("/auth/resend-verification", {
        method: "POST",
        body: JSON.stringify(payload),
    });
}
/**
 * Request password reset OTP for a Patient ID or registered email
 */
export async function forgotPassword(identifier) {
    return apiRequest("/auth/forgot-password", {
        method: "POST",
        body: JSON.stringify({ identifier }),
    });
}
/**
 * Complete password reset using verified OTP and new password
 */
export async function resetPassword(payload) {
    return apiRequest("/auth/reset-password", {
        method: "POST",
        body: JSON.stringify(payload),
    });
}
/**
 * Change password from authenticated session
 */
export async function changePassword(payload) {
    return apiRequest("/auth/change-password", {
        method: "POST",
        body: JSON.stringify(payload),
    });
}
/**
 * Link Google account to existing logged-in patient
 */
export async function linkGoogleAccount(payload) {
    return apiRequest("/auth/link-google", {
        method: "POST",
        body: JSON.stringify(payload),
    });
}
/**
 * Fetch clinical health records (DAL-authorized)
 */
export async function fetchHealthRecords(params) {
    const query = new URLSearchParams();
    if (params?.patientId)
        query.set("patientId", params.patientId);
    if (params?.resourceType)
        query.set("resourceType", params.resourceType);
    const qs = query.toString();
    return apiRequest(`/records${qs ? `?${qs}` : ""}`);
}
/**
 * Fetch electronic consent artefacts for principal with optional status filter
 */
export async function fetchConsents(statusFilter) {
    const qs = statusFilter && statusFilter !== "ALL" ? `?status=${encodeURIComponent(statusFilter)}` : "";
    return apiRequest(`/consents${qs}`);
}
/**
 * Fetch a single consent artefact by ID
 */
export async function fetchConsentById(consentId) {
    return apiRequest(`/consents/${encodeURIComponent(consentId)}`);
}
/**
 * Create a new consent request (Doctor only)
 */
export async function createConsentRequest(data) {
    return apiRequest("/consents", {
        method: "POST",
        body: JSON.stringify(data),
    });
}
/**
 * Approve pending consent request (Patient only)
 */
export async function approveConsent(consentId, data) {
    return apiRequest(`/consents/${encodeURIComponent(consentId)}/approve`, {
        method: "POST",
        body: JSON.stringify(data || {}),
    });
}
/**
 * Deny pending consent request (Patient only)
 */
export async function denyConsent(consentId, reason) {
    return apiRequest(`/consents/${encodeURIComponent(consentId)}/deny`, {
        method: "POST",
        body: JSON.stringify({ reason }),
    });
}
/**
 * Revoke active consent (Patient only)
 */
export async function revokeConsent(consentId, reason) {
    return apiRequest(`/consents/${encodeURIComponent(consentId)}/revoke`, {
        method: "POST",
        body: JSON.stringify({ reason }),
    });
}
/**
 * Fetch decision history for a consent artefact
 */
export async function fetchConsentHistory(consentId) {
    return apiRequest(`/consents/${encodeURIComponent(consentId)}/history`);
}
/**
 * Fetch patients discoverable by practitioner with optional search query
 */
export async function fetchDiscoverablePatients(searchQuery) {
    const endpoint = searchQuery && searchQuery.trim()
        ? `/patients?query=${encodeURIComponent(searchQuery.trim())}`
        : "/patients";
    return apiRequest(endpoint);
}
/**
 * Fetch patients consulted or treated by the logged-in doctor
 */
export async function fetchDoctorTreatedPatients() {
    return apiRequest("/doctor/treated-patients");
}
/**
 * Fetch patient profile by MongoDB ID or unique Patient ID (PID-XXXXXXXX)
 */
export async function fetchPatientProfile(idOrPatientId) {
    return apiRequest(`/patients/${encodeURIComponent(idOrPatientId)}`);
}
/**
 * Fetch patient profile explicitly by unique Patient ID
 */
export async function fetchPatientByPatientId(patientId) {
    return apiRequest(`/patients/by-patient-id/${encodeURIComponent(patientId)}`);
}
/**
 * Comprehensive: Fetch all patient info, records, consents, and orders by Patient ID
 */
export async function fetchPatientComprehensiveInfo(idOrPatientId) {
    return apiRequest(`/patients/${encodeURIComponent(idOrPatientId)}/info`);
}
/**
 * Fetch laboratory orders assigned to facility (alias)
 */
export async function fetchLabOrders() {
    return apiRequest("/laboratory/orders");
}
/**
 * Admin: list user accounts with pagination, debounced search, role and status filtering
 */
export async function fetchAdminUsers(params) {
    const query = new URLSearchParams();
    if (params?.page)
        query.append("page", String(params.page));
    if (params?.limit)
        query.append("limit", String(params.limit));
    if (params?.role && params.role !== "ALL")
        query.append("role", params.role);
    if (params?.status && params.status !== "ALL")
        query.append("status", params.status);
    if (params?.search && params.search.trim())
        query.append("search", params.search.trim());
    const qStr = query.toString();
    return apiRequest(`/admin/users${qStr ? `?${qStr}` : ""}`);
}
/**
 * Admin: update user account status (active/suspended)
 */
export async function updateAdminUserStatus(userId, isActive) {
    return apiRequest(`/admin/users/${encodeURIComponent(userId)}`, {
        method: "PATCH",
        body: JSON.stringify({ isActive }),
    });
}
/**
 * Admin: fetch security audit logs
 */
export async function fetchAdminAudit() {
    return apiRequest("/admin/audit");
}
/**
 * Admin: fetch operational overview statistics
 */
export async function fetchAdminOverview() {
    return apiRequest("/admin/overview");
}
/**
 * Fetch longitudinal patient timeline records
 */
export async function fetchTimelineRecords(params) {
    const query = new URLSearchParams();
    if (params.patientId)
        query.set("patientId", params.patientId);
    if (params.resourceType && params.resourceType !== "ALL")
        query.set("resourceType", params.resourceType);
    if (params.fromDate)
        query.set("fromDate", params.fromDate);
    if (params.toDate)
        query.set("toDate", params.toDate);
    if (params.search)
        query.set("search", params.search);
    if (params.sourceInstitution)
        query.set("sourceInstitution", params.sourceInstitution);
    const qs = query.toString();
    return apiRequest(`/records/timeline${qs ? `?${qs}` : ""}`);
}
/**
 * Discover linked ABDM care contexts for patient
 */
export async function fetchCareContexts(patientId) {
    return apiRequest(`/records/care-contexts?patientId=${encodeURIComponent(patientId)}`);
}
/**
 * Initiate a scoped ABDM health data transfer from a participating institution
 */
export async function initiateAbdmTransfer(data) {
    return apiRequest("/records/transfer", {
        method: "POST",
        body: JSON.stringify(data),
    });
}
/**
 * Check status of a transfer job
 */
export async function fetchTransferStatus(transferId) {
    return apiRequest(`/records/transfer/${encodeURIComponent(transferId)}`);
}
/**
 * Retrieve authorized FHIR R4 Bundle
 */
export async function fetchFhirBundle(bundleId) {
    return apiRequest(`/records/fhir/${encodeURIComponent(bundleId)}`);
}
// ==========================================
// LABORATORY API ENDPOINTS
// ==========================================
export async function fetchLaboratoryOrders(status) {
    const query = status && status !== "ALL" ? `?status=${encodeURIComponent(status)}` : "";
    return apiRequest(`/laboratory/orders${query}`);
}
export async function fetchLaboratoryOrder(id) {
    return apiRequest(`/laboratory/orders/${encodeURIComponent(id)}`);
}
export async function createLaboratoryOrder(data) {
    return apiRequest("/laboratory/orders", {
        method: "POST",
        body: JSON.stringify(data),
    });
}
export async function submitDiagnosticReport(orderId, data) {
    return apiRequest(`/laboratory/orders/${encodeURIComponent(orderId)}/report`, {
        method: "POST",
        body: JSON.stringify(data),
    });
}
export async function fetchLaboratorySubmittedReports() {
    return apiRequest("/laboratory/reports");
}
// ==========================================
// PHARMACY API ENDPOINTS
// ==========================================
export async function fetchPrescriptions(status) {
    const query = status && status !== "ALL" ? `?status=${encodeURIComponent(status)}` : "";
    return apiRequest(`/pharmacy/prescriptions${query}`);
}
export async function fetchPrescription(id) {
    return apiRequest(`/pharmacy/prescriptions/${encodeURIComponent(id)}`);
}
export async function createPrescription(data) {
    return apiRequest("/pharmacy/prescriptions", {
        method: "POST",
        body: JSON.stringify(data),
    });
}
export async function recordDispensation(prescriptionId, data) {
    return apiRequest(`/pharmacy/prescriptions/${encodeURIComponent(prescriptionId)}/dispense`, {
        method: "POST",
        body: JSON.stringify(data),
    });
}
export async function fetchDispensingHistory() {
    return apiRequest("/pharmacy/dispenses");
}
export async function fetchInstitutions(params) {
    const query = new URLSearchParams();
    if (params?.type && params.type !== "ALL")
        query.append("type", params.type);
    if (params?.status && params.status !== "ALL")
        query.append("status", params.status);
    if (params?.search)
        query.append("search", params.search);
    const qStr = query.toString();
    return apiRequest(`/admin/institutions${qStr ? `?${qStr}` : ""}`);
}
export async function registerInstitution(data) {
    return apiRequest("/admin/institutions", {
        method: "POST",
        body: JSON.stringify(data),
    });
}
export async function reviewInstitution(id, data) {
    return apiRequest(`/admin/institutions/${encodeURIComponent(id)}/review`, {
        method: "POST",
        body: JSON.stringify(data),
    });
}
export async function fetchPractitionerVerifications(params) {
    const query = new URLSearchParams();
    if (params?.role && params.role !== "ALL")
        query.append("role", params.role);
    if (params?.status && params.status !== "ALL")
        query.append("status", params.status);
    if (params?.search)
        query.append("search", params.search);
    const qStr = query.toString();
    return apiRequest(`/admin/practitioners${qStr ? `?${qStr}` : ""}`);
}
export async function reviewPractitioner(id, data) {
    return apiRequest(`/admin/practitioners/${encodeURIComponent(id)}/review`, {
        method: "POST",
        body: JSON.stringify(data),
    });
}
export async function verifyAuditChain(fromSequence, toSequence) {
    const query = new URLSearchParams();
    if (fromSequence)
        query.append("from", String(fromSequence));
    if (toSequence)
        query.append("to", String(toSequence));
    const qStr = query.toString();
    return apiRequest(`/admin/audit/verify${qStr ? `?${qStr}` : ""}`);
}
// ==========================================
// PATIENT ACCESS HISTORY API
// ==========================================
export async function fetchPatientAccessHistory() {
    return apiRequest("/patients/access-history");
}
// ==========================================
// NOTIFICATIONS API ENDPOINTS
// ==========================================
export async function fetchNotifications(params) {
    const query = new URLSearchParams();
    if (params?.page)
        query.append("page", String(params.page));
    if (params?.limit)
        query.append("limit", String(params.limit));
    if (params?.unreadOnly)
        query.append("unreadOnly", "true");
    const qStr = query.toString();
    return apiRequest(`/notifications${qStr ? `?${qStr}` : ""}`);
}
export async function fetchUnreadNotificationCount() {
    return apiRequest("/notifications/unread-count");
}
export async function markNotificationRead(id) {
    return apiRequest(`/notifications/${encodeURIComponent(id)}/read`, {
        method: "PATCH",
    });
}
export async function markAllNotificationsRead() {
    return apiRequest("/notifications/mark-all-read", {
        method: "POST",
    });
}
export async function deleteNotificationItem(id) {
    return apiRequest(`/notifications/${encodeURIComponent(id)}`, {
        method: "DELETE",
    });
}
// ==========================================
// ROLE-BASED HEALTHCARE SYSTEM ENDPOINTS
// ==========================================
/**
 * Doctor/Lab/Pharmacy: Search patient by unique Patient ID (returns minimal identification data)
 */
export async function searchPatientByPatientId(patientId) {
    return apiRequest(`/patients/${encodeURIComponent(patientId)}`);
}
/**
 * Doctor: Request medical records consent for a patient
 */
export async function requestDoctorConsent(data) {
    const payload = {
        patientId: data.patientId,
        hiTypes: data.hiTypes,
        expireDurationDays: data.expireDurationDays ?? 30,
        purpose: data.purpose || "Clinical review, diagnosis, and treatment follow-up",
        dateRangeFrom: data.dateRangeFrom ||
            new Date(Date.now() - 5 * 365 * 86400000).toISOString(),
        dateRangeTo: data.dateRangeTo || new Date(Date.now() + 365 * 86400000).toISOString(),
    };
    return apiRequest("/consents", {
        method: "POST",
        body: JSON.stringify(payload),
    });
}
/**
 * Doctor: Add consultation report with diagnosis, prescription, and lab recommendations
 */
export async function createDoctorConsultation(data) {
    return apiRequest("/records/consultations", {
        method: "POST",
        body: JSON.stringify(data),
    });
}
/**
 * Doctor: Update patient health assessment observations
 */
export async function createHealthAssessment(data) {
    return apiRequest("/records/assessments", {
        method: "POST",
        body: JSON.stringify(data),
    });
}
/**
 * Laboratory: Upload direct structured diagnostic test report
 */
export async function uploadDirectLabReport(data) {
    return apiRequest("/laboratory/reports", {
        method: "POST",
        body: JSON.stringify(data),
    });
}
/**
 * Pharmacy: Submit direct medication dispensing record
 */
export async function dispenseMedicationDirect(data) {
    return apiRequest("/pharmacy/dispenses", {
        method: "POST",
        body: JSON.stringify(data),
    });
}
/**
 * Patient / Authorized Clinician: Create & persist a health record
 */
export async function createHealthRecord(data) {
    return apiRequest("/records", {
        method: "POST",
        body: JSON.stringify(data),
    });
}
