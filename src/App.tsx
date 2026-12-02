import { useState, useEffect, useCallback, useRef } from "react";
import { GlassNavbar } from "./components/layout/GlassNavbar";
import { type NavigationRoute } from "./components/layout/navigation";
import { DashboardView } from "./components/dashboard/DashboardView";
import { PlaceholderView } from "./components/views/PlaceholderView";
import { ConsentManagementView } from "./components/consents/ConsentManagementView";
import { PatientTimelineView } from "./components/records/PatientTimelineView";
import { LaboratoryDashboardView } from "./components/laboratory/LaboratoryDashboardView";
import { PharmacyDashboardView } from "./components/pharmacy/PharmacyDashboardView";
import { PatientAccessHistoryView } from "./components/access/PatientAccessHistoryView";
import { NotificationListView } from "./components/notifications/NotificationListView";
import { AdminManagementView } from "./components/admin/AdminManagementView";
import { RecordDetailsModal } from "./components/dashboard/RecordDetailsModal";
import { UploadRecordModal } from "./components/dashboard/UploadRecordModal";
import { ConsentDetailsModal } from "./components/dashboard/ConsentDetailsModal";
import { HealthDiagnosticsModal } from "./components/dashboard/HealthDiagnosticsModal";
import { LoginModal } from "./components/auth/LoginModal";
import { LandingView } from "./components/landing/LandingView";
import { DoctorDashboardView } from "./components/doctor/DoctorDashboardView";
import { useAuth } from "./context/AuthContext";
import { checkSystemHealth } from "./api/client";
import type { HealthCheckData } from "./types/api";
import {
  SYNTHETIC_RECORDS,
  SYNTHETIC_CONSENTS,
  type SyntheticHealthRecord,
  type SyntheticConsent,
} from "./data/syntheticData";

export default function App() {
  const { user, checkSession, isAuthenticated, isLoading } = useAuth();

  // Navigation State - defaults to landing page unless URL matches /dashboard
  const [currentRoute, setCurrentRoute] = useState<NavigationRoute>(() => {
    if (typeof window !== "undefined") {
      const urlParams = new URLSearchParams(window.location.search);
      if (urlParams.get("login") === "success" || window.location.pathname === "/dashboard") {
        return "dashboard";
      }
    }
    return "landing";
  });

  // Auth Modal State
  const [isLoginModalOpen, setIsLoginModalOpen] = useState<boolean>(() => {
    return typeof window !== "undefined" && window.location.pathname === "/login";
  });
  const [authRedirectError, setAuthRedirectError] = useState<string | null>(null);

  // Telemetry & Health State
  const [healthData, setHealthData] = useState<HealthCheckData | null>(null);
  const [healthLoading, setHealthLoading] = useState<boolean>(false);
  const [healthError, setHealthError] = useState<string | null>(null);
  const [isHealthModalOpen, setIsHealthModalOpen] = useState<boolean>(false);

  // Clinical Records & Consents State (synthetic data for demo)
  const [records, setRecords] = useState<SyntheticHealthRecord[]>(SYNTHETIC_RECORDS);
  const [consents, setConsents] = useState<SyntheticConsent[]>(SYNTHETIC_CONSENTS);

  // Active Modals State
  const [selectedRecord, setSelectedRecord] = useState<SyntheticHealthRecord | null>(null);
  const [selectedConsent, setSelectedConsent] = useState<SyntheticConsent | null>(null);
  const [isUploadModalOpen, setIsUploadModalOpen] = useState<boolean>(false);

  // Handle URL changes for /login, /dashboard, and Google OAuth callback redirect
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const authErrorParam = urlParams.get("auth_error");
    if (authErrorParam) {
      const errorMessages: Record<string, string> = {
        code_exchange_failed: "Google OAuth code exchange failed. Please verify Google OAuth client secret and redirect URI configuration.",
        missing_client_secret: "Google OAuth client secret is not configured on the backend server.",
        token_verification_failed: "Unable to verify your Google identity token. Please try again.",
        missing_email: "Your Google account did not return a verified email address.",
        missing_code: "Google did not return an authorization code. Please try signing in again.",
        access_denied: "Google sign-in was cancelled or denied.",
        internal_error: "An internal server error occurred during Google authentication.",
      };
      setAuthRedirectError(
        errorMessages[authErrorParam] || `Google authentication failed (${authErrorParam}).`
      );
      setIsLoginModalOpen(true);
      window.history.replaceState({}, "", "/login");
    } else if (urlParams.get("login") === "success") {
      setAuthRedirectError(null);
      setCurrentRoute("dashboard");
      checkSession();
      window.history.replaceState({}, "", "/dashboard");
    }

    const handlePopState = () => {
      if (window.location.pathname === "/login") {
        setIsLoginModalOpen(true);
      } else if (window.location.pathname === "/dashboard") {
        setIsLoginModalOpen(false);
        setCurrentRoute("dashboard");
      } else if (window.location.pathname === "/") {
        setIsLoginModalOpen(false);
        if (!isAuthenticated) {
          setCurrentRoute("landing");
        }
      }
    };
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, [checkSession, isAuthenticated]);

  // Redirect unauthenticated users away from protected portal views after session hydration
  useEffect(() => {
    const params = typeof window !== "undefined" ? new URLSearchParams(window.location.search) : null;
    if (!isLoading && !isAuthenticated && currentRoute !== "landing" && params?.get("login") !== "success") {
      setCurrentRoute("landing");
      setIsLoginModalOpen(true);
      if (typeof window !== "undefined" && window.location.pathname !== "/login") {
        window.history.replaceState({}, "", "/login");
      }
    }
  }, [isLoading, isAuthenticated, currentRoute]);

  // Whenever user signs out, land them on landing page
  const prevAuthRef = useRef<boolean>(isAuthenticated);
  useEffect(() => {
    if (prevAuthRef.current && !isAuthenticated) {
      setCurrentRoute("landing");
      if (window.location.pathname !== "/" && window.location.pathname !== "/login") {
        window.history.pushState({}, "", "/");
      }
    }
    prevAuthRef.current = isAuthenticated;
  }, [isAuthenticated]);

  // Redirect administrator away from patient clinical records and consent management
  useEffect(() => {
    if (user?.role === "admin" && currentRoute === "records") {
      setCurrentRoute("dashboard");
    } else if (user?.role === "admin" && currentRoute === "consents") {
      setCurrentRoute("access");
    }
  }, [user?.role, currentRoute]);

  const handleOpenLogin = useCallback(() => {
    setIsLoginModalOpen(true);
    if (window.location.pathname !== "/login") {
      window.history.pushState({}, "", "/login");
    }
  }, []);

  const handleCloseLogin = useCallback(() => {
    setIsLoginModalOpen(false);
    setAuthRedirectError(null);
    if (window.location.pathname === "/login") {
      window.history.pushState({}, "", "/");
    }
  }, []);

  // Redirect to role landing page on successful authentication
  const handleSuccessfulLogin = useCallback((role?: string) => {
    setIsLoginModalOpen(false);
    setAuthRedirectError(null);
    if (window.location.pathname !== "/dashboard") {
      window.history.replaceState({}, "", "/dashboard");
    }
    if (role === "doctor") setCurrentRoute("dashboard");
    else if (role === "laboratory") setCurrentRoute("dashboard");
    else if (role === "pharmacy") setCurrentRoute("prescriptions");
    else if (role === "admin") setCurrentRoute("access");
    else setCurrentRoute("dashboard");
  }, []);

  // Safeguard role-restricted routes: redirect laboratory away from records/labs/access to dashboard
  useEffect(() => {
    if (user?.role === "laboratory" && (currentRoute === "records" || currentRoute === "labs" || currentRoute === "access")) {
      setCurrentRoute("dashboard");
    }
  }, [user?.role, currentRoute]);

  // Fetch Gateway health status
  const probeHealth = useCallback(async () => {
    setHealthLoading(true);
    setHealthError(null);
    try {
      const data = await checkSystemHealth();
      setHealthData(data);
    } catch (err) {
      setHealthError(err instanceof Error ? err.message : "Failed to connect to API gateway");
    } finally {
      setHealthLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    checkSystemHealth()
      .then((data) => {
        if (active) setHealthData(data);
      })
      .catch((err) => {
        if (active) {
          setHealthError(err instanceof Error ? err.message : "API gateway unavailable");
        }
      });
    return () => {
      active = false;
    };
  }, []);

  // Handlers for record ingest and consent update
  const handleAddNewRecord = (newRecordData: {
    title: string;
    resourceType: "DiagnosticReport" | "Encounter" | "Immunization";
    provider: string;
    doctor: string;
    summary: string;
  }) => {
    const newRecord: SyntheticHealthRecord = {
      id: `REC-2026-${String(records.length + 101).padStart(3, "0")}`,
      title: newRecordData.title,
      resourceType: newRecordData.resourceType,
      date: new Date().toISOString().split("T")[0],
      provider: newRecordData.provider,
      doctor: newRecordData.doctor,
      status: "final",
      summary: newRecordData.summary,
      careContextId: `ABDM-DOC-${Date.now().toString().slice(-6)}`,
      fhirBundleId: `urn:uuid:${crypto.randomUUID ? crypto.randomUUID() : "demo-uuid"}`,
    };
    setRecords((prev) => [newRecord, ...prev]);
  };

  const handleUpdateConsentStatus = (id: string, newStatus: "GRANTED" | "REVOKED") => {
    setConsents((prev) =>
      prev.map((c) => (c.id === id ? { ...c, status: newStatus } : c))
    );
  };

  if (currentRoute === "landing") {
    return (
      <div className="min-h-screen bg-[#F0F7F6] text-[#1E1D1B]">
        <LandingView
          onOpenLogin={handleOpenLogin}
          onNavigateToDashboard={() => setCurrentRoute("dashboard")}
        />

        {/* Modals & Dialogs */}
        <div className="app-main-scope font-ubuntu">
          <LoginModal
            isOpen={isLoginModalOpen}
            onClose={handleCloseLogin}
            onSuccessfulLogin={handleSuccessfulLogin}
          />

          <HealthDiagnosticsModal
            isOpen={isHealthModalOpen}
            onClose={() => setIsHealthModalOpen(false)}
            healthData={healthData}
            isLoading={healthLoading}
            onRefresh={probeHealth}
            error={healthError}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="app-main-scope font-ubuntu min-h-screen bg-[#F0F7F6] flex flex-col text-[#191817] selection:bg-[#0F766E]/15 selection:text-[#0F766E]">
      {/* 1. Horizontal Glass Top Navbar (Replaces permanent vertical sidebar) */}
      <GlassNavbar
        currentRoute={currentRoute}
        onNavigate={setCurrentRoute}
        healthData={healthData}
        onOpenHealthModal={() => setIsHealthModalOpen(true)}
        onOpenLogin={handleOpenLogin}
      />

      {/* 2. Main Page Content */}
      <main className="flex-1 px-3 sm:px-4 lg:px-6 py-5 w-full">
        <div className="max-w-[1400px] mx-auto w-full">
          {currentRoute === "dashboard" ? (
            user?.role === "doctor" ? (
              <DoctorDashboardView />
            ) : user?.role === "laboratory" ? (
              <LaboratoryDashboardView />
            ) : user?.role === "pharmacy" ? (
              <PharmacyDashboardView />
            ) : user?.role === "admin" ? (
              <AdminManagementView />
            ) : (
              <DashboardView
                onOpenUpload={() => setIsUploadModalOpen(true)}
                onSelectRecord={setSelectedRecord}
                onSelectConsent={setSelectedConsent}
                onNavigateRoute={setCurrentRoute}
                records={records}
                consents={consents}
              />
            )
          ) : currentRoute === "consents" ? (
            <ConsentManagementView />
          ) : currentRoute === "records" ? (
            user?.role === "laboratory" ? (
              <LaboratoryDashboardView />
            ) : (
              <PatientTimelineView />
            )
          ) : currentRoute === "labs" ? (
            <LaboratoryDashboardView />
          ) : currentRoute === "prescriptions" ? (
            <PharmacyDashboardView />
          ) : currentRoute === "access" ? (
            user?.role === "admin" ? (
              <AdminManagementView />
            ) : user?.role === "laboratory" ? (
              <LaboratoryDashboardView initialTab="reports" />
            ) : (
              <PatientAccessHistoryView />
            )
          ) : currentRoute === "notifications" ? (
            <NotificationListView onNavigate={setCurrentRoute} />
          ) : currentRoute === "settings" && user?.role === "admin" ? (
            <AdminManagementView />
          ) : (
            <PlaceholderView
              route={currentRoute}
              onBackToDashboard={() => setCurrentRoute("dashboard")}
            />
          )}
        </div>
      </main>

      {/* Modals & Dialogs */}
      <LoginModal
        isOpen={isLoginModalOpen}
        onClose={handleCloseLogin}
        onSuccessfulLogin={handleSuccessfulLogin}
        initialError={authRedirectError}
      />

      <RecordDetailsModal
        record={selectedRecord}
        onClose={() => setSelectedRecord(null)}
      />

      <UploadRecordModal
        isOpen={isUploadModalOpen}
        onClose={() => setIsUploadModalOpen(false)}
        onSuccess={handleAddNewRecord}
      />

      <ConsentDetailsModal
        consent={selectedConsent}
        onClose={() => setSelectedConsent(null)}
        onUpdateStatus={handleUpdateConsentStatus}
      />

      <HealthDiagnosticsModal
        isOpen={isHealthModalOpen}
        onClose={() => setIsHealthModalOpen(false)}
        healthData={healthData}
        isLoading={healthLoading}
        onRefresh={probeHealth}
        error={healthError}
      />
    </div>
  );
}
