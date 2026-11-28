import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, Check, Eye, X } from 'lucide-react';
import { WorkspaceIcon } from '../components/WorkspaceIcon';
import { useApp } from '../context/AppContext';
import { WORKSPACE_TEMPLATES, type WorkspaceTemplateDefinition } from '../data/templates';

export function TemplatesPage() {
  const { openCreateWizard } = useApp();
  const [previewTemplate, setPreviewTemplate] = useState<WorkspaceTemplateDefinition | null>(
    null
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-xl font-bold text-[var(--text-primary)]">
          Templates
        </h1>
        <p className="mt-0.5 text-sm text-[var(--text-secondary)]">
          Start with a structured workspace tailored to your activity, or build a custom setup.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {WORKSPACE_TEMPLATES.map((tpl) => (
          <article
            key={tpl.id}
            className="flex h-full flex-col justify-between rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-card)] hover:border-[var(--border-strong)] transition-colors"
          >
            <div>
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <WorkspaceIcon icon={tpl.defaultIcon} color={tpl.defaultColor} size="md" />
                  <div>
                    <p className="text-xs text-[var(--text-muted)]">{tpl.category}</p>
                    <h2 className="font-display text-base font-semibold text-[var(--text-primary)]">
                      {tpl.name}
                    </h2>
                  </div>
                </div>
              </div>

              <p className="mt-3 text-xs leading-relaxed text-[var(--text-secondary)]">
                {tpl.description}
              </p>

              <div className="mt-4 border-t border-[var(--border-hairline)] pt-3">
                <p className="text-[11px] font-medium text-[var(--text-muted)]">
                  Included modules
                </p>
                <p className="mt-1 text-xs text-[var(--text-primary)]">
                  {tpl.defaultModules
                    .map((m) => tpl.moduleLabels[m])
                    .join(' · ')}
                </p>
              </div>
            </div>

            <div className="mt-5 flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setPreviewTemplate(tpl)}
                className="inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-lg border border-[var(--border-hairline)] px-3 py-2 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-surface-subtle)] hover:text-[var(--text-primary)] transition-colors"
              >
                <Eye size={14} />
                Preview
              </button>
              <button
                type="button"
                onClick={() => openCreateWizard(tpl.id)}
                className="inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-lg bg-[var(--accent)] px-3 py-2 text-xs font-medium text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] transition-colors"
              >
                Use Template
                <ArrowRight size={14} />
              </button>
            </div>
          </article>
        ))}
      </div>

      {/* Template Preview Modal */}
      <AnimatePresence>
        {previewTemplate && (
          <div
            className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="template-preview-title"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setPreviewTemplate(null)}
              className="fixed inset-0 bg-black/65"
            />

            <motion.div
              initial={{ opacity: 0, y: 12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.98 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
              className="relative w-full max-h-[88dvh] overflow-y-auto rounded-t-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 shadow-2xl sm:max-w-lg sm:rounded-xl"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <WorkspaceIcon
                    icon={previewTemplate.defaultIcon}
                    color={previewTemplate.defaultColor}
                    size="lg"
                  />
                  <div>
                    <p className="text-xs text-[var(--text-muted)]">
                      {previewTemplate.category} Template
                    </p>
                    <h2
                      id="template-preview-title"
                      className="font-display text-lg font-semibold text-[var(--text-primary)]"
                    >
                      {previewTemplate.name}
                    </h2>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setPreviewTemplate(null)}
                  aria-label="Close template preview"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--bg-surface-subtle)] hover:text-[var(--text-primary)]"
                >
                  <X size={16} />
                </button>
              </div>

              <p className="mt-4 text-sm leading-relaxed text-[var(--text-secondary)]">
                {previewTemplate.description}
              </p>

              <div className="mt-5 space-y-4">
                <div>
                  <h3 className="text-xs font-semibold text-[var(--text-primary)]">
                    Key Capabilities
                  </h3>
                  <ul className="mt-2 space-y-1.5">
                    {previewTemplate.highlights.map((h) => (
                      <li
                        key={h}
                        className="flex items-start gap-2 text-xs text-[var(--text-secondary)]"
                      >
                        <Check size={14} className="mt-0.5 shrink-0 text-[var(--accent)]" />
                        <span>{h}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface-elevated)] p-3">
                    <p className="text-[11px] font-medium text-[var(--text-muted)]">
                      Workspace Tabs
                    </p>
                    <p className="mt-1 text-xs text-[var(--text-primary)]">
                      {previewTemplate.defaultModules
                        .map((m) => previewTemplate.moduleLabels[m])
                        .join(', ')}
                    </p>
                  </div>
                  <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface-elevated)] p-3">
                    <p className="text-[11px] font-medium text-[var(--text-muted)]">
                      Default Groups
                    </p>
                    <p className="mt-1 text-xs text-[var(--text-primary)]">
                      {previewTemplate.defaultChecklistGroups.join(', ')}
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-6 flex items-center justify-end gap-2.5 border-t border-[var(--border-hairline)] pt-4">
                <button
                  type="button"
                  onClick={() => setPreviewTemplate(null)}
                  className="min-h-[40px] rounded-lg border border-[var(--border-hairline)] px-4 py-2 text-xs font-medium text-[var(--text-secondary)]"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const id = previewTemplate.id;
                    setPreviewTemplate(null);
                    openCreateWizard(id);
                  }}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-medium text-[var(--accent-fg)] hover:bg-[var(--accent-hover)]"
                >
                  Create with this Template
                  <ArrowRight size={14} />
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
