/** Staff, hiring and office (spec §26–27, first slice). */
import { Building, UserMinus, UserPlus } from 'lucide-react';
import { DEPARTMENTS, OFFICES, developmentSpeed, marketingPower, office, operationsPower, researchPerDay, type Department, type GameState } from '@engine/index';
import { Badge, Button, Card, Empty, Select, Stat, cx } from '@/components/ui';
import { useT } from '@/i18n';
import { money } from '@/lib/format';
import { useGame } from '@/store/game';

export function Employees({ state }: { state: GameState }) {
  const t = useT();
  const send = useGame((s) => s.send);
  const off = office(state);
  const pi = state.economy.priceIndex;
  const payroll = state.employees.reduce((s, e) => s + e.salary / 12, 0);
  const full = state.employees.length >= off.capacity;

  return (
    <div className="animate-in grid grid-cols-[1fr_380px] gap-4 p-5">
      <div className="space-y-4">
        <div className="grid grid-cols-5 gap-3">
          <Card><Stat label={t('hr.headcount')} value={`${state.employees.length} / ${off.capacity}`} tone={full ? 'warn' : undefined} /></Card>
          <Card><Stat label={t('hr.payroll')} value={`${money(payroll)}/${t('unit.mo')}`} /></Card>
          <Card><Stat label={t('hr.rp')} value={`${researchPerDay(state).toFixed(1)} ${t('unit.rpDay')}`} /></Card>
          <Card><Stat label={t('hr.devSpeed')} value={`×${developmentSpeed(state).toFixed(2)}`} /></Card>
          <Card><Stat label={t('hr.marketing')} value={marketingPower(state).toFixed(1)} sub={t('hr.ops', { v: operationsPower(state).toFixed(1) })} /></Card>
        </div>
        <Card title={t('hr.staff')} pad={false}>
          {state.employees.length === 0 ? (
            <Empty title={t('hr.noStaff')} text={t('hr.noStaffText')} />
          ) : (
            <table className="w-full text-sm">
              <thead className="text-left text-xs text-muted">
                <tr className="border-b border-line">
                  <th className="px-4 py-2 font-medium">{t('hr.name')}</th>
                  <th className="px-2 py-2 font-medium">{t('hr.department')}</th>
                  <th className="px-2 py-2 font-medium">{t('hr.skill')}</th>
                  <th className="px-2 py-2 font-medium">{t('hr.morale')}</th>
                  <th className="px-2 py-2 text-right font-medium">{t('hr.salary')}</th>
                  <th className="px-4 py-2" />
                </tr>
              </thead>
              <tbody>
                {state.employees.map((e) => (
                  <tr key={e.id} className="border-b border-line/50 last:border-0">
                    <td className="px-4 py-2">
                      <div className="font-medium">{e.firstName} {e.lastName}</div>
                      <div className="text-xs text-muted">{t('hr.ageExp', { age: e.age, exp: e.experience })}</div>
                    </td>
                    <td className="w-40 px-2 py-2">
                      <Select<Department> value={e.department} onChange={(department) => void send({ type: 'hr.move', employeeId: e.id, department })} options={DEPARTMENTS.map((d) => ({ value: d, label: t(`dept.${d}`) }))} />
                    </td>
                    <td className="num px-2 py-2">{e.skill}</td>
                    <td className={cx('num px-2 py-2', e.morale < 35 ? 'text-bad' : e.morale > 70 ? 'text-ok' : '')}>{e.morale.toFixed(0)}</td>
                    <td className="num px-2 py-2 text-right">{money(e.salary)}/{t('unit.yr')}</td>
                    <td className="px-4 py-2 text-right">
                      <div className="flex justify-end gap-1">
                        <Button size="sm" onClick={() => void send({ type: 'hr.raise', employeeId: e.id, percent: 10 })}>+10%</Button>
                        <Button size="sm" variant="ghost" title={t('hr.fire')} onClick={() => void send({ type: 'hr.fire', employeeId: e.id })}><UserMinus size={14} /></Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Card>
        <Card title={t('hr.candidates')} pad={false}>
          <div className="divide-y divide-line/60">
            {state.candidates.map((c) => (
              <div key={c.id} className="flex items-center gap-3 px-4 py-2.5 text-sm">
                <div className="min-w-0 flex-1">
                  <div className="font-medium">{c.firstName} {c.lastName}</div>
                  <div className="text-xs text-muted">{t(`dept.${c.department}`)} · {t('hr.ageExp', { age: c.age, exp: c.experience })}</div>
                </div>
                <Badge tone={c.skill >= 70 ? 'ok' : c.skill >= 45 ? 'accent' : 'neutral'}>{t('hr.skillN', { n: c.skill })}</Badge>
                <div className="num w-28 text-right">{money(c.salary)}/{t('unit.yr')}</div>
                <Button size="sm" variant="primary" disabled={full && state.settings.mode !== 'sandbox'} onClick={() => void send({ type: 'hr.hire', candidateId: c.id })}>
                  <UserPlus size={14} /> {t('hr.hire')}
                </Button>
              </div>
            ))}
          </div>
          <div className="px-4 py-2 text-xs text-muted">{t('hr.candidatesHelp')}</div>
        </Card>
      </div>
      <Card title={t('office.title')}>
        <div className="mb-4 flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-card bg-accent/15 text-accent"><Building size={22} /></div>
          <div>
            <div className="font-semibold">{t(`office.${off.key}`)}</div>
            <div className="text-xs text-muted">{t('office.stats', { cap: off.capacity, labs: off.labs, rent: money(off.rent * pi) })}</div>
          </div>
        </div>
        <div className="space-y-1.5">
          {OFFICES.map((o) => (
            <div key={o.level} className={cx('flex items-center justify-between rounded-btn px-2.5 py-2 text-sm', o.level === state.officeLevel ? 'bg-accent/10' : 'hover:bg-hover/50')}>
              <div className="min-w-0">
                <div className="truncate">{t(`office.${o.key}`)}</div>
                <div className="num text-xs text-muted">{o.capacity} · {money(o.rent * pi)}/{t('unit.mo')} · R&D ×{o.research}</div>
              </div>
              {o.level !== state.officeLevel && (
                <Button size="sm" disabled={o.capacity < state.employees.length} onClick={() => void send({ type: 'office.move', level: o.level })} title={t('office.moveCost', { c: money(o.rent * 3 * pi) })}>
                  {t('office.move')}
                </Button>
              )}
            </div>
          ))}
        </div>
        <p className="mt-3 text-xs text-muted">{t('office.help')}</p>
      </Card>
    </div>
  );
}
