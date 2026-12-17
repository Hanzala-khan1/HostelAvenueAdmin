'use client';

import {
  BedDouble,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  RotateCcw,
  Upload,
  Users,
  XCircle,
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useRef, useState } from 'react';

import { NoAccess } from '@/components/layout/states';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardBody, CardHeader } from '@/components/ui/card';
import { CheckboxField } from '@/components/ui/checkbox';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { PageHeader } from '@/components/ui/page-header';
import { StatTile } from '@/components/ui/stat-tile';
import { toast } from '@/components/ui/toaster';
import { useErrorMessage } from '@/hooks/use-error-message';
import { useHostel, useWriteAccess } from '@/hooks/use-hostel';
import {
  useCancelImport,
  useCommitImport,
  useDownloadTemplate,
  useImportJob,
  useStartImport,
  type ImportCommitResult,
  type ImportJob,
  type ImportType,
} from '@/hooks/use-imports';
import { isApiError } from '@/lib/api/errors';
import { downloadBlob, formatNumber } from '@/lib/format';
import { cn } from '@/lib/utils/cn';

import { readLocalPreview, type LocalPreview } from './local-preview';

const TYPES: { type: ImportType; icon: typeof BedDouble }[] = [
  { type: 'ROOMS_SEATS', icon: BedDouble },
  { type: 'RESIDENTS', icon: Users },
];

function StepTitle({ n, children }: { n: number; children: React.ReactNode }) {
  return (
    <span className="flex items-center gap-2.5">
      <span className="num grid size-6 place-items-center rounded-full bg-primary text-2xs font-semibold text-primary-fg">
        {n}
      </span>
      {children}
    </span>
  );
}

function GridTable({ head, rows }: { head: string[]; rows: string[][] }) {
  return (
    <div className="max-h-80 scrollbar-thin overflow-auto rounded-[var(--radius-control)] border border-border">
      <table className="w-full border-collapse text-xs">
        <thead className="sticky top-0 bg-surface-2">
          <tr>
            {head.map((h, i) => (
              <th
                key={i}
                className="border-b border-border px-3 py-2 text-start font-semibold whitespace-nowrap text-muted"
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className="border-b border-border last:border-b-0">
              {r.map((c, j) => (
                <td key={j} className="px-3 py-1.5 whitespace-nowrap">
                  {c}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** FR-49 / FR-50: template → file → server preview with errors → commit. */
export function ImportPage() {
  const t = useTranslations('imports');
  const tc = useTranslations('common');
  const errorMessage = useErrorMessage();
  const { hostelId, can } = useHostel();
  const write = useWriteAccess('IMPORT');
  const fileInput = useRef<HTMLInputElement>(null);

  const [type, setType] = useState<ImportType>('ROOMS_SEATS');
  const [file, setFile] = useState<File | null>(null);
  const [local, setLocal] = useState<LocalPreview | null>(null);
  const [localError, setLocalError] = useState(false);
  const [jobId, setJobId] = useState<string | null>(null);
  const [consent, setConsent] = useState(false);
  const [confirm, setConfirm] = useState<'commit' | 'cancel' | null>(null);
  const [result, setResult] = useState<ImportCommitResult | null>(null);
  const [stale, setStale] = useState(false);

  const template = useDownloadTemplate();
  const start = useStartImport(hostelId);
  const job = useImportJob(hostelId, jobId);
  const commit = useCommitImport(hostelId);
  const cancel = useCancelImport(hostelId);

  if (!can('IMPORT')) {
    return (
      <NoAccess
        title={tc('notFoundTitle')}
        body={t('noAccess')}
        homeLabel={tc('goHome')}
        homeHref={`/hostels/${hostelId}`}
      />
    );
  }

  function reset() {
    setFile(null);
    setLocal(null);
    setLocalError(false);
    setJobId(null);
    setConsent(false);
    setResult(null);
    setStale(false);
    start.reset();
    commit.reset();
    if (fileInput.current) fileInput.current.value = '';
  }

  async function onFile(f: File | undefined) {
    if (!f) return;
    setFile(f);
    setLocal(null);
    setLocalError(false);
    setJobId(null);
    try {
      setLocal(await readLocalPreview(f));
    } catch {
      setLocalError(true);
    }
  }

  const disabledTitle = write.reason ? tc(write.reason) : undefined;
  const current: ImportJob | undefined = job.data;

  // --- Done
  if (result) {
    return (
      <>
        <PageHeader title={t('title')} />
        <Card className="mx-auto max-w-lg">
          <CardBody className="flex flex-col items-center gap-4 py-10 text-center">
            <span className="grid size-14 place-items-center rounded-full bg-success-soft text-success-text">
              <CheckCircle2 className="size-7" />
            </span>
            <p className="text-lg font-semibold">{t('done.title')}</p>
            <ul className="flex flex-wrap justify-center gap-2 text-sm">
              {result.rooms > 0 && (
                <li className="rounded-full bg-surface-2 px-3 py-1">
                  {t('done.rooms', { count: result.rooms })}
                </li>
              )}
              {result.seats > 0 && (
                <li className="rounded-full bg-surface-2 px-3 py-1">
                  {t('done.seats', { count: result.seats })}
                </li>
              )}
              {result.residents > 0 && (
                <li className="rounded-full bg-surface-2 px-3 py-1">
                  {t('done.residents', { count: result.residents })}
                </li>
              )}
            </ul>
            <Button variant="secondary" onClick={reset}>
              <RotateCcw /> {t('done.another')}
            </Button>
          </CardBody>
        </Card>
      </>
    );
  }

  const fileErrors = current?.errors.filter((e) => e.row === 0) ?? [];
  const rowErrors = current?.errors.filter((e) => e.row > 0) ?? [];
  const validKeys = current?.rows[0] ? Object.keys(current.rows[0].values) : [];

  return (
    <>
      <PageHeader title={t('title')} description={t('description')} />
      <div className="flex flex-col gap-5">
        {/* Step 1 — type + template */}
        <Card>
          <CardHeader title={<StepTitle n={1}>{t('steps.type')}</StepTitle>} />
          <CardBody className="flex flex-col gap-4">
            <div
              role="radiogroup"
              aria-label={t('steps.type')}
              className="grid gap-3 sm:grid-cols-2"
            >
              {TYPES.map(({ type: ty, icon: Icon }) => (
                <button
                  key={ty}
                  type="button"
                  role="radio"
                  aria-checked={type === ty}
                  disabled={jobId !== null}
                  onClick={() => setType(ty)}
                  className={cn(
                    'flex items-start gap-3 rounded-[var(--radius-card)] border p-4 text-start transition-colors hover:border-border-strong disabled:opacity-60',
                    type === ty
                      ? 'border-primary bg-primary-soft/40 ring-3 ring-primary/15'
                      : 'border-border',
                  )}
                >
                  <span className="grid size-10 shrink-0 place-items-center rounded-[10px] bg-primary-soft text-primary-text">
                    <Icon className="size-5" />
                  </span>
                  <span className="min-w-0">
                    <span className="block font-semibold">{t(`types.${ty}`)}</span>
                    <span className="mt-0.5 block text-xs text-muted">{t(`typeHints.${ty}`)}</span>
                  </span>
                </button>
              ))}
            </div>
            {type === 'RESIDENTS' && <Alert tone="info">{t('residentsNeedRooms')}</Alert>}
            <div className="flex flex-wrap items-center gap-3">
              <Button
                variant="secondary"
                loading={template.isPending}
                onClick={() =>
                  template.mutate(type, {
                    onSuccess: (blob) =>
                      downloadBlob(blob, `hostel-avenue-${type.toLowerCase()}-template.xlsx`),
                  })
                }
              >
                <Download /> {t('template')}
              </Button>
              <p className="text-xs text-muted">{t('templateHint')}</p>
            </div>
          </CardBody>
        </Card>

        {/* Step 2 — file + local preview */}
        <Card>
          <CardHeader title={<StepTitle n={2}>{t('steps.file')}</StepTitle>} />
          <CardBody className="flex flex-col gap-4">
            <input
              ref={fileInput}
              type="file"
              accept=".xlsx,.xls,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel,text/csv"
              className="sr-only"
              onChange={(e) => void onFile(e.target.files?.[0])}
              aria-label={t('choose')}
            />
            {!file ? (
              <button
                type="button"
                disabled={write.disabled}
                title={disabledTitle}
                onClick={() => fileInput.current?.click()}
                className="flex flex-col items-center gap-2 rounded-[var(--radius-card)] border-2 border-dashed border-border px-6 py-10 text-center transition-colors hover:border-primary hover:bg-primary-soft/20 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <FileSpreadsheet className="size-8 text-primary-text" />
                <span className="font-semibold">{t('choose')}</span>
                <span className="text-xs text-muted">{t('fileHint')}</span>
              </button>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-control)] border border-border bg-surface-2 px-4 py-3">
                <span className="flex min-w-0 items-center gap-2">
                  <FileSpreadsheet className="size-5 shrink-0 text-primary-text" />
                  <span className="truncate text-sm font-medium" dir="ltr">
                    {file.name}
                  </span>
                </span>
                {!jobId && (
                  <Button variant="ghost" size="sm" onClick={() => fileInput.current?.click()}>
                    {t('changeFile')}
                  </Button>
                )}
              </div>
            )}
            {localError && <Alert tone="danger">{t('readError')}</Alert>}
            {local && !jobId && (
              <div className="flex flex-col gap-2">
                <p className="text-sm font-medium">
                  {t('localPreview')} ·{' '}
                  <span className="text-muted">
                    {t('localRows', { count: local.totalRows, sheet: local.sheet })}
                  </span>
                </p>
                <GridTable head={local.rows[0] ?? []} rows={local.rows.slice(1)} />
                <p className="text-2xs text-muted">{t('localPreviewHint')}</p>
              </div>
            )}
            {start.error && <Alert tone="danger">{errorMessage(start.error)}</Alert>}
            {file && !jobId && (
              <Button
                className="self-start"
                loading={start.isPending}
                disabled={write.disabled || localError}
                title={disabledTitle}
                onClick={() =>
                  start.mutate(
                    { type, file },
                    {
                      onSuccess: (j) => setJobId(j.id),
                    },
                  )
                }
              >
                <Upload /> {t('upload')}
              </Button>
            )}
          </CardBody>
        </Card>

        {/* Step 3 — server preview */}
        {current && (
          <Card>
            <CardHeader title={<StepTitle n={3}>{t('steps.preview')}</StepTitle>} />
            <CardBody className="flex flex-col gap-4">
              {current.status === 'CANCELLED' && (
                <Alert tone="warning">{t('statusCancelled')}</Alert>
              )}
              {current.status === 'COMMITTED' && (
                <Alert tone="success">{t('statusCommitted')}</Alert>
              )}
              {stale && <Alert tone="warning">{t('stale')}</Alert>}
              <div className="grid grid-cols-3 gap-2 sm:gap-3">
                <StatTile
                  label={t('summary.total')}
                  value={formatNumber(current.totalRows)}
                  tone="neutral"
                />
                <StatTile
                  label={t('summary.valid')}
                  value={formatNumber(current.validRows)}
                  tone="success"
                  icon={CheckCircle2}
                />
                <StatTile
                  label={t('summary.errors')}
                  value={formatNumber(current.errorRows)}
                  tone="danger"
                  icon={XCircle}
                />
              </div>

              {fileErrors.length > 0 && (
                <Alert tone="danger" title={t('fileErrors')}>
                  <ul className="list-disc ps-4">
                    {fileErrors.map((e, i) => (
                      <li key={i}>{e.message}</li>
                    ))}
                  </ul>
                </Alert>
              )}

              {rowErrors.length > 0 && (
                <div className="flex flex-col gap-2">
                  <p className="text-sm font-semibold">{t('errorsTitle')}</p>
                  <p className="text-xs text-muted">{t('errorsHint')}</p>
                  <GridTable
                    head={[t('row'), t('field'), t('message')]}
                    rows={rowErrors.map((e) => [String(e.row), e.field ?? '—', e.message])}
                  />
                </div>
              )}

              {current.rows.length > 0 && (
                <div className="flex flex-col gap-2">
                  <p className="text-sm font-semibold">{t('validTitle')}</p>
                  <GridTable
                    head={[t('row'), ...validKeys]}
                    rows={current.rows.slice(0, 50).map((r) => [
                      String(r.row),
                      ...validKeys.map((k) => {
                        const v = (r.values as Record<string, unknown>)[k];
                        return v === null || v === undefined ? '' : String(v);
                      }),
                    ])}
                  />
                </div>
              )}

              {current.status === 'PREVIEW' && (
                <>
                  {current.validRows === 0 ? (
                    <Alert tone="warning">{t('noValid')}</Alert>
                  ) : (
                    current.type === 'RESIDENTS' && (
                      <CheckboxField
                        checked={consent}
                        onCheckedChange={(c) => setConsent(c === true)}
                        label={t('consent')}
                      />
                    )
                  )}
                  <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-between">
                    <Button
                      variant="danger-soft"
                      disabled={write.disabled}
                      onClick={() => setConfirm('cancel')}
                    >
                      {t('cancelImport')}
                    </Button>
                    <Button
                      disabled={
                        write.disabled ||
                        current.validRows === 0 ||
                        (current.type === 'RESIDENTS' && !consent)
                      }
                      title={disabledTitle}
                      onClick={() => setConfirm('commit')}
                    >
                      {t('commit', { count: current.validRows })}
                    </Button>
                  </div>
                </>
              )}
              {current.status !== 'PREVIEW' && (
                <Button variant="secondary" className="self-start" onClick={reset}>
                  <RotateCcw /> {t('startOver')}
                </Button>
              )}
            </CardBody>
          </Card>
        )}
      </div>

      {current && confirm === 'commit' && (
        <ConfirmDialog
          open
          onOpenChange={(o) => !o && setConfirm(null)}
          tone="primary"
          title={t('confirmCommitTitle', { count: current.validRows })}
          description={t('confirmCommitBody', { count: current.validRows })}
          confirmLabel={t('commit', { count: current.validRows })}
          cancelLabel={tc('cancel')}
          onConfirm={async () => {
            setStale(false);
            try {
              const r = await commit.mutateAsync({
                jobId: current.id,
                consentConfirmed: current.type === 'RESIDENTS' ? consent : undefined,
              });
              setResult(r);
            } catch (e) {
              if (isApiError(e, 'IMPORT_STALE')) {
                setStale(true);
                setConfirm(null);
                return;
              }
              toast.error(errorMessage(e));
              throw e;
            }
          }}
        />
      )}
      {current && confirm === 'cancel' && (
        <ConfirmDialog
          open
          onOpenChange={(o) => !o && setConfirm(null)}
          title={t('confirmCancelTitle')}
          description={t('confirmCancelBody', { file: current.originalFilename })}
          confirmLabel={t('cancelImport')}
          cancelLabel={tc('back')}
          onConfirm={async () => {
            await cancel.mutateAsync(current.id);
            reset();
          }}
        />
      )}
    </>
  );
}
