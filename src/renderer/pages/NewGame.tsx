/** New game wizard: company, founder and world settings (spec §3–5). */
import { ArrowLeft, Dices } from 'lucide-react';
import { useState } from 'react';
import { COMPETITORS, COUNTRIES, START_CAPITAL, START_YEARS, type Difficulty, type FounderSkills, type GameMode, type HistoryMode, type NewGameOptions, type Realism, type Specialization } from '@engine/index';
import { Button, Card, Field, NumberInput, Segmented, Select, Slider, TextInput, cx } from '@/components/ui';
import { useT } from '@/i18n';
import { money } from '@/lib/format';
import { useGame } from '@/store/game';

const COLORS = ['#4F8CFF', '#7868E6', '#22C55E', '#F59E0B', '#EF4444', '#06B6D4', '#EC4899', '#E2E8F0'];
const SPECS: Specialization[] = ['cpu', 'gpu', 'pc', 'semiconductor', 'general'];
const SKILLS: Array<keyof FounderSkills> = ['engineering', 'programming', 'design', 'finance', 'marketing', 'leadership', 'charisma'];
const SKILL_POOL = 35;

export function NewGame() {
  const t = useT();
  const setScreen = useGame((s) => s.setScreen);
  const newGame = useGame((s) => s.newGame);
  const [step, setStep] = useState(0);

  const [name, setName] = useState('Anatolia Systems');
  const [shortName, setShort] = useState('ANS');
  const [slogan, setSlogan] = useState('');
  const [color, setColor] = useState(COLORS[0] as string);
  const [country, setCountry] = useState('TR');
  const [city, setCity] = useState('İstanbul');
  const [specialization, setSpec] = useState<Specialization>('cpu');

  const [firstName, setFirst] = useState('Deniz');
  const [lastName, setLast] = useState('Yılmaz');
  const [age, setAge] = useState(28);
  const [education, setEdu] = useState<'highschool' | 'bachelor' | 'master' | 'phd'>('bachelor');
  const [skills, setSkills] = useState<FounderSkills>({ engineering: 5, programming: 5, design: 5, finance: 5, marketing: 5, leadership: 5, charisma: 5 });
  const [risk, setRisk] = useState(5);

  const [startYear, setYear] = useState(2000);
  const [capital, setCapital] = useState<number>(1_000_000);
  const [difficulty, setDiff] = useState<Difficulty>('normal');
  const [mode, setMode] = useState<GameMode>('career');
  const [history, setHistory] = useState<HistoryMode>('historical');
  const [realism, setRealism] = useState<Realism>('standard');
  const [competitors, setCompetitors] = useState(10);
  const [seed, setSeed] = useState(() => Math.floor(Math.random() * 1e9));

  const used = SKILLS.reduce((s, k) => s + skills[k], 0);
  const available = COMPETITORS.filter((c) => c.foundedYear <= startYear).length;
  const countryDef = COUNTRIES.find((c) => c.id === country);

  const start = () => {
    const opts: NewGameOptions = {
      company: { name, shortName, slogan, color, country, city, specialization, startingCapital: capital },
      founder: { firstName, lastName, age, education, skills, riskTaking: risk },
      settings: { mode, history, difficulty, economicRealism: realism, competitorCount: Math.min(competitors, available), seed, startYear, sandbox: { instantResearch: mode === 'sandbox', noBankruptcy: mode === 'sandbox' } },
    };
    newGame(opts);
  };

  const steps = [t('new.step.company'), t('new.step.founder'), t('new.step.world')];

  return (
    <div className="flex h-full flex-col">
      <header className="flex h-16 items-center gap-4 border-b border-line bg-sidebar px-6">
        <Button variant="ghost" size="sm" onClick={() => setScreen('menu')}>
          <ArrowLeft size={16} /> {t('action.back')}
        </Button>
        <h1 className="text-xl font-semibold">{t('menu.new')}</h1>
        <div className="ml-auto flex gap-2">
          {steps.map((s, i) => (
            <button key={s} type="button" onClick={() => setStep(i)} className={cx('rounded-full px-3 py-1 text-sm', i === step ? 'bg-accent text-white' : 'bg-surface2 text-muted')}>
              {i + 1}. {s}
            </button>
          ))}
        </div>
      </header>
      <div className="flex-1 overflow-auto p-6">
        <div className="mx-auto grid max-w-5xl grid-cols-[1fr_300px] gap-6">
          <Card title={steps[step]}>
            {step === 0 && (
              <div className="grid grid-cols-2 gap-4">
                <Field label={t('new.name')}>
                  <TextInput value={name} maxLength={48} onChange={(e) => setName(e.target.value)} />
                </Field>
                <Field label={t('new.shortName')}>
                  <TextInput value={shortName} maxLength={6} onChange={(e) => setShort(e.target.value.toUpperCase())} />
                </Field>
                <div className="col-span-2">
                  <Field label={t('new.slogan')}>
                    <TextInput value={slogan} maxLength={80} onChange={(e) => setSlogan(e.target.value)} placeholder={t('new.sloganPh')} />
                  </Field>
                </div>
                <Field label={t('new.country')}>
                  <Select
                    value={country}
                    onChange={(c) => {
                      setCountry(c);
                      setCity(COUNTRIES.find((x) => x.id === c)?.cities[0] ?? '');
                    }}
                    options={COUNTRIES.map((c) => ({ value: c.id, label: t(`country.${c.id}`) }))}
                  />
                </Field>
                <Field label={t('new.city')}>
                  <Select value={city} onChange={setCity} options={(countryDef?.cities ?? []).map((c) => ({ value: c, label: c }))} />
                </Field>
                <div className="col-span-2">
                  <Field label={t('new.color')}>
                    <div className="flex items-center gap-2">
                      {COLORS.map((c) => (
                        <button key={c} type="button" aria-label={c} onClick={() => setColor(c)} className={cx('h-8 w-8 rounded-lg border-2', color === c ? 'border-text' : 'border-transparent')} style={{ background: c }} />
                      ))}
                      <input type="color" value={color} onChange={(e) => setColor(e.target.value)} className="h-8 w-12 cursor-pointer rounded border border-line bg-transparent" />
                    </div>
                  </Field>
                </div>
                <div className="col-span-2">
                  <Field label={t('new.specialization')}>
                    <div className="grid grid-cols-5 gap-2">
                      {SPECS.map((s) => (
                        <button key={s} type="button" onClick={() => setSpec(s)} className={cx('rounded-card border p-3 text-left text-sm', specialization === s ? 'border-accent bg-accent/10' : 'border-line bg-surface2 hover:bg-hover')}>
                          <div className="font-medium">{t(`spec.${s}`)}</div>
                          <div className="mt-1 text-xs text-muted">{t(`spec.${s}.desc`)}</div>
                        </button>
                      ))}
                    </div>
                  </Field>
                </div>
              </div>
            )}
            {step === 1 && (
              <div className="grid grid-cols-2 gap-4">
                <Field label={t('new.firstName')}>
                  <TextInput value={firstName} maxLength={32} onChange={(e) => setFirst(e.target.value)} />
                </Field>
                <Field label={t('new.lastName')}>
                  <TextInput value={lastName} maxLength={32} onChange={(e) => setLast(e.target.value)} />
                </Field>
                <Field label={t('new.age')}>
                  <NumberInput value={age} min={18} max={80} onChange={(v) => setAge(Math.max(18, Math.min(80, Math.round(v))))} />
                </Field>
                <Field label={t('new.education')}>
                  <Select value={education} onChange={setEdu} options={(['highschool', 'bachelor', 'master', 'phd'] as const).map((e) => ({ value: e, label: t(`edu.${e}`) }))} />
                </Field>
                <div className="col-span-2 mt-2 flex items-center justify-between text-sm">
                  <span className="font-medium">{t('new.skills')}</span>
                  <span className={cx('num', used > SKILL_POOL ? 'text-bad' : 'text-muted')}>{t('new.skillPoints', { used, total: SKILL_POOL })}</span>
                </div>
                {SKILLS.map((k) => (
                  <Field key={k} label={t(`skill.${k}`)} hint={String(skills[k])}>
                    <Slider
                      value={skills[k]}
                      min={1}
                      max={10}
                      onChange={(v) => {
                        const next = { ...skills, [k]: v };
                        if (SKILLS.reduce((s, x) => s + next[x], 0) <= SKILL_POOL) setSkills(next);
                      }}
                    />
                  </Field>
                ))}
                <Field label={t('new.risk')} hint={String(risk)}>
                  <Slider value={risk} min={1} max={10} onChange={setRisk} />
                </Field>
                <p className="col-span-2 text-xs text-muted">{t('new.skillsHelp')}</p>
              </div>
            )}
            {step === 2 && (
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <Field label={t('new.startYear')}>
                    <Segmented<string> value={String(startYear)} onChange={(v) => setYear(Number(v))} options={START_YEARS.map((y) => ({ value: String(y), label: String(y) }))} />
                  </Field>
                </div>
                <Field label={t('new.capital')} hint={t('new.capitalHint')}>
                  <Select<number> value={capital} onChange={setCapital} options={START_CAPITAL.map((c) => ({ value: c, label: money(c) }))} />
                </Field>
                <Field label={t('new.difficulty')}>
                  <Select<Difficulty> value={difficulty} onChange={setDiff} options={(['easy', 'normal', 'hard', 'expert'] as Difficulty[]).map((d) => ({ value: d, label: t(`diff.${d}`) }))} />
                </Field>
                <Field label={t('new.mode')}>
                  <Segmented<GameMode> value={mode} onChange={setMode} options={[{ value: 'career', label: t('mode.career') }, { value: 'sandbox', label: t('mode.sandbox') }]} />
                </Field>
                <Field label={t('new.history')}>
                  <Segmented<HistoryMode> value={history} onChange={setHistory} options={[{ value: 'historical', label: t('history.historical') }, { value: 'alternative', label: t('history.alternative') }]} />
                </Field>
                <Field label={t('new.realism')}>
                  <Segmented<Realism> value={realism} onChange={setRealism} options={(['relaxed', 'standard', 'realistic'] as Realism[]).map((r) => ({ value: r, label: t(`realism.${r}`) }))} />
                </Field>
                <Field label={t('new.competitors')} hint={`${Math.min(competitors, available)} / ${available}`}>
                  <Slider value={competitors} min={1} max={16} onChange={setCompetitors} />
                </Field>
                <Field label={t('new.seed')}>
                  <div className="flex gap-2">
                    <NumberInput value={seed} onChange={(v) => setSeed(Math.abs(Math.floor(v)))} />
                    <Button onClick={() => setSeed(Math.floor(Math.random() * 1e9))} aria-label={t('new.randomSeed')}>
                      <Dices size={16} />
                    </Button>
                  </div>
                </Field>
                <p className="col-span-2 text-xs text-muted">{t(`history.${history}.desc`)}</p>
              </div>
            )}
          </Card>
          <div className="space-y-4">
            <Card title={t('new.preview')}>
              <div className="flex items-center gap-3">
                <div className="flex h-14 w-14 items-center justify-center rounded-xl text-lg font-black text-white" style={{ background: color }}>
                  {shortName.slice(0, 3)}
                </div>
                <div className="min-w-0">
                  <div className="truncate font-semibold">{name || '—'}</div>
                  <div className="truncate text-xs text-muted">{slogan || t(`spec.${specialization}`)}</div>
                </div>
              </div>
              <div className="mt-4 space-y-1 text-sm text-muted">
                <div>
                  {city}, {t(`country.${country}`)} · {startYear}
                </div>
                <div>
                  {firstName} {lastName}, {age}
                </div>
                <div>{t(`diff.${difficulty}`)} · {t(`mode.${mode}`)}</div>
              </div>
            </Card>
            <div className="flex gap-2">
              {step > 0 && (
                <Button className="flex-1" onClick={() => setStep(step - 1)}>
                  {t('action.back')}
                </Button>
              )}
              {step < 2 ? (
                <Button variant="primary" className="flex-1" onClick={() => setStep(step + 1)}>
                  {t('action.next')}
                </Button>
              ) : (
                <Button variant="primary" className="flex-1" disabled={!name.trim() || used > SKILL_POOL} onClick={start}>
                  {t('new.start')}
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
