import { LANGS, useLang, useT, type Lang } from '@/i18n';
import { useSettings, type Theme } from '@/store/settings';
import { Button, Field, Modal, Segmented, Select, Slider, Toggle } from '@/components/ui';

export function SettingsPanel({ onClose }: { onClose: () => void }) {
  const t = useT();
  const s = useSettings();
  const { lang, setLang } = useLang();
  return (
    <Modal title={t('settings.title')} onClose={onClose} footer={<Button onClick={onClose}>{t('action.close')}</Button>}>
      <div className="space-y-4">
        <Field label={t('settings.language')}>
          <Select<Lang> value={lang} onChange={setLang} options={(Object.keys(LANGS) as Lang[]).map((l) => ({ value: l, label: LANGS[l].label }))} />
        </Field>
        <Field label={t('settings.theme')}>
          <Segmented<Theme>
            value={s.theme}
            onChange={(theme) => s.set({ theme })}
            options={(['dark', 'light', 'amoled', 'system'] as Theme[]).map((v) => ({ value: v, label: t(`settings.theme.${v}`) }))}
          />
        </Field>
        <Field label={t('settings.uiScale')} hint={`${Math.round(s.uiScale * 100)}%`}>
          <Slider value={s.uiScale} min={0.8} max={1.4} step={0.05} onChange={(uiScale) => s.set({ uiScale })} />
        </Field>
        <Field label={t('settings.autosave')}>
          <Select<number>
            value={s.autosaveMinutes}
            onChange={(autosaveMinutes) => s.set({ autosaveMinutes })}
            options={[0, 1, 5, 10].map((m) => ({ value: m, label: m === 0 ? t('settings.off') : t('settings.minutes', { n: m }) }))}
          />
        </Field>
        <Toggle label={t('settings.autosaveMonthly')} checked={s.autosaveMonthly} onChange={(autosaveMonthly) => s.set({ autosaveMonthly })} />
        <Toggle label={t('settings.reducedMotion')} checked={s.reducedMotion} onChange={(reducedMotion) => s.set({ reducedMotion })} />
        <div className="text-xs text-muted">{t('settings.shortcuts')}</div>
      </div>
    </Modal>
  );
}
