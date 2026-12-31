import { useCallback, useEffect, useState } from 'react';
import type {
  AppMode,
  ConsultationRecord,
  PropertyContext,
  ScenarioChip,
} from './lib/types';
import {
  buildPreviewDossier,
  normalizeConsultationResponse,
  normalizeHeading,
} from './lib/vaastuMath';
import { Header } from './components/Header';
import { ContextBar } from './components/ContextBar';
import { AskWorkspace } from './components/AskWorkspace';
import { CompassInspector } from './components/CompassInspector';
import { ReportView } from './components/ReportView';
import { Footer } from './components/Footer';

const STORAGE_KEY_HISTORY = 'vaastu_omni_history_v1';
const STORAGE_KEY_CHECKED = 'vaastu_omni_checked_v1';
const STORAGE_KEY_CONTEXT = 'vaastu_omni_context_v1';

const DEFAULT_CONTEXT: PropertyContext = {
  propertyType: 'Apartment',
  hemisphere: 'Northern',
  primaryGoal: 'Harmony & Sleep',
  constraintLevel: 'Rental (Zero Changes)',
};

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [activeMode, setActiveMode] = useState<AppMode>('ask');
  const [context, setContext] = useState<PropertyContext>(() =>
    readStorage<PropertyContext>(STORAGE_KEY_CONTEXT, DEFAULT_CONTEXT)
  );
  const [question, setQuestion] = useState<string>('');
  const [northDegree, setNorthDegree] = useState<number>(0);
  const [expertDebateMode, setExpertDebateMode] = useState<boolean>(false);

  const [uploadedImageDataUrl, setUploadedImageDataUrl] = useState<string | null>(null);
  const [uploadedImageMime, setUploadedImageMime] = useState<string>('image/jpeg');

  const [history, setHistory] = useState<ConsultationRecord[]>(() =>
    readStorage<ConsultationRecord[]>(STORAGE_KEY_HISTORY, [])
  );
  const [activeRecord, setActiveRecord] = useState<ConsultationRecord | null>(() => {
    const saved = readStorage<ConsultationRecord[]>(STORAGE_KEY_HISTORY, []);
    return saved[0] ?? null;
  });
  const [checkedActions, setCheckedActions] = useState<Record<string, boolean>>(() =>
    readStorage<Record<string, boolean>>(STORAGE_KEY_CHECKED, {})
  );

  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [errorStatus, setErrorStatus] = useState<number | null>(null);
  const [apiConfigured, setApiConfigured] = useState<boolean | null>(null);
  const [userEmail, setUserEmail] = useState<string>('');
  const [accessCode, setAccessCode] = useState<string>('');
  const [creditsRemaining, setCreditsRemaining] = useState<number | null>(null);
  const [adminBypassActive, setAdminBypassActive] = useState<boolean>(false);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY_CONTEXT, JSON.stringify(context));
    } catch {
      // Ignore storage quota errors
    }
  }, [context]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY_HISTORY, JSON.stringify(history.slice(0, 12)));
    } catch {
      // Ignore storage quota errors
    }
  }, [history]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY_CHECKED, JSON.stringify(checkedActions));
    } catch {
      // Ignore storage quota errors
    }
  }, [checkedActions]);

  // Check whether server-side /api/vaastu is configured (never exposes API keys)
  useEffect(() => {
    let active = true;
    fetch('/api/vaastu/health')
      .then((res) => (res.ok ? res.json() : { configured: false }))
      .then((payload: { configured?: boolean }) => {
        if (active) setApiConfigured(Boolean(payload.configured));
      })
      .catch(() => {
        if (active) setApiConfigured(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const saveRecord = useCallback((record: ConsultationRecord) => {
    setActiveRecord(record);
    setHistory((prev) => [record, ...prev.filter((r) => r.id !== record.id)].slice(0, 12));
  }, []);

  const runPreviewSample = useCallback(
    (customQuestion?: string, includeFloorPlan = Boolean(uploadedImageDataUrl)) => {
      const q =
        (customQuestion ?? question).trim() ||
        'L-shaped apartment facing South-West with a North-East toilet and two people working from home—how do I prioritize fixes without demolition?';
      setError(null);
      setErrorStatus(null);
      const result = buildPreviewDossier(
        q,
        context,
        northDegree,
        expertDebateMode,
        includeFloorPlan
      );
      const record: ConsultationRecord = {
        id: `${Date.now()}`,
        timestamp: new Date().toISOString(),
        question: q,
        context: { ...context },
        expertDebateMode,
        northDegree: normalizeHeading(northDegree),
        hasFloorPlan: includeFloorPlan,
        isPreviewSample: true,
        result,
      };
      saveRecord(record);
      setActiveMode('ask');
    },
    [context, expertDebateMode, northDegree, question, saveRecord, uploadedImageDataUrl]
  );

  const runConsultation = useCallback(
    async (overrideQuestion?: string, withImage = false) => {
      const q = (overrideQuestion ?? question).trim();
      if (q.length < 4) {
        setError('Please enter a spatial question (at least 4 characters).');
        return;
      }

      setIsLoading(true);
      setError(null);
      setErrorStatus(null);

      const controller = new AbortController();
      // Allow enough window for primary Gemini attempt plus automatic fallback
      const timeoutId = window.setTimeout(() => controller.abort(), 55000);

      try {
        const response = await fetch('/api/vaastu', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            question: q,
            context,
            northDegree: normalizeHeading(northDegree),
            expertDebateMode,
            email: userEmail.trim() || undefined,
            accessCode: accessCode.trim() || undefined,
            imageBase64: withImage && uploadedImageDataUrl ? uploadedImageDataUrl : undefined,
            imageMimeType: withImage && uploadedImageDataUrl ? uploadedImageMime : undefined,
          }),
        });
        window.clearTimeout(timeoutId);

        const payload = (await response.json().catch(() => ({}))) as {
          data?: unknown;
          error?: string;
          code?: string;
          creditsRemaining?: number | null;
          adminBypass?: boolean;
        };

        if (!response.ok) {
          setErrorStatus(response.status);
          if (payload.code === 'KEY_MISSING' || response.status === 404) {
            setApiConfigured(false);
          }
          throw new Error(
            payload.error ||
              'Unable to reach /api/vaastu. Check server configuration or explore the Offline Preview Sample.'
          );
        }

        const normalized = normalizeConsultationResponse(payload.data);
        const record: ConsultationRecord = {
          id: `${Date.now()}`,
          timestamp: new Date().toISOString(),
          question: q,
          context: { ...context },
          expertDebateMode,
          northDegree: normalizeHeading(northDegree),
          hasFloorPlan: withImage && Boolean(uploadedImageDataUrl),
          isPreviewSample: false,
          result: normalized,
        };
        setApiConfigured(true);
        setAdminBypassActive(Boolean(payload.adminBypass));
        setCreditsRemaining(
          typeof payload.creditsRemaining === 'number' ? payload.creditsRemaining : null
        );
        saveRecord(record);
        setActiveMode('ask');
      } catch (err: unknown) {
        window.clearTimeout(timeoutId);
        const msg =
          err instanceof Error && err.name === 'AbortError'
            ? 'The consultation request timed out. Please retry or explore the Offline Preview Sample.'
            : err instanceof Error
              ? err.message
              : 'Consultation request failed. Please try again.';
        setError(msg);
      } finally {
        setIsLoading(false);
      }
    },
    [
      accessCode,
      context,
      expertDebateMode,
      northDegree,
      question,
      saveRecord,
      uploadedImageDataUrl,
      uploadedImageMime,
      userEmail,
    ]
  );

  const handleToggleAction = (key: string) => {
    setCheckedActions((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleSelectScenario = (chip: ScenarioChip) => {
    setQuestion(chip.prompt);
    setNorthDegree(chip.northDegree);
    setContext((prev) => ({ ...prev, ...chip.contextPatch }));
    setError(null);
    setErrorStatus(null);
  };

  const handleOpenReport = () => {
    setActiveMode('report');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-[#FAF8F4] text-[#1F2421]">
      <Header
        activeMode={activeMode}
        onModeChange={(mode) => {
          setActiveMode(mode);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        hasConsultation={Boolean(activeRecord)}
        onPrintReport={() => {
          if (activeMode !== 'report') {
            setActiveMode('report');
            setTimeout(() => window.print(), 120);
          } else {
            window.print();
          }
        }}
      />

      {activeMode !== 'report' && (
        <ContextBar context={context} onChange={setContext} />
      )}

      <main className="mx-auto max-w-6xl px-4 py-7 sm:px-6 sm:py-8">
        {activeMode === 'ask' && (
          <AskWorkspace
            question={question}
            onQuestionChange={setQuestion}
            context={context}
            northDegree={northDegree}
            onNorthDegreeChange={setNorthDegree}
            expertDebateMode={expertDebateMode}
            onToggleDebateMode={() => setExpertDebateMode((v) => !v)}
            isLoading={isLoading}
            error={error}
            errorStatus={errorStatus}
            apiConfigured={apiConfigured}
            userEmail={userEmail}
            onUserEmailChange={setUserEmail}
            accessCode={accessCode}
            onAccessCodeChange={setAccessCode}
            creditsRemaining={creditsRemaining}
            adminBypassActive={adminBypassActive}
            activeRecord={activeRecord}
            history={history}
            checkedActions={checkedActions}
            onToggleAction={handleToggleAction}
            onSubmit={(override) => runConsultation(override, false)}
            onPreviewSample={() => runPreviewSample(undefined, false)}
            onSelectScenario={handleSelectScenario}
            onSelectHistory={(rec) => {
              setActiveRecord(rec);
              setError(null);
              setErrorStatus(null);
            }}
            onOpenReport={handleOpenReport}
          />
        )}

        {activeMode === 'compass' && (
          <CompassInspector
            context={context}
            northDegree={northDegree}
            onNorthDegreeChange={setNorthDegree}
            uploadedImageDataUrl={uploadedImageDataUrl}
            uploadedImageMime={uploadedImageMime}
            onImageSelected={(url, mime) => {
              setUploadedImageDataUrl(url);
              setUploadedImageMime(mime);
            }}
            isLoading={isLoading}
            error={error}
            errorStatus={errorStatus}
            onInspectSubmit={(q) => {
              if (apiConfigured === false) {
                runPreviewSample(q, Boolean(uploadedImageDataUrl));
              } else {
                runConsultation(q, Boolean(uploadedImageDataUrl));
              }
            }}
          />
        )}

        {activeMode === 'report' && (
          <ReportView
            record={activeRecord}
            checkedActions={checkedActions}
            onToggleAction={handleToggleAction}
            onBackToWorkspace={() => setActiveMode('ask')}
          />
        )}
      </main>

      <Footer />
    </div>
  );
}
