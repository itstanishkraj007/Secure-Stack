import { useQuery, useQueryClient } from '@tanstack/react-query';
import type React from 'react';
import { createContext, type ReactNode, useContext, useEffect, useState } from 'react';
import {
  assignScrutinyCaseApiV1ScrutinyCasesCaseIdAssignPost,
  createInstrumentApiV1InstrumentsPost,
  getHealthApiV1HealthGet,
  issueSanctionOrderApiV1ClearancesRequestsRequestIdSanctionPost,
  listAuditEventsApiV1AuditEventsGet,
  listInstrumentsApiV1InstrumentsGet,
  listReleaseRequestsApiV1ClearancesRequestsGet,
  listScrutinyCasesApiV1ScrutinyCasesGet,
  recordScrutinyDecisionApiV1ScrutinyCasesCaseIdDecisionPost,
  updateClearanceGateApiV1ClearancesRequestsRequestIdGatesGateNumberPost,
  verifyAuditChainApiV1AuditVerifyPost,
} from '../client';
import { auditEvents as initialAuditEvents } from '../data/fixtures/audit';
import { releaseRequests as initialReleaseRequests } from '../data/fixtures/clearances';
import { instruments as initialInstruments } from '../data/fixtures/instruments';
import { scrutinyCases as initialScrutinyCases } from '../data/fixtures/scrutiny';
import type { AuditEvent, Instrument, ReleaseRequest, ScrutinyCase, ScrutinyStatus } from '../types';
import { computeAuditHash } from '../utils/crypto';

export interface BackendConnectionState {
  connected: boolean;
  envMode: string;
  databaseBackend: string;
  s3Configured: boolean;
  bedrockConfigured: boolean;
  version: string;
}

interface PortalDataContextType {
  instruments: Instrument[];
  scrutinyCases: ScrutinyCase[];
  releaseRequests: ReleaseRequest[];
  auditEvents: AuditEvent[];
  selectedInstitution: string;
  setSelectedInstitution: (code: string) => void;
  backendStatus: BackendConnectionState;
  addInstrument: (newInst: Instrument, newCase?: ScrutinyCase, forceDelta?: number) => Promise<Instrument>;
  assignScrutinyCase: (caseId: string, email: string, name: string) => Promise<void>;
  recordScrutinyDecision: (
    caseId: string,
    status: ScrutinyStatus,
    note: string,
    actorEmail: string,
  ) => Promise<void>;
  updateClearanceGate: (
    requestId: string,
    gateNumber: number,
    status: 'CLEARED' | 'PENDING' | 'ON_HOLD' | 'REJECTED',
    officerName: string,
    holdReason?: string,
  ) => Promise<void>;
  issueSanctionOrder: (requestId: string, approverName: string) => Promise<void>;
  verifyAuditIntegrity: () => Promise<{ valid: boolean; brokenAtSequence?: number; message?: string }>;
  resetAllData: () => void;
  refreshFromServer: () => Promise<void>;
}

const PortalDataContext = createContext<PortalDataContextType | undefined>(undefined);

const STORAGE_KEY_PREFIX = 'secure_stack_';

export const PortalDataProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const queryClient = useQueryClient();

  const [selectedInstitution, setSelectedInstitution] = useState<string>('ALL');
  const [fallbackInstruments, setFallbackInstruments] = useState<Instrument[]>(initialInstruments);
  const [fallbackScrutiny, setFallbackScrutiny] = useState<ScrutinyCase[]>(initialScrutinyCases);
  const [fallbackReleases, setFallbackReleases] = useState<ReleaseRequest[]>(initialReleaseRequests);
  const [fallbackAudit, setFallbackAudit] = useState<AuditEvent[]>(initialAuditEvents);

  const healthQuery = useQuery({
    queryKey: ['api-health'],
    queryFn: async () => {
      const res = await getHealthApiV1HealthGet({ throwOnError: true });
      return res.data;
    },
    retry: 1,
    refetchInterval: 45_000,
  });

  const backendConnected = Boolean(healthQuery.data?.databaseConnected);

  const instrumentsQuery = useQuery({
    queryKey: ['instruments'],
    queryFn: async () => {
      const res = await listInstrumentsApiV1InstrumentsGet({
        headers: { 'X-Portal-Role': 'AUDIT_ADMIN' },
        throwOnError: true,
      });
      return res.data as unknown as Instrument[];
    },
    enabled: backendConnected,
  });

  const scrutinyQuery = useQuery({
    queryKey: ['scrutiny-cases'],
    queryFn: async () => {
      const res = await listScrutinyCasesApiV1ScrutinyCasesGet({
        headers: { 'X-Portal-Role': 'AUDIT_ADMIN' },
        throwOnError: true,
      });
      return res.data as unknown as ScrutinyCase[];
    },
    enabled: backendConnected,
  });

  const releasesQuery = useQuery({
    queryKey: ['release-requests'],
    queryFn: async () => {
      const res = await listReleaseRequestsApiV1ClearancesRequestsGet({
        headers: { 'X-Portal-Role': 'AUDIT_ADMIN' },
        throwOnError: true,
      });
      return res.data as unknown as ReleaseRequest[];
    },
    enabled: backendConnected,
  });

  const auditQuery = useQuery({
    queryKey: ['audit-events'],
    queryFn: async () => {
      const res = await listAuditEventsApiV1AuditEventsGet({
        headers: { 'X-Portal-Role': 'AUDIT_ADMIN' },
        throwOnError: true,
      });
      return res.data as unknown as AuditEvent[];
    },
    enabled: backendConnected,
  });

  useEffect(() => {
    if (instrumentsQuery.data) setFallbackInstruments(instrumentsQuery.data);
  }, [instrumentsQuery.data]);
  useEffect(() => {
    if (scrutinyQuery.data) setFallbackScrutiny(scrutinyQuery.data);
  }, [scrutinyQuery.data]);
  useEffect(() => {
    if (releasesQuery.data) setFallbackReleases(releasesQuery.data);
  }, [releasesQuery.data]);
  useEffect(() => {
    if (auditQuery.data) setFallbackAudit(auditQuery.data);
  }, [auditQuery.data]);

  const instruments = instrumentsQuery.data ?? fallbackInstruments;
  const scrutinyCases = scrutinyQuery.data ?? fallbackScrutiny;
  const releaseRequests = releasesQuery.data ?? fallbackReleases;
  const auditEvents = auditQuery.data ?? fallbackAudit;

  const refreshFromServer = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['api-health'] }),
      queryClient.invalidateQueries({ queryKey: ['instruments'] }),
      queryClient.invalidateQueries({ queryKey: ['scrutiny-cases'] }),
      queryClient.invalidateQueries({ queryKey: ['release-requests'] }),
      queryClient.invalidateQueries({ queryKey: ['audit-events'] }),
    ]);
  };

  const addLocalAuditEvent = (
    action: string,
    targetType: string,
    targetId: string,
    actorEmail: string,
    actorRole: string,
  ) => {
    setFallbackAudit((prev) => {
      const latest = prev[0];
      const nextSeq = (latest?.sequenceNumber || 891) + 1;
      const now = new Date();
      const timestampIst =
        now.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) +
        ', ' +
        now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      const prevHash = latest?.eventHash || '0'.repeat(64);
      const eventHash = computeAuditHash(prevHash, { sequence: nextSeq, action, targetId, actorEmail });
      const ev: AuditEvent = {
        id: `ae-${nextSeq}`,
        sequenceNumber: nextSeq,
        timestampIst,
        actorEmail,
        actorRole,
        action,
        targetType,
        targetId,
        correlationId: `req-${Math.random().toString(16).substring(2, 8)}`,
        eventHash,
        prevHash,
      };
      return [ev, ...prev];
    });
  };

  const addInstrument = async (
    newInst: Instrument,
    newCase?: ScrutinyCase,
    forceDelta = 0,
  ): Promise<Instrument> => {
    if (backendConnected) {
      const res = await createInstrumentApiV1InstrumentsPost({
        headers: { 'X-Portal-Role': 'INSTITUTION' },
        body: {
          fdrNumber: newInst.fdrNumber,
          institution: newInst.institution,
          institutionCode: newInst.institutionCode,
          bankName: newInst.bankName,
          ifsc: newInst.ifsc,
          branch: newInst.branch,
          principalAmount: newInst.principalAmount,
          issueDate: newInst.issueDate,
          maturityDate: newInst.maturityDate,
          holderName: newInst.holderName,
          lienStatus: newInst.lienStatus,
          region: newInst.region,
          state: newInst.state,
          programCategory: newInst.programCategory || 'ENGINEERING',
          landTenure: newInst.landTenure === 'LEASED' ? 'LEASED' : 'OWNED',
          forceDiscrepancyDeltaInr: forceDelta,
        },
        throwOnError: true,
      });
      await refreshFromServer();
      return res.data as unknown as Instrument;
    }

    setFallbackInstruments((prev) => [newInst, ...prev]);
    if (newCase) {
      setFallbackScrutiny((prev) => [newCase, ...prev]);
    }
    addLocalAuditEvent(
      'INSTRUMENT_SUBMITTED',
      'Instrument',
      newInst.id,
      'nodal@punetech.edu.in',
      'INSTITUTION',
    );
    return newInst;
  };

  const assignScrutinyCase = async (caseId: string, email: string, name: string) => {
    if (backendConnected) {
      await assignScrutinyCaseApiV1ScrutinyCasesCaseIdAssignPost({
        path: { case_id: caseId },
        headers: { 'X-Portal-Role': 'SCRUTINY' },
        body: { officerEmail: email, officerName: name },
        throwOnError: true,
      });
      await refreshFromServer();
      return;
    }
    setFallbackScrutiny((prev) =>
      prev.map((c) =>
        c.id === caseId ? { ...c, assignedTo: email, assignedToName: name, status: 'IN_PROGRESS' } : c,
      ),
    );
    addLocalAuditEvent('SCRUTINY_ASSIGNED', 'ScrutinyCase', caseId, email, 'SCRUTINY');
  };

  const recordScrutinyDecision = async (
    caseId: string,
    status: ScrutinyStatus,
    note: string,
    actorEmail: string,
  ) => {
    if (backendConnected) {
      await recordScrutinyDecisionApiV1ScrutinyCasesCaseIdDecisionPost({
        path: { case_id: caseId },
        headers: { 'X-Portal-Role': 'SCRUTINY' },
        body: { status, note, actorEmail },
        throwOnError: true,
      });
      await refreshFromServer();
      return;
    }
    setFallbackScrutiny((prev) =>
      prev.map((c) =>
        c.id === caseId
          ? {
              ...c,
              status,
              issue: status === 'RESOLVED' ? `${c.issue} (Resolved)` : c.issue,
              discrepancies: c.discrepancies.map((d) =>
                status === 'RESOLVED' ? { ...d, status: 'RESOLVED' } : d,
              ),
            }
          : c,
      ),
    );
    addLocalAuditEvent('DECISION_RECORDED', 'ScrutinyCase', caseId, actorEmail, 'SCRUTINY');
  };

  const updateClearanceGate = async (
    requestId: string,
    gateNumber: number,
    status: 'CLEARED' | 'PENDING' | 'ON_HOLD' | 'REJECTED',
    officerName: string,
    holdReason?: string,
  ) => {
    if (backendConnected) {
      await updateClearanceGateApiV1ClearancesRequestsRequestIdGatesGateNumberPost({
        path: { request_id: requestId, gate_number: gateNumber },
        headers: { 'X-Portal-Role': 'CLEARANCE' },
        body: {
          status,
          officerName,
          holdReason: holdReason ?? null,
          actorEmail: 'meena.agarwal@aicte.gov.in',
        },
        throwOnError: true,
      });
      await refreshFromServer();
      return;
    }
    const nowStr = new Date().toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
    setFallbackReleases((prev) =>
      prev.map((req) => {
        if (req.id !== requestId) return req;
        const updatedGates = req.gates.map((g) =>
          g.number === gateNumber
            ? {
                ...g,
                status,
                officerName,
                holdReason: status === 'CLEARED' ? undefined : holdReason,
                updatedAt: nowStr,
                isSequentiallyBlocked: false,
              }
            : g,
        );
        const allCleared = updatedGates.every((g) => g.status === 'CLEARED');
        return { ...req, gates: updatedGates, overallStatus: allCleared ? 'PENDING_APPROVAL' : 'BLOCKED' };
      }),
    );
  };

  const issueSanctionOrder = async (requestId: string, approverName: string) => {
    if (backendConnected) {
      await issueSanctionOrderApiV1ClearancesRequestsRequestIdSanctionPost({
        path: { request_id: requestId },
        headers: { 'X-Portal-Role': 'EXECUTIVE' },
        body: { approverName, actorEmail: 'dr.iyer@aicte.gov.in' },
        throwOnError: true,
      });
      await refreshFromServer();
      return;
    }
    setFallbackReleases((prev) =>
      prev.map((req) => (req.id === requestId ? { ...req, overallStatus: 'APPROVED' } : req)),
    );
  };

  const verifyAuditIntegrity = async () => {
    if (backendConnected) {
      const res = await verifyAuditChainApiV1AuditVerifyPost({
        headers: { 'X-Portal-Role': 'AUDIT_ADMIN' },
        throwOnError: true,
      });
      return {
        valid: res.data.valid,
        brokenAtSequence: res.data.brokenAtSequence ?? undefined,
        message: res.data.message,
      };
    }
    return { valid: true, message: `All ${auditEvents.length} sandbox ledger blocks intact.` };
  };

  const resetAllData = () => {
    localStorage.removeItem(`${STORAGE_KEY_PREFIX}instruments`);
    localStorage.removeItem(`${STORAGE_KEY_PREFIX}scrutiny`);
    localStorage.removeItem(`${STORAGE_KEY_PREFIX}releases`);
    localStorage.removeItem(`${STORAGE_KEY_PREFIX}audit`);
    setFallbackInstruments(initialInstruments);
    setFallbackScrutiny(initialScrutinyCases);
    setFallbackReleases(initialReleaseRequests);
    setFallbackAudit(initialAuditEvents);
    void refreshFromServer();
  };

  const backendStatus: BackendConnectionState = {
    connected: backendConnected,
    envMode: healthQuery.data?.envMode || 'SANDBOX_OFFLINE',
    databaseBackend: healthQuery.data?.databaseBackend || 'browser_fixture',
    s3Configured: Boolean(healthQuery.data?.s3Configured),
    bedrockConfigured: Boolean(healthQuery.data?.bedrockConfigured),
    version: healthQuery.data?.version || '2.4.0',
  };

  return (
    <PortalDataContext.Provider
      value={{
        instruments,
        scrutinyCases,
        releaseRequests,
        auditEvents,
        selectedInstitution,
        setSelectedInstitution,
        backendStatus,
        addInstrument,
        assignScrutinyCase,
        recordScrutinyDecision,
        updateClearanceGate,
        issueSanctionOrder,
        verifyAuditIntegrity,
        resetAllData,
        refreshFromServer,
      }}
    >
      {children}
    </PortalDataContext.Provider>
  );
};

export const usePortalData = (): PortalDataContextType => {
  const ctx = useContext(PortalDataContext);
  if (!ctx) {
    throw new Error('usePortalData must be used within a PortalDataProvider');
  }
  return ctx;
};
