// Desktop and phone page screens that load only when first opened, so the app's first download stays small.
// Moved out of TradingJournal.jsx unchanged; shared helpers still live there and are imported back.
import React, { useState, useEffect, useMemo, useRef, useCallback, useContext } from "react";
import { yearHighlights } from "./yearHighlights.js";
import { MOBILE_MEDIA } from "./mobileNavigation.js";
import { usePageState, useWhenChanged } from "./NavigationSession.jsx";
import { localDateKey } from "./dateUtils";
import { guardrailsView } from "./guardrailsView.js";
import { entryTypeKey, entryTypeLabel, classifiedTags, confluenceLabels, classificationWritingEnabled, classificationSection } from "./workspaceClassification.js";
import { AreaChart, CartesianGrid, XAxis, YAxis, Tooltip, ReferenceLine, Area, ReferenceDot, BarChart, Bar, Cell, RadarChart, PolarGrid, PolarAngleAxis, Radar } from "recharts";
import { getChartAnimation } from "./chartMotion";
import { pipUnit } from "./positionSizing.js";
import { pipsSummary, tradePips } from "./tradePips.js";
import PlanAdherenceCard from "./PlanAdherenceCard.jsx";
import { Star, ArrowRight, Clock as ClockIcon, ShieldCheck, BarChart3, Calendar as CalendarIcon, ChevronUp, ChevronDown, CheckCircle2, Pencil, Trash2, SlidersHorizontal, ArrowDownUp, X, Search, ChevronLeft, ChevronRight, Plus, Flag, List, RotateCcw, Check, ArrowDownToLine, Repeat2, ArrowUpFromLine, WalletCards, Brain, AlertTriangle, Layers, Link2, FileText, Zap, UserRound, Target, ImagePlus } from "lucide-react";
import { followAnalyticsPointer } from "./analyticsTooltip.js";
import GuardrailsRow from "./GuardrailsRow.jsx";
import { useLatestYear, dataYears, latestYearWith } from "./latestYear.js";
import YearSwitch from "./YearSwitch.jsx";
import ChallengeTag, { challengeTagLabel } from "./ChallengeTag.jsx";
import GrowthGoalsCard from "./GrowthGoalsCard.jsx";
import { ThemeSelect, ConfirmDeleteButton } from "./JournalControls";
import { emptyPhoneTradeFilters, matchesPhoneTrade } from "./mobileTradeFilters.js";
import { activeBalances, isMultiBalanceWorkspace } from "./balanceModel";
import { scopeChallengeAccount } from "./challengeLifecycle";
import { readNewsFilters, saveNewsFilters, NEWS_CURRENCIES, matchesNewsFilters, toggleNewsCurrency } from "./newsPreferences";
import { readNewsArchive, newsWeekKey, archivedNewsEvents } from "./newsArchive";
import { getCalendarWindow } from "./forexFactory";
import { NEWS_FOCUS_EVENT_KEY, NewsAlertControls } from "./NewsAlerts";
import { weekStartOffset, displayWeekdays, startOfDisplayWeek } from "./displayPreferences";
import { loadPeriodReviewContent } from "./journalCloudCache";
import { failedOutcome } from "./syncOutcome.js";
import { tradesToReview } from "./tradeNotices.js";
import PhoneAccountPill from "./PhoneAccountPill.jsx";
import PhoneHeaderSlot from "./PhoneHeaderSlot.jsx";
import NeedsReviewPanel from "./NeedsReviewPanel.jsx";
import { useConfirmation } from "./ConfirmationDialog.jsx";
import { scopedFinanceProfitCycle as financeProfitCycle, savingsForBalance, savingsOwner, savingsBalance as financeSavingsBalance } from "./financeScope";
import { financeOverdraftWarning } from "./financialValidation.js";
import { savingsAllocation } from "./savingsSchedule";
import SavingsSetupWindow from "./SavingsSetupWindow.jsx";
import SavingsPage from "./SavingsPage.jsx";
import SavingsPlanCard from "./SavingsPlanCard.jsx";
import { psychologyMetrics } from "./psychologyMetrics";
import { useRuleOrdering, EntryConfluenceSetup } from "./WorkspaceClassification.jsx";
import { DEFAULT_INSTRUMENTS, sameInstrument, instrumentGroup, normalizeInstrument, INSTRUMENT_GROUPS } from "./instrumentCatalog";
import { useNavStep } from "./useBackNavigation.js";
import { useStepMotion, pageMoveDuration } from "./MobilePageStage.jsx";
import { adminOfficeUiEnabled } from "./adminOfficeApi.js";
import MembershipManagement from "./MembershipManagement.jsx";
import MobileSetupHome from "./MobileSetupHome.jsx";
import { activeRoutineItems } from "./dailyRoutine";
import { DailyRoutineManagement } from "./DailyRoutine.jsx";
import CertificateArchive from "./CertificateArchive.jsx";
import { lazyPage } from "./lazyPage.jsx";
import { usePhoneTradeDialog } from "./usePhoneTradeDialog.js";
import { createPortal } from "react-dom";
import { MobileSetupList, MobileRiskPresets } from "./MobileSetupLists";
import { isChallengeEnabled, buildChallengePlan } from "./challengeModel";
import { groupCalendarTradesByDay as groupByDay, buildCalendarMonthGrid as buildMonthGrid, calendarWeeklyBreakdown as computeWeeklyBreakdown } from "./calendarAggregation.js";
import { compactCalendarAmount, mobileCalendarWeeks } from "./mobileCalendar.js";
import { DEFAULT_QUESTIONS as REVIEW_DEFAULT_QUESTIONS } from "./reviewQuestions.js";
import { PanelPrefsContext } from "./panelPrefsContext.js";
import { markupStatus } from "./markupLifecycle.js";
import StackedExposureCard from "./StackedExposureCard.jsx";
import { monthlyPnlRange } from "./monthlyPnl";
import { AccountGuardrailsPanel, CalendarPerformanceNarrative, Card, CompactChartTooltip, DEFAULT_MISTAKE_TAGS, DdMoneyCount, Field, ImagePreview, JournalEntryLayout, MONTH_NAMES, Modal, RatingDisplay, ResponsiveContainer, SESSIONS, SHELL_V2, ScreenshotUploader, UI_COLORS, accountGuardrails, allMistakeTags, clamp, classify, closedTrades, computeDayOfWeekPerformance, computeMonthlyPerformance, computeStats, computeWeeklyPerformanceAll, currencySymbol, currentTradeNetPnl, customInstrumentSymbol, financeMovementBelongsToBalance, financeTotals, financeTradingImpact, fmtBalance, fmtMoney, fmtMoneyShort, formatAccountBasePercent, formatDate, formatMonthYear, formatRatio, formatTime, getWeekRangeFromEvents, isRunningTrade, norm, normalizeSession, nowTime, scopeAccountToBalance, screenshotCaption, screenshotSource, todayISO, tradeNote, tradeScreenshotItems, tradingOpeningBalance, useDashboardBalanceCountUp, useDeviceManagementList, wrColorClass } from "./TradingJournal.jsx?header-controls=161";
import LiveEconomicCalendar from './LiveEconomicCalendar.jsx';
import { isTagHidden, mistakeCosts, tagKey, toggleHiddenTag, tradeTags, visibleMistakeTags } from './mistakeCosts.js';

const ReviewPage = lazyPage(() => import('./ReviewPage.jsx'), {variant:'list', label:'Loading review'});

const MobileAnalyticsPulse = lazyPage(() => import('./MobileAnalyticsPulse.jsx'), {label:'Loading analytics'});

const MobileNews = lazyPage(() => import('./MobileNews.jsx'), {variant:'list', label:'Loading news'});

const MobileJournalTimeline = lazyPage(() => import('./MobileJournalTimeline.jsx'), {variant:'list', label:'Loading trade logs'});

const MobileFinance = lazyPage(() => import('./MobileFinance.jsx'), {label:'Loading finance'});

const DesktopFinanceV2 = lazyPage(() => import('./DesktopFinance.jsx'), {label:'Loading finance'});

const MobilePsychologyLab = lazyPage(() => import('./MobilePsychologyLab.jsx'), {label:'Loading psychology lab'});

const DesktopPsychologyV2 = lazyPage(() => import('./DesktopPsychology.jsx'), {label:'Loading psychology'});

const DesktopJournalSetup = lazyPage(() => import('./DesktopJournalSetup.jsx'), {variant:'list', label:'Loading journal setup'});

const AdminOfficeLauncher = lazyPage(() => import('./AdminOffice.jsx').then(module => ({default: module.AdminOfficeLauncher})), {variant:'list', label:'Loading admin office'});

const MobileDailyRoutine = lazyPage(() => import('./MobileDailyRoutine'), {variant:'list', label:'Loading daily routine'});

const cTraderOpeningIsUnknown = (trade) => /Imported cTrader position #.*\[close-only\]/i.test(trade?.context || "") && !trade?.time;

const fmtBalanceShort = (n, currency) => fmtMoneyShort(n, currency).replace(/^\+/, "");

const tradeRiskReward = (trade) => Number(trade?.pnl) < 0 ? -1 : Math.max(0, Number(trade?.rr) || 0);

const tradeTimestamp = (date, time) => {
  if (!date || !time) return null;
  const match = String(time).trim().match(/^(\d{1,2}):(\d{2})(?:\s*([AaPp][Mm]))?$/);
  if (!match) return null;
  let hours = Number(match[1]);
  const minutes = Number(match[2]);
  const meridiem = match[3]?.toLowerCase();
  if (meridiem) hours = hours % 12 + (meridiem === "pm" ? 12 : 0);
  const value = new Date(`${date}T${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:00`).getTime();
  return Number.isFinite(value) ? value : null;
};

const tradeDurationMinutes = (trade) => {
  const opened = tradeTimestamp(trade?.date, trade?.time);
  const closed = tradeTimestamp(trade?.closeDate || trade?.date, trade?.closeTime);
  if (opened == null || closed == null || closed < opened) return null;
  return Math.round((closed - opened) / 60000);
};

const formatTradeDuration = (trade) => {
  const minutes = tradeDurationMinutes(trade);
  if (minutes == null) return trade?.heldFor || "—";
  if (minutes < 60) return `${minutes}m`;
  const days = Math.floor(minutes / 1440);
  const hours = Math.floor((minutes % 1440) / 60);
  const remainder = minutes % 60;
  const parts = days ? [`${days}d`, `${hours}h`] : [`${hours}h`];
  if (remainder) parts.push(`${remainder}m`);
  return parts.join(" ");
};

const wrBarClass = (wr) => (wr > 50 ? "tj-bar-green" : wr >= 30 ? "tj-bar-yellow" : "tj-bar-red");

const CHART_TICK = { fill: "var(--tj-chart-text)", fontSize: 13 };

const CHART_TOOLTIP_STYLE = { background: "var(--tj-tooltip-bg)", color: "var(--tj-text)", border: "1px solid var(--tj-border)", borderRadius: 8, fontSize: 14, boxShadow: "var(--tj-shadow)" };

function AttachedPnlCalendar({ account, monthCursor, setMonthCursor, onDayClick, balances = [], selectedBalanceId = "", onSelectBalance, className = "" }) {
  const year = monthCursor.getFullYear();
  const month = monthCursor.getMonth();
  const monthKey = `${year}-${String(month + 1).padStart(2, "0")}`;
  const byDay = groupByDay(account.trades, account.breakevenCap);
  (account.financeMovements || []).forEach((movement) => {
    if (!movement.date) return;
    const item = byDay[movement.date] || {pnl:0,count:0,cls:"be"};
    item.cash = (item.cash || 0) + financeTradingImpact(movement);
    item.cashCount = (item.cashCount || 0) + 1;
    item.cashType = movement.type;
    byDay[movement.date] = item;
  });
  const weeks = buildMonthGrid(year, month, byDay);
  const monthTrades = account.trades.filter((trade) => trade.date?.slice(0, 7) === monthKey);
  const monthStats = computeStats(monthTrades, account.breakevenCap);
  const snapshots = computeWeeklyBreakdown(account.trades, year, month, account.breakevenCap);
  return <Card className={`tj-attached-calendar ${className}`}>
    <div className="tj-attached-calendar-head">
      <div className="tj-attached-month-nav">
        <div className="tj-attached-month-controls">
        <button aria-label="Previous month" onClick={() => setMonthCursor(new Date(year, month - 1, 1))}><ChevronLeft size={16}/></button>
        <strong>{MONTH_NAMES[month]} {year}</strong>
        <button aria-label="Next month" onClick={() => setMonthCursor(new Date(year, month + 1, 1))}><ChevronRight size={16}/></button>
        <button className="tj-attached-this-month" onClick={() => setMonthCursor(new Date(new Date().getFullYear(), new Date().getMonth(), 1))}>This month</button>
        </div>
        {balances.length > 1 && <ThemeSelect value={selectedBalanceId} onChange={(event) => onSelectBalance?.(event.target.value)} label="Calendar account" variant="calendar-account"><option value="">All accounts</option>{balances.map((balance) => <option key={balance.id} value={balance.id}>{balance.name}{challengeTagLabel(balance.id)}</option>)}</ThemeSelect>}
      </div>
      <div className="tj-attached-month-result">
        <div className="tj-attached-month-metric"><small>MONTH NET</small><strong className={monthStats.netPnl >= 0 ? "tj-green" : "tj-red"}>{fmtMoneyShort(monthStats.netPnl)}</strong></div>
        <div className="tj-attached-month-metric"><small>ACTIVE DAYS</small><strong>{monthStats.dayClasses.length}</strong></div>
        <div className="tj-attached-month-outcomes">
          <div className="tj-month-win"><b>{monthStats.wins}</b><small><span className="tj-calendar-desktop-amount">WINS</span><span className="tj-calendar-phone-amount">{'WINS'.slice(0,1)}</span></small></div>
          <div className="tj-month-loss"><b>{monthStats.losses}</b><small><span className="tj-calendar-desktop-amount">LOSSES</span><span className="tj-calendar-phone-amount">{'LOSSES'.slice(0,1)}</span></small></div>
          <div className="tj-month-be"><b>{monthStats.be}</b><small>B/E</small></div>
        </div>
      </div>
    </div>
    <div className="tj-attached-calendar-scroll">
      <div className="tj-attached-calendar-grid">
        {displayWeekdays().map((day) => <div className="tj-attached-dow" key={day}><span className="tj-calendar-desktop-amount">{day}</span><span className="tj-calendar-phone-amount">{day.slice(0,1)}</span></div>)}
        <div className="tj-attached-dow tj-attached-week-heading">Week</div>
        {weeks.map((week, weekIndex) => <React.Fragment key={`week-${weekIndex}`}>
          {week.map((cell, dayIndex) => cell ? <button type="button" key={cell.iso} className={`tj-attached-day ${cell.cashCount ? "tj-attached-day-finance" : cell.count ? `tj-attached-day-${cell.cls || "be"}` : "tj-attached-day-quiet"} ${cell.iso === todayISO() ? "tj-attached-day-today" : ""}`} onClick={() => (cell.count || cell.cashCount) && onDayClick(cell.iso)} aria-label={`${cell.iso}${cell.count ? `, ${cell.count} trade${cell.count === 1 ? "" : "s"}, ${fmtMoney(cell.pnl)}` : ", no trades"}${cell.cashCount ? `, ${cell.cashCount} cash movement${cell.cashCount === 1 ? "" : "s"}, ${fmtMoney(cell.cash)}` : ""}`}>
            <span className="tj-attached-day-number">{cell.day}</span>
            {cell.cashCount ? <span title={fmtMoney(cell.cash)} className={`tj-attached-day-pill tj-attached-day-cash tj-attached-day-cash-${cell.cashType}`}><b className="tj-calendar-desktop-amount">{fmtMoneyShort(cell.cash)}</b><b className="tj-calendar-phone-amount">{compactCalendarAmount(cell.cash)}</b><i aria-label="Cash movements">↔</i></span> : cell.count ? <span title={fmtMoney(cell.pnl)} className="tj-attached-day-pill"><b className="tj-calendar-desktop-amount">{fmtMoneyShort(cell.pnl)}</b><b className="tj-calendar-phone-amount">{compactCalendarAmount(cell.pnl)}</b><i>{cell.count}</i></span> : <span className="tj-attached-day-placeholder"/>}
          </button> : <div className="tj-attached-day-empty" key={`empty-${weekIndex}-${dayIndex}`}/>) }
          {(() => { const snapshot = snapshots[weekIndex]; const percent = account.balance ? snapshot.pnl / account.balance * 100 : 0; return <div key={`snapshot-${weekIndex}`} className={`tj-attached-week ${snapshot.count ? `tj-attached-week-active ${snapshot.pnl >= 0 ? "tj-attached-week-win" : "tj-attached-week-loss"}` : ""}`}>
            <small>WEEK {weekIndex + 1}</small>
            <strong className={!snapshot.count ? "tj-muted-txt" : snapshot.pnl >= 0 ? "tj-green" : "tj-red"}>{snapshot.count ? formatAccountBasePercent(percent) : week.every((cell) => !cell || cell.iso > today) ? "—" : "0.00%"}</strong>
            <i className="tj-attached-week-bar"><b data-chart-fill="horizontal" style={{ width: `${snapshot.count ? snapshot.winRate : 0}%` }}/></i>
            <span>{snapshot.count ? `${snapshot.count} day${snapshot.count === 1 ? "" : "s"} · ${snapshot.winRate.toFixed(0)}% win` : week.every((cell) => !cell || cell.iso > today) ? "Upcoming" : "Quiet week"}</span>
          </div>; })()}
        </React.Fragment>)}
      </div>
    </div>
    <div className="tj-phone-calendar-legend"><span className="tj-green">●</span> Win <span className="tj-red">●</span> Loss <span className="tj-purple-txt">●</span> Cash movement</div>
    <div className="tj-phone-calendar-weeks">{mobileCalendarWeeks(snapshots).map(({start,end,snapshot}) => <div key={start} className={snapshot.count ? snapshot.pnl >= 0 ? 'is-win' : 'is-loss' : ''}><div><strong>{start===end ? `Week ${start}` : `Weeks ${start} – ${end}`}</strong><small>{snapshot.count ? `${snapshot.count} day${snapshot.count===1?'':'s'} · ${snapshot.winRate.toFixed(0)}% win` : end>start?'Quiet weeks':'Quiet week'}</small></div><b className={snapshot.count ? snapshot.pnl>=0?'tj-green':'tj-red' : 'tj-muted-txt'}>{snapshot.count ? formatAccountBasePercent(account.balance ? snapshot.pnl/account.balance*100 : 0) : '0.00%'}</b></div>)}</div>
  </Card>;
}

function getGrade(winRate, pnl, count) {
  if (!count) return "-";
  if (winRate >= 70 && pnl > 0) return "A+";
  if (winRate >= 60 && pnl > 0) return "A";
  if (winRate >= 50) return "B";
  if (winRate >= 30) return "C";
  return "D";
}

function InstrumentManager({ instruments, onSave, phone = false }) {
  const [search, setSearch] = useState("");
  const [openGroup, setOpenGroup] = useState("Major Forex");
  const [value, setValue] = useState("");
  const [group, setGroup] = useState("Major Forex");
  const [editing, setEditing] = useState(null);
  const [notice, setNotice] = useState("");
  const isDefault = (instrument) => DEFAULT_INSTRUMENTS.some((item) => sameInstrument(item, instrument.symbol));
  const available = [...DEFAULT_INSTRUMENTS.map((symbol) => ({symbol, group: instrumentGroup(symbol)})), ...instruments.filter((instrument) => !isDefault(instrument))];
  const add = () => {
    const next = normalizeInstrument(value);
    if (!next) return;
    if (available.some((item) => sameInstrument(item.symbol, next))) { setNotice(`${next} already exists in your instrument list.`); return; }
    onSave([...instruments, {symbol: next, group}]); setValue(""); setNotice(`${next} added to ${group}.`);
  };
  const rename = (old) => {
    const next = normalizeInstrument(editing?.value);
    if (!next) return;
    if (available.some((item) => item.symbol !== old.symbol && sameInstrument(item.symbol, next))) { setNotice(`${next} already exists in your instrument list.`); return; }
    onSave(instruments.map((item) => item.symbol === old.symbol ? {...item, symbol: next} : item)); setEditing(null); setNotice("");
  };
  const grouped = INSTRUMENT_GROUPS.map((groupName) => ({group:groupName, instruments:available.filter((instrument) => instrument.group === groupName)}));
  if (phone) {
    const needle = search.trim().toLowerCase();
    const chip = (instrument) => { const fixed = isDefault(instrument), isEditing = editing?.old?.symbol === instrument.symbol; if (fixed) return <span className="tj-setup-chip" key={instrument.symbol}>{instrument.symbol}</span>; return isEditing ? <span className="tj-setup-chip is-editing" key={instrument.symbol}><input autoFocus className="tj-input" aria-label={`Rename ${instrument.symbol}`} value={editing.value} onChange={(event) => setEditing({ ...editing, value: event.target.value })} onKeyDown={(event) => event.key === "Enter" && rename(instrument)}/><button type="button" aria-label="Save edit" onClick={() => rename(instrument)}><CheckCircle2 size={15}/></button><button type="button" aria-label="Cancel edit" onClick={() => setEditing(null)}><X size={15}/></button></span> : <span className="tj-setup-chip is-custom" key={instrument.symbol}>{instrument.symbol}<button type="button" aria-label={`Edit ${instrument.symbol}`} onClick={() => setEditing({ old: instrument, value: instrument.symbol })}><Pencil size={14}/></button><ConfirmDeleteButton className="tj-setup-chip-delete" title={`Remove ${instrument.symbol}`} onClick={() => onSave(instruments.filter((item) => item.symbol !== instrument.symbol))}><X size={15}/></ConfirmDeleteButton></span>; };
    const hits = needle ? available.filter((instrument) => instrument.symbol.toLowerCase().includes(needle)) : [];
    const own = available.filter((instrument) => !isDefault(instrument)).length;
    return <section className="tj-management-collection tj-instrument-manager tj-mi"><header className="tj-mi-head"><span aria-hidden="true"><BarChart3 size={22}/></span><div><h2>Instrument management</h2><p>Choose a group when adding your own instrument. This decides where it appears in the journal.</p></div></header><div className="tj-mi-chips"><span><b>{available.length}</b> Instruments</span><span><b>{own}</b> Your own</span></div>
      <label className="tj-mi-search"><Search size={18} aria-hidden="true"/><input aria-label="Search instruments" placeholder="Search instruments..." autoComplete="off" value={search} onChange={(event) => setSearch(event.target.value)}/>{search && <button type="button" aria-label="Clear search" onClick={() => setSearch("")}><X size={14}/></button>}</label>
      <div className="tj-mi-add"><input className="tj-input" aria-label="New instrument" value={value} placeholder="Add an instrument, e.g. EURGBP" onChange={(event) => {setValue(event.target.value);setNotice("");}} onKeyDown={(event) => event.key === "Enter" && add()}/><div className="tj-instrument-group-picker"><ThemeSelect label="Instrument group" value={group} onChange={(event) => setGroup(event.target.value)}>{INSTRUMENT_GROUPS.map((name) => <option key={name} value={name}>{name}</option>)}</ThemeSelect></div><button type="button" className="tj-btn-primary" onClick={add}>Add</button></div>{notice && <p className="tj-management-inline-notice" role="status">{notice}</p>}<p className="tj-mi-note">Built-in instruments stay in the list. Your own can be renamed or removed.</p>
      {needle ? <div className="tj-setup-group tj-mi-g is-open"><div className="tj-setup-chips">{hits.length ? hits.map(chip) : <p className="tj-setup-empty">No instruments match.</p>}</div></div> : grouped.map(({group: groupName, instruments: groupInstruments}, groupIndex) => { const open = openGroup === groupName; return <div className={`tj-setup-group tj-mi-g is-g${groupIndex % 5} ${open ? "is-open" : ""}`} key={groupName}><button type="button" aria-expanded={open} onClick={() => setOpenGroup(open ? null : groupName)}><i aria-hidden="true"/><b>{groupName}</b><em>{groupInstruments.length}</em><ChevronDown size={16} aria-hidden="true"/></button>{open && <div className="tj-setup-chips">{groupInstruments.map(chip)}</div>}</div>; })}</section>;
  }
  return <section className="tj-management-collection tj-instrument-manager"><h2>Instrument management</h2><small className="tj-management-count">{available.length} instruments</small><p className="tj-muted-txt">Choose a group when adding your own instrument. This decides where it appears in the journal.</p><div className="tj-inline-add"><input className="tj-input" value={value} placeholder="Add an instrument, e.g. EURGBP or NAS100" onChange={(event) => {setValue(event.target.value);setNotice("");}} onKeyDown={(event) => event.key === "Enter" && add()} /><select className="tj-input tj-instrument-group-select" aria-label="Instrument group" value={group} onChange={(event) => setGroup(event.target.value)}>{INSTRUMENT_GROUPS.map((name) => <option key={name}>{name}</option>)}</select><button type="button" className="tj-btn-primary" onClick={add}>Add</button></div>{notice && <p className="tj-management-inline-notice" role="status">{notice}</p>}<div className="tj-management-list tj-management-reveal-list">{grouped.map(({group: groupName, instruments: groupInstruments}) => <section className="tj-instrument-group" key={groupName}><h3>{groupName}</h3><div className="tj-management-tiles">{groupInstruments.map((instrument) => { const fixed = isDefault(instrument); return <div className="tj-rule-row" key={instrument.symbol}>{editing?.old?.symbol === instrument.symbol ? <input autoFocus className="tj-input" value={editing.value} onChange={(event) => setEditing({ ...editing, value: event.target.value })} onKeyDown={(event) => event.key === "Enter" && rename(instrument)} /> : <span>{instrument.symbol}</span>}<span className="tj-management-row-actions">{!fixed && <>{editing?.old?.symbol === instrument.symbol ? <><button className="tj-icon-btn" title="Save edit" onClick={() => rename(instrument)}><CheckCircle2 size={14}/></button><button className="tj-icon-btn" title="Cancel edit" onClick={() => setEditing(null)}><X size={14}/></button></> : <button className="tj-icon-btn" title="Edit custom instrument" onClick={() => setEditing({ old: instrument, value: instrument.symbol })}><Pencil size={14}/></button>}<ConfirmDeleteButton className="tj-icon-btn" title="Remove custom instrument" onClick={() => onSave(instruments.filter((item) => item.symbol !== instrument.symbol))}><Trash2 size={14}/></ConfirmDeleteButton></>}</span></div>; })}</div></section>)}</div></section>;
}

function ManagementCollection({ title, singular, items, defaults = [], onSave, emptyNote, phone = false, hidden = null, onHidden }) {
  const [value, setValue] = useState("");
  const [search, setSearch] = useState("");
  const [expanded, setExpanded] = useState(false);
  const [editing, setEditing] = useState(null);
  const isDefault = (item) => defaults.some((fixed) => fixed.toLowerCase() === item.toLowerCase());
  const available = [...defaults, ...items.filter((item) => !isDefault(item))];
  const filtered = available.filter((item) => item.toLowerCase().includes(search.trim().toLowerCase()));
  const shown = expanded || search.trim() ? filtered : filtered.slice(0, 9);
  const add = () => {
    const next = value.trim();
    if (!next || available.some((item) => item.toLowerCase() === next.toLowerCase())) return;
    onSave([...items, next]); setValue(""); setSearch(""); setExpanded(true);
  };
  const rename = () => {
    const next = editing?.value.trim();
    if (!next || available.some((item) => item !== editing.old && item.toLowerCase() === next.toLowerCase())) return;
    onSave(items.map((item) => item === editing.old ? next : item)); setEditing(null);
  };
  if (phone) return <MobileSetupList type={singular} emptyNote={emptyNote} rows={available.map(item => ({id:item, label:item, locked:isDefault(item), tag:singular === "mistake" ? "Preset" : "Default", hidden:hidden ? isTagHidden(hidden, item) : false}))} onToggleHide={hidden && onHidden ? (row => onHidden(toggleHiddenTag(hidden, row.label))) : undefined} onAdd={text => onSave([...items, text])} onRename={(id, text) => onSave(items.map(item => item === id ? text : item))} onDelete={id => onSave(items.filter(item => item !== id))}/>;
  return <section className="tj-management-collection">
    <h2>{title}</h2><small className="tj-management-count">{available.length} {singular}{available.length !== 1 ? "s" : ""}</small>
    {available.length > 0 && <input className="tj-input tj-management-search" aria-label="Search this list" placeholder="Search this list..." value={search} onChange={(event) => setSearch(event.target.value)}/>}
    <div className="tj-inline-add"><input className="tj-input" aria-label={`Add ${singular}`} placeholder={`Add ${singular === "instrument" || singular === "entry type" ? "an" : "a"} ${singular}...`} value={value} onChange={(event) => setValue(event.target.value)} onKeyDown={(event) => event.key === "Enter" && add()}/><button type="button" className="tj-btn-primary" onClick={add}>Add</button></div>
    {shown.length > 0 ? <div className="tj-management-tiles">{shown.map((item) => <div className="tj-rule-row" key={item}>
      {editing?.old === item ? <input autoFocus className="tj-input" aria-label={`Rename ${item}`} value={editing.value} onChange={(event) => setEditing({...editing, value:event.target.value})} onKeyDown={(event) => { if (event.key === "Enter") rename(); if (event.key === "Escape") setEditing(null); }}/> : <span>{item}</span>}
      <span className="tj-management-row-actions">{isDefault(item) ? <em className="tj-management-default">{singular === "mistake" ? "Preset" : "Default"}</em> : <>{editing?.old === item ? <><button className="tj-icon-btn" title="Save edit" onClick={rename}><CheckCircle2 size={14}/></button><button className="tj-icon-btn" title="Cancel edit" onClick={() => setEditing(null)}><X size={14}/></button></> : <button className="tj-icon-btn" title={`Edit ${item}`} onClick={() => setEditing({old:item,value:item})}><Pencil size={14}/></button>}<ConfirmDeleteButton className="tj-icon-btn" title={`Remove ${item}`} onClick={() => onSave(items.filter((existing) => existing !== item))}><Trash2 size={14}/></ConfirmDeleteButton></>}</span>
    </div>)}</div> : <div className="tj-management-empty"><span aria-hidden="true">✦</span><strong>{search.trim() ? "No matching records" : `No ${singular}s yet`}</strong><p>{search.trim() ? "Try a different search." : emptyNote}</p></div>}
    {!search.trim() && available.length > 9 && <button type="button" className="tj-management-more" aria-expanded={expanded} onClick={() => setExpanded((open) => !open)}>{expanded ? "Show fewer" : `+ ${available.length - 9} more ${singular}s`}</button>}
  </section>;
}

function ImportMappingsManager({ userId, instruments }) {
  const [mappings, setMappings] = useDeviceManagementList(userId, 'import-mappings', []);
  const [brokerName, setBrokerName] = useState('');
  const [journalName, setJournalName] = useState(instruments[0] || 'EUR/USD');
  const add = () => { const source = brokerName.trim(); if (!source) return; if (mappings.some((item) => item.source.toLowerCase() === source.toLowerCase())) return; setMappings([...mappings, {source, target:journalName}]); setBrokerName(''); };
  return <section className="tj-management-collection tj-management-tool"><h2>Import mappings</h2><small className="tj-management-count">{mappings.length} saved mappings</small><p className="tj-muted-txt">Use this when your broker calls an instrument something different from your journal.</p><div className="tj-inline-add tj-management-tool-add"><input className="tj-input" value={brokerName} placeholder="Broker name, e.g. GOLDm" onChange={(event) => setBrokerName(event.target.value)} onKeyDown={(event) => event.key === 'Enter' && add()}/><select className="tj-input" value={journalName} onChange={(event) => setJournalName(event.target.value)}>{instruments.map((instrument) => <option key={instrument}>{instrument}</option>)}</select><button type="button" className="tj-btn-primary" onClick={add}>Add</button></div><p className="tj-management-device-note">Saved on this device.</p>{mappings.length ? <div className="tj-management-tiles">{mappings.map((item) => <div className="tj-rule-row" key={item.source}><span>{item.source} <b>→</b> {item.target}</span><ConfirmDeleteButton className="tj-icon-btn" title={`Remove ${item.source}`} onClick={() => setMappings(mappings.filter((mapping) => mapping.source !== item.source))}><Trash2 size={14}/></ConfirmDeleteButton></div>)}</div> : <div className="tj-management-empty"><strong>No import mappings yet</strong><p>For example, map GOLDm to XAU/USD.</p></div>}</section>;
}

function RiskPresetsManager({ presets, onSave, phone = false }) {
  const setPresets = onSave;
  const [draft, setDraft] = useState({name:'',risk:'1',rr:'2'});
  const add = () => { if (!draft.name.trim() || !Number(draft.risk) || !Number(draft.rr)) return; setPresets([...presets, {...draft, name:draft.name.trim()}]); setDraft({name:'',risk:'1',rr:'2'}); };
  if (phone) return <MobileRiskPresets presets={presets} onSave={onSave}/>;
  return <section className="tj-management-collection tj-management-tool tj-risk-presets-manager"><h2>Risk presets</h2><small className="tj-management-count">{presets.length} presets</small><p className="tj-muted-txt">Quick risk and risk-to-reward choices for trade logging.</p><div className="tj-risk-preset-cards">{presets.map((preset) => <article key={preset.name}><header><h3>{preset.name}</h3><ConfirmDeleteButton className="tj-risk-preset-delete" title={`Remove ${preset.name}`} onClick={() => setPresets(presets.filter((item) => item !== preset))}><Trash2 size={14}/>Delete</ConfirmDeleteButton></header><div className="tj-risk-preset-metrics"><span><small>RISK</small><b>{preset.risk}%</b></span><span><small>TARGET</small><b>{preset.rr}R</b></span></div><div className="tj-risk-preset-balance" aria-hidden="true"><i/><i/></div><p>Risk {preset.risk}% · Target {preset.rr}R</p></article>)}</div><div className="tj-risk-preset-builder"><small>NEW PRESET</small><label>Preset name<input className="tj-input" value={draft.name} placeholder="e.g. Standard" onChange={(event) => setDraft({...draft,name:event.target.value})}/></label><label>Risk (%)<div className="tj-risk-preset-unit"><input className="tj-input" type="number" min="0.1" step="0.1" value={draft.risk} aria-label="Risk percent" onChange={(event) => setDraft({...draft,risk:event.target.value})}/></div></label><label>Target (R)<div className="tj-risk-preset-unit"><input className="tj-input" type="number" min="0.1" step="0.1" value={draft.rr} aria-label="Risk reward" onChange={(event) => setDraft({...draft,rr:event.target.value})}/></div></label><button type="button" className="tj-btn-primary" onClick={add}>Add preset</button></div><p className="tj-management-device-note">Saved on this device.</p></section>;
}

function DataBackupManager({ onExportBackup, onExportCloudRecovery, onImportBackup, snapshots = [], onRestoreSnapshot, protectedStorage, localOnly }) {
  const fileRef = useRef(null);
  const [pending,setPending]=useState(null);
  const ago = value => { const days=Math.floor((Date.now()-Date.parse(value))/86400000); return days<=0?'today':`${days} day${days===1?'':'s'} ago`; };
  const bytes = value => value<1024?`${value} B`:`${(value/1024).toFixed(1)} KB`;
  const latest=snapshots[0];
  return <section className="tj-management-collection tj-management-tool tj-backup-safeguard"><header className="tj-backup-safeguard-head"><span className="tj-backup-safeguard-icon"><ShieldCheck size={19} aria-hidden="true"/></span><div><h2>Data &amp; backup</h2><small>MANUAL BACKUP</small><p>Keep a complete copy before moving devices or making major changes.</p>{localOnly&&<p className="tj-muted-txt">{latest?`Last device backup ${ago(latest.createdAt)}.`:'No device snapshot yet.'} Storage: <b>{protectedStorage===true?'Protected':'Not protected'}</b>{protectedStorage===true?' — your browser is less likely to clear local journal data.':' — browser storage may be cleared when space is needed.'}</p>}</div></header><div className="tj-backup-safeguard-actions"><article className="tj-backup-export-card"><span className="tj-backup-action-icon">↓</span><h3>Save a copy</h3><p>Accounts, trades, trade plans, reviews, lists, and Daily Routine.</p><button type="button" className="tj-btn-primary" onClick={onExportBackup}>Export backup</button>{onExportCloudRecovery && <button type="button" className="tj-btn-outline" onClick={onExportCloudRecovery}>Export cloud recovery copy</button>}</article><article className="tj-backup-restore-card"><span className="tj-backup-action-icon">↑</span><h3>Restore a copy</h3><p>Use a backup file to replace the journal on this device.</p><button type="button" className="tj-btn-outline tj-backup-import" onClick={() => fileRef.current?.click()}>Import backup</button></article></div>{localOnly&&<section className="tj-backup-snapshot-list"><h3>Device snapshots</h3>{snapshots.length?<ul>{snapshots.map(snapshot=><li key={snapshot.id}><span><b>{snapshot.kind==='safety'?'Safety snapshot':'Automatic snapshot'}</b><small>{new Date(snapshot.createdAt).toLocaleString()} · {snapshot.tradeCount} trades · {bytes(snapshot.size)}</small></span><button type="button" className="tj-btn-outline" onClick={()=>setPending(snapshot)}>Restore</button></li>)}</ul>:<p className="tj-muted-txt">Snapshots are created after changes, at most once per hour.</p>}{pending&&<div className="tj-backup-safeguard-warning"><AlertTriangle size={16}/><p>Restore this snapshot? A safety snapshot of your current journal will be saved first.</p><button type="button" className="tj-btn-outline" onClick={()=>setPending(null)}>Cancel</button><button type="button" className="tj-btn-danger" onClick={()=>{onRestoreSnapshot?.(pending.id);setPending(null);}}>Restore snapshot</button></div>}</section>}<input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={(event) => {const file=event.target.files?.[0];event.target.value='';if(file)onImportBackup(file);}}/></section>;
}

function PhoneRoutineScreen({routine, onUpdate, onBack}) {
  // Leaving slides the screen out first (mobileMotion.css), then closes it.
  const [closing, setClosing] = useState(false), closeTimer = useRef(null);
  const leave = () => {
    if (closing) return;
    const wait = pageMoveDuration('pop');
    if (!wait) { onBack(); return; }
    setClosing(true);
    closeTimer.current = window.setTimeout(onBack, wait);
  };
  useEffect(() => () => window.clearTimeout(closeTimer.current), []);
  const {summary} = usePhoneTradeDialog(leave, true, {keepBottomBar:true});
  // Opened from inside a page, so it moves up to the app itself to sit above the page and beside the bar.
  return createPortal(<Modal navKey="daily-routine" title="Daily routine" className={`tj-ma-modal tj-mp-modal ${closing ? 'is-closing' : ''}`} centered wide onClose={leave}><MobileDailyRoutine routine={routine} onUpdate={onUpdate} summaryRef={summary}/></Modal>, document.querySelector('.tj-root') || document.body);
}

// Desktop Journal Setup v2 (after aaicorefx-desktop-journal-setup.html). false brings back the old desktop page.
const SETUP_V2 = true;

function ManagementPage({ onPhoneTitle, onClassificationSave, classificationReadOnly, rulesRequest, userId, account, membershipAdmin, revokeMembershipAdmin, typeTags, mistakeTags, hiddenMistakeTags = [], onHiddenMistakes, confluenceSessions, instruments, riskPresets, onRiskPresets, onTypeTags, onMistakes, onConfluence, onInstruments, onAddRule, onUpdateRule, onRemoveRule, onExportBackup, onExportCloudRecovery, promotionPanel, onImportBackup, snapshots, onRestoreSnapshot, protectedStorage, localOnly, routine, onUpdateRoutine, onRoutineProfile, onOpenRiskGuardrails, routineRequest }) {
  const [selected, setSelected] = usePageState('management', 'tj-nav-selected', routineRequest ? "daily-routine" : "instruments");
  const [phoneIndex,setPhoneIndex]=usePageState('management', 'tj-nav-phoneIndex', !routineRequest);
  const [handledRoutineRequest,setHandledRoutineRequest]=usePageState('management', 'tj-nav-routineRequest', 0);
  const managementRef=useRef(null);
  const [phone,setPhone]=useState(()=>window.matchMedia(MOBILE_MEDIA).matches);
  useEffect(()=>{const media=window.matchMedia(MOBILE_MEDIA),update=()=>setPhone(media.matches);media.addEventListener('change',update);return()=>media.removeEventListener('change',update);},[]);
  const activeSection = selected === "memberships" && !membershipAdmin ? "instruments" : selected === "playbooks" ? (routineRequest ? "daily-routine" : "instruments") : selected;
  const chooseList=id=>{setSelected(id);setPhoneIndex(false);};
  useEffect(() => { if (routineRequest && routineRequest !== handledRoutineRequest) {setSelected("daily-routine");setPhoneIndex(false);setHandledRoutineRequest(routineRequest);} }, [routineRequest,handledRoutineRequest]);
  useEffect(() => { if (rulesRequest) { setSelected("rules"); setPhoneIndex(false); } }, [rulesRequest]);
  useEffect(() => { if (selected === "playbooks") { setSelected(activeSection); setPhoneIndex(false); } }, [selected, activeSection]);
  useWhenChanged(()=>{if(window.matchMedia(MOBILE_MEDIA).matches){const target=managementRef.current?.closest('.tj-content');if(document.documentElement.dataset.tjDisplayMode==='browser')window.scrollTo({top:0});else target?.scrollTo({top:0});}},[activeSection,phoneIndex]);
  const editableClassification = classificationWritingEnabled && !classificationReadOnly && !account.isPlaceholder;
  const modernEntry = !account.isPlaceholder && (classificationWritingEnabled || account.classification?.entryTypes);
  const modernConfluences = !account.isPlaceholder && (classificationWritingEnabled || account.classification?.confluences);
  const ruleOrdering = useRuleOrdering(account,onClassificationSave,editableClassification);
  const entrySettings = modernEntry ? <EntryConfluenceSetup key={`${account.id}:entries`} workspace={account}
    section="entryTypes" onSave={onClassificationSave} editable={editableClassification}/> : null;
  const confluenceSettings = modernConfluences ? <EntryConfluenceSetup key={`${account.id}:confluences`} workspace={account}
    section="confluences" onSave={onClassificationSave} editable={editableClassification}/> : null;
  const certificates = [...(account.challengeCertificates || []), ...(account.balances || []).flatMap(balance => balance.challengeCertificates || [])];
  const lists = [
    ["instruments", "Instruments", DEFAULT_INSTRUMENTS.length + instruments.length],
    ["mistakes", "Mistakes", allMistakeTags(mistakeTags).length],
    ["confluences", "Confluences", modernConfluences ? classificationSection(account,"confluences").categories.length : typeTags.length],
    ["entries", "Entry types", modernEntry ? classificationSection(account,"entryTypes").items.filter(item=>!item.archived).length : confluenceSessions.length],
    ["rules", "Trading rules", (account.rules || []).length],
    ["risk-presets", "Risk presets", riskPresets.length],
    ["mappings", "Import mappings", ""],
    ["certificates", "Certificates", certificates.length],
    ["backup", "Data & backup", ""],
    ...(membershipAdmin ? [["memberships", "Memberships", ""]] : []),
  ];
  const activeLabel = activeSection === "daily-routine" ? "Daily routine" : lists.find(([id]) => id === activeSection)?.[1] || "Journal Setup";
  // A list inside Setup is a step of Setup. Daily routine is its own screen, which Back closes itself.
  const phoneListOpen = phone && !phoneIndex && activeSection !== "daily-routine";
  // Daily routine is a screen on top, so the Setup index stays drawn behind it while it slides.
  const phoneShowsIndex = phoneIndex || (phone && activeSection === "daily-routine");
  useNavStep(`setup:${activeSection}`, phoneListOpen, () => setPhoneIndex(true));
  // A list slides in over the Setup index. Daily routine is a screen on top with its own slide.
  useStepMotion(phoneListOpen ? 1 : 0);
  useEffect(() => { onPhoneTitle?.(phoneListOpen ? activeLabel : ''); return () => onPhoneTitle?.(''); }, [phoneListOpen, activeLabel]);
  const membershipPanel = membershipAdmin && activeSection === 'memberships'
    ? (adminOfficeUiEnabled ? <AdminOfficeLauncher/> : <MembershipManagement userId={userId} onAccessLost={revokeMembershipAdmin}/>)
    : null;
  if (SETUP_V2 && !phone) return <DesktopJournalSetup entrySettings={entrySettings} confluenceSettings={confluenceSettings} ruleOrdering={ruleOrdering} membershipAdmin={membershipAdmin} membershipPanel={membershipPanel} section={activeSection} onSection={chooseList} userId={userId} account={account} certificates={certificates} typeTags={typeTags} mistakeTags={mistakeTags} mistakeDefaults={DEFAULT_MISTAKE_TAGS} hiddenMistakeTags={hiddenMistakeTags} onHiddenMistakes={onHiddenMistakes} confluenceSessions={confluenceSessions} instruments={instruments} riskPresets={riskPresets} onRiskPresets={onRiskPresets} onTypeTags={onTypeTags} onMistakes={onMistakes} onConfluence={onConfluence} onInstruments={onInstruments} onAddRule={onAddRule} onUpdateRule={onUpdateRule} onRemoveRule={onRemoveRule} onExportBackup={onExportBackup} onExportCloudRecovery={onExportCloudRecovery} promotionPanel={promotionPanel} onImportBackup={onImportBackup} snapshots={snapshots} onRestoreSnapshot={onRestoreSnapshot} protectedStorage={protectedStorage} localOnly={localOnly} routine={routine} onUpdateRoutine={onUpdateRoutine}/>;
  return <Card className={`tj-management-reference ${phoneShowsIndex?'tj-management-phone-index':'tj-management-phone-list'} ${activeSection === "daily-routine" ? "tj-management-routine-view" : ""}`}><div ref={managementRef} className="tj-management-phone-back-wrap"/><header><small>JOURNAL SETUP</small><h1>Journal Setup</h1><p>Customize your trading workflow, rules, and journal preferences.</p></header>{phone&&phoneShowsIndex&&<MobileSetupHome routine={routine} onUpdateRoutine={onUpdateRoutine} lists={lists} onChoose={chooseList}/>}<div className="tj-management-layout">
    <nav className="tj-management-nav" aria-label="Journal Setup lists"><button type="button" aria-pressed={activeSection === "daily-routine"} onClick={() => chooseList("daily-routine")}><span>Daily routine</span><em>{activeRoutineItems(routine).length}</em><ChevronRight className="tj-management-phone-chevron" size={16} aria-hidden="true"/></button>{lists.map(([id,label,count]) => <button type="button" key={id} aria-pressed={activeSection === id} onClick={() => chooseList(id)}><span>{label}</span><em>{count}</em><ChevronRight className="tj-management-phone-chevron" size={16} aria-hidden="true"/></button>)}</nav>
    <div className="tj-management-content">
      {activeSection === "daily-routine" && (phone ? !phoneIndex && <PhoneRoutineScreen routine={routine} onUpdate={onUpdateRoutine} onBack={() => setPhoneIndex(true)}/> : <DailyRoutineManagement routine={routine} onUpdate={onUpdateRoutine} onProfile={onRoutineProfile}/>)}
      {activeSection === "instruments" && <InstrumentManager key="instruments" instruments={instruments} onSave={onInstruments} phone={phone}/>} 
      {activeSection === "mistakes" && <ManagementCollection key="mistakes" phone={phone} title={phone ? "Mistakes" : "Mistake management"} singular="mistake" items={mistakeTags} defaults={DEFAULT_MISTAKE_TAGS} onSave={onMistakes} hidden={hiddenMistakeTags} onHidden={onHiddenMistakes} emptyNote="Add mistakes to spot recurring patterns in your trades."/>}
      {activeSection === "confluences" && (confluenceSettings || <ManagementCollection key="confluences" phone={phone} title={phone ? "Confluences" : "Confluence"} singular="confluence" items={typeTags} onSave={onTypeTags} emptyNote="Add the signals you look for before an entry, like Trend or Liquidity. You can tag them on a trade when you log it."/>) }
      {activeSection === "entries" && (entrySettings || <ManagementCollection key="entries" phone={phone} title="Entry types" singular="entry type" items={confluenceSessions} onSave={onConfluence} emptyNote="Add the entry setups you use to compare performance across your trades."/>) }
      {activeSection === "rules" && <RulesPage managementView phone={phone} ruleOrdering={ruleOrdering} account={account} onAddRule={onAddRule} onUpdateRule={onUpdateRule} onRemoveRule={onRemoveRule}/>}
      {activeSection === "mappings" && <ImportMappingsManager userId={userId} instruments={[...DEFAULT_INSTRUMENTS, ...instruments.map(customInstrumentSymbol)]}/>} 
      {activeSection === "risk-presets" && <RiskPresetsManager presets={riskPresets} onSave={onRiskPresets} phone={phone}/>} 
      {activeSection === "certificates" && <CertificateArchive certificates={certificates} currency={account.baseCurrency}/>} 
      {membershipPanel}
      {activeSection === "backup" && promotionPanel}
      {activeSection === "backup" && <DataBackupManager onExportBackup={onExportBackup} onExportCloudRecovery={onExportCloudRecovery} onImportBackup={onImportBackup} snapshots={snapshots} onRestoreSnapshot={onRestoreSnapshot} protectedStorage={protectedStorage} localOnly={localOnly}/>}
    </div>
  </div></Card>;
}

function useCloseOnOutside(isOpen, onClose, preserveOnNavigation = false) {
  const surfaceRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return undefined;
    const closeWhenOutside = (event) => {
      if (event.target instanceof Element && event.target.closest(".tj-image-viewer, .tj-floating-picker")) return;
      if (preserveOnNavigation && event.target instanceof Element && event.target.closest('.tj-sidebar, .tj-mobile-bottom, .tj-mobile-sheet')) return;
      if (!surfaceRef.current?.contains(event.target)) onClose();
    };
    const closeWithEscape = (event) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("mousedown", closeWhenOutside, true);
    document.addEventListener("touchstart", closeWhenOutside, true);
    document.addEventListener("keydown", closeWithEscape);
    return () => {
      document.removeEventListener("mousedown", closeWhenOutside, true);
      document.removeEventListener("touchstart", closeWhenOutside, true);
      document.removeEventListener("keydown", closeWithEscape);
    };
  }, [isOpen, onClose, preserveOnNavigation]);

  return surfaceRef;
}

const periodMatchesTrade = (trade, type, key) => {
  if (!trade.date) return false;
  if (type === "monthly") return trade.date.slice(0, 7) === key;
  if (type === "annual") return trade.date.slice(0, 4) === key;
  const [year, quarter] = key.split("-Q");
  return trade.date.slice(0, 4) === year && Math.floor(new Date(`${trade.date}T00:00:00`).getMonth() / 3) + 1 === Number(quarter);
};

function reviewPeriodStats(trades, reviews, account, type, key) {
  const periodTrades = closedTrades(trades).filter((trade) => periodMatchesTrade(trade, type, key));
  const reviewedIds = new Set(reviews.map((review) => review.tradeId).filter(Boolean));
  const reviewedTrades = periodTrades.filter((trade) => reviewedIds.has(trade.id));
  const wins = periodTrades.filter((trade) => classify(trade.pnl, account.breakevenCap) === "win");
  const losses = periodTrades.filter((trade) => classify(trade.pnl, account.breakevenCap) === "loss");
  const netPnl = periodTrades.reduce((sum, trade) => sum + trade.pnl, 0);
  const coverage = periodTrades.length ? reviewedTrades.length / periodTrades.length : 0;
  const sessions = periodTrades.reduce((all, trade) => {
    const name = trade.entrySession || trade.session || "Unspecified";
    const item = all[name] || { name, pnl: 0, trades: 0 };
    item.pnl += trade.pnl; item.trades += 1; all[name] = item;
    return all;
  }, {});
  const entryTypes = periodTrades.reduce((all, trade) => {
    const key = entryTypeKey(trade);
    const item = all[key] || { name:entryTypeLabel(trade) || "Unspecified", pnl:0, trades:0, wins:0 };
    item.pnl += trade.pnl; item.trades += 1; item.wins += classify(trade.pnl, account.breakevenCap) === "win" ? 1 : 0; all[key] = item;
    return all;
  }, Object.create(null));
  const bestSession = Object.values(sessions).sort((a, b) => b.pnl - a.pnl)[0];
  const strongestEdge = Object.values(entryTypes).sort((a, b) => b.pnl - a.pnl)[0];
  return {
    trades: periodTrades,
    reviewedTrades,
    total: periodTrades.length,
    reviewed: reviewedTrades.length,
    wins: wins.length,
    losses: losses.length,
    breakeven: periodTrades.length - wins.length - losses.length,
    netPnl,
    returnPct: account.balance ? (netPnl / account.balance) * 100 : 0,
    winRate: periodTrades.length ? wins.length / periodTrades.length * 100 : 0,
    avgRR: periodTrades.length ? periodTrades.reduce((sum, trade) => sum + (Number(trade.rr) || 0), 0) / periodTrades.length : 0,
    coverage,
    performance: Number((coverage * 5).toFixed(1)),
    bestSession: bestSession?.name || "—",
    bestSessionPnl: bestSession?.pnl || 0,
    strongestEdge: strongestEdge?.name || "—",
    strongestEdgeWinRate: strongestEdge?.trades ? strongestEdge.wins / strongestEdge.trades * 100 : 0,
    strongestEdgeShare: periodTrades.length && strongestEdge ? strongestEdge.trades / periodTrades.length * 100 : 0,
  };
}

// Annual review balances use the same trading-capital rules as Finance: the
// immutable opening balance, closed-trade net P&L, deposits, withdrawals, and
// transfers that affect trading capital.  `accounts.balance` is a current
// snapshot, so it must not be used as the year's opening balance.
function reviewYearBalances(account, trades, year) {
  const startDate = `${year}-01-01`;
  const endDate = `${Number(year) + 1}-01-01`;
  const events = [
    ...closedTrades(trades).map((trade) => ({
      date: trade.closeDate || trade.date,
      value: currentTradeNetPnl(account, trade),
    })),
    ...(account.financeMovements || []).map((movement) => ({
      date: movement.date,
      value: financeTradingImpact(movement),
    })),
  ].filter((event) => event.date && Number.isFinite(Number(event.value)));
  const beforeYear = events
    .filter((event) => event.date < startDate)
    .reduce((total, event) => total + Number(event.value), 0);
  const inYear = events
    .filter((event) => event.date >= startDate && event.date < endDate)
    .reduce((total, event) => total + Number(event.value), 0);
  const opening = tradingOpeningBalance(account);
  const startBalance = opening + beforeYear;
  return { startBalance, endBalance: startBalance + inYear };
}

function reviewYearEquity(account, trades, year) {
  const startDate = `${year}-01-01`;
  const endDate = `${Number(year) + 1}-01-01`;
  const { startBalance } = reviewYearBalances(account, trades, year);
  const events = [
    ...closedTrades(trades).map((trade) => ({
      date: trade.closeDate || trade.date,
      value: currentTradeNetPnl(account, trade),
      order: 1,
    })),
    ...(account.financeMovements || []).map((movement) => ({
      date: movement.date,
      value: financeTradingImpact(movement),
      order: 0,
    })),
  ]
    .filter((event) => event.date >= startDate && event.date < endDate && Number.isFinite(Number(event.value)))
    .sort((a, b) => String(a.date).localeCompare(String(b.date)) || a.order - b.order);
  if (!events.length) return null;

  let balance = startBalance;
  return [{ label: startDate, value: balance }, ...events.map((event) => {
    balance += Number(event.value);
    return { label: event.date, value: balance };
  })];
}

// Quarterly review charts follow the exact same capital convention as the
// annual chart.  The only difference is the reporting window: start from the
// balance at the first day of the quarter, then plot each closed result and
// finance movement within that quarter.
function reviewQuarterEquity(account, trades, year, quarter) {
  const firstMonth = (Number(quarter) - 1) * 3 + 1;
  const startDate = `${year}-${String(firstMonth).padStart(2, "0")}-01`;
  const endDate = quarter === 4
    ? `${Number(year) + 1}-01-01`
    : `${year}-${String(firstMonth + 3).padStart(2, "0")}-01`;
  const allEvents = [
    ...closedTrades(trades).map((trade) => ({
      date: trade.closeDate || trade.date,
      value: currentTradeNetPnl(account, trade),
      order: 1,
    })),
    ...(account.financeMovements || []).map((movement) => ({
      date: movement.date,
      value: financeTradingImpact(movement),
      order: 0,
    })),
  ].filter((event) => event.date && Number.isFinite(Number(event.value)));

  const opening = tradingOpeningBalance(account) + allEvents
    .filter((event) => event.date < startDate)
    .reduce((total, event) => total + Number(event.value), 0);
  const quarterEvents = allEvents
    .filter((event) => event.date >= startDate && event.date < endDate)
    .sort((a, b) => String(a.date).localeCompare(String(b.date)) || a.order - b.order);
  if (!quarterEvents.length) return null;

  let balance = opening;
  return [{ label: startDate, value: balance }, ...quarterEvents.map((event) => {
    balance += Number(event.value);
    return { label: event.date, value: balance };
  })];
}

function reviewYearDrawdown(points) {
  if (!points?.length) return null;

  let peak = -Infinity;
  let maximumDrawdown = 0;

  for (const point of points) {
    const value = Number(point?.value);
    if (!Number.isFinite(value)) continue;

    peak = Math.max(peak, value);
    if (peak > 0) {
      maximumDrawdown = Math.max(maximumDrawdown, ((peak - value) / peak) * 100);
    }
  }

  return Number.isFinite(peak) ? maximumDrawdown : null;
}

// A titled card for the phone review (same look as the phone Log trade sections).
const PtSectionLite = ({ title, aside = null, children }) => <section className="pt-sec"><div className="pt-sec-t"><span>{title}</span>{aside}</div>{children}</section>;
function TradeReviewEditorModal({ trade, trades = [], existing, reviews = [], markups = [], account, onClose, onSave, readOnly = false, onEdit }) {
  const [savingReview, setSavingReview] = useState(false);
  const allTrades = trades.length ? trades : [trade];
  const createForm = (selectedTrade, saved) => ({ id: saved?.id, updatedAt: saved?.updatedAt, tradeId: selectedTrade.id, date: saved?.date || todayISO(), time: saved?.time || nowTime(), doneWell: saved?.doneWell || "", wentWrong: saved?.wentWrong || "", mistakes: tradeTags(selectedTrade), execution: saved?.execution || "", adherence: saved?.adherence || "", psychology: saved?.psychology || "", executionScore: saved?.executionScore || 0, adherenceScore: saved?.adherenceScore || 0, psychologyScore: saved?.psychologyScore || 0, lessons: saved?.lessons || "", actions: saved?.actions || "", notes: saved?.notes || "", screenshots: saved?.screenshots || [] });
  const [selectedTradeId, setSelectedTradeId] = useState(trade.id);
  const [doneIds, setDoneIds] = useState([]);
  const [form, setForm] = useState(() => createForm(trade, existing));
  // Shell v2: on desktop the review is a side panel (after the shell mockup). It opens on the trade record.
  const panelPrefs = useContext(PanelPrefsContext);
  const [deskReview] = useState(() => SHELL_V2 && !window.matchMedia(MOBILE_MEDIA).matches);
  const [phoneReview] = useState(() => window.matchMedia(MOBILE_MEDIA).matches);
  const [reviewTab, setReviewTab] = useState(0);
  const [reviewPanelOpen, setReviewPanelOpen] = useState(true);
  const reviewCloseTimer = useRef(0);
  useEffect(() => () => window.clearTimeout(reviewCloseTimer.current), []);
  const activeTrade = allTrades.find((item) => item.id === selectedTradeId) || trade;
  const linkedMarkup = markups.find((markup) => markup.id === activeTrade.premarketMarkupId);
  const markupScreenshots = linkedMarkup ? [
    ["preHTF", "Pre-session HTF"], ["preH4", "Pre-session MTF"], ["preM15", "Pre-session LTF"], ["postH4", "Post-session MTF"], ["postM15", "Post-session LTF"],
  ].flatMap(([key, label]) => (linkedMarkup.screenshots?.[key] || []).map((screenshot, index) => ({ key: `${key}-${index}`, label, src: screenshotSource(screenshot), caption: screenshotCaption(screenshot) }))) : [];
  const resultClass = classify(activeTrade.pnl, account?.breakevenCap || 0);
  const resultLabel = resultClass === "win" ? "Win" : resultClass === "loss" ? "Loss" : "Break-even";
  const accountBase = Number(account?.balance) || 0;
  const netReturn = accountBase ? Number(activeTrade.pnl || 0) / accountBase * 100 : 0;
  const grossPnl = Number(activeTrade.grossPnl ?? activeTrade.pnl) || 0;
  const grossReturn = accountBase ? grossPnl / accountBase * 100 : 0;
  const costs = Number(activeTrade.commission || 0) + Number(activeTrade.swap || 0);
  const costReturn = accountBase ? -costs / accountBase * 100 : 0;
  const checkedRules = (activeTrade.ruleEvaluations || []).filter((item) => item.checked).length;
  const totalRules = account?.rules?.filter((rule) => rule.active).length || 0;
  const compactDate = formatDate(activeTrade.date);
  const dayDate = formatDate(activeTrade.date);
  const set = (key, value) => setForm((current) => ({ ...current, [key]: value }));
  // Mistake tags: tap to label the trade. They save to the trade's own Mistakes list and change nothing else.
  const mistakeOptions = visibleMistakeTags(account?.mistakeTags, account?.hiddenMistakeTags, form.mistakes);
  const hasMistake = (tag) => (form.mistakes || []).some((item) => tagKey(item) === tagKey(tag));
  const toggleMistake = (tag) => setForm((current) => { const list = current.mistakes || []; return { ...current, mistakes: list.some((item) => tagKey(item) === tagKey(tag)) ? list.filter((item) => tagKey(item) !== tagKey(tag)) : [...list, tag] }; });
  const mistakeRow = !readOnly && <div className="rv-mtags" role="group" aria-label="Mistake tags">{mistakeOptions.map((tag) => <button type="button" key={tag} className={`rv-mtag ${hasMistake(tag) ? "is-on" : ""}`} aria-pressed={hasMistake(tag)} onClick={() => toggleMistake(tag)}>{tag}</button>)}</div>;
  const selectTrade = (id) => {
    const selected = allTrades.find((item) => item.id === id) || trade;
    const saved = reviews.find((review) => review.tradeId === id);
    setSelectedTradeId(id);
    setForm(createForm(selected, saved));
  };
  const save = async () => { if (savingReview) return; setSavingReview(true); try { const success = await onSave({ ...form, tradeId: activeTrade.id }); if (success !== false) onClose(); } finally { setSavingReview(false); } };
  const pct = (value) => `${value >= 0 ? "+" : ""}${value.toFixed(2)}%`;
  if (deskReview) {
    const closePanel = () => { if (!reviewPanelOpen) return; setReviewPanelOpen(false); reviewCloseTimer.current = window.setTimeout(onClose, 420); };
    const sectionKeys = ["doneWell", "wentWrong", "execution", "adherence", "psychology", "lessons", "actions"];
    const source = readOnly ? (existing || {}) : form;
    const written = sectionKeys.filter((key) => String(source[key] || "").trim()).length;
    const confluences = confluenceLabels(activeTrade);
    const shots = tradeScreenshotItems(activeTrade.screenshots);
    const price = (value) => value === "" || value == null ? "—" : Number(value).toLocaleString(undefined, { maximumFractionDigits: 8 });
    const box = (label, value, sub, tone = "") => <div className="tr2-kp"><small>{label}</small><b className={tone}>{value}</b><span>{sub}</span></div>;
    const row = (label, value, muted = false) => <div className="tr2-kv"><span>{label}</span><b className={muted ? "is-muted" : ""}>{value}</b></div>;
    const card = (Icon, title, aside, children, className = "") => <section className={`sp-card ${className}`}><header className="sp-card-head"><i aria-hidden="true"><Icon size={16} strokeWidth={2.2}/></i><div><h3>{title}</h3></div>{aside && <div className="sp-card-aside">{aside}</div>}</header>{children}</section>;
    const scoreButtons = (key, label) => <div className="tr2-score" role="group" aria-label={`${label} score`}>{[1,2,3,4,5].map((score) => <button key={score} type="button" aria-label={`${label}: ${score} out of 5`} aria-pressed={form[key] === score} title={`${score} out of 5`} onClick={() => set(key, score)}>{score}</button>)}</div>;
    const scoreDisplay = (value) => value ? <span className="tr2-score-readout" aria-label={`${value} out of 5`}>{value}/5</span> : null;
    const scoredAreas = [form.executionScore, form.adherenceScore, form.psychologyScore].filter(Boolean);
    const assessmentAverage = scoredAreas.length ? (scoredAreas.reduce((total, score) => total + score, 0) / scoredAreas.length).toFixed(1) : null;
    const area = (key, label, placeholder, Icon, tone = "", tall = false, scoreKey = "") => <div className={`tr2-c ${tone}`}><label htmlFor={`tr2-${key}`}>{Icon ? <Icon size={14}/> : <i aria-hidden="true"/>}{label}{scoreKey && scoreButtons(scoreKey, label)}</label><textarea id={`tr2-${key}`} className={`tr2-t ${tall ? "is-big" : ""}`} maxLength={600} placeholder={placeholder} value={form[key]} onChange={(event) => set(key, event.target.value)}/>{tone && <span className="tr2-cc">{form[key].length}/600</span>}</div>;
    const circumference = 113.1;
    // Redesign ("debrief"): result card, the record as one fold-out, a score dial, plain writing, and Save & Next.
    const scoreWords = ["Poor", "Weak", "OK", "Good", "Excellent"];
    const reviewedIds = new Set([...reviews.map((review) => review.tradeId), ...doneIds]);
    const at = allTrades.findIndex((item) => item.id === activeTrade.id);
    const nextTrade = [...allTrades.slice(at + 1), ...allTrades.slice(0, Math.max(0, at))].find((item) => item.id !== activeTrade.id && !reviewedIds.has(item.id)) || null;
    const waiting = allTrades.filter((item) => item.id !== activeTrade.id && !reviewedIds.has(item.id)).length;
    const scoreRow = (scoreKey, noteKey, label, placeholder) => <div className="rv-sc">
      <div className="rv-sc-top"><span>{label}</span><div className="rv-dots" role="group" aria-label={`${label} score`}>{[1,2,3,4,5].map((score) => <button key={score} type="button" aria-label={`${label}: ${score} out of 5`} aria-pressed={form[scoreKey] === score} title={scoreWords[score - 1]} className={form[scoreKey] >= score ? "is-on" : ""} onClick={() => set(scoreKey, form[scoreKey] === score ? 0 : score)}/>)}</div><em>{form[scoreKey] ? scoreWords[form[scoreKey] - 1] : "Not scored"}</em></div>
      <textarea id={`tr2-${noteKey}`} aria-label={`${label} note`} className="rv-t" maxLength={600} placeholder={placeholder} value={form[noteKey]} onChange={(event) => set(noteKey, event.target.value)}/>
    </div>;
    const plain = (key, label, placeholder, count = false) => <label className="rv-w"><span>{label}{count && <small>{String(form[key] || "").length}/600</small>}</span><textarea id={`tr2-${key}`} className="rv-t" maxLength={600} placeholder={placeholder} value={form[key]} onChange={(event) => set(key, event.target.value)}/></label>;
    const saveAndNext = async () => {
      if (savingReview) return;
      setSavingReview(true);
      try {
        const success = await onSave({ ...form, tradeId: activeTrade.id });
        if (success === false) return;
        setDoneIds((ids) => [...ids, activeTrade.id]);
        if (nextTrade) { selectTrade(nextTrade.id); document.querySelector(".rv .sp-scroll")?.scrollTo({ top: 0, behavior: "smooth" }); }
        else closePanel();
      } finally { setSavingReview(false); }
    };
    const avgValue = assessmentAverage ? Number(assessmentAverage) : 0;
    const record = <>
      <div className="tr2-g">
        {card(Layers, "Trade brief", <span className="tr2-mini"><b>{resultLabel}</b> · {entryTypeLabel(activeTrade) || "No model"}</span>, <>
          {row("Entry model", entryTypeLabel(activeTrade) || "Not logged", !(entryTypeLabel(activeTrade)))}
          {row("Mood shift", `${activeTrade.moodBefore || "Not logged"} → ${activeTrade.moodAfter || "Not logged"}`)}
          <div className="tr2-kv"><span>Rating</span><RatingDisplay value={activeTrade.rating || 0}/></div>
          <p className="tr2-n">{activeTrade.context || "No trade note added."}</p>
        </>)}
        <div className="tr2-col">
          {card(CheckCircle2, "Journal detail", <span className="tr2-mini">{confluences.length} confluence{confluences.length === 1 ? "" : "s"}</span>, <>
            <div className="tr2-jd"><small>Confluences</small>{confluences.length ? <div className="tr2-tags">{confluences.map((item) => <em key={item}>{item}</em>)}</div> : <p>No confluences logged.</p>}</div>
            <div className="tr2-jd"><small>Mistakes</small>{activeTrade.mistakes?.length ? <div className="tr2-tags is-bad">{activeTrade.mistakes.map((item) => <em key={item}>{item}</em>)}</div> : <p>No mistakes logged.</p>}</div>
            <div className="tr2-jd"><small>Screenshots</small>{shots.length ? <div className="tr2-shots">{shots.map(({ screenshot, label, key }) => <ImagePreview key={key} src={screenshotSource(screenshot)} media={screenshot} alt={label}/>)}</div> : <p>No screenshots added.</p>}</div>
          </>)}
          {card(Link2, "Linked trade plan", <span className="tr2-mini">{linkedMarkup ? (linkedMarkup.status || "Planned") : "Not linked"}</span>, linkedMarkup ? <>
            <strong className="tr2-mk">{formatDate(linkedMarkup.date)} · {linkedMarkup.instrument || linkedMarkup.market || "Untitled"}</strong>
            <div className="tr2-tags is-plain">{[linkedMarkup.market, linkedMarkup.bias, linkedMarkup.status || "Planned"].filter(Boolean).map((item) => <em key={item}>{item}</em>)}</div>
            {markupScreenshots.length ? <div className="tr2-shots">{markupScreenshots.map((shot) => <ImagePreview key={shot.key} src={shot.src} alt={`${shot.label} trade plan screenshot`}/>)}</div> : <p className="tr2-emp">No trade plan screenshots added yet.</p>}
          </> : <p className="tr2-emp">No trade plan was linked to this trade. {checkedRules}/{totalRules} rules checked.</p>)}
        </div>
      </div>
    </>;
    const recordLine = [entryTypeLabel(activeTrade) || "No model", `${confluences.length} confluence${confluences.length === 1 ? "" : "s"}`, `${activeTrade.mistakes?.length || 0} mistake${activeTrade.mistakes?.length === 1 ? "" : "s"}`, linkedMarkup ? "trade plan linked" : "no trade plan"].join(" · ");
    return <Modal entryPanel entryPanelOpen={reviewPanelOpen} entryPanelPosition={panelPrefs.position} entryPanelBehavior={panelPrefs.behavior} entryPanelUserId={`${panelPrefs.userId || "guest"}:review`} entryPanelWidth={720} title={readOnly ? "Trade review" : "Write trade review"} onClose={closePanel} className="tj-review-panel-modal">
      <div className="sp-form tr2 rv">
        <header className="rv-top"><div><h2>Trade review</h2><p>{readOnly ? "Read the record and the review" : waiting ? `${waiting} more waiting after this one` : "Last one waiting"}</p></div><button type="button" className="tj-modal-close sp-close" aria-label="Close trade review" title="Close (Esc)" onClick={closePanel}><X size={16} strokeWidth={2.4}/></button></header>
        <div className="sp-scroll">
          <section className={`rv-card ${activeTrade.pnl >= 0 ? "is-gain" : "is-loss"}`}>
            <div className="rv-card-h"><h3>{activeTrade.asset || "Trade"}</h3><span className={`rv-side ${activeTrade.direction === "BUY" ? "is-buy" : "is-sell"}`}>{activeTrade.direction || "—"}</span><span className="rv-when">{activeTrade.entrySession || activeTrade.session || "—"} · {compactDate}</span></div>
            <div className="rv-big"><b>{fmtMoney(activeTrade.pnl)}</b><span>{Number(activeTrade.rr || 0).toFixed(2)}R · {pct(netReturn)} · {resultLabel.toLowerCase()}</span></div>
            <div className="rv-facts"><div><small>Entry</small><b>{price(activeTrade.entryPrice)}</b></div><div><small>Exit</small><b>{price(activeTrade.exitPrice)}</b></div><div><small>Gross</small><b>{fmtMoney(grossPnl)}</b></div><div><small>Costs</small><b>{fmtMoney(-costs)}</b></div></div>
          </section>
          <details className="rv-rec" open={readOnly || undefined}><summary><FileText size={15}/><b>Trade record</b><small>{recordLine}</small></summary><div className="rv-rec-in">{record}</div></details>
          {readOnly ? <section className="sp-card"><header className="sp-card-head"><i aria-hidden="true"><FileText size={16} strokeWidth={2.2}/></i><div><h3>Recorded reflection</h3><small>{existing?.date ? `Reviewed ${formatDate(existing.date)}` : "Not reviewed yet"}</small></div></header>
              <div className="tr2-rec">{[["doneWell", "What went well"], ["wentWrong", "What went wrong"], ["execution", "Execution", "executionScore"], ["adherence", "Rule adherence", "adherenceScore"], ["psychology", "Psychology", "psychologyScore"], ["lessons", "Lessons learned"], ["actions", "Next adjustment"], ["notes", "Notes"]].map(([key, label, scoreKey]) => <div key={key}><small>{label}{scoreKey && scoreDisplay(existing?.[scoreKey])}</small><p>{existing?.[key] || "No note recorded."}</p></div>)}</div>
              {existing?.screenshots?.length > 0 && <div className="tr2-shots">{existing.screenshots.map((shot, index) => <ImagePreview key={index} src={screenshotSource(shot)} media={shot} alt="Review screenshot"/>)}</div>}
            </section> : <>
            <section className="rv-score">
              <div className="rv-dial" style={{"--v": avgValue / 5 * 100}} role="img" aria-label={assessmentAverage ? `Average score ${assessmentAverage} out of 5` : "Not scored yet"}><div><b>{assessmentAverage || "–"}</b><small>score / 5</small></div></div>
              <div className="rv-scs">
                {scoreRow("executionScore", "execution", "Execution", "Entry timing, fills, management")}
                {scoreRow("adherenceScore", "adherence", "Rule adherence", "Did you follow every rule?")}
                {scoreRow("psychologyScore", "psychology", "Psychology", "Focus, emotion, discipline")}
              </div>
            </section>
            <div className="rv-two">
              <div className="rv-pane is-good">{plain("doneWell", "What went well", "Entries that followed the plan, patience, good risk…", true)}</div>
              <div className="rv-pane is-bad"><div className="rv-w"><span><label htmlFor="tr2-wentWrong">What went wrong</label><small>{String(form.wentWrong || "").length}/600</small></span>{mistakeRow}<textarea id="tr2-wentWrong" className="rv-t" maxLength={600} placeholder="Rushed entries, ignored rules, moved stops…" value={form.wentWrong} onChange={(event) => set("wentWrong", event.target.value)}/></div></div>
            </div>
            <section className="rv-forward"><h4><Target size={15}/>Take it forward</h4><div className="rv-two is-flat">{plain("lessons", "Lesson learned", "The one thing to remember")}{plain("actions", "Next adjustment", "What changes on the next trade")}</div></section>
            <div className="rv-two is-flat">{plain("notes", "Notes", "Anything else worth recording…")}<div className="rv-w"><span>Screenshots</span><ScreenshotUploader max={2} screenshots={form.screenshots} emptyLabel="Add image" onChange={(update) => setForm((current) => ({ ...current, mediaEdited:true, screenshots: update(current.screenshots) }))}/></div></div>
            <div className="sp-grid sp-c2 rv-ref"><Field label="Trade"><ThemeSelect className="tj-input" label="Trade reference" value={selectedTradeId} onChange={(event) => selectTrade(event.target.value)}>{allTrades.map((item) => <option key={item.id} value={item.id}>{formatDate(item.date)} · {item.asset || "Trade"} · {fmtMoney(item.pnl)}</option>)}</ThemeSelect></Field><Field label="Review date"><input type="date" className="tj-input" value={form.date} onChange={(event) => set("date", event.target.value)}/></Field></div>
          </>}
        </div>
        <footer className="sp-foot">
          <span className="rv-ring" style={{"--p": written / 7 * 100}} aria-label={`${written} of 7 sections written`}><b>{written}/7</b></span>
          <span className="sp-foot-msg">{readOnly ? "Reading the review" : <><b>{written} of 7 written</b>{nextTrade && <small>Next: {nextTrade.asset || "Trade"} · {formatDate(nextTrade.date)} · {fmtMoney(nextTrade.pnl)}</small>}</>}</span>
          <button type="button" className="tj-btn-outline" onClick={closePanel}>Cancel</button>
          {readOnly ? onEdit && <button type="button" className="tj-btn-primary" onClick={onEdit}>Edit review</button>
            : <div className="rv-split"><button type="button" className="tj-btn-primary" disabled={savingReview} onClick={save}>{savingReview ? "Saving…" : "Save review"}</button>{nextTrade && <button type="button" className="tj-btn-primary rv-next" disabled={savingReview} title="Save and open the next trade waiting for review" onClick={saveAndNext}>Next<ChevronRight size={14} strokeWidth={2.6}/></button>}</div>}
        </footer>
      </div>
    </Modal>;
  }
  // Phone review: one page, no tabs. The trade on top, quiet rows for trade and date, 1–5 scores, plain writing, Save & next.
  if (phoneReview) {
    const words = ["Poor", "Weak", "OK", "Good", "Excellent"];
    const reviewedIds = new Set([...reviews.map((review) => review.tradeId), ...doneIds]);
    const at = allTrades.findIndex((item) => item.id === activeTrade.id);
    const nextTrade = [...allTrades.slice(at + 1), ...allTrades.slice(0, Math.max(0, at))].find((item) => item.id !== activeTrade.id && !reviewedIds.has(item.id)) || null;
    const waiting = allTrades.filter((item) => item.id !== activeTrade.id && !reviewedIds.has(item.id)).length;
    const source = readOnly ? (existing || {}) : form;
    const scored = [source.executionScore, source.psychologyScore, source.adherenceScore].filter(Boolean);
    const average = scored.length ? (scored.reduce((sum, value) => sum + value, 0) / scored.length).toFixed(1) : null;
    const pips = tradePips(activeTrade);
    const pipText = pips?.result == null ? "" : ` · ${pips.result > 0 ? "+" : pips.result < 0 ? "−" : ""}${Math.abs(pips.result)} pips`;
    const held = (() => { if (!activeTrade.date || !activeTrade.time || !activeTrade.closeDate || !activeTrade.closeTime) return null; const minutes = Math.round((new Date(`${activeTrade.closeDate}T${activeTrade.closeTime}`) - new Date(`${activeTrade.date}T${activeTrade.time}`)) / 60000); if (!Number.isFinite(minutes) || minutes < 0) return null; return minutes >= 60 ? `${Math.floor(minutes / 60)}h ${minutes % 60}m` : `${minutes}m`; })();
    const saveNext = async () => {
      if (savingReview) return;
      setSavingReview(true);
      try { const success = await onSave({ ...form, tradeId: activeTrade.id }); if (success === false) return; setDoneIds((ids) => [...ids, activeTrade.id]); if (nextTrade) { selectTrade(nextTrade.id); document.querySelector(".pt-rv")?.scrollTo({ top: 0, behavior: "smooth" }); } else onClose(); }
      finally { setSavingReview(false); }
    };
    const score = (key, noteKey, label, hint) => <div className="pt-score-row">
      <div className="pt-score-top"><div><b>{label}</b><small>{hint}</small></div><em>{source[key] ? words[source[key] - 1] : "Not scored"}</em></div>
      <div className="pt-score-dots" role="group" aria-label={`${label} score`}>{[1,2,3,4,5].map((value) => <button key={value} type="button" disabled={readOnly} aria-label={`${label}: ${value} out of 5`} aria-pressed={source[key] === value} className={source[key] === value ? "is-on" : ""} onClick={() => set(key, form[key] === value ? 0 : value)}>{value}</button>)}</div>
      <textarea rows={1} className="pt-score-note" aria-label={`${label} note`} readOnly={readOnly} maxLength={600} placeholder="A short note (optional)" value={source[noteKey] || ""} onChange={(event) => set(noteKey, event.target.value)}/>
    </div>;
    const write = (key, label, hint, placeholder) => <label className="pt-write"><span>{label}{hint && <small>{hint}</small>}</span><textarea rows={1} readOnly={readOnly} maxLength={600} placeholder={readOnly ? "Not written" : placeholder} value={source[key] || ""} onChange={(event) => { set(key, event.target.value); event.target.style.height = "auto"; event.target.style.height = `${Math.max(40, event.target.scrollHeight)}px`; }}/></label>;
    const loss = Number(activeTrade.pnl) < 0;
    return <Modal title={readOnly ? "Trade review" : "Review trade"} onClose={onClose} className="tj-entry-composer-modal tj-pt-modal tj-review-phone-modal" centered wide>
      <div className="pt pt-v2 pt-rv">
        <div className="pt-mk-top"><button type="button" className="pt-x" aria-label="Close trade review" onClick={onClose}><X size={18}/></button><div><b>{readOnly ? "Trade review" : "Review trade"}</b><small>{readOnly ? (existing?.date ? `Reviewed ${formatDate(existing.date)}` : "Not reviewed yet") : waiting ? `${waiting} more waiting after this one` : "Last one waiting"}</small></div></div>
        <div className="pt-list">
          <section className={`pt-rv-card ${loss ? "is-loss" : "is-win"}`}>
            <div className="pt-rv-pair"><b>{activeTrade.asset || "Trade"}</b><em className={activeTrade.direction === "BUY" ? "is-buy" : "is-sell"}>{activeTrade.direction || "—"}</em></div>
            <p>{[formatDate(activeTrade.date), activeTrade.time, activeTrade.entrySession || activeTrade.session, entryTypeLabel(activeTrade)].filter(Boolean).join(" · ")}</p>
            <div className="pt-rv-big"><b className={loss ? "is-loss" : "is-win"}>{fmtMoney(activeTrade.pnl)}</b><span>{Number(activeTrade.rr || 0).toFixed(2)}R{pipText}</span></div>
            <div className="pt-rv-facts"><div><small>Rules kept</small><b>{totalRules ? `${checkedRules} of ${totalRules}` : "—"}</b></div><div><small>Mood</small><b>{activeTrade.moodBefore || "—"} → {activeTrade.moodAfter || "—"}</b></div><div><small>Trade Plan</small><b>{linkedMarkup ? `${formatDate(linkedMarkup.date)} · ${linkedMarkup.bias || linkedMarkup.instrument || "Linked"}` : "Not linked"}</b></div><div><small>Held</small><b>{held || "—"}</b></div></div>
          </section>
          {!readOnly && <PtSectionLite title="Review">
            <div className="pt-row pt-in pt-rv-trade"><span className="pt-lb">Trade</span><ThemeSelect className="pt-rv-select" label="Trade reference" value={selectedTradeId} onChange={(event) => selectTrade(event.target.value)}>{allTrades.map((item) => <option key={item.id} value={item.id}>{formatDate(item.date)} · {item.asset || "Trade"} · {fmtMoney(item.pnl)}</option>)}</ThemeSelect></div>
            <label className="pt-row pt-in"><span className="pt-lb">Review date</span><input type="date" value={form.date} onChange={(event) => set("date", event.target.value)}/></label>
          </PtSectionLite>}
          <PtSectionLite title="Scores" aside={average && <span className="pt-aside">{average} / 5</span>}>
            {score("executionScore", "execution", "Execution", "Entry timing, fills, management")}
            {score("psychologyScore", "psychology", "Psychology", "Focus, emotion, discipline")}
            {score("adherenceScore", "adherence", "Rule adherence", "Did you follow every rule?")}
          </PtSectionLite>
          <PtSectionLite title="Reflection">
            {write("doneWell", "What went well", "", "Entries that followed the plan, patience, good risk…")}
            {write("wentWrong", "What went wrong", "", "What you'd do differently…")}
            {write("lessons", "Lesson learned", "The one thing to remember", "Write here…")}
            {write("actions", "Next adjustment", "What changes on the next trade", "Write here…")}
          </PtSectionLite>
          {!readOnly && mistakeOptions.length > 0 && <PtSectionLite title="Mistakes" aside={<span className="pt-aside">{(form.mistakes || []).length}</span>}><div className="pt-rv-tags" role="group" aria-label="Mistake tags">{mistakeOptions.map((tag) => <button type="button" key={tag} aria-pressed={hasMistake(tag)} className={hasMistake(tag) ? "is-on" : ""} onClick={() => toggleMistake(tag)}>{tag}</button>)}</div></PtSectionLite>}
          <PtSectionLite title="Screenshot">{readOnly ? (existing?.screenshots?.length ? <div className="pt-rv-shots">{existing.screenshots.map((shot, index) => <ImagePreview key={index} src={screenshotSource(shot)} media={shot} alt="Review screenshot"/>)}</div> : <p className="pt-hint-line">No screenshot.</p>) : <ScreenshotUploader max={2} screenshots={form.screenshots} emptyLabel="Add image" onChange={(update) => setForm((current) => ({ ...current, mediaEdited:true, screenshots: update(current.screenshots) }))}/>}</PtSectionLite>
          <PtSectionLite title="Notes">{write("notes", "", "", "Anything else worth recording…")}</PtSectionLite>
        </div>
        <div className="pt-ft"><div className="pt-ft-row">
          <button type="button" className="pt-save pt-cancel" onClick={onClose}>{readOnly ? "Close" : "Cancel"}</button>
          {readOnly ? onEdit && <button type="button" className="pt-save" onClick={onEdit}>Edit review</button>
            : <><button type="button" className="pt-save" disabled={savingReview} onClick={save}>{savingReview ? "Saving…" : "Save review"}</button>{nextTrade && <button type="button" className="pt-save pt-next" disabled={savingReview} onClick={saveNext}>Save & next</button>}</>}
        </div></div>
      </div>
    </Modal>;
  }
  return <Modal title={readOnly ? "Trade review" : "Write trade review"} onClose={onClose} className={`tj-entry-composer-modal tj-review-composer-modal tj-review-editor-modal ${readOnly ? "tj-review-view-modal" : ""}`} centered wide>
    <div className="tj-review-trade-banner"><div><strong>{activeTrade.asset || "Trade"}</strong><span><b className={activeTrade.direction === "BUY" ? "tj-green" : "tj-red"}>{activeTrade.direction}</b><em>{activeTrade.entrySession || activeTrade.session || "—"}</em><em>{compactDate}</em><em>{Number(activeTrade.rr || 0).toFixed(2)}R</em></span></div><strong className={activeTrade.pnl >= 0 ? "tj-green" : "tj-red"}>{fmtMoney(activeTrade.pnl)}</strong></div>
    <JournalEntryLayout initialPanel={readOnly ? 0 : 1} label="Trade review sections" compactNumbers>
    <section title="Trade record">
    <div className="tj-review-reference-stack">
      <section className="tj-review-reference-card"><header><span>Trade brief</span><small>{resultLabel} · {entryTypeLabel(activeTrade) || "No model"}</small></header><div className="tj-review-brief-rows"><div><span>RESULT</span><strong>{resultLabel} · {fmtMoney(activeTrade.pnl)} · {Number(activeTrade.rr || 0).toFixed(2)}R</strong></div><div><span>Entry model</span><strong>{entryTypeLabel(activeTrade) || "Not logged"}</strong></div>{!readOnly && <><div><span>Entry price</span><strong>{activeTrade.entryPrice === "" || activeTrade.entryPrice == null ? "—" : Number(activeTrade.entryPrice).toLocaleString(undefined, { maximumFractionDigits: 8 })}</strong></div><div><span>Exit price</span><strong>{activeTrade.exitPrice === "" || activeTrade.exitPrice == null ? "—" : Number(activeTrade.exitPrice).toLocaleString(undefined, { maximumFractionDigits: 8 })}</strong></div></>}<div><span>Mood shift</span><strong>{activeTrade.moodBefore || "Not logged"} → {activeTrade.moodAfter || "Not logged"}</strong></div><div><span>Rating</span><RatingDisplay value={activeTrade.rating || 0} /></div></div><p>{activeTrade.context || "No trade note added."}</p></section>
      <section className="tj-review-reference-card"><header><span>Linked trade plan</span><small>{linkedMarkup?.status || (linkedMarkup ? "Planned" : "Not linked")}</small></header>{linkedMarkup ? <><strong className="tj-review-markup-title">{formatDate(linkedMarkup.date)} · {linkedMarkup.instrument || linkedMarkup.market || "Untitled"}</strong><div className="tj-review-markup-meta"><span>{linkedMarkup.market || "—"}</span><span>{linkedMarkup.bias || "—"}</span><span>{linkedMarkup.status || "Planned"}</span></div><div className="tj-review-markup-shots-head"><span>MARKUP SCREENSHOTS</span><small>{markupScreenshots.length} shot{markupScreenshots.length === 1 ? "" : "s"}</small></div>{markupScreenshots.length ? <div className="tj-review-markup-shots">{markupScreenshots.map((shot) => <div key={shot.key}><ImagePreview src={shot.src} alt={`${shot.label} trade plan screenshot`} /><strong>{shot.label}</strong><small>{shot.label.startsWith("Pre") ? "Pre-session Charts" : "Post-session Charts"}</small></div>)}</div> : <p>No trade plan screenshots added yet.</p>}</> : <p>No trade plan was linked to this trade. {checkedRules}/{totalRules} rules checked.</p>}</section>
      <section className="tj-review-reference-card"><header><span>Execution Snapshot</span><small>{checkedRules}/{totalRules} rules checked</small></header><div className="tj-review-execution-grid"><div><span>NET RETURN</span><strong className={netReturn >= 0 ? "tj-green" : "tj-red"}>{pct(netReturn)}</strong><small>{fmtMoney(activeTrade.pnl)}</small></div><div><span>GROSS RETURN</span><strong className={grossReturn >= 0 ? "tj-green" : "tj-red"}>{pct(grossReturn)}</strong><small>{fmtMoney(grossPnl)}</small></div><div><span>COSTS</span><strong className={costReturn ? "tj-red" : ""}>{costReturn ? pct(costReturn) : "0.00%"}</strong><small>{fmtMoney(-costs)}</small></div><div><span>R:R</span><strong>{Number(activeTrade.rr || 0).toFixed(2)}R</strong><small>{dayDate}</small></div></div></section>
      <section className="tj-review-reference-card"><header><span>Journal Detail</span><small>{(activeTrade.confluence || activeTrade.types || []).length} confluence{(activeTrade.confluence || activeTrade.types || []).length === 1 ? "" : "s"}</small></header><div className="tj-review-journal-block"><span>CONFLUENCES</span>{(activeTrade.confluence || activeTrade.types || []).length ? <div className="tj-tagwrap">{(activeTrade.confluence || activeTrade.types || []).map((item) => <em key={item} className="tj-tag tj-tag-purple tj-tag-active">{item}</em>)}</div> : <p>No confluences logged.</p>}</div><div className="tj-review-journal-block"><span>MISTAKES</span>{activeTrade.mistakes?.length ? <div className="tj-tagwrap">{activeTrade.mistakes.map((item) => <em key={item} className="tj-tag tj-tag-red tj-tag-active">{item}</em>)}</div> : <p>No mistakes logged.</p>}</div><div className="tj-review-journal-block"><span>PSYCHOLOGY</span><div className="tj-review-psychology"><strong>{activeTrade.moodBefore || "Not logged"}</strong><small>before trade</small><b>→</b><strong>{activeTrade.moodAfter || "Not logged"}</strong><small>after trade</small></div></div><div className="tj-review-journal-block"><span>SCREENSHOTS</span>{tradeScreenshotItems(activeTrade.screenshots).length ? <div className="tj-review-trade-shots">{tradeScreenshotItems(activeTrade.screenshots).map(({ screenshot, label, key }) => <ImagePreview key={key} src={screenshotSource(screenshot)} media={screenshot} alt={label} />)}</div> : <p>No screenshots added.</p>}</div></section>
    </div>
    </section>
    <section title="Review">
    {readOnly ? <section className="tj-review-reflection"><header><div><small>Review Notes</small><strong>Recorded reflection</strong></div><small>{existing?.date ? `Reviewed ${formatDate(existing.date)}` : "Not reviewed yet"}</small></header><div className="tj-review-reflection-grid">{[["doneWell","WHAT WENT WELL"],["wentWrong","WHAT WENT WRONG"],["execution","EXECUTION","executionScore"],["adherence","RULE ADHERENCE","adherenceScore"],["psychology","PSYCHOLOGY","psychologyScore"],["lessons","LESSONS LEARNED"],["actions","NEXT ADJUSTMENT"],["notes","NOTES"]].map(([key,label,scoreKey])=><div key={key}><small>{label}{scoreKey && existing?.[scoreKey] ? ` · ${existing[scoreKey]}/5` : ""}</small><p>{existing?.[key] || "No note recorded."}</p></div>)}</div>{existing?.screenshots?.length > 0 && <div className="tj-review-trade-shots">{existing.screenshots.map((shot,index)=><ImagePreview key={index} src={screenshotSource(shot)} media={shot} alt="Review screenshot"/>)}</div>}</section> : <>
    <div className="tj-grid2"><Field label="Trade reference"><ThemeSelect className="tj-input" value={selectedTradeId} onChange={(event) => selectTrade(event.target.value)}>{allTrades.map((item) => <option key={item.id} value={item.id}>{formatDate(item.date)} · {item.asset || "Trade"} · {fmtMoney(item.pnl)}</option>)}</ThemeSelect></Field><Field label="Review date"><input type="date" className="tj-input" value={form.date} onChange={(event) => set("date", event.target.value)} /></Field></div>
    <div className="tj-grid2 tj-review-outcome-fields"><Field label="What went well" className="tj-review-well"><textarea className="tj-input tj-textarea" value={form.doneWell} onChange={(event) => set("doneWell", event.target.value)} /></Field><Field label="What went wrong" className="tj-review-wrong">{mistakeRow}<textarea className="tj-input tj-textarea" value={form.wentWrong} onChange={(event) => set("wentWrong", event.target.value)} /></Field></div>
    <div className="tj-grid3">{[["execution", "Execution", "executionScore"], ["adherence", "Rule adherence", "adherenceScore"], ["psychology", "Psychology", "psychologyScore"]].map(([key, label, scoreKey]) => <Field key={key} label={<><span>{label}</span><span className="tj-review-score" role="group" aria-label={`${label} score`}>{[1,2,3,4,5].map(score => <button key={score} type="button" aria-pressed={form[scoreKey] === score} onClick={() => set(scoreKey, score)}>{score}</button>)}</span></>}><textarea className="tj-input tj-textarea" value={form[key]} onChange={(event) => set(key, event.target.value)} /></Field>)}</div>
    <div className="tj-grid2"><Field label="Lessons learned"><textarea className="tj-input tj-textarea" value={form.lessons} onChange={(event) => set("lessons", event.target.value)} /></Field><Field label="Next adjustment"><textarea className="tj-input tj-textarea" value={form.actions} onChange={(event) => set("actions", event.target.value)} /></Field></div>
    <div className="tj-review-notes-media"><Field label="Notes"><textarea className="tj-input tj-textarea" value={form.notes} onChange={(event) => set("notes", event.target.value)} /></Field><div><div className="tj-field-label">Screenshots</div><ScreenshotUploader max={2} screenshots={form.screenshots} emptyLabel="+ Add image" onChange={(update) => setForm((current) => ({ ...current, mediaEdited:true, screenshots: update(current.screenshots) }))} /></div></div>
    </>}
    </section>
    </JournalEntryLayout>
    <div className="tj-modal-actions tj-entry-composer-footer"><button type="button" className="tj-btn-outline" onClick={onClose}>Cancel</button>{readOnly ? onEdit && <button type="button" className="tj-btn-primary" onClick={onEdit}>Edit review</button> : <button type="button" className="tj-btn-primary" disabled={savingReview} onClick={save}>{savingReview ? "Saving…" : "Save review"}</button>}</div>
  </Modal>;
}

const PERIOD_REVIEW_FIELDS = {
  technical: [
    ["technicalWins", "What commonalities were present in my winning trades?"],
    ["technicalLosses", "What commonalities were present in my losing trades?"],
    ["technicalRules", "Are there any strategy rules I need to tweak, add, or remove?"],
  ],
  mistakes: [
    ["mistakes", "What mistakes did I make this period and what caused them?"],
    ["mistakePatterns", "Did any emotional or behavioural pattern show up again?"],
    ["mistakeInterrupt", "What rule, habit, or reminder can interrupt this pattern next period?"],
  ],
  habits: [
    ["habits", "How consistently did I follow my trading routine this period?"],
    ["habitDrift", "Where did I drift from routine, and why?"],
    ["habitChange", "What specific change will I implement to improve consistency next period?"],
  ],
  markups: [
    ["markups", "How accurate was my overall directional bias?"],
    ["markupMisalignment", "Where did my bias misalign with structure or context, and why?"],
    ["markupExecution", "Did executed trades align with my pre-session plans, or did they drift?"],
  ],
  goals: [
    ["goals", "Did I complete the goals I set for this period? Why or why not?"],
    ["goalImpact", "Which goal had the biggest impact on my process or results?"],
    ["goalNext", "What process-based goals am I setting for the next period?"],
  ],
  overall: [
    ["overallWell", "What did I do well this period?"],
    ["overallLessons", "What are my top lessons from this period?"],
    ["overallAdjustment", "What is the single most important adjustment for next period?"],
  ],
};

/*
 * The review workspace deliberately receives only figures calculated from the
 * journal.  In particular, account balance/cash-flow values are not inferred
 * from trade P&L, so the review shows its explicit empty state when that
 * history is unavailable.
 */
const REVIEW_QUESTIONS = {
  ...REVIEW_DEFAULT_QUESTIONS,
  glance: [
    { key: "overview", label: "My performance" },
    { key: "invalid", label: "Invalid" },
    { key: "missedTrades", label: "Missed trades" },
    { key: "strategyPerformance", label: "Strategy performance" },
  ],
  technical: PERIOD_REVIEW_FIELDS.technical.map(([key, prompt]) => ({ key, label: prompt.split(":")[0], prompt })),
  sections: [
    { key: "mistakes", label: "Mistakes", prompt: PERIOD_REVIEW_FIELDS.mistakes[0][1] },
    { key: "habits", label: "Habits", prompt: PERIOD_REVIEW_FIELDS.habits[0][1] },
    { key: "markups", label: "Trade plans", prompt: PERIOD_REVIEW_FIELDS.markups[0][1] },
    { key: "goals", label: "Goals", prompt: PERIOD_REVIEW_FIELDS.goals[0][1] },
    { key: "overallWell", label: "Overall performance", prompt: PERIOD_REVIEW_FIELDS.overall[0][1] },
  ],
};

const AnStat = ({ label, value, sub, tone = "", extra = "" }) => <div className={`an2-st ${extra}`}><small>{label}</small><b className={`an2-num ${tone}`}>{value}</b>{sub && <span>{sub}</span>}</div>;

// Analytics · Pips: the same no matter your lot size or account. Only closed trades with pips (typed, or worked out from prices).
const pipsFmt = (value) => value == null ? "—" : `${value > 0 ? "+" : value < 0 ? "−" : ""}${Math.abs(value).toLocaleString(undefined, { maximumFractionDigits:1 })}`;
const PipsBars = ({ list }) => { const max = Math.max(1, ...list.map((item) => Math.abs(item.pips))); return <div className="an2-pips-rows">{list.map((item) => <div key={item.key} className="an2-pips-row"><span><b>{item.key}</b><small>{item.trades} {item.trades === 1 ? "trade" : "trades"}</small></span><i className="an2-pips-track"><i data-chart-fill="horizontal" className={item.pips < 0 ? "is-loss" : "is-gain"} style={{ width:`${Math.max(2, Math.abs(item.pips) / max * 100)}%` }}/></i><b className={`an2-num ${item.pips < 0 ? "is-loss" : "is-gain"}`}>{pipsFmt(item.pips)}</b></div>)}</div>; };
function PipsSection({ trades, isRunning }) {
  const s = pipsSummary(trades, isRunning);
  if (!s.count) return <section className="an2-card an2-pad"><div className="an2-sh"><div><h3>Pips</h3><small>Your results in pips, the same whatever your lot size</small></div></div><div className="an2-empty">Log trades with prices or a stop in pips to see your pips here.</div></section>;
  const max = Math.max(1, ...s.months.map((item) => Math.abs(item.pips)));
  return <div className="an2-pips">
    <div className="an2-pips-tiles">
      <div className="an2-card an2-pad"><AnStat label="Total pips" value={pipsFmt(s.total)} sub={`${s.count} closed ${s.count === 1 ? "trade" : "trades"}`} tone={s.total < 0 ? "is-loss" : "is-gain"}/></div>
      <div className="an2-card an2-pad"><AnStat label="Average win" value={s.avgWin == null ? "—" : `${pipsFmt(s.avgWin)} pips`} sub={`${s.wins} ${s.wins === 1 ? "win" : "wins"}`} tone="is-gain"/></div>
      <div className="an2-card an2-pad"><AnStat label="Average loss" value={s.avgLoss == null ? "—" : `${pipsFmt(s.avgLoss)} pips`} sub={`${s.losses} ${s.losses === 1 ? "loss" : "losses"}`} tone="is-loss"/></div>
      <div className="an2-card an2-pad"><AnStat label="Target caught" value={s.caught == null ? "—" : `${s.caught}%`} sub="of planned pips on winners"/></div>
    </div>
    <div className="an2-pips-two">
      <section className="an2-card an2-pad"><div className="an2-sh"><div><h3>Pips by month</h3><small>The same no matter your lot size or account</small></div></div>
        <div className="an2-pips-cols">{s.months.map((item) => <div key={item.key} className="an2-pips-col"><em className={`an2-num ${item.pips < 0 ? "is-loss" : "is-gain"}`}>{pipsFmt(item.pips)}</em><i className={item.pips < 0 ? "is-loss" : "is-gain"} style={{ height:`${Math.max(4, Math.abs(item.pips) / max * 130)}px` }}/><small>{item.label}</small></div>)}</div></section>
      <section className="an2-card an2-pad"><div className="an2-sh"><div><h3>Pips by session</h3><small>Where your pips come from</small></div></div><PipsBars list={s.sessions}/></section>
    </div>
    <section className="an2-card an2-pad"><div className="an2-sh"><div><h3>Pips by instrument</h3><small>Trades with no prices and no pips aren't counted</small></div></div><PipsBars list={s.instruments}/></section>
  </div>;
}
const AnRing = ({ value, main, sub, size = 104 }) => { const radius = 42, circumference = 2 * Math.PI * radius; return <div className="an2-ring" style={{ width: size, height: size }}><svg data-chart-ring viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r={radius} className="an2-ring-track"/><circle cx="50" cy="50" r={radius} className="an2-ring-value" strokeDasharray={circumference} strokeDashoffset={circumference * (1 - clamp(value, 0, 100) / 100)} transform="rotate(-90 50 50)"/></svg><div><b className="an2-num">{main}</b><small>{sub}</small></div></div>; };

const anGrade = (grade) => <i className={`an2-grade is-${String(grade || "").replace("+", "p")}`}>{grade || "—"}</i>;

const anTone = (value) => Number(value) > 0 ? "is-gain" : Number(value) < 0 ? "is-loss" : "";

function CompactInstrumentCarousel({ items, stats }) {
  const [active,setActive] = useState(0);
  const touchStart = useRef(null);
  const count = items.length;
  const maxActive = Math.max(0, count - 2);
  const hasPager = count > 2;
  useEffect(() => setActive(index => Math.min(index, maxActive)), [maxActive]);
  const move = direction => setActive(index => Math.max(0, Math.min(maxActive, index + direction)));
  const endSwipe = event => {
    const start = touchStart.current;
    touchStart.current = null;
    if (start == null) return;
    const distance = event.changedTouches[0].clientX - start;
    if (Math.abs(distance) < 36) return;
    move(distance < 0 ? 1 : -1);
  };
  return <section className="an2-card an2-pad an2-inst-carousel" aria-roledescription={hasPager ? "carousel" : undefined} aria-label="Instrument performance">
    <div className="an2-inst-viewport" onTouchStart={event => { touchStart.current = event.touches[0].clientX; }} onTouchEnd={endSwipe}>
      <div className="an2-inst-track" style={{ transform:`translateX(-${active * 50}%)` }}>
        {items.map((item, index) => { const share = stats.netPnl ? item.netPnl / stats.netPnl * 100 : 0; return <article className="an2-inst-compact" key={item.asset} aria-hidden={index < active || index > active + 1}>
          <div className="an2-inst-compact-head"><div><div className="an2-eb">{String(index + 1).padStart(2, "0")} · Market signal</div><h3>{item.asset}</h3><span className={`an2-num ${anTone(item.netPnl)}`}>{fmtMoney(item.netPnl)}</span><small>{item.count} trade{item.count === 1 ? "" : "s"} · {share.toFixed(0)}% of net P&amp;L</small></div></div>
          <div className="an2-inst-compact-metrics"><span><small>Net outcome</small><b className={`an2-num ${anTone(item.netPnl)}`}>{fmtMoney(item.netPnl)}</b></span><span><small>Quality</small><b className={`an2-num ${item.winRate >= 50 ? "is-gain" : "is-warn"}`}>{item.winRate.toFixed(0)}% WR</b></span><span><small>Sample</small><b>{item.count} trade{item.count === 1 ? "" : "s"}</b></span><span><small>Cadence</small><b className="an2-num">{fmtMoney(item.count ? item.netPnl / item.count : 0)} / trade</b></span></div>
          <div className="an2-inst-compact-best"><span>Best <b className="an2-num is-gain">{fmtMoney(item.best)}</b></span><span>Worst <b className="an2-num is-loss">{fmtMoney(item.worst)}</b></span></div>
        </article>; })}
      </div>
    </div>
    {hasPager && <div className="an2-inst-carousel-controls"><button type="button" onClick={() => move(-1)} disabled={active === 0} aria-label="Previous instruments"><ChevronLeft size={17}/></button><div className="an2-inst-dots" aria-label={`Instrument cards ${active + 1} and ${active + 2} of ${count}`}>{items.slice(0, maxActive + 1).map((item, index) => <button key={item.asset} type="button" aria-label={`Show ${item.asset} and ${items[index + 1].asset}`} aria-current={index === active ? "true" : undefined} className={index === active ? "is-active" : ""} onClick={() => setActive(index)}/>)}</div><button type="button" onClick={() => move(1)} disabled={active === maxActive} aria-label="Next instruments"><ChevronRight size={17}/></button></div>}
  </section>;
}

function TwoUpCardCarousel({ items, label, children }) {
  const [active,setActive] = useState(0);
  const touchStart = useRef(null);
  const count = items.length;
  const maxActive = Math.max(0, count - 2);
  const hasPager = count > 2;
  useEffect(() => setActive(index => Math.min(index, maxActive)), [maxActive]);
  const move = direction => setActive(index => Math.max(0, Math.min(maxActive, index + direction)));
  const endSwipe = event => {
    const start = touchStart.current;
    touchStart.current = null;
    if (start == null) return;
    const distance = event.changedTouches[0].clientX - start;
    if (Math.abs(distance) >= 36) move(distance < 0 ? 1 : -1);
  };
  if (!hasPager) return <div className="an2-g an2-a2">{items.map(children)}</div>;
  return <section className="an2-two-up-carousel" aria-roledescription="carousel" aria-label={label}>
    <div className="an2-two-up-viewport" onTouchStart={event => { touchStart.current = event.touches[0].clientX; }} onTouchEnd={endSwipe}>
      <div className="an2-two-up-track" style={{transform:`translateX(-${active * 50}%)`}}>{items.map((item,index) => <div className="an2-two-up-slide" key={item.id || item.tag || item.asset} aria-hidden={index < active || index > active + 1}>{children(item,index)}</div>)}</div>
    </div>
    <div className="an2-inst-carousel-controls"><button type="button" onClick={() => move(-1)} disabled={active === 0} aria-label={`Previous ${label}`}><ChevronLeft size={17}/></button><div className="an2-inst-dots" aria-label={`${label} cards ${active + 1} and ${active + 2} of ${count}`}>{items.slice(0,maxActive + 1).map((item,index) => <button type="button" key={item.id || item.tag || item.asset} aria-label={`Show ${item.tag || item.asset} and ${items[index + 1].tag || items[index + 1].asset}`} aria-current={index === active ? "true" : undefined} className={index === active ? "is-active" : ""} onClick={() => setActive(index)}/>)}</div><button type="button" onClick={() => move(1)} disabled={active === maxActive} aria-label={`Next ${label}`}><ChevronRight size={17}/></button></div>
  </section>;
}

function ReviewLibraryPage({ focus = null, onFocused, readOnly = false, account: workspace, trades: workspaceTrades, reviews, markups = [], periodReviews, onSavePeriod, onSaveTrade, onPhoneTitle, draftContext, routine = null }) {
  const [phone, setPhone] = useState(() => window.matchMedia(MOBILE_MEDIA).matches);
  useEffect(() => { const media = window.matchMedia(MOBILE_MEDIA), change = () => setPhone(media.matches); media.addEventListener('change', change); return () => media.removeEventListener('change', change); }, []);
  const [monthTrades, setMonthTrades] = useState(null);
  const [needsOpen, setNeedsOpen] = useState(false);
  const [reviewBalanceId, setReviewBalanceId] = usePageState("reviews", "tj-nav-reviewBalanceId", "");
  const balances = useMemo(() => activeBalances(workspace), [workspace]);
  const currentYear = new Date().getFullYear();
  const [reviewYear, setReviewYearRaw] = usePageState("reviews", "tj-nav-reviewYear", currentYear);
  const setReviewYear = useLatestYear(reviewYear, setReviewYearRaw, workspaceTrades, currentYear);
  const reviewYears = useMemo(() => dataYears(workspaceTrades, currentYear), [workspaceTrades, currentYear]);

  useEffect(() => {
    if (reviewBalanceId && !balances.some((balance) => balance.id === reviewBalanceId)) setReviewBalanceId("");
  }, [balances, reviewBalanceId, setReviewBalanceId]);

  const account = useMemo(() => {
    const balance = balances.find((item) => item.id === reviewBalanceId);
    if (!balance) return workspace;
    const scoped = scopeChallengeAccount(workspace, balance);
    const originals = new Map(workspaceTrades.map((trade) => [trade.id, trade]));
    return {
      ...scoped,
      balances: [balance],
      trades: scoped.trades.map((trade) => ({
        ...trade,
        context: originals.get(trade.id)?.context || "",
        balanceResults: (trade.balanceResults || []).filter((result) => result.balanceId === balance.id),
      })),
    };
  }, [workspace, workspaceTrades, balances, reviewBalanceId]);
  const trades = reviewBalanceId ? account.trades : workspaceTrades;

  // Synced reviews arrive without their text (content_loaded false). Load the text so saved
  // weekly answers and reflections show instead of empty fields.
  const [loadedReviewContent, setLoadedReviewContent] = useState({});
  const requestedReviewContent = useRef(new Set());
  useEffect(() => {
    const pending = periodReviews.filter((review) => review.contentLoaded === false && !requestedReviewContent.current.has(`${review.id}:${review.updatedAt}`));
    if (!pending.length) return undefined;
    pending.forEach((review) => requestedReviewContent.current.add(`${review.id}:${review.updatedAt}`));
    Promise.all(pending.map((review) => loadPeriodReviewContent(review).then((content) => [`${review.id}:${review.updatedAt}`, content || {}]).catch(() => null)))
      .then((rows) => { const found = rows.filter(Boolean); if (found.length) setLoadedReviewContent((current) => ({ ...current, ...Object.fromEntries(found) })); });
    return undefined;
  }, [periodReviews]);
  const hydratedReviews = useMemo(() => periodReviews.map((review) => {
    const content = review.contentLoaded === false ? loadedReviewContent[`${review.id}:${review.updatedAt}`] : null;
    return content ? { ...review, content, contentLoaded: true } : review;
  }), [periodReviews, loadedReviewContent]);
  const rawPersisted = useMemo(() => new Map(hydratedReviews.map((review) => [`${review.type}:${review.key}`, review])), [hydratedReviews]);
  const persisted = useMemo(() => {
    const saved = new Map();
    hydratedReviews.forEach((review) => {
      const content = reviewBalanceId
        ? review.content?.accountScopes?.[reviewBalanceId]?.content
        : review.content;
      saved.set(`${review.type}:${review.key}`, { ...review, content: content || {} });
    });
    return saved;
  }, [hydratedReviews, reviewBalanceId]);

  const metricFor = useCallback((stat) => {
    const rows = stat.trades || [];
    const grossValues = rows.map((trade) => trade.grossPnl).filter((value) => Number.isFinite(Number(value)));
    const costs = rows.length && rows.every((trade) => Number.isFinite(Number(trade.commission || 0)) && Number.isFinite(Number(trade.swap || 0)))
      ? rows.reduce((total, trade) => total + Number(trade.commission || 0) + Number(trade.swap || 0), 0)
      : null;
    const gains = rows.filter((trade) => Number(trade.pnl) > 0).reduce((total, trade) => total + Number(trade.pnl), 0);
    const losses = Math.abs(rows.filter((trade) => Number(trade.pnl) < 0).reduce((total, trade) => total + Number(trade.pnl), 0));
    const entryModels = Object.values(rows.reduce((all, trade) => {
      const key = entryTypeKey(trade);
      all[key] ||= { name:entryTypeLabel(trade) || "Unspecified", trades:0, pnl:0 };
      all[key].trades += 1;
      all[key].pnl += Number(trade.pnl || 0);
      return all;
    }, Object.create(null))).sort((a, b) => b.pnl - a.pnl);
    const activeDays = new Set(rows.map((trade) => trade.date).filter(Boolean)).size;
    const shifts = rows.filter((trade) => trade.moodBefore || trade.moodAfter);
    const moodShifts = shifts.length
      ? `${shifts.filter((trade) => trade.moodBefore && trade.moodAfter && trade.moodBefore !== trade.moodAfter).length} of ${shifts.length} mood records changed`
      : null;
    const bestTrade = [...rows].sort((a, b) => Number(b.pnl || 0) - Number(a.pnl || 0))[0];
    const worstTrade = [...rows].sort((a, b) => Number(a.pnl || 0) - Number(b.pnl || 0))[0];
    return {
      netPnl: stat.total ? stat.netPnl : null,
      returnPct: stat.returnPct || 0,
      trades: stat.total,
      reviewed: stat.reviewed,
      wins: stat.wins,
      losses: stat.losses,
      winRate: Number(stat.winRate || 0),
      profitFactor: losses ? (gains / losses).toFixed(2) : gains ? "∞" : null,
      avgR: stat.total ? `${Number(stat.avgRR || 0).toFixed(2)}R` : null,
      process: stat.total ? `${Math.round((stat.coverage || 0) * 5)}/5` : null,
      activeDays: stat.total ? `${activeDays} active day${activeDays === 1 ? "" : "s"}` : null,
      grossProfit: grossValues.length === rows.length && rows.length ? grossValues.filter((value) => Number(value) > 0).reduce((total, value) => total + Number(value), 0) : null,
      costs,
      mistakes: rows.reduce((count, trade) => count + (trade.mistakes?.length || 0), 0),
      mistakeCosts: mistakeCosts(rows),
      commonMistakes: (() => { const tally = {}; rows.forEach((trade) => (trade.mistakes || []).forEach((tag) => { tally[tag] = (tally[tag] || 0) + 1; })); const top = Object.entries(tally).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([tag, count]) => `${tag} ×${count}`); return top.length ? top : null; })(),
      moodShifts,
      bestTrade: bestTrade && Number(bestTrade.pnl) > 0 ? { label: `${bestTrade.asset || "Trade"} ${bestTrade.direction || ""}`.trim(), pnl: Number(bestTrade.pnl) } : null,
      worstTrade: worstTrade && Number(worstTrade.pnl) < 0 ? { label: `${worstTrade.asset || "Trade"} ${worstTrade.direction || ""}`.trim(), pnl: Number(worstTrade.pnl) } : null,
      entryModels: entryModels.length ? entryModels : null,
      bestContext: stat.strongestEdge && stat.strongestEdge !== "—" ? { label: stat.strongestEdge, note: `${stat.strongestEdgeWinRate.toFixed(0)}% win rate across ${stat.strongestEdgeShare.toFixed(0)}% of this period's trades` } : null,
      rating: null,
      equity: null,
      drawdown: null,
      maxDrawdown: null,
      startBalance: null,
      endBalance: null,
    };
  }, []);

  const reviewModels = useMemo(() => {
    const monthPeriods = MONTH_NAMES.map((name, index) => {
      const key = `${reviewYear}-${String(index + 1).padStart(2, "0")}`;
      const stat = reviewPeriodStats(trades, reviews, account, "monthly", key);
      // Weekly reviews inside a month use these rows; weeks save into the month's record.
      return { id: `monthly:${key}`, kind: "month", title: `${name} ${reviewYear} review`, name, label: name.slice(0, 3), year: reviewYear, metrics: { ...metricFor(stat), tradeRows: stat.trades, reviewedIds: stat.reviewedTrades.map((trade) => trade.id), returnBase: Number(account.balance) || 0 } };
    });
    const quarterPeriods = [1, 2, 3, 4].map((quarter) => {
      const key = `${reviewYear}-Q${quarter}`;
      const stat = reviewPeriodStats(trades, reviews, account, "quarterly", key);
      const metrics = metricFor(stat);
      metrics.months = monthPeriods.slice((quarter - 1) * 3, quarter * 3).map((month) => ({
        id: month.id, name: month.name, returnPct: month.metrics.returnPct, winRate: month.metrics.winRate, trades: month.metrics.trades,
      }));
      metrics.equity = reviewQuarterEquity(account, trades, reviewYear, quarter);
      metrics.drawdown = reviewYearDrawdown(metrics.equity);
      return { id: `quarterly:${key}`, kind: "quarter", title: `Q${quarter} ${reviewYear} review`, label: `Q${quarter}`, name: `Q${quarter}`, year: reviewYear, metrics };
    });
    const annualStat = reviewPeriodStats(trades, reviews, account, "annual", String(reviewYear));
    const annualMetrics = metricFor(annualStat);
    Object.assign(annualMetrics, reviewYearBalances(account, trades, reviewYear));
    annualMetrics.equity = reviewYearEquity(account, trades, reviewYear);
    annualMetrics.maxDrawdown = reviewYearDrawdown(annualMetrics.equity);
    annualMetrics.highlights = yearHighlights(annualStat.trades, { cap: account.breakevenCap, money: (value) => `${value < 0 ? "−" : "+"}$${Math.abs(value).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` });
    annualMetrics.months = monthPeriods.map((month) => ({ id: month.id, name: month.name, returnPct: month.metrics.returnPct, winRate: month.metrics.winRate, trades: month.metrics.trades }));
    annualMetrics.quarters = quarterPeriods.map((quarter) => ({ id: quarter.id, label: quarter.label, returnPct: quarter.metrics.returnPct, netPnl: quarter.metrics.netPnl, winRate: quarter.metrics.winRate, trades: quarter.metrics.trades, reviewed: quarter.metrics.reviewed, rating: null }));
    annualMetrics.bestEntryModels = annualMetrics.entryModels;
    annualMetrics.worstEntryModels = annualMetrics.entryModels ? [...annualMetrics.entryModels].reverse() : null;
    return [{ id: `annual:${reviewYear}`, kind: "year", title: `${reviewYear} annual review`, label: String(reviewYear), name: String(reviewYear), year: reviewYear, metrics: annualMetrics }, ...quarterPeriods, ...monthPeriods];
  }, [account, metricFor, reviewYear, reviews, trades]);

  const answers = useMemo(() => Object.fromEntries(reviewModels.map((model) => {
    const [type, ...key] = model.id.split(":");
    const saved = persisted.get(`${type}:${key.join(":")}`);
    return [model.id, saved?.content || {}];
  })), [persisted, reviewModels]);

  const save = async (id, changed, attempt) => {
    const [type, ...keyParts] = id.split(":");
    const key = keyParts.join(":");
    let rawPrevious = rawPersisted.get(`${type}:${key}`);
    if(rawPrevious?.contentLoaded===false){
      try {rawPrevious={...rawPrevious,content:await loadPeriodReviewContent(rawPrevious),contentLoaded:true};}
      catch(error){return {outcome:failedOutcome({error})};}
    }
    const previousContent=reviewBalanceId?rawPrevious?.content?.accountScopes?.[reviewBalanceId]?.content:rawPrevious?.content;
    const content = { ...(previousContent || {}), ...changed };
    const completeKeys = ["overview", "invalid", "missedTrades", "strategyPerformance"];
    const completed = completeKeys.every((field) => String(content[field] || "").trim());
    const record = reviewBalanceId
      ? { type, key, completed: Boolean(rawPrevious?.completed), content: { ...(rawPrevious?.content || {}), accountScopes: { ...(rawPrevious?.content?.accountScopes || {}), [reviewBalanceId]: { content, completed } } } }
      : { type, key, content, completed };
    return onSavePeriod({...record,id:rawPrevious?.id,updatedAt:Object.hasOwn(attempt||{},"baseRevision") ? attempt.baseRevision : rawPrevious?.updatedAt},attempt);
  };

  // "Draft with AAI" on reflections reads only this workspace's own trades, reviews, markups and routine.
  const aaiSource = useMemo(() => ({ trades, tradeReviews: reviews, markups, routine, isRunning: isRunningTrade, money: (value) => fmtMoney(value) }), [trades, reviews, markups, routine]);
  const reviewAnnual = reviewModels.find((model) => model.kind === "year")?.metrics;
  const reviewPendingCount = reviewAnnual ? Math.max(0, (reviewAnnual.trades || 0) - (reviewAnnual.reviewed || 0)) : 0;
  const waitingTrades = useMemo(() => tradesToReview({ trades, reviews, isRunning: isRunningTrade }).filter((trade) => String(trade.date || "").startsWith(String(reviewYear))), [trades, reviews, reviewYear]);
  const openWaitingTrade = (trade, list) => {
    const queue = list?.length ? list : [trade, ...waitingTrades.filter((item) => item !== trade)];
    setNeedsOpen(false);
    setMonthTrades(queue);
  };
  const accountPicker = balances.length > 1 && (phone
    ? <PhoneAccountPill label="Account" title="Choose account" value={reviewBalanceId} onChange={setReviewBalanceId} options={[{value:"",label:"All accounts",sub:`${balances.length} accounts`},...balances.map((balance) => ({value:balance.id,label:balance.name,sub:challengeTagLabel(balance.id).replace(/^ · /, "") || undefined}))]}/>
    : <ThemeSelect variant="account-card" label="Review account" value={reviewBalanceId} onChange={(event) => setReviewBalanceId(event.target.value)}><option value="">All accounts</option>{balances.map((balance) => <option key={balance.id} value={balance.id}>{balance.name}{challengeTagLabel(balance.id)}</option>)}</ThemeSelect>);
  // "N trades still need review" on a month opens the trade review for those trades.
  const reviewMonthTrades = (period) => {
    const key = period.id.split(":")[1];
    const pending = trades.filter((trade) => String(trade.date || "").startsWith(key) && !isRunningTrade(trade) && !reviews.some((item) => item.tradeId === trade.id));
    if (!readOnly && pending.length) setMonthTrades(pending);
  };
  // Opened from a bell alert: the review window with the trades still waiting, the alert's own trade first.
  useEffect(() => {
    if (!focus) return;
    const waiting = tradesToReview({ trades, reviews, isRunning: isRunningTrade });
    const first = focus.id ? waiting.find(trade => String(trade.id) === String(focus.id)) : null;
    const list = first ? [first, ...waiting.filter(trade => trade !== first)] : waiting;
    if (!readOnly && list.length) setMonthTrades(list);
    onFocused?.();
  }, [focus?.n]);
  return <div className="tj-review-redesign">
    {!phone && <div className="tj-review-redesign-controls rv2-insight">
      <div className="rv2-insight-copy"><h2>{reviewPendingCount ? `Close the loop. ${reviewPendingCount} ${reviewPendingCount === 1 ? "trade still needs" : "trades still need"} a review.` : "The loop is closed. Every trade is reviewed."}</h2><p>Annual, quarterly and monthly reviews turn results into decisions.</p></div>
      {!readOnly && waitingTrades.length > 0 && <button type="button" className="rv2-nr-open" onClick={() => setNeedsOpen(true)}>Review {waitingTrades.length} →</button>}
      <PhoneHeaderSlot>{accountPicker}
      <YearSwitch className="tj-review-year-switch" years={reviewYears} value={reviewYear} onChange={setReviewYear} label="review year"/></PhoneHeaderSlot>
    </div>}
    {phone && !readOnly && waitingTrades.length > 0 && <button type="button" className="rv2-nr-phonebar" onClick={() => setNeedsOpen(true)}><span>{waitingTrades.length} {waitingTrades.length === 1 ? "trade needs" : "trades need"} a review</span><span className="rv2-nr-open" aria-hidden="true">Open</span></button>}
    <ReviewPage aaiSource={aaiSource} readOnly={readOnly} draftContext={draftContext.forReviewScope(reviewBalanceId || null)} reviews={reviewModels} answers={answers} answerRevisions={Object.fromEntries(reviewModels.map(model=>[model.id,rawPersisted.get(model.id)?.updatedAt??null]))} questions={REVIEW_QUESTIONS} onSave={save} defaultSelectedId={`annual:${reviewYear}`} phoneControls={{year:reviewYear, onYear:setReviewYear, account:accountPicker}} onPhoneTitle={onPhoneTitle} onReviewTrades={readOnly ? undefined : reviewMonthTrades} />
    <NeedsReviewPanel open={needsOpen && !readOnly} onClose={() => setNeedsOpen(false)} trades={waitingTrades} onOpenTrade={openWaitingTrade} formatMoney={(value) => fmtMoney(value)} phone={phone} label={String(reviewYear)} />
    {monthTrades && <TradeReviewEditorModal trade={monthTrades[0]} trades={monthTrades} account={account} reviews={reviews} markups={markups} onClose={() => setMonthTrades(null)} readOnly={readOnly} onSave={onSaveTrade} />}
  </div>;
}

function CountText({ value, format }) { return format(useDashboardBalanceCountUp(value)); }

function TradeLogPage({ focus = null, onFocused, readOnly = false, account: workspace, reviews = [], markups = [], onEdit: editWorkspaceTrade, onDelete, onNewTrade, onLinkMarkup: linkWorkspaceMarkup, onSaveReview, onRetrySave, onSaveNote, locked = false }) {
  const [phone,setPhone]=useState(()=>window.matchMedia(MOBILE_MEDIA).matches);
  const [phoneFilters,setPhoneFilters]=usePageState('tradelog', 'tj-nav-phoneFilters', emptyPhoneTradeFilters);
  useEffect(()=>{const media=window.matchMedia(MOBILE_MEDIA),update=()=>setPhone(media.matches);media.addEventListener('change',update);return()=>media.removeEventListener('change',update);},[]);
  const [balanceFilter, setBalanceFilter] = usePageState('tradelog', 'tj-nav-balanceFilter', "");
  const balances = useMemo(() => activeBalances(workspace), [workspace]);
  useEffect(() => { if (balanceFilter && !balances.some(balance => balance.id === balanceFilter)) setBalanceFilter(""); }, [balances, balanceFilter]);
  const account = useMemo(() => {
    const balance = balances.find(item => item.id === balanceFilter);
    if (!balance) return workspace;
    const scoped = scopeChallengeAccount(workspace, balance);
    const originals = new Map(workspace.trades.map(trade => [trade.id, trade]));
    return {...scoped, balances: [balance], trades: scoped.trades.map(trade => ({...trade, context: originals.get(trade.id)?.context || "", balanceResults: (trade.balanceResults || []).filter(result => result.balanceId === balance.id)}))};
  }, [workspace, balances, balanceFilter]);
  const onEdit = trade => editWorkspaceTrade(workspace.trades.find(item => item.id === trade.id) || trade);
  const [logReviewEditor, setLogReviewEditor] = useState(null);
  const onLinkMarkup = (trade, markupId) => linkWorkspaceMarkup(workspace.trades.find(item => item.id === trade.id) || trade, markupId);
  const [search, setSearch] = usePageState('tradelog', 'tj-nav-search', "");
  const currentYear = String(new Date().getFullYear());
  const [yearFilter, setYearFilterRaw] = usePageState('tradelog', 'tj-nav-yearFilter', currentYear);
  const setYearFilter = useLatestYear(yearFilter, setYearFilterRaw, account.trades, currentYear);
  // Only years that have trades, newest first; the current year joins once it has a trade.
  const tradeLogYears = useMemo(() => dataYears(account.trades, currentYear), [account.trades, currentYear]);
  const tradeYears = useMemo(() => tradeLogYears.map(String).reverse(), [tradeLogYears]);
  // Phones open on the newest year with trades too, until a year (or All years) is picked.
  const phoneYearPicked = useRef(false);
  useEffect(() => {
    if (!phone || phoneYearPicked.current || phoneFilters.year || !account.trades?.length) return;
    phoneYearPicked.current = true;
    setPhoneFilters((current) => current.year ? current : ({ ...current, year: String(latestYearWith(account.trades, currentYear)) }));
  }, [phone, account.trades]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (yearFilter !== "All" && !tradeYears.includes(yearFilter)) setYearFilterRaw(latestYearWith(account.trades, currentYear)); }, [tradeYears, yearFilter, currentYear]);
  const [assetFilter, setAssetFilter] = usePageState('tradelog', 'tj-nav-assetFilter', "All");
  const [sessionFilter, setSessionFilter] = usePageState('tradelog', 'tj-nav-sessionFilter', "All");
  const [resultFilter, setResultFilter] = usePageState('tradelog', 'tj-nav-resultFilter', "All");
  const [monthFilters, setMonthFilters] = usePageState('tradelog', 'tj-nav-monthFilters', []);
  const [sortKey, setSortKey] = usePageState('tradelog', 'tj-nav-sortKey', "date");
  const [sortDir, setSortDir] = usePageState('tradelog', 'tj-nav-sortDir', "desc");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [sortOpen, setSortOpen] = useState(false);
  const [linkDrafts, setLinkDrafts] = useState({});
  const [selectedTradeId, setSelectedTradeId] = usePageState('tradelog', 'tj-nav-selectedTrade', null);
  const [openSections, setOpenSections] = useState({ plan:true, exec:true, process:true, mind:false, review:false });
  const [noteDraft, setNoteDraft] = useState(null);
  const [shotIndex, setShotIndex] = useState(0);
  // Price or pips view of a trade's levels, per trade. Trades logged in pips only have the pips view.
  const [levelView, setLevelView] = useState({});
  const [statsOpen, setStatsOpen] = useState(false);
  const noteSaved = useRef(null);
  const toolbarRef = useCloseOnOutside(filtersOpen || sortOpen, () => { setFiltersOpen(false); setSortOpen(false); });

  const cap = account.breakevenCap;
  const reviewedTradeIds = useMemo(() => new Set(reviews.map((review) => review.tradeId || review.trade_id).filter(Boolean)), [reviews]);
  const assets = useMemo(() => ["All", ...Array.from(new Set(account.trades.map((t) => t.asset)))], [account.trades]);
  const sessionsUsed = useMemo(() => ["All", ...Array.from(new Set(account.trades.map((t) => t.session)))], [account.trades]);
  const recentMarkups = useMemo(() => [...markups].sort((a, b) => `${b.date || ""} ${b.time || ""}`.localeCompare(`${a.date || ""} ${a.time || ""}`)).slice(0, 3), [markups]);

  let filtered = account.trades.filter((t) => {
    if (yearFilter !== "All" && String(t.date || "").slice(0, 4) !== yearFilter) return false;
    if (search && !(`${t.asset} ${t.context}`.toLowerCase().includes(search.toLowerCase()))) return false;
    if (assetFilter !== "All" && t.asset !== assetFilter) return false;
    if (sessionFilter !== "All" && t.session !== sessionFilter) return false;
    if (resultFilter !== "All" && (isRunningTrade(t) || classify(t.pnl, cap) !== resultFilter)) return false;
    if (monthFilters.length && !monthFilters.includes(Number(String(t.date || "").slice(5, 7)))) return false;
    if (phone && !matchesPhoneTrade(t,phoneFilters,reviewedTradeIds.has(t.id),isRunningTrade(t)?'running':classify(t.pnl,cap))) return false;
    return true;
  });
  filtered = [...filtered].sort((a, b) => {
    let cmp = 0;
    if (sortKey === "date") {
      const left = `${a.date || ""} ${a.time || ""}`;
      const right = `${b.date || ""} ${b.time || ""}`;
      cmp = left < right ? -1 : left > right ? 1 : 0;
    }
    else if (sortKey === "pnl") cmp = a.pnl - b.pnl;
    else if (sortKey === "asset") cmp = a.asset.localeCompare(b.asset);
    return sortDir === "asc" ? cmp : -cmp;
  });
  const balanceNames = new Map(activeBalances(account).map((balance) => [balance.id, balance.name]));
  const accountOpeningBalance = tradingOpeningBalance(account);
  const referenceTrades = filtered.map((trade) => ({
    ...trade,
    rr: tradeRiskReward(trade),
    heldFor: formatTradeDuration(trade),
    _return: accountOpeningBalance ? Number(trade.pnl || 0) / accountOpeningBalance * 100 : 0,
    // Only the accounts this trade was tagged to: a closed trade can carry empty, still-open
    // rows for accounts that never took it (left from turning a workspace into multi-account).
    balanceResults: (trade.balanceResults || []).filter((result) => isRunningTrade(trade) || !(result.status === "open" && !Number(result.netPnl ?? result.grossPnl ?? 0))).map((result) => ({
      ...result,
      accountName: result.accountName || balanceNames.get(result.balanceId) || "Account",
    })),
    screenshots: tradeScreenshotItems(trade.screenshots).map(({ screenshot, label }) => ({
      src: screenshotSource(screenshot), alt: label, tag: label,
    })),
  }));

  const stats = computeStats(filtered, cap);
  const accountBalance = financeTotals(account).tradingBalance;
  const balanceCurve = useMemo(() => {
    let runningBalance = tradingOpeningBalance(account);
    const events = [
      ...account.trades.map((trade) => ({ date: trade.date, time: trade.time || "", kind: "trade", value: Number(trade.pnl) || 0 })),
      ...(account.financeMovements || []).map((movement) => ({ date: movement.date, time: movement.createdAt || "", kind: "cash", value: financeTradingImpact(movement) })),
    ].sort((left, right) => `${left.date || ""} ${left.time}`.localeCompare(`${right.date || ""} ${right.time}`));

    const points = [{ balance: runningBalance }];
    events.forEach((event) => {
      runningBalance += event.value;
      points.push({ balance: +runningBalance.toFixed(2) });
    });
    return points;
  }, [account, account.trades, account.financeMovements]);
  // Each account's balance just before each trade, so the account rows can show the return on that account.
  const balanceBeforeTrade = useMemo(() => {
    const before = new Map();
    const stamp = (date, time) => `${date || ""} ${time || ""}`;
    const tradeNet = (trade, balanceId) => {
      if (!balanceId) return Number(trade.pnl) || 0;
      const result = (trade.balanceResults || []).find((item) => item.balanceId === balanceId);
      return result ? Number(result.netPnl ?? ((Number(result.grossPnl) || 0) - (Number(result.commission) || 0) - (Number(result.swap) || 0))) || 0 : null;
    };
    const ids = activeBalances(workspace).length > 1 || (workspace.trades || []).some((trade) => (trade.balanceResults || []).length) ? activeBalances(workspace).map((balance) => balance.id) : [""];
    ids.forEach((balanceId) => {
      let running = tradingOpeningBalance(workspace, balanceId || null);
      const events = [
        ...(workspace.trades || []).map((trade) => ({ at:stamp(trade.date, trade.time), trade, value:tradeNet(trade, balanceId) })).filter((event) => event.value != null),
        ...(workspace.financeMovements || []).filter((movement) => financeMovementBelongsToBalance(workspace, movement, balanceId || null)).map((movement) => ({ at:stamp(movement.date, movement.createdAt), value:financeTradingImpact(movement) })),
      ].sort((left, right) => left.at.localeCompare(right.at));
      events.forEach((event) => { if (event.trade) before.set(`${event.trade.id}:${balanceId}`, running); running += event.value; });
    });
    return before;
  }, [workspace]);
  const netReturn = accountOpeningBalance ? (stats.netPnl / accountOpeningBalance) * 100 : 0;
  const totalCosts = stats.totalCommission + stats.totalSwap;
  const averageTrade = stats.total ? stats.netPnl / stats.total : 0;
  const markupById = new Map(markups.map((markup) => [String(markup.id), markup]));
  const tradesWithPlanBias = filtered.filter((trade) => {
    const markup = markupById.get(String(trade.premarketMarkupId || ""));
    return /bullish|bearish/i.test(markup?.bias || "");
  });
  const planAlignedTrades = tradesWithPlanBias.filter((trade) => {
    const bias = markupById.get(String(trade.premarketMarkupId))?.bias || "";
    return trade.direction === (/bullish/i.test(bias) ? "BUY" : "SELL");
  });
  const planAlignment = tradesWithPlanBias.length ? planAlignedTrades.length / tradesWithPlanBias.length * 100 : null;
  const bestTrade = stats.total ? (() => { const trade = stats.sorted.reduce((best, item) => Number(item.pnl) > Number(best.pnl) ? item : best); return { ...trade, date: formatDate(trade.date) }; })() : null;
  const losingTrades = stats.sorted.filter(trade => Number(trade.pnl) < -cap);
  const largestLoss = losingTrades.length ? (() => { const trade = losingTrades.reduce((worst, item) => Number(item.pnl) < Number(worst.pnl) ? item : worst); return { ...trade, date: formatDate(trade.date) }; })() : null;
  const toggleSort = (key) => {
    if (sortKey === key) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else { setSortKey(key); setSortDir("desc"); }
  };
  const restoreTradeLogBoard = () => {
    setPhoneFilters(emptyPhoneTradeFilters());
    setBalanceFilter("");
    setYearFilter(latestYearWith(account.trades, currentYear));
    setSearch(""); setAssetFilter("All"); setSessionFilter("All"); setResultFilter("All"); setMonthFilters([]);
    setSortKey("date"); setSortDir("desc");
    setFiltersOpen(false); setSortOpen(false);
  };
  // Opened from a bell alert: clear the filters that could hide the trade, then select it.
  const focusTrade = focus ? workspace.trades.find(trade => String(trade.id) === String(focus.id)) : null;
  useEffect(() => {
    if (!focus) return;
    if (focusTrade) { restoreTradeLogBoard(); setYearFilter("All"); setSelectedTradeId(focusTrade.id); if (focus.edit && !readOnly && !locked) editWorkspaceTrade?.(focusTrade); }
    onFocused?.();
  }, [focus?.n]);

  const reviewEditor = (logReviewEditor && <TradeReviewEditorModal trade={logReviewEditor.trade} trades={workspace.trades.filter(item=>!isRunningTrade(item))} account={workspace} reviews={reviews} existing={reviews.find(review=>review.tradeId===logReviewEditor.trade.id)} markups={markups} readOnly={readOnly || logReviewEditor.preview} onEdit={readOnly ? undefined : ()=>setLogReviewEditor(current=>({...current,preview:false}))} onClose={()=>setLogReviewEditor(null)} onSave={onSaveReview}/>);
  const decoratePhoneTrade = rawTrade => {
    const results=(rawTrade.balanceResults||[]).filter(result=>activeBalances(account).some(balance=>balance.id===result.balanceId));
    const pnl=results.length?results.reduce((total,result)=>total+Number(result.netPnl??((Number(result.grossPnl)||0)-(Number(result.commission)||0)-(Number(result.swap)||0))),0):rawTrade.pnl;
    const summary={...rawTrade,pnl},trade={...summary,rr:tradeRiskReward(summary)},running=isRunningTrade(trade);
    return {trade,running,result:running?'running':classify(pnl,cap),return:accountOpeningBalance ? pnl / accountOpeningBalance * 100 : 0,confluences:(trade.confluence||trade.types||[]).length,reviewed:reviewedTradeIds.has(trade.id),linked:markups.some(markup=>markup.id===trade.premarketMarkupId),screenshots:tradeScreenshotItems(trade.screenshots).map(({screenshot,label,key})=>({src:screenshotSource(screenshot),media:screenshot,label,key}))};
  };
  const phoneYearSwitch = <YearSwitch asString className="tj-phone-year-switch" years={tradeLogYears} value={phoneFilters.year || "All"} onChange={(year) => { phoneYearPicked.current = true; setPhoneFilters((current) => ({ ...current, year, month: "", week: "" })); }} label="trade year"/>;
  if(phone)return <><MobileJournalTimeline yearSwitch={phoneYearSwitch} focusId={focusTrade?.id} focusKey={focus?.n} trades={filtered} allTrades={workspace.trades} decorate={decoratePhoneTrade} netPnl={stats.netPnl} count={filtered.length} filters={phoneFilters} onFilters={setPhoneFilters} onReset={restoreTradeLogBoard} search={search} onSearch={setSearch} money={fmtMoney} date={formatDate} balances={activeBalances(workspace)} markups={markups} noteOf={tradeNote} renderScreenshot={({src,media,label,key})=><ImagePreview key={key} src={src} media={media} alt={label}/>} onReview={(trade,preview)=>{ if (!readOnly || preview) setLogReviewEditor({trade:workspace.trades.find(item=>item.id===trade.id)||trade,preview}); }} onEdit={onEdit} onDelete={onDelete} onLinkMarkup={onLinkMarkup} onNewTrade={onNewTrade} locked={locked || readOnly}/>{reviewEditor}</>;
  // Desktop Trade Logs (desktopTradeLogs.css tl2- base + tradeLogsV3.css tl3- layout).
  // It is the only desktop Trade Logs layout.
  const signedMoney = (value, currency = account.baseCurrency) => `${Number(value) < 0 ? "−" : "+"}${currencySymbol(currency)}${Math.abs(Number(value) || 0).toLocaleString(undefined, { minimumFractionDigits:2, maximumFractionDigits:2 })}`;
  const plainMoney = (value) => fmtMoney(value, account.baseCurrency).replace(/^\+/, "");
  const ring = 2 * Math.PI * 26;
  const activeFilterCount = [search, balanceFilter, assetFilter !== "All", sessionFilter !== "All", resultFilter !== "All"].filter(Boolean).length;
  const sortMode = sortKey === "pnl" ? (sortDir === "desc" ? "best" : "worst") : (sortDir === "asc" ? "oldest" : "newest");
  const setSortMode = (mode) => { if (mode === "best" || mode === "worst") { setSortKey("pnl"); setSortDir(mode === "best" ? "desc" : "asc"); } else { setSortKey("date"); setSortDir(mode === "oldest" ? "asc" : "desc"); } };
  const yearIndex = tradeYears.indexOf(yearFilter);
  const groupsV2 = Array.from(referenceTrades.reduce((groups, trade) => { const key = String(trade.date || "").slice(0, 7) || "undated"; if (!groups.has(key)) groups.set(key, []); groups.get(key).push(trade); return groups; }, new Map()).entries());
  const selectedTrade = referenceTrades.find((trade) => trade.id === selectedTradeId) || referenceTrades.find((trade) => !isRunningTrade(trade)) || referenceTrades[0] || null;
  // Trade Logs v3 (tradeLogsV3.css, tl3- classes): stats strip, filter chips, running trades pinned,
  // a trade ticket with a stop / entry / target bar, account ring cards and the trade story.
  const numOrNull = (value) => value === "" || value == null || !Number.isFinite(Number(value)) ? null : Number(value);
  const priceText = (value) => numOrNull(value) == null ? "—" : Number(value).toLocaleString(undefined, { maximumFractionDigits:8 });
  const pipsText = (value) => { const v = numOrNull(value); if (v == null) return "—"; return `${v > 0 ? "+" : v < 0 ? "−" : ""}${Math.abs(v).toLocaleString(undefined, { maximumFractionDigits:1 })} pips`; };
  const rText = (value) => value == null ? "—" : `${value > 0 ? "+" : value < 0 ? "−" : ""}${Math.abs(value).toFixed(2)}R`;
  const tradeLevels = (t) => {
    const pips = t.calculationMethod === "pips";
    const entry = numOrNull(t.entryPrice), stop = numOrNull(t.stopLossPrice), target = numOrNull(t.takeProfitPrice), exit = numOrNull(t.exitPrice);
    const slPips = numOrNull(t.stopLossPips), tpPips = numOrNull(t.takeProfitPips);
    const risk = entry != null && stop != null ? Math.abs(entry - stop) : null;
    let tpR = numOrNull(t.plannedRr);
    if (tpR == null) { if (pips && slPips && tpPips != null) tpR = Math.abs(tpPips) / slPips; else if (risk && target != null) tpR = Math.abs(target - entry) / risk; }
    let exitR = isRunningTrade(t) ? null : numOrNull(t.rr);
    if (exitR == null && !isRunningTrade(t) && risk && exit != null) exitR = (t.direction === "SELL" ? entry - exit : exit - entry) / risk;
    let exitPips = numOrNull(t.exitPips);
    if (pips && exitPips == null && exitR != null && slPips) exitPips = exitR * slPips;
    const hasStop = pips ? slPips > 0 : risk > 0;
    // Logged with prices: the same levels in pips, worked out from the prices (1 pip = the instrument's pip size).
    const unit = pips ? null : pipUnit(t.asset);
    const inPips = (value) => unit && value != null ? Math.round(value / unit * 10) / 10 : null;
    const priced = !pips && unit != null && entry != null && (stop != null || target != null || exit != null);
    const calc = priced ? { slPips: stop != null ? inPips(Math.abs(entry - stop)) : null, tpPips: target != null ? inPips(Math.abs(target - entry)) : null, exitPips: exit != null && !isRunningTrade(t) ? inPips(t.direction === "SELL" ? entry - exit : exit - entry) : null } : null;
    const view = pips ? "pips" : priced && levelView[t.id] === "pips" ? "pips" : "price";
    const show = view === "pips" && calc ? { ...calc } : { slPips, tpPips, exitPips };
    return { pips, priced, view, entry, stop, target, exit, ...show, tpR: tpR > 0 ? tpR : null, exitR, hasStop, showPips: pips || view === "pips" };
  };
  const levelBar = (t, L, running) => {
    if (!L.hasStop) return null;
    const exitR = running ? null : L.exitR;
    const lo = Math.min(-1, exitR ?? 0), hi = Math.max(L.tpR ?? 1, exitR ?? 0, 0.5);
    const at = (value) => (value - lo) / (hi - lo) * 100;
    const e = at(0), st = at(-1), tg = L.tpR != null ? at(L.tpR) : null, x = exitR != null ? at(exitR) : null;
    const hitSL = exitR != null && Math.abs(exitR + 1) < 0.03;
    const hitTP = exitR != null && L.tpR != null && Math.abs(exitR - L.tpR) < 0.03;
    const up = exitR != null && exitR >= 0;
    const stopV = L.showPips ? pipsText(-L.slPips) : priceText(L.stop);
    const tpV = L.showPips ? pipsText(L.tpPips) : priceText(L.target);
    const entV = L.showPips ? "0 pips" : priceText(L.entry);
    const exV = L.showPips ? pipsText(L.exitPips) : priceText(L.exit);
    const outcome = running ? "Trade is still open" : hitSL ? "Stopped out at your stop" : hitTP ? "Closed at your target" : exitR == null ? "Closed" : exitR > 0 && L.tpR ? `Closed early at ${exitR.toFixed(1)}R of ${L.tpR.toFixed(1)}R` : `Closed at ${rText(exitR)}`;
    return <div className="tl3-pos">
      <div className="tl3-pos-h"><span>{outcome}</span>{(L.pips || L.priced) && <span className="tl3-unitsw">{L.pips && <em className="tl3-unit">Pips only</em>}<span className="tl3-sw" role="radiogroup" aria-label="Show levels as">{[["price", "Price"], ["pips", "Pips"]].map(([value, label]) => <button key={value} type="button" role="radio" aria-checked={L.view === value} className={L.view === value ? "is-on" : ""} disabled={L.pips && value === "price"} title={L.pips && value === "price" ? "This trade was logged in pips" : undefined} onClick={() => setLevelView((current) => ({ ...current, [t.id]: value }))}>{label}</button>)}</span></span>}</div>
      <div className="tl3-track">
        <i className="tl3-zone is-risk" data-chart-fill="horizontal" style={{ left:`${st}%`, width:`${e - st}%` }}/>
        {tg != null && <i className="tl3-zone is-reward" data-chart-fill="horizontal" style={{ left:`${e}%`, width:`${tg - e}%` }}/>}
        {x != null && <i className={`tl3-run ${up ? "is-gain" : "is-loss"}`} data-chart-fill="horizontal" style={{ left:`${Math.min(e, x)}%`, width:`${Math.abs(x - e)}%` }}/>}
        <span className="tl3-tick" style={{ left:`${st}%` }}/>
        {tg != null && <span className="tl3-tick" style={{ left:`${tg}%` }}/>}
        <span className="tl3-pin" style={{ left:`${e}%` }}/>
        {x != null && <span className={`tl3-pin is-exit ${up ? "is-gain" : "is-loss"}`} style={{ left:`${x}%` }}/>}
        {x != null && !hitSL && !hitTP && <span className={`tl3-xlab ${x > 85 ? "is-end" : x < 15 ? "is-start" : ""}`} style={{ left:`${x}%` }}>Exit <b className="tl2-num">{exV}</b></span>}
      </div>
      <div className="tl3-marks">
        <span className="tl3-mk is-l" style={{ left:`${st}%` }}><b className="tl2-num">{stopV}</b><small>{hitSL ? "Stop · hit" : "Stop"}</small></span>
        <span className="tl3-mk is-c" style={{ left:`${e}%` }}><b className="tl2-num">{entV}</b><small>Entry</small></span>
        {tg != null && <span className="tl3-mk is-r" style={{ left:`${tg}%` }}><b className="tl2-num">{tpV}</b><small>{hitTP ? "Target · hit" : "Target"}</small></span>}
      </div>
    </div>;
  };
  const resultNet = (result) => Number(result.netPnl ?? ((Number(result.grossPnl) || 0) - (Number(result.commission) || 0) - (Number(result.swap) || 0)));
  const accountRows = (t, L) => {
    const running = isRunningTrade(t);
    const results = (t.balanceResults || []).length ? t.balanceResults : [{ balanceId:"", accountName:account.name, netPnl:t.pnl, positionSize:t.positionSize, riskPct:t.riskPct }];
    return <div className="tl3-accrows">{results.map((result, index) => {
      const net = resultNet(result), base = balanceBeforeTrade.get(`${t.id}:${result.balanceId || ""}`);
      const lots = Number(result.positionSize) > 0 ? Number(result.positionSize) : null;
      // Risk as saved; otherwise (e.g. MT5 live sync) worked out from the prices once the trade is closed:
      // the money lost at the stop = the result × (entry→stop distance ÷ entry→exit distance), as % of the balance before the trade.
      let risk = Number(result.riskPct) > 0 ? Number(result.riskPct) : null;
      if (risk == null && !running && base > 0) {
        const num = (value) => value === "" || value == null || !Number.isFinite(Number(value)) ? null : Number(value);
        const entry = num(result.entryPrice) ?? num(t.entryPrice), stop = num(t.stopLossPrice), exit = num(result.exitPrice) ?? num(t.exitPrice);
        const moved = num(result.grossPnl) ?? num(t.grossPnl) ?? num(net);
        if (entry != null && stop != null && exit != null && moved && exit !== entry && stop !== entry) risk = Math.abs(moved) * Math.abs(entry - stop) / Math.abs(exit - entry) / base * 100;
      }
      const ret = !running && base > 0 ? net / base * 100 : null;
      const name = result.accountName || "Account";
      return <div key={result.balanceId || index} className={`tl3-accrow a${index % 3}`}>
        <i className="tl3-accedge" aria-hidden="true"/>
        <span className="tl3-accname"><i aria-hidden="true">{name.slice(0, 2).toUpperCase()}</i><b>{name}</b><ChallengeTag id={result.balanceId}/></span>
        <span className="tl3-accstats">
        <span><small>Result</small><b className="tl2-num">{running ? "Open" : rText(L.exitR ?? t.rr)}</b></span>
        <span><small>Lots</small><b className="tl2-num">{lots != null ? lots.toLocaleString(undefined, { maximumFractionDigits:3 }) : "—"}</b></span>
        <span><small>Risk</small><b className="tl2-num">{risk != null ? `${risk.toFixed(2)}%` : "—"}</b></span>
        <span><small>Return</small><b className={`tl2-num ${ret == null ? "" : ret >= 0 ? "is-gain" : "is-loss"}`}>{ret == null ? "—" : `${ret >= 0 ? "+" : "−"}${Math.abs(ret).toFixed(2)}%`}</b></span>
        </span>
        <b className={`tl3-accpl tl2-num ${running ? "is-warn" : net >= 0 ? "is-gain" : "is-loss"}`}>{running ? "Running" : signedMoney(net)}</b>
      </div>;
    })}</div>;
  };
  const toggleSection = (key) => setOpenSections((current) => ({ ...current, [key]: !current[key] }));
  const storyStep = (key, n, title, sub, summary, body, empty = false) => <div className={`tl3-step ${openSections[key] ? "is-open" : ""} ${empty ? "is-empty" : ""}`}>
    <button type="button" className="tl3-step-h" aria-expanded={!!openSections[key]} onClick={() => toggleSection(key)}><span className="tl3-dot">{n}</span><span className="tl3-tt"><b>{title}</b><small>{sub}</small></span><span className="tl3-sum">{summary}</span><ChevronDown size={16} className="tl3-ch" aria-hidden="true"/></button>
    {openSections[key] && <div className="tl3-step-b">{body}</div>}
  </div>;
  const factRow = (rows) => <div className="tl3-fx">{rows.map(([label, value]) => <div key={label}><small>{label}</small><b className="tl2-num">{value}</b></div>)}</div>;
  const quiet = (text, label, action) => <p className="tl3-miss">{text}{action && !locked && !readOnly && <> <button type="button" className="tl3-act" onClick={action}>{label}</button></>}</p>;
  const saveNote = (t, value) => {
    const next = value.trim();
    setNoteDraft(null);
    if (next === tradeNote(t) || (noteSaved.current?.id === t.id && noteSaved.current.value === next)) return;
    noteSaved.current = { id:t.id, value:next };
    onSaveNote?.(workspace.trades.find((item) => item.id === t.id) || t, next);
  };
  const detailV2 = (() => {
    const t = selectedTrade;
    if (!t) return null;
    const running = isRunningTrade(t), pnl = Number(t.pnl) || 0, win = pnl >= 0;
    const pendingSave = t._syncState === 'saving' || t._syncState === 'failed';
    const reviewed = reviewedTradeIds.has(t.id);
    const results = t.balanceResults || [];
    const costs = (Number(t.commission) || 0) + (Number(t.swap) || 0);
    const rules = t.ruleEvaluations || [], rulesChecked = rules.filter((rule) => rule.checked).length;
    const rulesShare = rules.length ? rulesChecked / rules.length : 0;
    const linkedMarkup = markups.find((markup) => String(markup.id) === String(t.premarketMarkupId || "")) || null;
    const linkValue = linkDrafts[t.id] ?? t.premarketMarkupId ?? "";
    const confluences = confluenceLabels(t);
    const mistakes = t.mistakes || [];
    const note = tradeNote(t);
    const L = tradeLevels(t);
    const model = entryTypeLabel(t);
    const session = t.entrySession || t.session || "";
    const when = cTraderOpeningIsUnknown(t) ? "Opening time not in report" : `${formatDate(t.date)}${t.time ? ` · ${formatTime(t.time)}` : ""}`;
    const accountsLabel = results.length > 1 ? results.map((result) => result.accountName).join(" + ") : results[0]?.accountName || account.name;
    const canChange = !locked && !readOnly;
    const editNote = noteDraft?.id === t.id;
    const shots = t.screenshots || [];
    const shot = shots[Math.min(shotIndex, Math.max(shots.length - 1, 0))];
    const tone = running ? "is-run" : win ? "is-win" : "is-lose";
    const head = <div className="tl3-th">
      <div><div className="tl3-nm"><h2>{t.asset || "No instrument"}</h2><span className={`tl2-side ${t.direction === "SELL" ? "is-sell" : "is-buy"}`}>{t.direction}</span><span className="tl3-status">{pendingSave ? (t._syncState === 'saving' ? 'Saving…' : 'Cloud save failed') : running ? "Running" : win ? "Won" : "Lost"}</span></div><span className="tl3-when tl2-num">{running ? "Opened " : ""}{when}{session ? ` · ${session}` : ""} · {accountsLabel}</span></div>
      <div className="tl3-acts">
        {t._syncState === 'failed' && <button type="button" className="tl3-btn is-pri" onClick={() => onRetrySave?.(t)}>Retry save</button>}
        {running ? <button type="button" className="tl3-btn is-warn" disabled={!canChange} onClick={() => onEdit(t)}>Mark TP or SL</button> : <button type="button" className={`tl3-btn ${reviewed ? "" : "is-pri"}`} disabled={readOnly && !reviewed} onClick={() => setLogReviewEditor({ trade:workspace.trades.find((item) => item.id === t.id) || t, preview:reviewed })}>{reviewed ? <><CheckCircle2 size={15}/>View review</> : "Write review"}</button>}
        <button type="button" className="tl3-btn" aria-label="Edit trade" title={locked ? "Trade changes are locked by the account loss limit" : "Edit trade"} disabled={locked} onClick={() => onEdit(t)}><Pencil size={15}/>Edit</button>
        <details className="tl2-more"><summary className="tl3-btn is-icon" aria-label="More trade actions">···</summary><div><ConfirmDeleteButton className="tl2-menu-delete" disabled={locked} title="Delete trade" onClick={() => onDelete(t.id)}><Trash2 size={14}/> Delete trade</ConfirmDeleteButton></div></details>
      </div>
    </div>;
    if (running) return <section className={`tl3-det ${tone}`} aria-label={`${t.asset || "Trade"} detail`}>
      <div className="tl3-ticket">{head}
        <div className="tl3-res"><span className="tl3-big">Open</span><span className="tl3-chips">{L.tpR != null && <span>Planned <b className="tl2-num">{L.tpR.toFixed(1)}R</b></span>}{model && <span>Entry model <b>{model}</b></span>}</span></div>
        {levelBar(t, L, true)}
        {accountRows(t, L)}
      </div>
      <p className="tl3-foot-note">The result, review and process sections open once the trade is closed.</p>
    </section>;
    const planEmpty = !model && !linkedMarkup;
    const plan = <>
      {factRow([["Entry model", model || "—"], ["Entry session", session || "—"], ["Trade plan", linkedMarkup ? [formatDate(linkedMarkup.date), linkedMarkup.instrument || linkedMarkup.market || "Trade plan", linkedMarkup.bias].filter(Boolean).join(" · ") : "Not linked"]])}
      {!model && quiet("No entry model recorded.", "Add entry model", () => onEdit(t))}
      {!readOnly && <div className="tl3-link"><ThemeSelect label="Linked trade plan" className="tj-input" value={linkValue} onChange={(event) => setLinkDrafts((current) => ({ ...current, [t.id]: event.target.value }))}><option value="">No linked trade plan</option>{recentMarkups.map((markup) => <option key={markup.id} value={markup.id}>{formatDate(markup.date)} · {markup.instrument || "Untitled"} · {markup.bias || "No bias"}</option>)}</ThemeSelect><button type="button" className="tl3-act" disabled={String(linkValue || "") === String(t.premarketMarkupId || "")} onClick={() => onLinkMarkup(t, linkValue || null)}>Save link</button></div>}
    </>;
    const execution = factRow(L.showPips
      ? [...(L.pips ? [] : [["Entry", "0 pips"]]), ["Stop", pipsText(-L.slPips)], ["Target", pipsText(L.tpPips)], ["Exit", pipsText(L.exitPips)]]
      : [["Entry", priceText(t.entryPrice)], ["Stop", priceText(t.stopLossPrice)], ["Target", priceText(t.takeProfitPrice)], ["Exit", priceText(t.exitPrice)]]);
    const process = <>
      <div className="tl3-blk"><h5>Rules {rules.length > 0 && <em className={rulesShare >= .8 ? "is-g" : rulesShare >= .5 ? "is-a" : "is-r"}>{rulesChecked} of {rules.length} followed</em>}</h5>{rules.length ? <ul className="tl3-rules">{rules.map((rule) => <li key={rule.ruleId || rule.name} className={rule.checked ? "is-ok" : "is-no"}><i aria-hidden="true">{rule.checked ? "✓" : "✕"}</i>{rule.name || "Rule"}</li>)}</ul> : quiet("No rules were checked on this trade.", "Check rules", () => onEdit(t))}</div>
      <div className="tl3-two">
        <div className="tl3-blk"><h5>Confluences <span>{confluences.length}</span></h5>{confluences.length ? <div className="tl3-tags">{confluences.map((item) => <span key={item} className="tl3-tag is-ok">{item}</span>)}</div> : quiet("None picked.", "Add confluences", () => onEdit(t))}</div>
        <div className="tl3-blk"><h5>Mistakes <span>{mistakes.length}</span></h5>{mistakes.length ? <div className="tl3-tags">{mistakes.map((item) => <span key={item} className="tl3-tag is-no">{item}</span>)}</div> : <p className="tl3-clean">✓ No mistakes on this trade</p>}</div>
      </div>
      <div className="tl3-blk"><h5>Notes</h5>{editNote || (!note && canChange)
        ? <input className="tl3-note-in" aria-label="Trade note" placeholder="Write a note about this trade…" autoFocus={editNote} value={editNote ? noteDraft.value : ""} onFocus={() => { if (!editNote) setNoteDraft({ id:t.id, value:note }); }} onChange={(event) => setNoteDraft({ id:t.id, value:event.target.value })} onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); saveNote(t, event.currentTarget.value); } if (event.key === "Escape") setNoteDraft(null); }} onBlur={(event) => saveNote(t, event.currentTarget.value)}/>
        : note ? <><p className="tl3-note">{note}</p>{canChange && <button type="button" className="tl3-act" onClick={() => setNoteDraft({ id:t.id, value:note })}>Edit note</button>}</> : <p className="tl3-miss">No note.</p>}</div>
    </>;
    const mind = <>
      <div className="tl3-blk"><h5>Mood</h5>{t.moodBefore || t.moodAfter ? <div className="tl3-mood"><span className="tl3-mp"><small>Before</small>{t.moodBefore || "—"}</span><i aria-hidden="true">→</i><span className="tl3-mp"><small>After</small>{t.moodAfter || "—"}</span></div> : quiet("No mood recorded.", "Add mood", () => onEdit(t))}</div>
      <div className="tl3-blk"><h5>Charts <span>{shots.length}</span></h5>{shots.length ? <div className="tl3-gal">
        <div className="tl3-main"><ImagePreview src={shot.src} media={shot.media} alt={shot.alt} className="tl-live-shot"/><span className="tl3-cap">{shot.tag}</span></div>
        <div className="tl3-thumbs">{shots.map((item, index) => <div role="button" tabIndex={0} key={`${item.alt}-${index}`} className={`tl3-thumb ${item === shot ? "is-on" : ""}`} aria-label={`Show ${item.tag}`} onClick={() => setShotIndex(index)} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); setShotIndex(index); } }}><ImagePreview src={item.src} media={item.media} alt={item.alt}/><span>{item.tag}</span></div>)}{canChange && <button type="button" className="tl3-thumb is-add" onClick={() => onEdit(t)}>＋<span>Add chart</span></button>}</div>
      </div> : canChange ? <button type="button" className="tl3-drop" onClick={() => onEdit(t)}>＋ Add charts<small>Opens this trade so you can add screenshots</small></button> : <p className="tl3-miss">No charts saved.</p>}</div>
    </>;
    const review = reviewed ? <p className="tl3-miss">This trade has been reviewed. <button type="button" className="tl3-act" onClick={() => setLogReviewEditor({ trade:workspace.trades.find((item) => item.id === t.id) || t, preview:true })}>View review</button></p> : quiet("This trade has no review yet.", "Write review", readOnly ? null : () => setLogReviewEditor({ trade:workspace.trades.find((item) => item.id === t.id) || t, preview:false }));
    return <section className={`tl3-det ${tone}`} aria-label={`${t.asset || "Trade"} detail`}>
      <div className="tl3-ticket">{head}
        <div className="tl3-res"><span className="tl3-big tl2-num">{signedMoney(pnl)}</span><span className="tl3-chips"><span><b className="tl2-num">{rText(L.exitR ?? t.rr)}</b></span><span className="tl2-num">{`${t._return >= 0 ? "+" : "−"}${Math.abs(t._return).toFixed(2)}%`}</span>{rules.length > 0 && <span>Rules <b className="tl2-num">{rulesChecked} of {rules.length}</b></span>}<span>Rating <b><RatingDisplay value={t.rating} noRules={!rules.length && !t.rating}/></b></span></span></div>
        {levelBar(t, L, false)}
        <div className="tl3-facts"><div><small>Held for</small><b className="tl2-num">{t.heldFor || "—"}</b></div><div><small>Costs</small><b className="tl2-num">{costs ? `−${plainMoney(costs)}` : plainMoney(0)}</b></div><div><small>Session</small><b>{session || "—"}</b></div></div>
        {accountRows(t, L)}
      </div>
      <div className="tl3-story">
        {storyStep("plan", 1, "Plan", "Setup and where it came from", model || "Not recorded", plan, planEmpty)}
        {storyStep("exec", 2, "Execution", "Prices and timing", L.pips ? "Logged in pips" : `${priceText(t.entryPrice)} → ${priceText(t.exitPrice)}`, execution)}
        {storyStep("process", 3, "Process", "Rules, confluences, mistakes and notes", `${rules.length ? `${rulesChecked}/${rules.length} rules` : "No rules"} · ${mistakes.length} mistake${mistakes.length === 1 ? "" : "s"}`, process)}
        {storyStep("mind", 4, "Mind & screenshots", "Mood and charts", `${t.moodBefore || t.moodAfter ? `${t.moodBefore || "—"} → ${t.moodAfter || "—"}` : "No mood"} · ${shots.length} chart${shots.length === 1 ? "" : "s"}`, mind, !(t.moodBefore || t.moodAfter) && !shots.length)}
        {storyStep("review", 5, "Review", "Your debrief", reviewed ? "Reviewed" : "Not reviewed yet", review, !reviewed)}
      </div>
    </section>;
  })();
  const runningTrades = referenceTrades.filter((trade) => isRunningTrade(trade));
  const closedGroups = Array.from(referenceTrades.filter((trade) => !isRunningTrade(trade)).reduce((groups, trade) => { const key = String(trade.date || "").slice(0, 7) || "undated"; if (!groups.has(key)) groups.set(key, []); groups.get(key).push(trade); return groups; }, new Map()).entries());
  const tradeRow = (trade) => {
    const running = isRunningTrade(trade), sell = trade.direction === "SELL";
    const unreviewed = !running && !reviewedTradeIds.has(trade.id);
    return <div key={trade.id} className={`tl3-rowwrap ${selectedTrade?.id === trade.id ? "is-on" : ""}`}>
      <button type="button" className="tl3-row" aria-current={selectedTrade?.id === trade.id ? "true" : undefined} onClick={() => { setSelectedTradeId(trade.id); setShotIndex(0); setNoteDraft(null); }}>
        <span className={`tl3-dir ${running ? "is-run" : sell ? "is-sell" : "is-buy"} ${unreviewed ? "is-unreviewed" : ""}`} aria-hidden="true">{running ? <ClockIcon size={15}/> : <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><path d={sell ? "M7 7l10 10M17 8v9H8" : "M7 17L17 7M8 7h9v9"}/></svg>}</span>
        <span className="tl3-rt"><b>{trade.asset || "No instrument"}<span className={`tl2-side ${sell ? "is-sell" : "is-buy"}`}>{trade.direction}</span></b><small className="tl2-num">{cTraderOpeningIsUnknown(trade) ? "Opening time not included" : `${formatDate(trade.date)} · ${formatTime(trade.time)}`} · {trade.entrySession || trade.session || "—"}</small></span>
        {!running && <span className="tl3-rv"><b className={`tl2-num ${Number(trade.pnl) >= 0 ? "is-gain" : "is-loss"}`}>{signedMoney(trade.pnl)}</b><small className="tl2-num">{trade.rr ? rText(trade.rr) : "—"}</small></span>}
      </button>
      {running && <button type="button" className="tl3-upd" disabled={locked || readOnly} onClick={() => onEdit(trade)}>Update</button>}
    </div>;
  };
  const filterChips = [
    // The year has its own switch beside the search, so it is not repeated as a chip.
    monthFilters.length > 0 && [`${monthFilters.length === 1 ? MONTH_NAMES[monthFilters[0] - 1] : `${monthFilters.length} months`}`, () => setMonthFilters([])],
    balanceFilter && [`Account: ${balances.find((balance) => balance.id === balanceFilter)?.name || "Account"}`, () => setBalanceFilter("")],
    assetFilter !== "All" && [`Instrument: ${assetFilter}`, () => setAssetFilter("All")],
    sessionFilter !== "All" && [`Session: ${sessionFilter}`, () => setSessionFilter("All")],
    resultFilter !== "All" && [`Result: ${{ win:"Wins", loss:"Losses", be:"Break-even" }[resultFilter] || resultFilter}`, () => setResultFilter("All")],
  ].filter(Boolean);
  const sortLabel = { newest:"Newest first", oldest:"Oldest first", best:"Best P&L", worst:"Worst P&L" }[sortMode];
  const reviewedCount = filtered.filter((trade) => !isRunningTrade(trade) && reviewedTradeIds.has(trade.id)).length;
  const closedCount = filtered.filter((trade) => !isRunningTrade(trade)).length;
  const desktopV2 = <div className="tl2 tl3">
    <section className="tl2-card tl3-strip" aria-label="Summary">
      <div className="tl3-st is-bal"><span><small>Account balance</small><b className="tl2-num"><DdMoneyCount value={accountBalance} currency={account.baseCurrency}/></b></span><div className="tl3-spark" aria-label="Account balance curve">{balanceCurve.length > 1 && <ResponsiveContainer width="100%" height="100%"><AreaChart data={balanceCurve} margin={{ top:4, right:4, bottom:4, left:4 }}><defs><linearGradient id="tl3Spark" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="var(--accent)" stopOpacity={.28}/><stop offset="100%" stopColor="var(--accent)" stopOpacity={0}/></linearGradient></defs><YAxis hide domain={["dataMin", "dataMax"]}/><Area {...getChartAnimation("line")} type="monotone" dataKey="balance" stroke="var(--accent)" fill="url(#tl3Spark)" strokeWidth={2.2} dot={false}/></AreaChart></ResponsiveContainer>}</div></div>
      <div className="tl3-st"><small>Net result</small><b className={`tl2-num ${stats.netPnl >= 0 ? "is-gain" : "is-loss"}`}>{signedMoney(stats.netPnl)}</b><em className="tl2-num">{netReturn >= 0 ? "+" : "−"}{Math.abs(netReturn).toFixed(2)}% {yearFilter === "All" ? "all time" : `in ${yearFilter}`}</em></div>
      <div className="tl3-st"><small>Win rate</small><b className="tl2-num">{stats.winRate.toFixed(0)}%</b><em>{stats.wins} won · {stats.losses} lost{stats.be ? ` · ${stats.be} B/E` : ""}</em></div>
      <div className="tl3-st"><small>Profit factor</small><b className="tl2-num">{formatRatio(stats.profitFactor)}</b><em>Gross profit vs loss</em></div>
      <div className="tl3-st"><small>Average R</small><b className="tl2-num">{stats.averageR == null ? "—" : `${stats.averageR.toFixed(2)}R`}</b><em>All results</em></div>
      <div className="tl3-st"><small>Trades</small><b className="tl2-num">{filtered.length}</b><em>{runningTrades.length ? `${runningTrades.length} running` : "None running"}</em></div>
      <div className="tl3-more"><button type="button" aria-expanded={statsOpen} onClick={() => setStatsOpen((value) => !value)}>{statsOpen ? "Fewer stats" : "More stats"}{statsOpen ? <ChevronUp size={14}/> : <ChevronDown size={14}/>}</button></div>
    </section>
    {statsOpen && <div className="tl3-extra">
      <div><small>Average trade</small><b className={`tl2-num ${averageTrade >= 0 ? "is-gain" : "is-loss"}`}>{signedMoney(averageTrade)}</b></div>
      <div><small>Best trade</small><b className="tl2-num is-gain">{bestTrade ? signedMoney(bestTrade.pnl) : "—"}</b><em>{bestTrade ? `${bestTrade.asset || "No instrument"} · ${bestTrade.date}` : "No trades shown"}</em></div>
      <div><small>Largest loss</small><b className={`tl2-num ${largestLoss ? "is-loss" : ""}`}>{largestLoss ? signedMoney(largestLoss.pnl) : "—"}</b><em>{largestLoss ? `${largestLoss.asset || "No instrument"} · ${largestLoss.date}` : "No losses shown"}</em></div>
      <div><small>Costs</small><b className="tl2-num">{plainMoney(totalCosts)}</b><em>Commission + swap</em></div>
      <div><small>Plan alignment</small><b className="tl2-num">{planAlignment == null ? "—" : `${planAlignment.toFixed(0)}%`}</b><em>{planAlignment == null ? "Link a bullish/bearish trade plan" : `${planAlignedTrades.length}/${tradesWithPlanBias.length} followed bias`}</em></div>
      <div><small>Reviewed</small><b className="tl2-num">{reviewedCount} of {closedCount}</b><em>Closed trades</em></div>
    </div>}
    <div className="tl2-tools" ref={toolbarRef}>
    <div className="tl3-bar">
      <label className="tl3-search"><Search size={15} aria-hidden="true"/><input placeholder="Search instrument or notes" aria-label="Search trades" value={search} onChange={(event) => setSearch(event.target.value)}/>{search && <button type="button" aria-label="Clear search" onClick={() => setSearch("")}><X size={13}/></button>}</label>
      {filterChips.map(([label, clear]) => <span key={label} className="tl3-chip">{label}<button type="button" aria-label={`Remove ${label}`} onClick={clear}><X size={12}/></button></span>)}
      <YearSwitch asString years={tradeLogYears} value={yearFilter} onChange={(year) => { setYearFilter(year); setMonthFilters([]); }} label="trade year"/>
      <button type="button" className={`tl3-addf ${filtersOpen ? "is-on" : ""}`} aria-expanded={filtersOpen} onClick={() => { setFiltersOpen((value) => !value); setSortOpen(false); }}><SlidersHorizontal size={14}/>Filter</button>
      {(filterChips.length > 0 || search) && <button type="button" className="tl3-reset" onClick={restoreTradeLogBoard}>Reset</button>}
      <span className="tl3-count tl2-num">{filtered.length} trade{filtered.length === 1 ? "" : "s"} shown</span>
      <button type="button" className={`tl3-sort ${sortOpen ? "is-on" : ""}`} aria-expanded={sortOpen} onClick={() => { setSortOpen((value) => !value); setFiltersOpen(false); }}><ArrowDownUp size={14}/>Sort <b>{sortLabel}</b></button>
    </div>
    <div className={`tl2-panel ${filtersOpen ? "is-open" : ""}`} aria-hidden={!filtersOpen}><div><div className="tl2-card tl2-pad">
      <div className="tl2-row"><div><h4>Filter trades</h4><p className="tl2-sub">Focus the trade log on the exact instrument, session, or result you want to review.</p></div><div className="tl2-panel-actions"><span className="tl2-match tl2-num">{filtered.length} trade{filtered.length === 1 ? "" : "s"} match</span><button type="button" className="tl2-small" onClick={() => { setSearch(""); setBalanceFilter(""); setAssetFilter("All"); setSessionFilter("All"); setResultFilter("All"); setMonthFilters([]); setYearFilter("All"); }}>Clear all</button><button type="button" className="tl2-icon is-small" aria-label="Close filters" onClick={() => setFiltersOpen(false)}><X size={14}/></button></div></div>
      <div className={`tl2-filter-grid ${balances.length > 1 ? "has-account" : ""}`}>
        <label className="tl2-field"><span>Search</span><span className="tl2-search"><Search size={16} aria-hidden="true"/><input placeholder="Search trades..." value={search} onChange={(event) => setSearch(event.target.value)} tabIndex={filtersOpen ? 0 : -1}/></span></label>
        {balances.length > 1 && <div className="tl2-field"><span>Account</span><ThemeSelect compact label="Trade log account" value={balanceFilter} onChange={(event) => setBalanceFilter(event.target.value)}><option value="">All accounts</option>{balances.map((balance) => <option key={balance.id} value={balance.id}>{balance.name}{challengeTagLabel(balance.id)}</option>)}</ThemeSelect></div>}
        <div className="tl2-field"><span>Instrument</span><ThemeSelect compact label="Instrument" value={assetFilter} onChange={(event) => setAssetFilter(event.target.value)}>{assets.map((asset) => <option key={asset} value={asset}>{asset === "All" ? "All instruments" : asset}</option>)}</ThemeSelect></div>
        <div className="tl2-field"><span>Session</span><ThemeSelect compact label="Session" value={sessionFilter} onChange={(event) => setSessionFilter(event.target.value)}>{sessionsUsed.map((item) => <option key={item} value={item}>{item === "All" ? "All sessions" : item}</option>)}</ThemeSelect></div>
        <div className="tl2-field"><span>Result</span><ThemeSelect compact label="Result" value={resultFilter} onChange={(event) => setResultFilter(event.target.value)}><option value="All">All results</option><option value="win">Wins</option><option value="loss">Losses</option><option value="be">Break-even</option></ThemeSelect></div>
      </div>
    </div></div></div>
    <div className={`tl2-panel ${sortOpen ? "is-open" : ""}`} aria-hidden={!sortOpen}><div><div className="tl2-card tl2-pad">
      <div className="tl2-row"><div><h4>Sort &amp; months</h4><p className="tl2-sub">Pick a year and months, then choose how the list is ordered.</p></div><div className="tl2-panel-actions">
        <div className="tl2-seg" role="group" aria-label="Sort order">{[["newest","Newest"],["oldest","Oldest"],["best","Best P&L"],["worst","Worst P&L"]].map(([mode, label]) => <button key={mode} type="button" aria-pressed={sortMode === mode} tabIndex={sortOpen ? 0 : -1} onClick={() => setSortMode(mode)}>{label}</button>)}</div>
        <div className="tl2-year"><button type="button" className="tl2-icon is-small" aria-label="Previous trade year" disabled={yearFilter === "All" || yearIndex === tradeYears.length - 1} onClick={() => { setYearFilter(tradeYears[yearIndex + 1]); setMonthFilters([]); }}><ChevronLeft size={14}/></button><ThemeSelect compact label="Trade log year" value={yearFilter} onChange={(event) => { setYearFilter(event.target.value); setMonthFilters([]); }}><option value="All">All time</option>{tradeYears.map((year) => <option key={year} value={year}>{year}</option>)}</ThemeSelect><button type="button" className="tl2-icon is-small" aria-label="Next trade year" disabled={yearFilter === "All" || yearIndex <= 0} onClick={() => { setYearFilter(tradeYears[yearIndex - 1]); setMonthFilters([]); }}><ChevronRight size={14}/></button></div>
      </div></div>
      <div className="tl2-months">
        <button type="button" className={`tl2-month ${!monthFilters.length ? "is-on" : ""}`} aria-pressed={!monthFilters.length} tabIndex={sortOpen ? 0 : -1} onClick={() => setMonthFilters([])}>All<em className="tl2-num">{account.trades.filter((trade) => yearFilter === "All" || String(trade.date || "").slice(0, 4) === yearFilter).length}</em></button>
        {["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"].map((label, index) => { const month = index + 1, count = account.trades.filter((trade) => (yearFilter === "All" || String(trade.date || "").slice(0, 4) === yearFilter) && Number(String(trade.date || "").slice(5, 7)) === month).length, on = monthFilters.includes(month); return <button type="button" key={label} disabled={!count} aria-pressed={on} tabIndex={sortOpen ? 0 : -1} className={`tl2-month ${on ? "is-on" : ""}`} onClick={() => setMonthFilters((current) => on ? current.filter((item) => item !== month) : [...current, month])}>{label}<em className="tl2-num">{count}</em></button>; })}
      </div>
    </div></div></div>
    </div>
    {filtered.length ? <div className="tl2-layout tl3-layout">
      <aside className="tl2-card tl3-list" aria-label="Trades"><div className="tl3-list-scroll">
        {runningTrades.length > 0 && <><div className="tl3-grp is-att"><span>Needs attention</span><span>{runningTrades.length} running</span></div>{runningTrades.map(tradeRow)}</>}
        {closedGroups.map(([key, items]) => { const total = items.reduce((sum, trade) => sum + (Number(trade.pnl) || 0), 0); return <React.Fragment key={key}>
          <div className="tl3-grp"><span>{key === "undated" ? "Undated trades" : new Intl.DateTimeFormat(undefined, { month:"long", year:"numeric" }).format(new Date(`${key}-01T00:00:00`))}</span><span className={`tl2-num ${total >= 0 ? "is-gain" : "is-loss"}`}>{signedMoney(total)}</span></div>
          {items.map(tradeRow)}
        </React.Fragment>; })}
        {closedCount > reviewedCount && <div className="tl3-legend"><i/>Not reviewed yet</div>}
      </div></aside>
      {detailV2}
    </div> : <div className="tl2-card tl2-pad"><div className="tl2-empty"><b>No trades match these filters</b>Try another filter, or press Reset.</div></div>}
    {reviewEditor}
  </div>;
  return desktopV2;
}

function AnSectionNav({ items }) {
  const navRef = useRef(null);
  const [active, setActive] = useState(items[0]?.[0]);
  const itemKey = items.map(([id]) => id).join("|");
  useEffect(() => {
    const scroller = navRef.current?.closest(".tj-content");
    if (!scroller) return undefined;
    const update = () => {
      const top = scroller.getBoundingClientRect().top + 150;
      let current = items[0]?.[0];
      items.forEach(([id]) => { const section = document.getElementById(`an2-sec-${id}`); if (section && section.getBoundingClientRect().top <= top) current = id; });
      if (scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 4) current = items[items.length - 1]?.[0];
      setActive(current);
    };
    update();
    // Read the section positions at most once a frame while scrolling.
    let frame = 0;
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(() => { frame = 0; update(); }); };
    scroller.addEventListener("scroll", onScroll, { passive: true });
    return () => { if (frame) cancelAnimationFrame(frame); scroller.removeEventListener("scroll", onScroll); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [itemKey]);
  const go = (id) => {
    const scroller = navRef.current?.closest(".tj-content");
    const section = document.getElementById(`an2-sec-${id}`);
    if (!scroller || !section) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    scroller.scrollTo({ top: scroller.scrollTop + section.getBoundingClientRect().top - scroller.getBoundingClientRect().top - 130, behavior: reduce ? "auto" : "smooth" });
    setActive(id);
  };
  return <div className="an2-snav" ref={navRef} role="tablist" aria-label="Sections">{items.map(([id, label]) => <button key={id} type="button" role="tab" aria-selected={active === id} className={active === id ? "is-on" : ""} onClick={() => go(id)}>{label}</button>)}</div>;
}

const AnSectionHead = ({ id, title, sub, children }) => <div className="an2-sech" id={`an2-sec-${id}`}><h2>{title}</h2><span>{sub}</span>{children}</div>;

function AnRhythmSection({ id, title, sub, rows = [], unit, labels, chartTitle, chartSub, average, control, side, chartTouchHandlers }) {
  const total = rows.reduce((sum, row) => sum + (Number(row.pnl) || 0), 0);
  const positive = rows.filter((row) => Number(row.pnl) > 0).length;
  const best = rows.length ? rows.reduce((current, row) => Number(row.pnl) > Number(current.pnl) ? row : current) : null;
  const worst = rows.length ? rows.reduce((current, row) => Number(row.pnl) < Number(current.pnl) ? row : current) : null;
  const averagePnl = rows.length ? total / rows.length : 0;
  const kpis = [
    { label: labels[0], value: fmtMoney(total), tone: anTone(total), sub: `${rows.length} ${unit}` },
    { label: labels[1], value: `${positive}/${rows.length || 0}`, tone: positive >= Math.ceil(rows.length / 2) ? "is-gain" : "is-warn", sub: "positive periods" },
    { label: labels[2], value: best ? fmtMoney(best.pnl) : "—", tone: best ? anTone(best.pnl) : "", sub: best?.full || best?.label || "" },
    { label: labels[3], value: worst ? fmtMoney(worst.pnl) : "—", tone: worst ? anTone(worst.pnl) : "", sub: worst?.full || worst?.label || "" },
  ];
  return <section>
    <AnSectionHead id={id} title={title} sub={sub}>{control}</AnSectionHead>
    <div className="an2-kpi4">{kpis.map((kpi) => <AnStat key={kpi.label} extra="is-lg" {...kpi}/>)}</div>
    {id !== "month" && <div className={`an2-g ${side ? "an2-a2" : "an2-a1"}`}>
      <section className="an2-card an2-pad">
        <div className="an2-sh"><div><h3>{chartTitle}</h3><small>{chartSub}</small></div><span className={`an2-pill ${anTone(averagePnl)}`}>{average} {fmtMoney(averagePnl)}</span></div>
        {rows.length ? <div className="an2-plan-chart" {...chartTouchHandlers}><ResponsiveContainer width="100%" height={260} debounce={100}><BarChart data={rows} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}><CartesianGrid stroke="var(--border)" strokeDasharray="3 5" vertical={false}/><XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: "var(--muted)", fontSize: 12 }}/><YAxis width={58} tickLine={false} axisLine={false} tick={{ fill: "var(--muted)", fontSize: 12 }} tickFormatter={(value) => fmtMoneyShort(value)}/><ReferenceLine y={0} stroke="var(--muted)" strokeOpacity={.45}/><Tooltip cursor={false} content={<CompactChartTooltip metric={chartTitle}/>} /><Bar {...getChartAnimation("bar")} dataKey="pnl" radius={[5, 5, 5, 5]} maxBarSize={54}>{rows.map((row) => <Cell key={row.key || row.label} fill={Number(row.pnl) > 0 ? "var(--tj-green)" : Number(row.pnl) < 0 ? "var(--loss)" : "var(--border)"}/>)}</Bar></BarChart></ResponsiveContainer></div> : <div className="an2-empty">No completed {unit} in this period yet.</div>}
      </section>
      {side}
    </div>}
    {id === "month" && rows.length > 0 && <section className="an2-card an2-pad"><div className="an2-sh"><div><h3>Period detail</h3><small>{rows.length} {unit} in the selected range</small></div></div><div className="an2-wd">{rows.map((row) => <div key={row.key || row.label} className="an2-wr"><b>{row.label}</b><div className="an2-bar2"><i data-chart-fill="horizontal" className={Number(row.pnl) >= 0 ? "is-gain" : "is-loss"} style={{ width: `${Math.max(4, Math.abs(Number(row.pnl) || 0) / Math.max(1, ...rows.map((item) => Math.abs(Number(item.pnl) || 0))) * 100)}%` }}/></div><span className={`an2-num ${anTone(row.pnl)}`}>{fmtMoney(row.pnl)}</span><em>{row.count ? `${row.count} trade${row.count === 1 ? "" : "s"}${row.winRate == null ? "" : ` · ${Math.round(row.winRate)}% WR`}` : ""}</em></div>)}</div></section>}
  </section>;
}

function PerformanceMetricsView({ account, trades, monthlyYear, markups = [], cap, stats, tagStats, confluenceStats, pairingStats, instrumentStats, onOpenTradeReview, onViewMarkups }) {
  const mostActiveInstrument = instrumentStats.slice().sort((a, b) => b.count - a.count)[0];
  const bestQualityInstrument = instrumentStats.slice().sort((a, b) => b.winRate - a.winRate)[0];
  const reviewInstrument = instrumentStats.slice().sort((a, b) => a.netPnl - b.netPnl)[0];
  const markupRows = markups.map((markup) => {
    const linkedTrades = trades.filter((trade) => trade.premarketMarkupId === markup.id);
    const wins = linkedTrades.filter((trade) => classify(trade.pnl, cap) === "win").length;
    const pnl = linkedTrades.reduce((sum, trade) => sum + Number(trade.pnl || 0), 0);
    const expectedDirection = String(markup.bias || "").toLowerCase();
    const directionMatches = linkedTrades.filter((trade) => (expectedDirection.includes("bull") && trade.direction === "BUY") || (expectedDirection.includes("bear") && trade.direction === "SELL")).length;
    return { markup, linkedTrades, pnl, count: linkedTrades.length, winRate: linkedTrades.length ? wins / linkedTrades.length * 100 : 0, directionMatch: linkedTrades.length && (expectedDirection.includes("bull") || expectedDirection.includes("bear")) ? directionMatches / linkedTrades.length * 100 : 0 };
  }).sort((a, b) => b.pnl - a.pnl);
  const markupOutcome = markupRows.reduce((sum, item) => sum + item.pnl, 0);
  const linkedMarkupCount = markupRows.filter((item) => item.count > 0).length;
  const markupDirectionMatch = markupRows.reduce((sum, item) => sum + item.directionMatch * item.count, 0) / Math.max(1, markupRows.reduce((sum, item) => sum + item.count, 0));
  const MarkupBarTooltip = ({ active, payload }) => {
    if (!active || !payload?.length) return null;
    const item = payload[0].payload;
    const instrument = item.markup.instrument || item.markup.market || "Plan";
    const date = formatDate(item.markup.date);
    const outcome = item.count ? (item.pnl > 0 ? "Winning plan" : item.pnl < 0 ? "Losing plan" : "Flat plan") : "Unexecuted";
    const bias = /bull/i.test(item.markup.bias || "") ? "Bullish" : /bear/i.test(item.markup.bias || "") ? "Bearish" : item.markup.bias || "No bias";
    return <div className="tj-markup-chart-tooltip">
      <div className="tj-markup-hover-card">
        <header><div><small>MARKUP PLAN</small><strong>{instrument}</strong><span>{date}</span></div><b className={`tj-markup-hover-status ${item.count ? "is-executed" : ""}`}>{outcome}</b></header>
        <div className="tj-markup-hover-metrics"><div><small>EXECUTION</small><b>{item.count} trade{item.count === 1 ? "" : "s"}</b></div><div><small>PLANNED BIAS</small><b>{bias}</b></div><div><small>WIN RATE</small><b className={item.count ? wrColorClass(item.winRate) : ""}>{item.count ? `${item.winRate.toFixed(0)}%` : "—"}</b></div><div><small>DIRECTION MATCH</small><b>{item.count ? `${Math.round(item.directionMatch)}%` : "—"}</b></div></div>
        <footer><div><small>REALISED P&amp;L</small><b className={item.pnl > 0 ? "tj-green" : item.pnl < 0 ? "tj-red" : ""}>{fmtMoney(item.pnl)}</b></div><span>{item.count ? "Linked result" : "Awaiting a linked trade"}</span></footer>
      </div>
    </div>;
  };

  // Desktop Analytics Edge: entry models, instruments and markups (Daily and Monthly live in Rhythm).
    const edgeModels = [...tagStats].sort((a, b) => b.netPnl - a.netPnl);
    const edgeLead = edgeModels[0];
    const edgeTrim = edgeModels.length > 1 ? edgeModels[edgeModels.length - 1] : null;
    const edgeMaxPnl = Math.max(1, ...edgeModels.map((item) => Math.abs(item.netPnl)));
    const modelTrades = (id) => trades.filter(trade => entryTypeKey(trade) === id);
    const edgeInstruments = [...instrumentStats].sort((a, b) => b.netPnl - a.netPnl);
    const edgeLeader = edgeInstruments[0];
    const markupState = (row) => row.count ? "Executed" : markupStatus(row.markup.status);
    const planQueue = markupRows.filter((row) => !row.count);
    const queueCounts = planQueue.reduce((all, row) => { const state = markupStatus(row.markup.status); all[state] = (all[state] || 0) + 1; return all; }, {});
    const planChart = [...markupRows].sort((a, b) => String(a.markup.date || "").localeCompare(String(b.markup.date || ""))).slice(-16).map((row) => ({ ...row, label: row.markup.date ? new Date(`${row.markup.date}T00:00:00`).toLocaleDateString(undefined, { day: "2-digit", month: "2-digit" }) : "—" }));
    const planRows = markupRows.slice().sort((a, b) => String(b.markup.date || "").localeCompare(String(a.markup.date || ""))).slice(0, 5);
    const topMarkup = markupRows.length ? markupRows[0] : null;
    const reviewMarkup = [...markupRows].reverse().find((row) => row.count && row.pnl < 0) || null;
    const biasClass = (bias) => /bull/i.test(bias || "") ? "is-bull" : /bear/i.test(bias || "") ? "is-bear" : "";
    return <div className="an2 an2-edge" id="analytics-performance">
      <AnSectionNav items={[["models", "Entry models"], ["instruments", "Instruments"], ["markups", "Trade plans"]]}/>
      <AnSectionHead id="models" title="Entry models" sub={edgeLead ? `${edgeLead.tag} leads` : "No entry models tagged yet"}/>
      {edgeModels.length ? <>
        <div className="an2-g an2-a2">
          <div className="an2-card an2-pad an2-best"><small>Best model</small><div className="an2-bn">{edgeLead.tag} {anGrade(getGrade(edgeLead.winRate, edgeLead.netPnl, edgeLead.count))}</div><span className={`an2-num ${anTone(edgeLead.netPnl)}`}>{fmtMoney(edgeLead.netPnl)} · {edgeLead.winRate.toFixed(0)}% WR</span></div>
          {edgeTrim ? <div className="an2-card an2-pad an2-best is-trim"><small>Trim first</small><div className="an2-bn">{edgeTrim.tag} {anGrade(getGrade(edgeTrim.winRate, edgeTrim.netPnl, edgeTrim.count))}</div><span className={`an2-num ${edgeTrim.netPnl < 0 ? "is-loss" : "is-warn"}`}>{fmtMoney(edgeTrim.netPnl)} · {edgeTrim.winRate.toFixed(0)}% WR</span></div> : <div className="an2-card an2-pad an2-best is-trim"><small>Trim first</small><div className="an2-bn">—</div><span className="an2-mut">Tag a second model to compare.</span></div>}
        </div>
        <div className="an2-g an2-a2">
          <section className="an2-card an2-pad"><div className="an2-sh"><div><h3>Net P&amp;L by model</h3><small>Realised contribution</small></div></div>{edgeModels.map((item) => <div className="an2-hb" key={item.id}><span>{item.tag}</span><div className="an2-bar2"><i data-chart-fill="horizontal" className={item.netPnl >= 0 ? "is-gain" : "is-loss"} style={{ width: `${Math.abs(item.netPnl) / edgeMaxPnl * 100}%` }}/></div><b className={`an2-num ${anTone(item.netPnl)}`}>{fmtMoney(item.netPnl)}</b></div>)}</section>
          <section className="an2-card an2-pad"><div className="an2-sh"><div><h3>Win rate by model</h3><small>Repeatability</small></div></div>{edgeModels.map((item) => <div className="an2-hb" key={item.id}><span>{item.tag}</span><div className="an2-bar2"><i data-chart-fill="horizontal" className={item.winRate >= 50 ? "is-gain" : "is-warn"} style={{ width: `${item.winRate}%` }}/></div><b className={`an2-num ${item.winRate >= 50 ? "is-gain" : "is-warn"}`}>{item.winRate.toFixed(0)}%</b></div>)}</section>
        </div>
        <TwoUpCardCarousel items={edgeModels} label="Entry models">{(item, index) => { const rows = modelTrades(item.id); const best = rows.length ? Math.max(...rows.map((trade) => Number(trade.pnl) || 0)) : null; const worst = rows.length ? Math.min(...rows.map((trade) => Number(trade.pnl) || 0)) : null; return <section key={item.id} className={`an2-card an2-pad an2-mdl ${index === 0 ? "is-lead" : ""}`}><div className="an2-row"><h3>{item.tag}</h3>{anGrade(getGrade(item.winRate, item.netPnl, item.count))}</div><div className="an2-mdg">
          <AnStat label="Net P&L" value={fmtMoney(item.netPnl)} tone={anTone(item.netPnl)}/>
          <AnStat label="Win rate" value={`${item.winRate.toFixed(0)}%`} tone={item.winRate >= 50 ? "is-gain" : "is-warn"}/>
          <AnStat label="Best trade" value={best === null ? "—" : fmtMoney(best)} tone={anTone(best)}/>
          <AnStat label="Trades" value={item.count}/>
          <AnStat label="Avg RR" value={`${item.avgRR.toFixed(2)}R`}/>
          <AnStat label="Worst trade" value={worst === null ? "—" : fmtMoney(worst)} tone={anTone(worst)}/>
        </div></section>; }}</TwoUpCardCarousel>
      </> : <div className="an2-card an2-pad"><div className="an2-empty">Tag an entry model when you log trades to compare models here.</div></div>}

      <AnSectionHead id="instruments" title="Instruments" sub={`${instrumentStats.length} instrument${instrumentStats.length === 1 ? "" : "s"}${edgeLeader ? ` · ${edgeLeader.asset} leads` : ""}`}/>
      {edgeLeader ? <>
        <div className="an2-kpi4">
          <AnStat extra="is-lg" label="Market leader" value={edgeLeader.asset} sub={`${fmtMoney(edgeLeader.netPnl)} realised · ${edgeLeader.winRate.toFixed(0)}% win rate`} tone={anTone(edgeLeader.netPnl)}/>
          <AnStat extra="is-lg" label="Most active" value={mostActiveInstrument.asset} sub={`${mostActiveInstrument.count} trades · ${fmtMoney(mostActiveInstrument.count ? mostActiveInstrument.netPnl / mostActiveInstrument.count : 0)} / trade`}/>
          <AnStat extra="is-lg" label="Best quality" value={bestQualityInstrument.asset} sub={`${bestQualityInstrument.winRate.toFixed(0)}% WR · ${bestQualityInstrument.avgRR.toFixed(2)} avg RR`}/>
          <AnStat extra="is-lg" label="Review first" value={reviewInstrument.asset} sub={`${fmtMoney(reviewInstrument.netPnl)} realised · ${reviewInstrument.winRate.toFixed(0)}% win rate`} tone="is-warn"/>
        </div>
        {edgeInstruments.length > 1 ? <CompactInstrumentCarousel items={edgeInstruments} stats={stats}/> : edgeInstruments.map((item, index) => { const share = stats.netPnl ? item.netPnl / stats.netPnl * 100 : 0; return <section key={item.asset} className="an2-card an2-pad an2-inst">
          <div className="an2-ih"><AnRing value={item.winRate} main={`${item.winRate.toFixed(0)}%`} sub="Win rate" size={118}/><div><div className="an2-eb">{String(index + 1).padStart(2, "0")} · Market signal</div><h2>{item.asset}</h2><span className="an2-mut">{fmtMoney(item.netPnl)} realised across {item.count} trade{item.count === 1 ? "" : "s"}</span></div></div>
          <div className="an2-ig">
            <AnStat label="Net outcome" value={fmtMoney(item.netPnl)} sub={stats.netPnl ? `${share.toFixed(0)}% of total net P&L` : "No net P&L yet"} tone={anTone(item.netPnl)}/>
            <AnStat label="Quality" value={`${item.winRate.toFixed(0)}% win rate`} sub={`${item.avgRR.toFixed(2)} average RR`} tone={item.winRate >= 50 ? "is-gain" : "is-warn"}/>
            <AnStat label="Sample" value={`${item.count} trade${item.count === 1 ? "" : "s"}`} sub={`${stats.total ? (item.count / stats.total * 100).toFixed(0) : 0}% of trades`}/>
            <AnStat label="Trade cadence" value={`${fmtMoney(item.count ? item.netPnl / item.count : 0)} per trade`}/>
          </div>
          <div className="an2-bw"><span>Best <b className="an2-num is-gain">{fmtMoney(item.best)}</b></span><span>Worst <b className="an2-num is-loss">{fmtMoney(item.worst)}</b></span></div>
        </section>; })}
      </> : <div className="an2-card an2-pad"><div className="an2-empty">Log trades with an instrument to compare markets here.</div></div>}

      <AnSectionHead id="markups" title="Trade plans" sub={`${markupRows.length} plan${markupRows.length === 1 ? "" : "s"}`}/>
      {markupRows.length ? <>
        <div className="an2-kpi4">
          <AnStat extra="is-lg" label="Plan outcome" value={fmtMoney(markupOutcome)} sub={`${linkedMarkupCount} linked plan${linkedMarkupCount === 1 ? "" : "s"} reached execution`} tone={anTone(markupOutcome)}/>
          <AnStat extra="is-lg" label="Link rate" value={`${Math.round(linkedMarkupCount / markupRows.length * 100)}%`} sub={`${linkedMarkupCount}/${markupRows.length} plans reached execution`}/>
          <AnStat extra="is-lg" label="Direction match" value={linkedMarkupCount ? `${Math.round(markupDirectionMatch)}%` : "—"} sub="Linked trades matching the planned direction" tone={markupDirectionMatch >= 60 ? "is-gain" : ""}/>
          <AnStat extra="is-lg" label="Plan queue" value={Object.entries(queueCounts).map(([state, count]) => `${count} ${state.toLowerCase()}`).join(" · ") || "Empty"} sub="Plans without a linked trade"/>
        </div>
        <div className="an2-g an2-a2b">
          <section className="an2-card an2-pad"><div className="an2-sh"><div><h3>Plan impact</h3><small>Which plans changed the account · realised P&amp;L</small></div></div>
            <div className="an2-plan-chart"><ResponsiveContainer width="100%" height={260} debounce={100}><BarChart data={planChart} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}><CartesianGrid stroke="var(--border)" strokeDasharray="3 5" vertical={false}/><XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: "var(--muted)", fontSize: 12 }}/><YAxis width={58} tickLine={false} axisLine={false} tick={{ fill: "var(--muted)", fontSize: 12 }} tickFormatter={(value) => fmtMoneyShort(value)}/><ReferenceLine y={0} stroke="var(--muted)" strokeOpacity={.45}/><Tooltip cursor={{ fill: "var(--raised)" }} content={<MarkupBarTooltip/>}/><Bar {...getChartAnimation("bar")} dataKey="pnl" radius={[5, 5, 5, 5]} maxBarSize={54}>{planChart.map((row) => <Cell key={row.markup.id} fill={row.pnl > 0 ? "var(--tj-green)" : row.pnl < 0 ? "var(--loss)" : "var(--border)"}/>)}</Bar></BarChart></ResponsiveContainer></div>
            <div className="an2-g an2-a2 an2-mini2">
              <AnStat label="Highest linked P&L" value={topMarkup ? fmtMoney(topMarkup.pnl) : "—"} sub={topMarkup ? `${topMarkup.markup.instrument || "Plan"} · ${formatDate(topMarkup.markup.date)}` : ""} tone={anTone(topMarkup?.pnl)}/>
              <AnStat label="Review first" value={reviewMarkup ? fmtMoney(reviewMarkup.pnl) : "No losing plans"} sub={reviewMarkup ? `${reviewMarkup.markup.instrument || "Plan"} · ${formatDate(reviewMarkup.markup.date)}` : "Every linked plan closed green"} tone={reviewMarkup && reviewMarkup.pnl < 0 ? "is-loss" : ""}/>
            </div>
          </section>
          <section className="an2-card an2-pad"><div className="an2-sh"><div><h3>Plans</h3><small>Showing {planRows.length} of {markupRows.length}</small></div>{onViewMarkups && <button type="button" className="an2-lnk" onClick={onViewMarkups}>View all plans <ArrowRight size={14} aria-hidden="true"/></button>}</div>
            <div className="an2-ptb" role="table" aria-label="Plans"><div className="an2-pth" role="row"><span role="columnheader">Plan</span><span role="columnheader">State</span><span role="columnheader">Execution</span><span role="columnheader">Match</span><span role="columnheader" className="an2-r">Outcome</span></div>
              {planRows.map((row) => { const state = markupState(row); return <div className="an2-ptr" role="row" key={row.markup.id}>
                <span role="cell"><b>{row.markup.instrument || "Plan"}</b><small>{formatDate(row.markup.date)} <i className={`an2-bs ${biasClass(row.markup.bias)}`}>{row.markup.bias || "No bias"}</i></small></span>
                <span role="cell"><b className={state === "Executed" ? (row.count ? "is-gain" : "is-warn") : ""}>{state === "Executed" && !row.count ? "Marked executed" : state}</b><small>{row.count ? "Trade link active" : state === "Executed" ? "No trade linked yet" : "Waiting for trade"}</small></span>
                <span role="cell"><b>{row.count} trade{row.count === 1 ? "" : "s"}</b><small>{row.count ? `${row.winRate.toFixed(0)}% WR` : "—"}</small></span>
                <span role="cell" className="an2-mtc"><div className="an2-bar2 is-s"><i data-chart-fill="horizontal" className="is-gain" style={{ width: `${row.directionMatch}%` }}/></div><b className="an2-num">{Math.round(row.directionMatch)}%</b></span>
                <span role="cell" className="an2-r"><b className={`an2-num ${row.count ? anTone(row.pnl) : "an2-mut"}`}>{fmtMoney(row.pnl)}</b><small>{row.count ? "Realised" : "Pending"}</small></span>
              </div>; })}
            </div>
          </section>
        </div>
      </> : <div className="an2-card an2-pad"><div className="an2-empty">Save a trade plan before the session to measure plans here.</div></div>}
    </div>;
  }

function AnalyticsRhythmV2({ account, trades, cap, stats, monthlyYear, sessionStats = [] }) {
  const [range, setRange] = useState("year");
  const [weekPage, setWeekPage] = useState(0);
  const weekSwipeStart = useRef(null);
  const weeks = Object.values(trades.reduce((map, trade) => {
    const start = startOfDisplayWeek(new Date(`${trade.date}T00:00:00`));
    const end = new Date(start); end.setDate(start.getDate() + 6);
    const key = localDateKey(start);
    if (!map[key]) map[key] = { key, start, end, pnl: 0, count: 0, wins: 0 };
    map[key].pnl += trade.pnl; map[key].count += 1;
    if (classify(trade.pnl, cap) === "win") map[key].wins += 1;
    return map;
  }, {})).sort((a, b) => a.key.localeCompare(b.key)).map((week) => {
    const short = (date) => date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
    return { ...week, label: short(week.start), full: `${short(week.start)} – ${short(week.end)}`, winRate: week.count ? week.wins / week.count * 100 : 0 };
  });
  const weekPageCount = Math.max(1, Math.ceil(weeks.length / 26));
  const safeWeekPage = Math.min(weekPage, weekPageCount - 1);
  const visibleWeeks = weeks.slice(Math.max(0, weeks.length - (safeWeekPage + 1) * 26), weeks.length - safeWeekPage * 26);
  const visibleWeekStart = visibleWeeks.length ? weeks.indexOf(visibleWeeks[0]) + 1 : 0;
  const visibleWeekEnd = visibleWeeks.length ? visibleWeekStart + visibleWeeks.length - 1 : 0;
  useEffect(() => { setWeekPage((page) => Math.min(page, weekPageCount - 1)); }, [weekPageCount]);
  const showOlderWeeks = () => setWeekPage((page) => Math.min(weekPageCount - 1, page + 1));
  const showNewerWeeks = () => setWeekPage((page) => Math.max(0, page - 1));
  const weekChartTouchHandlers = weekPageCount > 1 ? {
    onTouchStart: (event) => { weekSwipeStart.current = event.touches[0]?.clientX ?? null; },
    onTouchEnd: (event) => {
      if (weekSwipeStart.current == null) return;
      const delta = event.changedTouches[0]?.clientX - weekSwipeStart.current;
      weekSwipeStart.current = null;
      if (Math.abs(delta) < 42) return;
      if (delta < 0) showOlderWeeks(); else showNewerWeeks();
    },
  } : undefined;
  const monthly = monthlyPnlRange(closedTrades(account.trades), { balance: account.balance, year: monthlyYear, range, isWin: (pnl) => classify(pnl, cap) === "win" });
  const months = monthly.rows.map((month) => { const date = new Date(`${month.key}-01T00:00:00`); return { ...month, label: date.toLocaleDateString(undefined, { month: "short", ...(range === "year" ? {} : { year: "2-digit" }) }), full: date.toLocaleDateString(undefined, { month: "long", year: "numeric" }) }; });
  // Weekday edge, Monday to Sunday.
  const weekdayNames = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const weekdays = weekdayNames.map((name, index) => {
    const rows = trades.filter((trade) => (new Date(`${trade.date}T00:00:00`).getDay() + 6) % 7 === index);
    const wins = rows.filter((trade) => classify(trade.pnl, cap) === "win").length;
    return { name, count: rows.length, pnl: rows.reduce((sum, trade) => sum + Number(trade.pnl || 0), 0), winRate: rows.length ? wins / rows.length * 100 : null };
  }).filter((row, index) => index < 5 || row.count);
  const weekdayMax = Math.max(1, ...weekdays.map((row) => Math.abs(row.pnl)));
  const tradedDays = weekdays.filter((row) => row.count);
  const strongest = tradedDays.length ? tradedDays.reduce((a, b) => b.pnl > a.pnl ? b : a) : null;
  const weakest = tradedDays.length ? tradedDays.reduce((a, b) => b.pnl < a.pnl ? b : a) : null;
  const weakDays = tradedDays.filter((row) => row.pnl < 0).map((row) => row.name);
  const longName = { Mon: "Monday", Tue: "Tuesday", Wed: "Wednesday", Thu: "Thursday", Fri: "Friday", Sat: "Saturday", Sun: "Sunday" };
  const rankedSessions = [...sessionStats].sort((a, b) => b.netPnl - a.netPnl);
  const bestSession = rankedSessions[0] || null;
  const runLabel = stats.streak ? `${stats.streak}${stats.streakType === "loss" ? "L" : "W"}` : "—";
  const runSub = stats.streak ? `${stats.streakType === "loss" ? "Loss" : "Win"} streak in the selected range` : "No active result streak";
  const entryHour = (time) => {
    const match = String(time || "").match(/^(\d{1,2}):(\d{2})/);
    return match ? Number(match[1]) : null;
  };
  const timingBands = [
    { key: "overnight", label: "Overnight", sub: "00:00–05:59", test: (hour) => hour < 6 },
    { key: "london", label: "London open", sub: "06:00–10:59", test: (hour) => hour >= 6 && hour < 11 },
    { key: "ny-open", label: "New York open", sub: "11:00–15:59", test: (hour) => hour >= 11 && hour < 16 },
    { key: "late", label: "Late session", sub: "16:00–23:59", test: (hour) => hour >= 16 },
  ];
  const timedTrades = trades.map((trade) => ({ ...trade, entryHour: entryHour(trade.time) })).filter((trade) => trade.entryHour !== null);
  const entryTiming = timingBands.map((band) => {
    const rows = timedTrades.filter((trade) => band.test(trade.entryHour));
    const wins = rows.filter((trade) => classify(trade.pnl, cap) === "win").length;
    const pnl = rows.reduce((sum, trade) => sum + (Number(trade.pnl) || 0), 0);
    return { ...band, count: rows.length, pnl, winRate: rows.length ? wins / rows.length * 100 : 0 };
  }).filter((band) => band.count);
  const sessionQuality = (session) => Math.max(0, Math.min(100, session.winRate));
  const weekdayCard = <section className="an2-card an2-pad">
    <div className="an2-sh"><div><h3>Weekday edge</h3><small>Where your results come from</small></div><span className="an2-pill">{tradedDays.length} trading day{tradedDays.length === 1 ? "" : "s"}</span></div>
    <div className="an2-wd">{weekdays.map((row) => <div key={row.name} className={`an2-wr ${row.count ? "" : "is-off"}`}><b>{row.name}</b><div className="an2-bar2"><i data-chart-fill="horizontal" className={row.pnl >= 0 ? "is-gain" : "is-loss"} style={{ width: `${row.count ? Math.max(4, Math.abs(row.pnl) / weekdayMax * 100) : 0}%` }}/></div><span className={`an2-num ${row.count ? anTone(row.pnl) : ""}`}>{row.count ? fmtMoney(row.pnl) : "—"}</span><em>{row.count ? `${Math.round(row.winRate)}% WR` : ""}</em></div>)}</div>
    {strongest && <p className="an2-mut an2-sml">{longName[strongest.name]} carries the account{weakDays.length ? `. ${weakDays.map((name) => longName[name]).join(" and ")} ${weakDays.length === 1 ? "is" : "are"} net negative so far.` : "."}</p>}
  </section>;
  const rangeSwitch = <div className="an2-seg" role="group" aria-label="Monthly range">{[["year", String(monthlyYear)], ["12m", "12M"], ["3y", "3Y"], ["all", "All"]].map(([id, label]) => <button key={id} type="button" aria-pressed={range === id} className={range === id ? "is-on" : ""} onClick={() => setRange(id)}>{label}</button>)}</div>;
  const weekPageControl = weekPageCount > 1 ? <div className="an2-chart-pager" aria-label="Weekly chart pages"><button type="button" onClick={showNewerWeeks} disabled={safeWeekPage === 0}>Newer</button><span aria-live="polite">Weeks {visibleWeekStart}–{visibleWeekEnd} of {weeks.length}</span><button type="button" onClick={showOlderWeeks} disabled={safeWeekPage === weekPageCount - 1}>Older</button></div> : null;
  return <div className="an2 an2-rhythm" id="analytics-rhythm">
    <AnSectionNav items={[["week", "Week"], ["sessions", "Sessions"], ["timing", "Timing"], ["month", "Month"]]}/>
    <section className="an2-card an2-pad an2-rhythm-snapshot">
      <div className="an2-sh"><div><h3>Execution rhythm</h3><small>Signals from your completed trade history</small></div><span className="an2-pill">{stats.total} trade{stats.total === 1 ? "" : "s"}</span></div>
      <div className="an2-kpi4">
        <AnStat extra="is-lg" label="Best weekday" value={strongest ? longName[strongest.name] : "—"} sub={strongest ? `${fmtMoney(strongest.pnl)} · ${Math.round(strongest.winRate)}% win rate` : "Log completed trades to measure"} tone={strongest ? anTone(strongest.pnl) : ""}/>
        <AnStat extra="is-lg" label="Best session" value={bestSession?.session || "—"} sub={bestSession ? `${fmtMoney(bestSession.netPnl)} · ${bestSession.count} trade${bestSession.count === 1 ? "" : "s"}` : "Tag a session on trades"} tone={bestSession ? anTone(bestSession.netPnl) : ""}/>
        <AnStat extra="is-lg" label="Current run" value={runLabel} sub={runSub} tone={stats.streakType === "loss" ? "is-loss" : stats.streak ? "is-gain" : ""}/>
        <AnStat extra="is-lg" label="Review first" value={weakest ? longName[weakest.name] : "—"} sub={weakest ? `${fmtMoney(weakest.pnl)} · ${Math.round(weakest.winRate)}% win rate` : "More trading data needed"} tone={weakest && weakest.pnl < 0 ? "is-loss" : "is-warn"}/>
      </div>
    </section>
    <AnRhythmSection id="week" title="Weekly cadence" sub={`${weeks.length} week${weeks.length === 1 ? "" : "s"}`} rows={visibleWeeks} unit="weeks" labels={["Range outcome", "Consistency", "Best week", "Weakest week"]} chartTitle="Weekly cadence" chartSub={weekPageCount > 1 ? "Swipe the chart for earlier weeks" : "Monday to Sunday"} average="Average week" control={weekPageControl} side={weekdayCard} chartTouchHandlers={weekChartTouchHandlers}/>
    <section>
      <AnSectionHead id="sessions" title="Session performance" sub="Ranked by realised net P&amp;L"/>
      <section className="an2-card an2-pad">
        {rankedSessions.length ? <div className="an2-session-list">{rankedSessions.map((session, index) => <div className="an2-session-row" key={session.session}>
          <span className="an2-session-rank">{String(index + 1).padStart(2, "0")}</span>
          <div className="an2-session-name"><b>{session.session}</b><small>{session.count} trade{session.count === 1 ? "" : "s"}</small></div>
          <div className="an2-session-quality"><div><small>Quality</small><b>{Math.round(session.winRate)}% WR</b></div><div className="an2-bar2 is-s"><i data-chart-fill="horizontal" className={session.winRate >= 50 ? "is-gain" : "is-warn"} style={{ width: `${sessionQuality(session)}%` }}/></div></div>
          <b className={`an2-num ${anTone(session.netPnl)}`}>{fmtMoney(session.netPnl)}</b>
        </div>)}</div> : <div className="an2-empty">Tag a session when logging a trade to compare execution windows here.</div>}
      </section>
    </section>
    <section>
      <AnSectionHead id="timing" title="Entry-time analysis" sub="Grouped from each trade's logged opening time"/>
      <section className="an2-card an2-pad">
        {entryTiming.length ? <div className="an2-session-list">{entryTiming.map((band, index) => <div className="an2-session-row" key={band.key}>
          <span className="an2-session-rank">{String(index + 1).padStart(2, "0")}</span>
          <div className="an2-session-name"><b>{band.label}</b><small>{band.sub} · {band.count} trade{band.count === 1 ? "" : "s"}</small></div>
          <div className="an2-session-quality"><div><small>Quality</small><b>{Math.round(band.winRate)}% WR</b></div><div className="an2-bar2 is-s"><i data-chart-fill="horizontal" className={band.winRate >= 50 ? "is-gain" : "is-warn"} style={{ width: `${band.winRate}%` }}/></div></div>
          <b className={`an2-num ${anTone(band.pnl)}`}>{fmtMoney(band.pnl)}</b>
        </div>)}</div> : <div className="an2-empty">Add an opening time to trades to compare the cleanest entry window here.</div>}
      </section>
    </section>
    <AnRhythmSection id="month" title="Monthly P&L" sub={`${monthly.activeCount} month${monthly.activeCount === 1 ? "" : "s"} with trades`} rows={months} unit="months" labels={["Range outcome", "Positive months", "Best month", "Worst month"]} control={rangeSwitch}/>
  </div>;
}

function ExecutionRhythmView({ account, trades, cap, stats, monthlyYear, sessionStats }) {
  return <AnalyticsRhythmV2 account={account} trades={trades} cap={cap} stats={stats} monthlyYear={monthlyYear} sessionStats={sessionStats}/>;
}

function LossCapsSetup({ onSave }) {
  const [daily, setDaily] = useState("");
  const [monthly, setMonthly] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const submit = async (event) => {
    event.preventDefault();
    const d = daily === "" ? 0 : Number(daily), m = monthly === "" ? 0 : Number(monthly);
    if (!Number.isFinite(d) || !Number.isFinite(m) || d < 0 || m < 0 || d > 100 || m > 100) { setError("Enter a percentage between 0 and 100."); return; }
    if (!d && !m) { setError("Set a daily or a monthly cap to continue."); return; }
    setBusy(true); setError("");
    const res = await onSave({ dailyLossLimitPct: d, monthlyLossLimitPct: m });
    setBusy(false);
    if (res?.error) setError(res.error);
  };
  return <section className="an2-card an2-pad an2-capsetup">
    <form onSubmit={submit}>
      <div className="an2-capsetup-head"><span className="an2-capsetup-ic" aria-hidden="true"><ShieldCheck size={22}/></span><div><h3>Set your loss caps</h3><small>Daily and monthly limits unlock breach tracking, cap use and your next-trade risk ceiling.</small></div></div>
      <div className="an2-capsetup-fields">
        <label><span>Daily cap</span><div><input type="number" inputMode="decimal" min="0" max="100" step="0.01" value={daily} onChange={(event) => setDaily(event.target.value)} placeholder="e.g. 3"/><em>%</em></div></label>
        <label><span>Monthly cap</span><div><input type="number" inputMode="decimal" min="0" max="100" step="0.01" value={monthly} onChange={(event) => setMonthly(event.target.value)} placeholder="e.g. 8"/><em>%</em></div></label>
        <button type="submit" className="an2-capsetup-save" disabled={busy}>{busy ? "Saving…" : "Save caps"}</button>
      </div>
      {error ? <p className="an2-capsetup-err" role="alert">{error}</p> : <p className="an2-mut an2-sml">Saved to this account's loss limits, the same ones as in Account Settings.</p>}
    </form>
  </section>;
}

function RiskGuardrailsView({ account, trades, cap, stats, confluenceStats, instrumentStats, onOpenAccountSettings, onSaveLossCaps, capsSetPerAccount = false, growth = null }) {
  const dailyCapPct = Number(account.dailyLossLimitPct) || 0;
  const monthlyCapPct = Number(account.monthlyLossLimitPct) || 0;
  const sortedTrades = [...trades].sort((a, b) => `${a.date}${a.time || ""}`.localeCompare(`${b.date}${b.time || ""}`));
  const byDay = sortedTrades.reduce((map, trade) => { if (!map[trade.date]) map[trade.date] = { date: trade.date, pnl: 0, trades: [] }; map[trade.date].pnl += trade.pnl; map[trade.date].trades.push(trade); return map; }, {});
  let rollingBalance = account.balance;
  const dayAudit = Object.values(byDay).map((day) => {
    const start = rollingBalance;
    const limit = dailyCapPct ? start * dailyCapPct / 100 : 0;
    const used = limit && day.pnl < 0 ? Math.abs(day.pnl) / limit * 100 : 0;
    rollingBalance += day.pnl;
    const trigger = day.trades.slice().sort((a, b) => a.pnl - b.pnl)[0];
    return { ...day, start, limit, used, breach: Boolean(limit && used >= 100), trigger, close: rollingBalance };
  });
  const byMonth = sortedTrades.reduce((map, trade) => { const key = trade.date.slice(0, 7); if (!map[key]) map[key] = { key, pnl: 0, trades: [] }; map[key].pnl += trade.pnl; map[key].trades.push(trade); return map; }, {});
  let monthBalance = account.balance;
  const monthAudit = Object.values(byMonth).map((month) => {
    const start = monthBalance;
    const limit = monthlyCapPct ? start * monthlyCapPct / 100 : 0;
    const used = limit && month.pnl < 0 ? Math.abs(month.pnl) / limit * 100 : 0;
    monthBalance += month.pnl;
    return { ...month, start, limit, used, breach: Boolean(limit && used >= 100), close: monthBalance };
  });
  const breaches = [...dayAudit.filter((day) => day.breach).map((day) => ({ type: "DAILY CAP", label: new Date(`${day.date}T00:00:00`).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" }), ...day })), ...monthAudit.filter((month) => month.breach).map((month) => ({ type: "MONTHLY CAP", label: new Date(`${month.key}-01T00:00:00`).toLocaleDateString(undefined, { month: "long", year: "numeric" }), ...month }))].sort((a, b) => String(b.date || b.key).localeCompare(String(a.date || a.key)));
  const lastBreachIndex = dayAudit.map((day) => day.breach).lastIndexOf(true);
  const breachFreeDays = lastBreachIndex < 0 ? dayAudit.length : dayAudit.length - lastBreachIndex - 1;
  const latestDay = dayAudit[dayAudit.length - 1];
  const latestMonth = monthAudit[monthAudit.length - 1];
  const currentEquity = account.balance + stats.netPnl;
  const dailyCapacity = dailyCapPct ? currentEquity * dailyCapPct / 100 : 0;
  const monthlyLimit = monthlyCapPct ? currentEquity * monthlyCapPct / 100 : 0;
  const monthlyUsed = latestMonth?.pnl < 0 ? Math.abs(latestMonth.pnl) : 0;
  const monthlyCapacity = Math.max(0, monthlyLimit - monthlyUsed);
  const monthlyTarget = Number(account.monthlyGoalPct) ? currentEquity * Number(account.monthlyGoalPct) / 100 : monthlyLimit;
  let peak = account.balance; let peakDrawdown = 0;
  sortedTrades.reduce((balance, trade) => { const next = balance + trade.pnl; peak = Math.max(peak, next); peakDrawdown = Math.max(peakDrawdown, peak - next); return next; }, account.balance);
  const drawdownPct = peak ? peakDrawdown / peak * 100 : 0;
  const bestConfluence = confluenceStats[0];
  const trimConfluence = confluenceStats.slice().sort((a, b) => a.netPnl - b.netPnl)[0];
  const bestInstrument = instrumentStats[0];
  const dragInstrument = instrumentStats[instrumentStats.length - 1];
  const costPct = stats.grossProfit ? (stats.totalCommission + stats.totalSwap) / stats.grossProfit * 100 : 0;
  const withinLimits = !latestDay?.breach && !latestMonth?.breach;
  const lossTrades = sortedTrades.filter((trade) => Number(trade.pnl) < 0);
  const breachTrades = breaches.map((breach) => breach.trigger).filter(Boolean);
  const contextTrades = breachTrades.length ? breachTrades : lossTrades;
  const topContext = (items, get, label = get) => Object.values(items.reduce((map, item) => { const key = get(item) || ""; if (!map[key]) map[key] = { label:label(item) || "Not logged", count:0, pnl:0 }; map[key].count++; map[key].pnl += Math.abs(Number(item.pnl) || 0); return map; }, Object.create(null))).sort((a, b) => b.pnl - a.pnl)[0];
  const commonSession = topContext(contextTrades, (trade) => trade.entrySession || trade.session);
  const commonInstrument = topContext(contextTrades, (trade) => trade.asset);
  const commonModel = topContext(contextTrades,entryTypeKey,entryTypeLabel);
  const totalRealisedLoss = lossTrades.reduce((sum, trade) => sum + Math.abs(Number(trade.pnl) || 0), 0);
  const instrumentLoss = topContext(lossTrades, (trade) => trade.asset);
  const sessionLoss = topContext(lossTrades, (trade) => trade.entrySession || trade.session);
  const modelLoss = topContext(lossTrades,entryTypeKey,entryTypeLabel);
  const ruleEntries = trades.flatMap((trade) => (trade.ruleEvaluations || []).map((rule) => ({ ...rule, trade })));
  const ruleChecks = ruleEntries.filter((rule) => rule.checked).length;
  const weakestRule = topContext(ruleEntries.filter((rule) => !rule.checked), (rule) => rule.name || "Unnamed rule");
  const activeRules = (account.rules || []).filter((rule) => rule.active).length;
  const recentRuleTrades = sortedTrades.slice(-6);
  const recentRuleChecks = recentRuleTrades.map((trade) => (trade.ruleEvaluations || []).length ? (trade.ruleEvaluations || []).every((rule) => rule.checked) : null);
  const activeCap = dailyCapPct ? dailyCapacity : monthlyLimit;
  const averageLoss = lossTrades.length ? totalRealisedLoss / lossTrades.length : 0;
  const riskSlices = activeCap && averageLoss ? Math.max(0, Math.ceil(activeCap / averageLoss)) : 0;
  const capLabel = dailyCapPct ? "Daily cap" : monthlyCapPct ? "Monthly cap" : "No active loss cap";

  // Desktop Analytics v2 Discipline & Risk (aaicorefx-desktop-analytics.html).

    const linkedPct = stats.total ? trades.filter((trade) => trade.premarketMarkupId).length / stats.total * 100 : 0;
    const rulePct = ruleEntries.length ? ruleChecks / ruleEntries.length * 100 : 0;
    const discipline = Math.round(clamp(linkedPct * .45 + rulePct * .55, 0, 100));
    const avgRR = stats.total ? trades.reduce((sum, trade) => sum + (Number(trade.rr) || 0), 0) / stats.total : 0;
    const factors = [
      { metric: "Win rate", value: stats.winRate, text: `${stats.winRate.toFixed(0)}%`, note: `${stats.wins} wins from ${stats.total} trades` },
      { metric: "Profit factor", value: norm(stats.profitFactor, 5), text: formatRatio(stats.profitFactor), note: "Gross profits vs gross losses" },
      { metric: "Average RR", value: norm(avgRR, 3), text: avgRR.toFixed(2), note: "Winner-to-loser payoff edge" },
      { metric: "Consistency", value: stats.consistency, text: stats.consistency.toFixed(0), note: `${stats.bestWinStreak}W best run · ${stats.bestLossStreak}L loss run` },
      { metric: "Recovery", value: stats.recovery, text: `${stats.recovery.toFixed(0)}%`, note: "How well the account recovers after a loss" },
      { metric: "Discipline", value: discipline, text: `${discipline}%`, note: `${linkedPct.toFixed(0)}% trade plan coverage · ${rulePct.toFixed(0)}% rules followed` },
    ];
    const score = stats.thunderScore;
    const scoreLabel = score >= 80 ? "High conviction" : score >= 60 ? "Solid execution" : score >= 40 ? "Developing" : "Needs attention";
    const preLimitDays = dayAudit.filter((day) => day.used >= 75 && day.used < 100).length;
    const recentDays = dayAudit.slice(-7).reverse();
    const usedTone = (used) => used >= 100 ? "is-loss" : used >= 75 ? "is-warn" : "is-gain";
    const dayLabel = (date) => new Date(`${date}T00:00:00`).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
    const settingsLink = onOpenAccountSettings && <button type="button" className="an2-lnk" onClick={onOpenAccountSettings}>Set a cap in Account Settings <ArrowRight size={14} aria-hidden="true"/></button>;
    return <div className="an2 an2-disc" id="analytics-guardrails">
      <div className="an2-g an2-a5">
        <section className="an2-card an2-pad"><div className="an2-sh"><div><h3>Execution score</h3><small>How your results hold up</small></div><span className={`an2-pill ${score >= 60 ? "is-gain" : score >= 40 ? "is-warn" : "is-loss"}`}>{scoreLabel}</span></div>
          <div className="an2-sc2"><div className="an2-scn"><b className="an2-num">{score}</b><span>/100</span></div><div className="an2-radar"><ResponsiveContainer width="100%" height={260} debounce={100}><RadarChart data={factors} outerRadius="72%"><PolarGrid stroke="var(--border)"/><PolarAngleAxis dataKey="metric" tick={{ fill: "var(--muted)", fontSize: 12 }}/><Radar {...getChartAnimation("line")} dataKey="value" stroke="var(--accent)" fill="var(--accent)" fillOpacity={.2} strokeWidth={2} dot={{ r: 3.5, fill: "var(--accent)" }}/></RadarChart></ResponsiveContainer></div></div>
        </section>
        <section className="an2-card an2-pad"><div className="an2-sh"><div><h3>What drives discipline</h3><small>Six contributing factors</small></div><div className="an2-scn is-s"><b className="an2-num">{discipline}</b><span>/100</span></div></div>
          <div className="an2-fgs">{factors.map((factor) => <div className="an2-st" key={factor.metric}><div className="an2-row"><small>{factor.metric}</small><b className="an2-num">{factor.text}</b></div><div className="an2-bar"><i data-chart-fill="horizontal" style={{ width: `${Math.max(2, clamp(factor.value, 0, 100))}%` }}/></div><span>{factor.note}</span></div>)}</div>
          <div className="an2-chips"><span className="an2-chip">{linkedPct.toFixed(0)}% trades linked to markups</span><span className="an2-chip">{ruleEntries.length ? `${rulePct.toFixed(0)}% rule checks passed` : "No rule checks saved"}</span><span className="an2-chip">{withinLimits ? "Guardrails currently open" : "A guardrail limit is reached"}</span></div>
        </section>
      </div>
      {onSaveLossCaps && !capsSetPerAccount && !dailyCapPct && !monthlyCapPct ? <LossCapsSetup onSave={onSaveLossCaps}/> : <section className="an2-card an2-pad"><div className="an2-sh"><div><h3>Guardrail audit</h3><small>Caps you set in Account Settings</small></div><span className={`an2-pill ${breaches.length ? "is-loss" : "is-gain"}`}>{breaches.length} breach{breaches.length === 1 ? "" : "es"}</span></div>
        <div className="an2-kpi4">
          <AnStat extra="is-lg" label="Daily cap" value={dailyCapPct ? `${dailyCapPct.toFixed(2)}%` : "Not set"} sub={`${dayAudit.length} checked trading day${dayAudit.length === 1 ? "" : "s"}`}/>
          <AnStat extra="is-lg" label="Monthly cap" value={monthlyCapPct ? `${monthlyCapPct.toFixed(2)}%` : "Not set"} sub={`${monthAudit.length} checked month${monthAudit.length === 1 ? "" : "s"}`}/>
          <AnStat extra="is-lg" label="Pre-limit days" value={preLimitDays} sub="Reached 75% of a daily cap" tone={preLimitDays ? "is-warn" : "is-gain"}/>
          <AnStat extra="is-lg" label="Breach-free" value={breachFreeDays} sub="Trading days since last breach" tone="is-gain"/>
        </div>
        {capsSetPerAccount && !dailyCapPct && !monthlyCapPct ? <p className="an2-sml an2-cap-link an2-mut">Loss caps are set per account. Choose an account above to see its guardrails.</p> : (!dailyCapPct || !monthlyCapPct) && settingsLink && <p className="an2-sml an2-cap-link">{settingsLink}</p>}
        <div className="an2-g an2-a2b an2-audit">
          <div className="an2-inner"><div className="an2-row"><b>Daily cap utilisation</b><span className="an2-mut an2-sml">Recent trading days</span></div>
            {recentDays.length ? recentDays.map((day) => <div className="an2-ur" key={day.date}><span>{dayLabel(day.date)}</span><div className="an2-bar2"><i data-chart-fill="horizontal" className={usedTone(day.used)} style={{ width: `${Math.min(100, day.used)}%` }}/><u aria-hidden="true"/></div><b className={`an2-num ${usedTone(day.used)}`}>{dailyCapPct ? `${Math.round(day.used)}%` : "—"}</b></div>) : <div className="an2-empty">No trading days yet.</div>}
            <div className="an2-lgd"><i className="is-gain"/>Under 75%<i className="is-warn"/>75% warning<i className="is-loss"/>100% breach</div>
          </div>
          <div className="an2-inner is-ok"><div className="an2-row"><b>Breach contributions</b><span className="an2-mut an2-sml">Most recent first</span></div>
            {breaches.length ? <div className="an2-breaches">{breaches.slice().reverse().slice(0, 6).map((breach, index) => <div className="an2-breach" key={`${breach.type}-${breach.label}-${index}`}><div><small>{breach.type}</small><b>{breach.label}</b></div><div className="an2-r"><b className="an2-num is-loss">{fmtMoney(breach.pnl)}</b><small>{Math.round(breach.used)}% of cap{breach.trigger ? ` · ${breach.trigger.asset || "Trade"}` : ""}</small></div></div>)}</div>
            : <div className="an2-okc"><span><Check size={22} aria-hidden="true"/></span><p>{dailyCapPct || monthlyCapPct ? "No configured guardrail was breached in this trading history." : "Set a daily or monthly loss cap to audit breaches here."}</p></div>}
          </div>
        </div>
      </section>}
      <div className="an2-g an2-a6">
        <section className="an2-card an2-pad"><div className="an2-sh"><div><h3>Risk control</h3><small>Loss capacity and drawdown</small></div><span className={`an2-pill ${withinLimits ? "is-gain" : "is-loss"}`}>{withinLimits ? "Within limits" : "Limit reached"}</span></div>
          <div className="an2-rc">
            <div className={`an2-st is-post ${withinLimits ? "" : "is-stop"}`}><small>Live risk posture</small><b>{withinLimits ? "Room to operate" : "Pause and review"}</b><span>Loss caps are monitoring each new result against the current compounded balance.</span></div>
            <div className="an2-st"><div className="an2-row"><small>Daily loss capacity</small>{!dailyCapPct && <em className="an2-nset">Not set</em>}</div><b className="an2-num">{dailyCapPct ? fmtMoney(dailyCapacity) : "—"}</b><div className="an2-bar"><i data-chart-fill="horizontal" className={usedTone(latestDay?.used || 0)} style={{ width: `${Math.min(100, latestDay?.used || 0)}%` }}/></div><span>{dailyCapPct ? `${Math.round(latestDay?.used || 0)}% of the cap used on the latest day` : "No daily cap set"}</span></div>
            <div className="an2-st"><div className="an2-row"><small>Monthly loss capacity</small>{!monthlyCapPct && <em className="an2-nset">Not set</em>}</div><b className="an2-num">{monthlyCapPct ? fmtMoney(monthlyCapacity) : "—"}</b><div className="an2-bar"><i data-chart-fill="horizontal" className={usedTone(latestMonth?.used || 0)} style={{ width: `${Math.min(100, latestMonth?.used || 0)}%` }}/></div><span>{monthlyCapPct ? `${Math.round(latestMonth?.used || 0)}% of the cap used in the latest month` : "No monthly cap set"}</span></div>
            <AnStat label="Peak drawdown" value={`−${drawdownPct.toFixed(2)}%`} sub={`${fmtMoney(-peakDrawdown)} peak-to-floor`} tone="is-loss"/>
            <AnStat label="Commission + swap" value={fmtMoney(-(stats.totalCommission + stats.totalSwap))} sub={`${costPct.toFixed(1)}% of gross profit`} tone={stats.totalCommission + stats.totalSwap ? "is-loss" : ""}/>
            <AnStat extra="is-wide" label="Monthly target" value={Number(account.monthlyGoalPct) ? fmtMoney(monthlyTarget) : "Optional"} sub={Number(account.monthlyGoalPct) ? `${Number(account.monthlyGoalPct).toFixed(2)}% of the live balance` : "Set a target in Account Settings"}/>
          </div>
        </section>
        <section className="an2-card an2-pad"><div className="an2-sh"><div><h3>Next-trade risk</h3><small>A clear ceiling before the next lock</small></div></div>
          <div className="an2-nt3">
            <AnStat label="Risk slices" value={riskSlices || "—"} sub={riskSlices ? "Average-loss blocks left" : "Set a loss cap to calculate"}/>
            <AnStat extra="is-now" label="Next-trade risk ceiling" value={activeCap ? fmtMoney(activeCap) : "Not set"} sub={activeCap && averageLoss ? `${(averageLoss / activeCap * 100).toFixed(0)}% of the active cap per average loss` : "No active cap"} tone="is-gain"/>
            <AnStat label="Average loss to lock" value={averageLoss ? fmtMoney(-averageLoss) : "—"} sub="Average realised loss" tone="is-loss"/>
          </div>
          <p className="an2-mut an2-sml">{capLabel} is the active constraint.</p>
        </section>
      </div>
      <div className="an2-g"><section className="an2-card an2-pad"><StackedExposureCard trades={trades} money={fmtMoney} isRunning={isRunningTrade}/></section></div>
      {growth && <div className="an2-g">{growth}</div>}
    </div>;
  }

function riskInsightsData(account, trades, stats) {
  const averageRR = stats.total ? trades.reduce((sum, trade) => sum + (Number(trade.rr) || 0), 0) / stats.total : 0;
  const monthlyCapPct = Number(account.monthlyLossLimitPct) || 0;
  const monthlyGoalPct = Number(account.monthlyGoalPct) || 0;
  const sortedTrades = [...trades].sort((a, b) => `${a.date}${a.time || ""}`.localeCompare(`${b.date}${b.time || ""}`));
  let peak = account.balance; let maxDrawdown = 0;
  sortedTrades.reduce((balance, trade) => { const next = balance + trade.pnl; peak = Math.max(peak, next); maxDrawdown = Math.max(maxDrawdown, peak - next); return next; }, account.balance);
  const drawdownPct = peak ? maxDrawdown / peak * 100 : 0;
  const months = Object.values(sortedTrades.reduce((map, trade) => { const key = trade.date.slice(0, 7); if (!map[key]) map[key] = { key, pnl: 0 }; map[key].pnl += trade.pnl; return map; }, {})).sort((a, b) => a.key.localeCompare(b.key));
  let actual = account.balance; let target = account.balance;
  const growthData = months.map((month) => { actual += month.pnl; if (monthlyGoalPct) target *= 1 + monthlyGoalPct / 100; return { label: formatMonthYear(month.key), actual, target }; });
  const winningHolds = trades.filter((trade) => trade.pnl > 0 && trade.time && trade.closeTime && trade.closeDate);
  const losingHolds = trades.filter((trade) => trade.pnl < 0 && trade.time && trade.closeTime && trade.closeDate);
  const averageHold = (rows) => rows.length ? rows.reduce((sum, trade) => {
    const start = new Date(`${trade.date}T${trade.time}`);
    const end = new Date(`${trade.closeDate}T${trade.closeTime}`);
    return sum + Math.max(0, (end - start) / 60000);
  }, 0) / rows.length : null;
  const winHold = averageHold(winningHolds);
  const lossHold = averageHold(losingHolds);
  const formatHold = (minutes) => minutes == null ? "Not logged" : minutes >= 60 ? `${(minutes / 60).toFixed(1)}h` : `${minutes.toFixed(0)}m`;
  const recommendations = [];
  if (monthlyCapPct && drawdownPct >= monthlyCapPct * .75) recommendations.push({ tone: "danger", label: "DRAWDOWN CHECK", title: "Observed drawdown is close to the configured monthly risk cap", body: `${drawdownPct.toFixed(2)}% observed against a ${monthlyCapPct.toFixed(2)}% cap. Tighten selection until the account recovers its buffer.` });
  if (averageRR < 1) recommendations.push({ tone: "warning", label: "REWARD QUALITY", title: "Average risk-to-reward needs attention", body: `${averageRR.toFixed(2)}R average reward is below 1R. Review exits and invalidation placement before increasing size.` });
  if (winHold == null || lossHold == null) recommendations.push({ tone: "neutral", label: "HOLDING TIME", title: "Add entry and exit times to unlock holding-time analysis", body: "Timing data will show whether winning trades are being held differently from losing trades." });
  if (!recommendations.length) recommendations.push({ tone: "good", label: "RISK POSTURE", title: "Risk and reward remain inside the configured range", body: "No urgent risk-management signal was found in the current journal sample." });
  return { averageRR, monthlyCapPct, monthlyGoalPct, drawdownPct, maxDrawdown, growthData, winningHolds, losingHolds, winHold, lossHold, formatHold, recommendations };
}

function RiskManagementInsightsView({ account, trades, stats }) {
  const { averageRR, monthlyCapPct, monthlyGoalPct, drawdownPct, maxDrawdown, growthData, winningHolds, losingHolds, winHold, lossHold, formatHold, recommendations } = riskInsightsData(account, trades, stats);
  return <div className="tj-risk-insights-workspace">
    <Card className="tj-risk-insights-summary"><div className="tj-risk-title"><div><strong>Risk Management Insights</strong><span>A compact read on reward quality, account protection, and whether profitable and losing trades are being managed differently.</span></div><small className="tj-pill">Live journal data</small></div><div className="tj-risk-insight-five"><div><small>AVERAGE RISK-TO-REWARD</small><strong className="tj-purple-txt">{averageRR.toFixed(2)}R</strong><span>Across {stats.total} trades</span></div><div><small>MAX OBSERVED DRAWDOWN</small><strong className="tj-red">-{drawdownPct.toFixed(2)}%</strong><span>{fmtMoney(-maxDrawdown)} peak-to-floor</span></div><div><small>MAX ALLOWED DRAWDOWN</small><strong>{monthlyCapPct ? `${monthlyCapPct.toFixed(2)}%` : "Not set"}</strong><span>{monthlyCapPct ? "Using the monthly risk cap" : "Configure in Account Settings"}</span></div><div><small>WINNING TRADE HOLD</small><strong className="tj-green">{formatHold(winHold)}</strong><span>{winHold == null ? "Add entry and exit times" : `${winningHolds.length} timed winning trades`}</span></div><div><small>LOSING TRADE HOLD</small><strong className="tj-red">{formatHold(lossHold)}</strong><span>{lossHold == null ? "Add entry and exit times" : `${losingHolds.length} timed losing trades`}</span></div></div></Card>

    <Card className="tj-risk-growth"><div className="tj-risk-title"><div><strong>Monthly Growth Evolution</strong><span>Actual compounded equity against the monthly target baseline. The baseline begins at the journal balance and compounds only when a monthly goal is configured.</span></div><small className="tj-pill">{monthlyGoalPct ? `${monthlyGoalPct.toFixed(2)}% target / month` : "No monthly target"}</small></div><div className="tj-risk-growth-chart"><ResponsiveContainer width="100%" height={260}><AreaChart data={growthData}><defs><linearGradient id="riskGrowthActual" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={UI_COLORS.primary} stopOpacity={.25}/><stop offset="100%" stopColor={UI_COLORS.primary} stopOpacity={0}/></linearGradient></defs><CartesianGrid stroke="var(--tj-chart-grid)" strokeDasharray="3 3" vertical={false}/><XAxis dataKey="label" tick={CHART_TICK} axisLine={false} tickLine={false}/><YAxis tick={CHART_TICK} axisLine={false} tickLine={false} tickFormatter={(value) => fmtMoneyShort(value)}/><Tooltip itemStyle={{color:"var(--tj-text)"}} labelStyle={{color:"var(--tj-text)"}} contentStyle={CHART_TOOLTIP_STYLE} formatter={(value, name) => [fmtMoney(value), name === "actual" ? "Real equity" : "Target baseline"]}/><Area {...getChartAnimation("line")} type="monotone" dataKey="actual" stroke={UI_COLORS.primary} fill="url(#riskGrowthActual)" strokeWidth={2.5}/><Area {...getChartAnimation("line")} type="monotone" dataKey="target" stroke={UI_COLORS.purple} fill="transparent" strokeWidth={2} strokeDasharray="6 5"/></AreaChart></ResponsiveContainer></div><footer><span><i/> Real equity</span><span><i/> Projected target baseline</span></footer></Card>

    <Card className="tj-risk-recommendations"><div className="tj-risk-title"><strong>Actionable Recommendations</strong><small className="tj-pill">{recommendations.length} signal{recommendations.length === 1 ? "" : "s"}</small></div><div>{recommendations.map((item) => <section className={`tj-risk-recommendation tj-risk-recommendation-${item.tone}`} key={item.label}><small>{item.label}</small><strong>{item.title}</strong><span>{item.body}</span></section>)}</div></Card>
  </div>;
}

const FINANCE_V2 = true;

function FinancePage({ account, onRecord: onRecordRaw, onDelete: onDeleteRaw, onSaveSavings: onSaveSavingsRaw, onCheckDeposit, readOnly = false, draft = null }) {
  // A feature switched off by an administrator leaves records readable; every change path does nothing.
  const onRecord = readOnly ? async () => false : onRecordRaw;
  const onDelete = readOnly ? async () => {} : onDeleteRaw;
  const onSaveSavings = readOnly ? async () => false : onSaveSavingsRaw;
  const confirm = useConfirmation();
  const [savingsOpen, setSavingsOpen] = useState(false);
  const [savingsBusy, setSavingsBusy] = useState(false);
  const [phone, setPhone] = useState(() => window.matchMedia(MOBILE_MEDIA).matches);
  useEffect(() => { const media = window.matchMedia(MOBILE_MEDIA); const update = () => setPhone(media.matches); media.addEventListener('change', update); return () => media.removeEventListener('change', update); }, []);
  const [showOlder, setShowOlder] = usePageState('finance', 'tj-nav-showOlder', false);
  const [type, setType] = useState("deposit");
  const [movementFilter, setMovementFilter] = usePageState('finance', 'tj-nav-movementFilter', "all");
  const [source, setSource] = useState("trading");
  const [savingsAccountId, setSavingsAccountId] = useState(account.savingsAccounts?.[0]?.id || "");
  const balances = activeBalances(account);
  const multiBalance = isMultiBalanceWorkspace(account);
  const [balanceId, setBalanceId] = usePageState('finance', 'tj-nav-balanceId', () => balances[0]?.id || "");
  useEffect(() => { if (!balances.some(item => item.id === balanceId)) setBalanceId(balances[0]?.id || ""); }, [balanceId, account.balances]);
  const selectedBalance = balances.find((item) => item.id === balanceId) || balances[0] || null;
  const activeBalanceId = multiBalance ? selectedBalance?.id || null : null;
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(todayISO());
  const [note, setNote] = useState("");
  // AAI filled this in ("deposit $200 to Test"): show it in the form; nothing saves until the member does.
  useEffect(() => { if (!draft?.n) return; if (draft.type === "deposit" || draft.type === "withdrawal") setType(draft.type); if (draft.amount > 0) setAmount(String(draft.amount)); if (draft.balanceId && balances.some(item => item.id === draft.balanceId)) setBalanceId(draft.balanceId); setDate(todayISO()); }, [draft?.n]);
  const totals = financeTotals(account, activeBalanceId);
  const profitCycle = financeProfitCycle(account, activeBalanceId);
  const savingsAccounts = savingsForBalance(account, activeBalanceId);
  const allSavingsAccounts = account.savingsAccounts || [];
  const ledgerMovements = [...(account.financeMovements || []).filter((movement) => (!multiBalance || !activeBalanceId || financeMovementBelongsToBalance(account, movement, activeBalanceId) || (movement.type === "transfer" && savingsOwner(account, allSavingsAccounts.find(item => item.id === movement.savingsAccountId)) === activeBalanceId)))]
    .sort((a,b) => String(b.date).localeCompare(String(a.date)))
    .map((movement) => ({ ...movement, isoDate: movement.date, year: String(movement.date).slice(0,4), day: String(movement.date).slice(8,10), month: new Date(`${String(movement.date).slice(0,10)}T12:00:00`).toLocaleDateString("en-GB", {month:"short"}), date: formatDate(movement.date) }));
  const cashMovements = ledgerMovements.filter((movement) => movementFilter === "all" || movement.type === movementFilter);
  const requiresSavings = type === "transfer" || (type === "withdrawal" && source === "savings");
  const plainMoney = (value) => fmtMoney(value, selectedBalance?.baseCurrency || account.baseCurrency).replace(/^\+/, "");
  const confirmOverdraft = async (movement, tradingBalance) => {
    const warning = financeOverdraftWarning({...movement, tradingBalance, savingsBalance:movement.savingsAccountId ? financeSavingsBalance(account, movement.savingsAccountId) : 0, money:plainMoney});
    return !warning || await confirm(warning);
  };
  const record = async (extra = {}) => {
    if (!(Number(amount) > 0) || (requiresSavings && !savingsAccountId)) return;
    if (!await confirmOverdraft({type, source:type === "withdrawal" ? source : "trading", savingsAccountId:requiresSavings ? savingsAccountId : null, amount:Number(amount)}, totals.tradingBalance)) return false;
    const ok = await onRecord({type, source:type === "withdrawal" ? source : "trading", savingsAccountId:requiresSavings ? savingsAccountId : null, balanceId:multiBalance && type === "withdrawal" && source === "savings" ? savingsOwner(account, allSavingsAccounts.find(item => item.id === savingsAccountId)) : activeBalanceId || selectedBalance?.id || null, amount:Number(amount), date, note:extra.note ?? note});
    if (ok) { setAmount(""); setNote(""); }
    return ok;
  };
  const recordPlannedTransfer = async (saving) => {
    const amountToTransfer = savingsAllocation(account, saving).remaining;
    if (!(amountToTransfer > 0)) return;
    if (!await confirmOverdraft({type:"transfer", source:"trading", amount:Number(amountToTransfer.toFixed(2))}, financeTotals(account, multiBalance ? savingsOwner(account, saving) : null).tradingBalance)) return;
    await onRecord({type:"transfer", source:"trading", balanceId:multiBalance ? savingsOwner(account, saving) : null, savingsAccountId:saving.id, amount:Number(amountToTransfer.toFixed(2)), date:todayISO(), note:`Remaining ${Number(saving.allocationPct) || 0}% profit allocation`});
  };
  const balanceName = (id) => balances.find((item) => item.id === id)?.name || "Primary account";
  const movementLabel = (movement) => movement.type === "deposit" ? "Funds added" : movement.type === "transfer" ? `Transfer to ${allSavingsAccounts.find((item) => item.id === movement.savingsAccountId)?.name || "savings"}` : `Funds withdrawn from ${movement.source === "savings" ? (allSavingsAccounts.find((item) => item.id === movement.savingsAccountId)?.name || "savings") : "trading"}`;
  const visibleMovements = showOlder ? cashMovements : cashMovements.slice(0, 6);
  const savingsWindow = savingsOpen ? <SavingsSetupWindow plans={account.savingsAccounts || []} balances={multiBalance ? balances.filter(item => item.isActive !== false) : []} currency={selectedBalance?.baseCurrency || account.baseCurrency} saving={savingsBusy} startNew={!(account.savingsAccounts || []).length} onClose={() => { if (!savingsBusy) setSavingsOpen(false); }} onSave={async list => { setSavingsBusy(true); try { if (await onSaveSavings(list)) setSavingsOpen(false); } finally { setSavingsBusy(false); } }}/> : null;
  const manageSavings = () => { if (!readOnly) setSavingsOpen(true); };
  if (phone) return <><MobileFinance readOnly={readOnly} onManageSavings={manageSavings} onCheckDeposit={onCheckDeposit}
    balances={balances} balanceId={selectedBalance?.id || ''} onBalance={setBalanceId}
    totals={totals} baseline={profitCycle.baseline} currency={selectedBalance?.baseCurrency || account.baseCurrency}
    savings={savingsAccounts.map(saving => ({...saving,ownerName:balanceName(savingsOwner(account,saving)),saved:financeSavingsBalance(account,saving.id),allocation:savingsAllocation(account,saving)}))}
    movements={visibleMovements.map(movement => ({...movement,title:movementLabel(movement),accountName:multiBalance?balanceName(movement.balanceId):""}))}
    totalMovements={cashMovements.length} allMovements={cashMovements} showOlder={showOlder} onOlder={() => setShowOlder(value => !value)}
    filter={movementFilter} onFilter={setMovementFilter} onDelete={onDelete}
    type={type} onType={value => {setType(value);if(value === 'deposit')setSource('trading');}}
    source={source} onSource={setSource} requiresSavings={requiresSavings} allSavings={allSavingsAccounts}
    savingsId={savingsAccountId} onSavings={setSavingsAccountId} amount={amount} onAmount={setAmount}
    date={date} onDate={setDate} note={note} onNote={setNote} onRecord={record}
    onPlanned={saving => {setType('transfer');setSource('trading');setSavingsAccountId(saving.id);setBalanceId(savingsOwner(account,saving)||balanceId);setAmount(saving.allocation.remaining.toFixed(2));}}
    money={(value) => fmtMoney(value,selectedBalance?.baseCurrency || account.baseCurrency)}
  />{savingsWindow}</>;
  // Desktop: savings accounts open as their own page inside Finance (phones keep the setup sheet). Finance stays mounted underneath so its tab and filters are kept.
  const savingsPage = savingsOpen ? <SavingsPage plans={account.savingsAccounts || []} balances={multiBalance ? balances.filter(item => item.isActive !== false) : []} currency={selectedBalance?.baseCurrency || account.baseCurrency} saving={savingsBusy} startNew={!(account.savingsAccounts || []).length} savedFor={id => financeSavingsBalance(account, id)} onClose={() => { if (!savingsBusy) setSavingsOpen(false); }} onSave={async list => { setSavingsBusy(true); try { if (await onSaveSavings(list)) setSavingsOpen(false); } finally { setSavingsBusy(false); } }}/> : null;
  if (FINANCE_V2) {
    // Trading balance right after each cash movement, on the same timeline as the Trade Logs balance curve.
    let balanceAfter = null;
    if (!multiBalance) {
      balanceAfter = {}; let running = tradingOpeningBalance(account);
      [...account.trades.map((trade) => ({ date: trade.date, time: trade.time || "", value: Number(trade.pnl) || 0 })),
       ...(account.financeMovements || []).map((movement) => ({ date: movement.date, time: movement.createdAt || "", value: financeTradingImpact(movement), id: movement.id }))]
        .sort((left, right) => `${left.date || ""} ${left.time}`.localeCompare(`${right.date || ""} ${right.time}`))
        .forEach((event) => { running += event.value; if (event.id != null) balanceAfter[event.id] = +running.toFixed(2); });
    }
    return <>{savingsPage}<div className="svp-keep" hidden={savingsOpen || undefined}><DesktopFinanceV2 readOnly={readOnly} balanceAmountOf={id => financeTotals(account, multiBalance ? id : null).tradingBalance} savingsBalanceOf={id => financeSavingsBalance(account, id)} onManageSavings={manageSavings} onCheckDeposit={onCheckDeposit}
      balances={balances} balanceId={selectedBalance?.id || ''} onBalance={setBalanceId}
      totals={totals} baseline={profitCycle.baseline} currency={selectedBalance?.baseCurrency || account.baseCurrency}
      savings={savingsAccounts.map(saving => ({...saving,ownerName:balanceName(savingsOwner(account,saving)),saved:financeSavingsBalance(account,saving.id),allocation:savingsAllocation(account,saving)}))}
      movements={cashMovements.map(movement => ({...movement,title:movementLabel(movement),accountName:multiBalance?balanceName(movement.balanceId):""}))}
      allMovements={ledgerMovements.map(movement => ({...movement,title:movementLabel(movement)}))} balanceAfter={balanceAfter}
      filter={movementFilter} onFilter={setMovementFilter} onDelete={onDelete}
      type={type} onType={value => {setType(value);if(value === 'deposit')setSource('trading');}}
      source={source} onSource={setSource} requiresSavings={requiresSavings} allSavings={allSavingsAccounts}
      savingsId={savingsAccountId} onSavings={setSavingsAccountId} amount={amount} onAmount={setAmount}
      date={date} onDate={setDate} note={note} onNote={setNote} onRecord={record}
      onPlanned={saving => {setType('transfer');setSource('trading');setSavingsAccountId(saving.id);setBalanceId(savingsOwner(account,saving)||balanceId);setAmount(saving.allocation.remaining.toFixed(2));}}
      money={(value) => fmtMoney(value,selectedBalance?.baseCurrency || account.baseCurrency)}
    /></div></>;
  }
  return <div className="tj-finance-page tj-finance-clean tj-finance-v2">
    <div className="tj-finance-toolbar"><p>Track cash movements and savings without mixing them into your trading statistics.</p>{multiBalance && <ThemeSelect variant="account-card" label="Finance account" value={selectedBalance?.id || ""} onChange={event => setBalanceId(event.target.value)}>{balances.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</ThemeSelect>}</div>
    <section className="tj-finance-overview" aria-label="Capital overview">
      <Card className="tj-finance-card-capital"><small>AVAILABLE CAPITAL</small><strong className={totals.tradingBalance < 0 ? "tj-red" : "tj-green"}>{fmtMoney(totals.tradingBalance)}</strong><span>Trading account balance</span></Card>
      <Card className="tj-finance-card-savings"><small>TOTAL SAVINGS</small><strong>{fmtMoney(totals.savings)}</strong><span>{savingsAccounts.length} savings account{savingsAccounts.length === 1 ? "" : "s"}</span></Card>
      <Card className="tj-finance-cashflow"><small>CASH FLOW · FUNDS IN VS OUT</small><div className="tj-finance-net"><strong>{fmtMoney(totals.deposits - totals.withdrawals)}</strong><span>net</span></div><i><b data-chart-fill="horizontal" style={{width:`${totals.deposits + totals.withdrawals > 0 ? totals.deposits / (totals.deposits + totals.withdrawals) * 100 : 0}%`}}/></i><footer><b className="tj-green">{fmtMoney(totals.deposits)} deposits</b><b className="tj-red">{fmtMoney(-totals.withdrawals)} withdrawals</b></footer></Card>
      <Card className="tj-finance-cycle-summary" aria-label="Outstanding savings allocation"><small>READY TO SAVE</small><strong className="tj-green">{fmtMoney(savingsAccounts.reduce((sum, saving) => sum + savingsAllocation(account, saving).remaining, 0))}</strong><span>Cash-adjusted baseline <b>{fmtMoney(profitCycle.baseline)}</b> · Savings profit ignores cash movements</span></Card>
    </section>
    <div className="tj-finance-layout"><Card className="tj-finance-ledger"><section className="tj-finance-history"><div className="tj-finance-card-title"><div><small>CAPITAL LEDGER</small><strong>Cash movements</strong></div><div className="tj-finance-ledger-filters" aria-label="Cash movement filters">{[["all","All"],["deposit","Deposits"],["withdrawal","Withdrawals"],["transfer","Transfers"]].map(([value,label])=><button type="button" aria-pressed={movementFilter===value} key={value} onClick={()=>setMovementFilter(value)}>{label}</button>)}</div></div><div className="tj-finance-movement-list">{cashMovements.length ? visibleMovements.map((movement, index) => <React.Fragment key={movement.id}>{(index === 0 || cashMovements[index-1].year !== movement.year) && <div className="tj-finance-year"><strong>{movement.year}</strong><span>{cashMovements.filter(item => item.year === movement.year).length} movement{cashMovements.filter(item => item.year === movement.year).length === 1 ? "" : "s"}</span></div>}<div className={`tj-finance-movement tj-finance-movement-${movement.type}`}><time dateTime={movement.isoDate} aria-label={movement.date}><strong>{movement.day}</strong><span>{movement.month}</span></time><i className={movement.type === "deposit" ? "tj-finance-movement-in" : movement.type === "transfer" ? "tj-finance-movement-transfer" : "tj-finance-movement-out"}>{movement.type === "deposit" ? <ArrowDownToLine size={15}/> : movement.type === "transfer" ? <Repeat2 size={15}/> : <ArrowUpFromLine size={15}/>}</i><div><strong>{movementLabel(movement)}</strong><span>{multiBalance ? `${balanceName(movement.balanceId)}` : ""}{movement.note ? ` · ${movement.note}` : ""}</span></div><b className={movement.type === "deposit" ? "tj-green" : movement.type === "transfer" ? "tj-purple-txt" : "tj-red"}>{movement.type === "deposit" ? "+" : "-"}{fmtMoney(Math.abs(movement.amount), selectedBalance?.baseCurrency || account.baseCurrency).replace(/^\+/, "")}</b><ConfirmDeleteButton type="button" className="tj-finance-delete" title="Delete movement" onClick={() => onDelete(movement.id)}><span aria-hidden="true">···</span></ConfirmDeleteButton></div></React.Fragment>) : <div className="tj-finance-empty">No cash movements yet. Add a deposit, withdrawal, or transfer when it happens.</div>}</div>{cashMovements.length > 6 && <button type="button" className="tj-finance-older" aria-expanded={showOlder} onClick={() => setShowOlder(value => !value)}>{showOlder ? "Show recent movements" : "Show older movements"}</button>}</section></Card>
    <aside className="tj-finance-sidebar"><section className="tj-finance-entry"><div className="tj-finance-card-title"><div><small>RECORD</small><strong>New movement</strong></div></div><div className="tj-finance-type-tabs" role="tablist" aria-label="Movement type">{[["deposit","Add funds"],["withdrawal","Withdraw"],["transfer","Transfer"]].map(([value,label])=><button type="button" role="tab" aria-selected={type===value} key={value} onClick={()=>{setType(value);if(value==="deposit")setSource("trading");}}>{label}</button>)}</div><div className="tj-finance-form">{multiBalance && balances.length > 1 && !(type === "withdrawal" && source === "savings") && <Field label={type === "transfer" ? "Source account" : "Account"}><ThemeSelect variant="account-card" label="Movement account" className="tj-input" value={balanceId} onChange={(event) => setBalanceId(event.target.value)}>{balances.map((item) => <option value={item.id} key={item.id}>{item.name}</option>)}</ThemeSelect></Field>}{type === "withdrawal" && <Field label="Withdraw from"><ThemeSelect className="tj-input" value={source} onChange={(event) => setSource(event.target.value)}><option value="trading">Trading account</option><option value="savings">Savings account</option></ThemeSelect></Field>}{requiresSavings && <Field label={type === "transfer" ? "Transfer target" : "Withdrawal account"}><ThemeSelect variant="account-card" label="Savings account" className="tj-input" value={savingsAccountId} onChange={(event) => setSavingsAccountId(event.target.value)}><option value="" disabled>Select savings account</option>{allSavingsAccounts.map((item) => <option value={item.id} key={item.id}>{item.name}{multiBalance ? ` · ${balanceName(savingsOwner(account, item))}` : ""}</option>)}</ThemeSelect></Field>}<Field label={`Amount (${selectedBalance?.baseCurrency || account.baseCurrency})`}><input className="tj-input" type="number" min="0.01" step="0.01" placeholder="0.00" value={amount} onChange={(event) => setAmount(event.target.value)}/></Field><Field label="Date"><input className="tj-input" type="date" value={date} onChange={(event) => setDate(event.target.value)}/></Field><Field label="Note"><input className="tj-input" value={note} placeholder="Optional reference" onChange={(event) => setNote(event.target.value)}/></Field></div><button type="button" className="tj-btn-primary tj-finance-record" onClick={record} disabled={!(Number(amount) > 0) || (requiresSavings && !savingsAccountId) || (multiBalance && !balanceId)}><ArrowDownToLine size={15}/> Record movement</button></section><section className="tj-finance-savings"><div className="tj-finance-card-title"><div><small>SAVINGS ACCOUNTS</small><strong>Savings plans</strong></div><WalletCards size={18}/></div>{savingsAccounts.length ? savingsAccounts.map(saving => <SavingsPlanCard key={saving.id} saving={saving} saved={financeSavingsBalance(account,saving.id)} allocation={savingsAllocation(account,saving)} ownerName={balanceName(savingsOwner(account,saving))} money={value => fmtMoney(value, selectedBalance?.baseCurrency || account.baseCurrency)} onTransfer={() => recordPlannedTransfer(saving)}/>) : <div className="tj-finance-empty">Add a savings account in Account Settings to use transfers.</div>}</section></aside>
    </div>
  </div>;
}

function AnalyticsPage({ account, workspace = null, userId = null, challengeProgress = null, balances = [], selectedBalanceId = "", onSelectBalance, reviews = [], markups = [], onSaveTradeReview, onViewMarkups, onOpenAccountSettings, onSaveLossCaps }) {
  const [phone, setPhone] = useState(() => window.matchMedia(MOBILE_MEDIA).matches);
  useEffect(() => {
    const media = window.matchMedia(MOBILE_MEDIA);
    const update = () => setPhone(media.matches);
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);
  const allTrades = closedTrades(account.trades);
  // The accounts table stores the current, trigger-maintained balance. The
  // workspace balance records preserve the funding amount, which is the right
  // baseline for an equity curve and return percentage.
  const openingBalance = useMemo(() => {
    const visibleBalances = selectedBalanceId
      ? balances.filter((balance) => balance.id === selectedBalanceId)
      : balances;
    if (visibleBalances.length) {
      return visibleBalances.reduce((sum, balance) => sum + (Number(balance.startingBalance) || 0), 0);
    }
    return Number(account.balance) || 0;
  }, [account.balance, balances, selectedBalanceId]);
  const currentCalendarYear = new Date().getFullYear();
  const analyticsDataYears = dataYears(allTrades, currentCalendarYear);
  const analyticsYears = [...analyticsDataYears].reverse();
  const latestAnalyticsYear = analyticsYears[0] || currentCalendarYear;
  const [analyticsYear, setAnalyticsYearRaw] = usePageState('analytics', 'tj-nav-analyticsYear', currentCalendarYear);
  const setAnalyticsYear = useLatestYear(analyticsYear, setAnalyticsYearRaw, allTrades, currentCalendarYear);
  const pickerYear = analyticsYear || latestAnalyticsYear;
  const monthOptions = MONTH_NAMES.map((name, index) => {
    const key = `${pickerYear}-${String(index + 1).padStart(2, "0")}`;
    return { key, name, short: name.slice(0, 3).toUpperCase(), count: allTrades.filter((trade) => trade.date?.startsWith(key)).length };
  });
  const [selectedAnalyticsMonths, setSelectedAnalyticsMonths] = usePageState('analytics', 'tj-nav-selectedAnalyticsMonths', []);
  const [periodOpen, setPeriodOpen] = useState(false);
  const periodRef = useRef(null);
  const matchesAnalyticsPeriod = (record) => selectedAnalyticsMonths.length
    ? selectedAnalyticsMonths.includes(record.date?.slice(0, 7))
    : analyticsYear ? record.date?.startsWith(String(analyticsYear)) : true;
  const trades = allTrades.filter(matchesAnalyticsPeriod);
  const analyticsMarkups = markups.filter(matchesAnalyticsPeriod);
  const cap = account.breakevenCap;
  const stats = computeStats(trades, cap);
  const analyticsPeriodLabel = selectedAnalyticsMonths.length === 0 ? (analyticsYear ? String(analyticsYear) : "All time") : selectedAnalyticsMonths.length === 1 ? monthOptions.find((month) => month.key === selectedAnalyticsMonths[0])?.name : `${selectedAnalyticsMonths.length} months`;
  // Guardrails are about today, this month and this year, so they read every trade, not the picked period.
  const liveGuardrails = accountGuardrails(account, allTrades);
  // One account must be picked: "All accounts" mixes limits and goals that belong to different accounts.
  const showGuardrails = balances.length <= 1 || Boolean(selectedBalanceId);
  // With "All accounts" picked, show every account that has limits or goals on, side by side (up to four).
  const guardrailCards = useMemo(() => {
    if (showGuardrails || balances.length < 2) return [];
    const todayKey = localDateKey();
    return balances.flatMap((balance) => {
      const scoped = scopeAccountToBalance(account, balances, balance.id);
      const view = guardrailsView(accountGuardrails(scoped, scoped.trades), { trades: closedTrades(scoped.trades), todayKey });
      return view ? [{ id: balance.id, name: balance.name, view, currency: balance.baseCurrency || account.baseCurrency }] : [];
    }).slice(0, 4);
  }, [showGuardrails, balances, account]);
  const liveGuardrailStats = computeStats(trades, cap);
  const [analyticsTab, setAnalyticsTab] = usePageState('analytics', 'tj-nav-analyticsTab', "overview");
  const [engineTab, setEngineTab] = usePageState('analytics', 'tj-nav-engineTab', "overview");
  const [tradeEditor, setTradeEditor] = useState(null);

  useWhenChanged(() => {
    setSelectedAnalyticsMonths([]);
    setPeriodOpen(false);
    setAnalyticsYear(latestYearWith(allTrades, currentCalendarYear));
  }, [account.id, currentCalendarYear]);

  useEffect(() => {
    if (!periodOpen) return undefined;
    const closePicker = (event) => {
      if (event.type === "keydown" && event.key === "Escape") setPeriodOpen(false);
      if (event.type === "mousedown" && periodRef.current && !periodRef.current.contains(event.target)) setPeriodOpen(false);
    };
    document.addEventListener("mousedown", closePicker);
    document.addEventListener("keydown", closePicker);
    return () => {
      document.removeEventListener("mousedown", closePicker);
      document.removeEventListener("keydown", closePicker);
    };
  }, [periodOpen]);

  const tagStats = useMemo(() => {
    const map = Object.create(null);
    trades.forEach((t) => {
      const tag = entryTypeKey(t);
      if (!tag) return;
      if (!map[tag]) map[tag] = { id:tag, tag:entryTypeLabel(t), count: 0, netPnl: 0, wins: 0, rrSum: 0, best: -Infinity, worst: Infinity };
      const m = map[tag];
      m.count++; m.netPnl += t.pnl; m.rrSum += t.rr || 0;
      if (classify(t.pnl, cap) === "win") m.wins++;
      m.best = Math.max(m.best, t.pnl); m.worst = Math.min(m.worst, t.pnl);
    });
    return Object.values(map).map((m) => ({ ...m, winRate: m.count ? (m.wins / m.count) * 100 : 0, avgRR: m.count ? m.rrSum / m.count : 0 })).sort((a, b) => b.netPnl - a.netPnl);
  }, [trades, cap]);

  const confluenceStats = useMemo(() => {
    const map = Object.create(null);
    trades.forEach((trade) => {
      classifiedTags(trade).forEach(({id,label}) => {
        if (!id) return;
        if (!map[id]) map[id] = { id, name:label, count: 0, netPnl: 0, wins: 0, rrSum: 0, best: -Infinity, worst: Infinity };
        const item = map[id];
        item.count += 1; item.netPnl += trade.pnl; item.rrSum += Number(trade.rr) || 0;
        if (classify(trade.pnl, cap) === "win") item.wins += 1;
        item.best = Math.max(item.best, trade.pnl); item.worst = Math.min(item.worst, trade.pnl);
      });
    });
    return Object.values(map).map((item) => ({ ...item, winRate: item.count ? item.wins / item.count * 100 : 0, avgRR: item.count ? item.rrSum / item.count : 0, grade: getGrade(item.count ? item.wins / item.count * 100 : 0, item.netPnl, item.count) })).sort((a, b) => b.netPnl - a.netPnl);
  }, [trades, cap]);

  const sessionStats = useMemo(() => SESSIONS.map((s) => {
    const ts = trades.filter((t) => normalizeSession(t.entrySession || t.session) === s);
    const wins = ts.filter((t) => classify(t.pnl, cap) === "win").length;
    const losses = ts.filter((t) => classify(t.pnl, cap) === "loss").length;
    const netPnl = ts.reduce((s2, t) => s2 + t.pnl, 0);
    const winRate = ts.length ? (wins / ts.length) * 100 : 0;
    return { session: s, count: ts.length, netPnl, wins, losses, winRate,
      radar: [
        { metric: "WR", value: winRate },
        { metric: "Vol", value: norm(ts.length, 6) },
        { metric: "Avg", value: norm(ts.length ? netPnl / ts.length : 0, 200) },
        { metric: "Cons", value: ts.length ? 100 - clamp((losses / (ts.length || 1)) * 100, 0, 100) : 0 },
      ] };
  }).filter((s) => s.count > 0), [trades, cap]);

  const instrumentStats = useMemo(() => {
    const map = {};
    trades.forEach((t) => {
      if (!map[t.asset]) map[t.asset] = { asset: t.asset, count: 0, netPnl: 0, wins: 0, rrSum: 0, best: -Infinity, worst: Infinity };
      map[t.asset].count++; map[t.asset].netPnl += t.pnl; map[t.asset].rrSum += t.rr || 0;
      if (classify(t.pnl, cap) === "win") map[t.asset].wins++;
      map[t.asset].best = Math.max(map[t.asset].best, t.pnl); map[t.asset].worst = Math.min(map[t.asset].worst, t.pnl);
    });
    return Object.values(map).map((m) => {
      const winRate = m.count ? (m.wins / m.count) * 100 : 0;
      return { ...m, winRate, avgRR: m.count ? m.rrSum / m.count : 0, grade: getGrade(winRate, m.netPnl, m.count) };
    }).sort((a, b) => b.netPnl - a.netPnl);
  }, [trades, cap]);

  const pairingStats = useMemo(() => {
    const map = Object.create(null);
    trades.forEach((trade) => {
      const entry = entryTypeKey(trade);
      if (!entry) return;
      classifiedTags(trade).forEach(({id,label}) => {
        if (!id) return;
        const key = JSON.stringify([entry,id]);
        if (!map[key]) map[key] = { id:key, name:`${entryTypeLabel(trade)} + ${label}`, count: 0, netPnl: 0, wins: 0, rrSum: 0, best: -Infinity, worst: Infinity };
        map[key].count += 1;
        map[key].netPnl += trade.pnl;
        map[key].rrSum += Number(trade.rr) || 0;
        if (classify(trade.pnl, cap) === "win") map[key].wins += 1;
        map[key].best = Math.max(map[key].best, trade.pnl); map[key].worst = Math.min(map[key].worst, trade.pnl);
      });
    });
    return Object.values(map).map((item) => {
      const winRate = item.count ? item.wins / item.count * 100 : 0;
      return { ...item, winRate, avgRR: item.count ? item.rrSum / item.count : 0, grade: getGrade(winRate, item.netPnl, item.count) };
    }).sort((a, b) => b.netPnl - a.netPnl);
  }, [trades, cap]);

  const tradingDays = stats.dayClasses;
  const greenDays = tradingDays.filter((d) => d.cls === "win").length;
  const redDays = tradingDays.filter((d) => d.cls === "loss").length;
  const flatDays = tradingDays.filter((d) => d.cls === "be").length;
  const avgPerDay = tradingDays.length ? stats.netPnl / tradingDays.length : 0;
  const dayScore = Math.round(clamp(stats.dayWinRate * 0.6 + norm(avgPerDay, 200) * 0.4, 0, 100));
  const dayLabel = dayScore >= 86 ? "Elite" : dayScore >= 66 ? "Solid" : dayScore >= 35 ? "Developing" : "Needs Work";
  const dayColor = dayScore >= 66 ? UI_COLORS.primary : dayScore >= 35 ? UI_COLORS.warning : UI_COLORS.danger;

  let runs = [], run = null;
  tradingDays.forEach((d) => {
    if (run && run.cls === d.cls) run.len++;
    else { run = { cls: d.cls, len: 1 }; runs.push(run); }
  });
  const bestRun = runs.length ? Math.max(...runs.map((r) => r.len)) : 0;
  const worstRun = runs.length ? Math.min(...runs.map((r) => r.len)) : 0;
  const lastRun = runs[runs.length - 1];
  const currentRunLabel = !lastRun || lastRun.cls === "be" ? "—" : `${lastRun.len}${lastRun.cls === "win" ? "W" : "L"}`;

  const bestDay = tradingDays.length ? tradingDays.reduce((a, b) => (b.pnl > a.pnl ? b : a)) : null;
  const worstDay = tradingDays.length ? tradingDays.reduce((a, b) => (b.pnl < a.pnl ? b : a)) : null;
  const last6 = tradingDays.slice(-6);
  const maxAbsLast6 = Math.max(1, ...last6.map((d) => Math.abs(d.pnl)));

  const equityData = useMemo(() => {
    let running = openingBalance;
    const events = [...allTrades.map((trade) => ({ date:trade.date, kind:"trade", value:Number(trade.pnl || 0), label:trade.asset || "Trade" })), ...(account.financeMovements || []).map((movement) => ({ date:movement.date, kind:"cash", value:financeTradingImpact(movement), label:movement.type === "deposit" ? "Deposit" : movement.type === "transfer" ? "Transfer to savings" : "Withdrawal" }))].sort((a,b) => String(a.date).localeCompare(String(b.date)) || (a.kind === "cash" ? -1 : 1));
    const arr = [{ label: "Start", equity: running, change: 0, kind: "start", event:"Starting balance" }];
    events.forEach((event, i) => { running += event.value; arr.push({ label:event.date || `Event ${i + 1}`, equity:+running.toFixed(2), change:event.value, kind:event.kind, event:`${event.label} ${event.value >= 0 ? "+" : ""}${fmtMoney(event.value)}` }); });
    return arr;
  }, [allTrades, openingBalance, account.financeMovements]);
  const currentEquity = equityData[equityData.length - 1]?.equity ?? openingBalance;
  const equityChangePct = openingBalance ? ((currentEquity - openingBalance) / openingBalance) * 100 : 0;
  const periodStartBalance = useMemo(() => {
    if (!trades.length) return openingBalance;
    const firstTradeAt = [...trades]
      .map((trade) => `${trade.date || ""} ${trade.time || "00:00"}`)
      .sort()[0];
    const priorTradePnl = allTrades
      .filter((trade) => `${trade.date || ""} ${trade.time || "00:00"}` < firstTradeAt)
      .reduce((sum, trade) => sum + (Number(trade.pnl) || 0), 0);
    const priorCash = (account.financeMovements || [])
      .filter((movement) => `${movement.date || ""} ${movement.createdAt || "00:00"}` < firstTradeAt)
      .reduce((sum, movement) => sum + financeTradingImpact(movement), 0);
    return openingBalance + priorTradePnl + priorCash;
  }, [account.financeMovements, allTrades, openingBalance, trades]);
  const periodReturnPct = periodStartBalance ? stats.netPnl / periodStartBalance * 100 : 0;
  const highestEquity = equityData.reduce((best, point) => Math.max(best, point.equity), openingBalance);
  const lowestEquity = equityData.reduce((lowest, point) => Math.min(lowest, point.equity), openingBalance);
  const currentMonthKey = todayISO().slice(0, 7);
  const currentMonthPnl = allTrades.filter((trade) => trade.date?.slice(0, 7) === currentMonthKey).reduce((sum, trade) => sum + trade.pnl, 0) + (account.financeMovements || []).filter((movement) => movement.date?.slice(0, 7) === currentMonthKey).reduce((sum, movement) => sum + financeTradingImpact(movement), 0);
  const monthBase = currentEquity - currentMonthPnl;
  const currentMonthPct = monthBase ? currentMonthPnl / monthBase * 100 : 0;
  const maxDrawdown = equityData.reduce((state, point) => {
    const peak = Math.max(state.peak, point.equity);
    const drawdown = peak - point.equity;
    return drawdown > state.amount ? { peak, amount: drawdown, pct: peak ? drawdown / peak * 100 : 0 } : { ...state, peak };
  }, { peak: openingBalance, amount: 0, pct: 0 });
  const bestConfluence = confluenceStats[0];
  const bestEntryType = tagStats[0];
  const bestPairing = pairingStats[0];
  const bestInstrument = instrumentStats[0];
  const costPct = stats.grossProfit > 0 ? ((stats.totalCommission + stats.totalSwap) / stats.grossProfit) * 100 : 0;
  const activeDates = new Set(trades.map((trade) => trade.date)).size;
  const averageRR = stats.total ? trades.reduce((sum, trade) => sum + (Number(trade.rr) || 0), 0) / stats.total : 0;
  const taggedTrades = trades.filter((trade) => trade.entryType || trade.confluenceSession).length;
  const executionLabel = stats.thunderScore >= 80 ? "High conviction" : stats.thunderScore >= 60 ? "Solid execution" : stats.thunderScore >= 40 ? "Developing" : "Needs attention";
  const liveInstrumentStats = instrumentStats.slice(0, 5);
  const liveChartColors = [UI_COLORS.primary, UI_COLORS.purple, UI_COLORS.info, UI_COLORS.warning, UI_COLORS.danger];
  let allocationCursor = 0;
  const allocationStops = instrumentStats.map((item, index) => {
    const start = allocationCursor;
    const end = stats.total ? start + item.count / stats.total * 100 : start;
    allocationCursor = end;
    return `${liveChartColors[index % liveChartColors.length]} ${start}% ${end}%`;
  }).join(", ");
  const allocationBackground = allocationStops ? `conic-gradient(${allocationStops})` : "conic-gradient(var(--tj-border) 0 100%)";
  const dailyGrowthData = tradingDays.map((day) => ({
    date: day.date.slice(5),
    pnl: day.pnl,
    count: trades.filter((trade) => trade.date === day.date).length,
    pct: openingBalance ? +(day.pnl / openingBalance * 100).toFixed(2) : 0,
  }));
  const bestDailyPct = dailyGrowthData.length ? Math.max(...dailyGrowthData.map((day) => day.pct)) : 0;
  const worstDailyPct = dailyGrowthData.length ? Math.min(...dailyGrowthData.map((day) => day.pct)) : 0;

  const maxAbsTagPnl = Math.max(1, ...tagStats.map((t) => Math.abs(t.netPnl)));
  const scatterPoints = useMemo(() => {
    const placed = [];
    return tagStats.map((t, index) => {
      const baseLeft = clamp(50 + (t.netPnl / maxAbsTagPnl) * 43, 8, 92);
      const baseTop = clamp(100 - t.winRate, 9, 91);
      const nearby = placed.filter((p) => Math.hypot(p.left - baseLeft, p.top - baseTop) < 12).length;
      const angle = nearby * 2.4 + index * 0.65;
      const left = nearby ? clamp(baseLeft + Math.cos(angle) * (nearby + 1) * 5, 8, 92) : baseLeft;
      const top = nearby ? clamp(baseTop + Math.sin(angle) * (nearby + 1) * 5, 9, 91) : baseTop;
      const point = { ...t, left, top };
      placed.push(point);
      return point;
    });
  }, [tagStats, maxAbsTagPnl]);

  // Entry Type performance comparison
  const [comboMode, setComboMode] = useState("AND");
  const [comboTypes, setComboTypes] = useState([]);
  const [comboOther, setComboOther] = useState([]);
  const allTypeTags = Array.from(new Set(trades.map((t) => t.entryType || t.confluenceSession).filter(Boolean)));
  const otherChips = Array.from(new Set([...SESSIONS, ...trades.map((t) => t.asset)]));
  const toggleCombo = (arr, setArr, val) => setArr(arr.includes(val) ? arr.filter((x) => x !== val) : [...arr, val]);
  const comboSelected = [...comboTypes, ...comboOther];
  const comboMatches = comboSelected.length === 0 ? [] : trades.filter((t) => {
    const hay = [t.entryType || t.confluenceSession, t.entrySession || t.session, t.asset];
    return comboMode === "AND" ? comboSelected.every((c) => hay.includes(c)) : comboSelected.some((c) => hay.includes(c));
  });
  const comboPnl = comboMatches.reduce((s, t) => s + t.pnl, 0);

  // Growth against your goals: on the Discipline & Risk tab (desktop) and the Risk tab (phone).
  const growthRisk = analyticsTab === "guardrails" ? riskInsightsData(account, trades, stats) : null;
  const growthCard = growthRisk ? <GrowthGoalsCard workspace={workspace || account} selectedBalanceId={selectedBalanceId} userId={userId} challengeProgress={challengeProgress} year={pickerYear} money={fmtMoney} hold={{win: growthRisk.winHold, loss: growthRisk.lossHold, format: growthRisk.formatHold, winCount: growthRisk.winningHolds.length, lossCount: growthRisk.losingHolds.length}}/> : null;
  if (phone) {
    return <MobileAnalyticsPulse
      markups={markups}
      gradeFor={getGrade}
      account={account}
      balances={balances}
      selectedBalanceId={selectedBalanceId}
      onSelectBalance={onSelectBalance}
      tab={analyticsTab}
      onTabChange={setAnalyticsTab}
      periodLabel={analyticsPeriodLabel}
      periodOpen={periodOpen}
      onPeriodToggle={() => setPeriodOpen((open) => !open)}
      monthOptions={monthOptions}
      selectedMonths={selectedAnalyticsMonths}
      onToggleMonth={(key) => setSelectedAnalyticsMonths((current) => current.includes(key) ? current.filter((item) => item !== key) : [...current, key])}
      onClearMonths={() => setSelectedAnalyticsMonths([])}
      stats={stats}
      trades={trades}
      openingBalance={openingBalance}
      currentEquity={currentEquity}
      equityChangePct={equityChangePct}
      equityData={equityData}
      currentMonthPnl={currentMonthPnl}
      tagStats={tagStats}
      confluenceStats={confluenceStats}
      instrumentStats={instrumentStats}
      sessionStats={sessionStats}
      tradingDays={tradingDays}
      dailyGrowthData={dailyGrowthData}
      dayScore={dayScore}
      dayLabel={dayLabel}
      liveGuardrails={liveGuardrails}
      guardrailCard={showGuardrails ? guardrailsView(liveGuardrails, { trades: allTrades, todayKey: localDateKey() }) : null}
      guardrailCards={guardrailCards}
      maxDrawdown={maxDrawdown}
      cap={cap}
      onOpenAccountSettings={onOpenAccountSettings}
      growth={growthCard}
      yearSwitch={<YearSwitch className="tj-phone-year-switch" years={analyticsDataYears} value={analyticsYear} allLabel="All time" onChange={(year) => { setAnalyticsYear(year); setSelectedAnalyticsMonths([]); }} label="analytics year"/>}
    />;
  }

  if (trades.length === 0) {
    // An empty period is not an empty account: offer the years that do have trades.
    const years = analyticsYears.filter((year) => allTrades.some((trade) => trade.date?.startsWith(String(year))));
    if (allTrades.length && years.length) return <Card className="tj-panel"><div className="tj-empty">No trades in {analyticsPeriodLabel} yet.<div className="tj-empty-years">{years.map((year) => <button type="button" key={year} className="tj-btn-outline" onClick={() => { setSelectedAnalyticsMonths([]); setAnalyticsYear(year); }}>View {year}</button>)}</div></div></Card>;
    return <Card className="tj-panel"><div className="tj-empty">Log some trades to unlock analytics for this account.</div></Card>;
  }

  // Desktop Analytics v2 Overview (aaicorefx-desktop-analytics.html). Phones return earlier.
  const anMoney = (value) => fmtMoney(Number(value) || 0); // fmtMoney already signs the amount
  const anLinkedPct = stats.total ? trades.filter((trade) => trade.premarketMarkupId).length / stats.total * 100 : 0;
  const anRuleEntries = trades.flatMap((trade) => trade.ruleEvaluations || []);
  const anRulePct = anRuleEntries.length ? anRuleEntries.filter((entry) => entry.checked).length / anRuleEntries.length * 100 : 0;
  const anDiscipline = Math.round(clamp(anLinkedPct * .45 + anRulePct * .55, 0, 100));
  const anModels = [...tagStats].sort((a, b) => b.netPnl - a.netPnl);
  const anConfluences = [...confluenceStats].sort((a, b) => b.netPnl - a.netPnl);
  const anInstruments = [...instrumentStats].sort((a, b) => b.netPnl - a.netPnl);
  const anWorstConfluence = anConfluences.length > 1 ? anConfluences[anConfluences.length - 1] : null;
  const anWorstModel = anModels.length > 1 ? anModels[anModels.length - 1] : null;
  const anTrim = anWorstConfluence && anWorstConfluence.netPnl < 0 ? { name: anWorstConfluence.name, item: anWorstConfluence } : anWorstModel ? { name: anWorstModel.tag, item: anWorstModel } : null;
  const anModelShare = anModels.length > 1 ? Math.abs(anModels[0].netPnl) / Math.max(1, Math.abs(anModels[0].netPnl) + Math.abs(anModels[1].netPnl)) * 100 : 100;
  const anRecentDays = tradingDays.slice(-12);
  const anMaxDay = Math.max(1, ...anRecentDays.map((day) => Math.abs(day.pnl)));
  const anLargestWin = stats.wins ? Math.max(...stats.sorted.filter((trade) => classify(trade.pnl, cap) === "win").map((trade) => trade.pnl)) : null;
  const anLargestLoss = stats.losses ? Math.min(...stats.sorted.filter((trade) => classify(trade.pnl, cap) === "loss").map((trade) => trade.pnl)) : null;
  const anBestTrade = trades.slice().sort((a, b) => b.pnl - a.pnl)[0];
  const anWorstTrade = trades.slice().sort((a, b) => a.pnl - b.pnl)[0];
  const anHigh = equityData.reduce((best, point, index) => point.equity > best.equity ? { ...point, index } : best, { ...equityData[0], index: 0 });
  const anLow = equityData.reduce((low, point, index) => point.equity < low.equity ? { ...point, index } : low, { ...equityData[0], index: 0 });
  const anEquityData = equityData.map((point, index) => ({ ...point, index }));
  const anNotes = [
    anConfluences[0] && { tone: "is-gain", label: "Lean in", title: `${anConfluences[0].name} is the cleanest added edge`, text: `${anMoney(anConfluences[0].netPnl)} across ${anConfluences[0].count} trade${anConfluences[0].count === 1 ? "" : "s"} with ${anConfluences[0].winRate.toFixed(0)}% win rate.` },
    anInstruments[0] && { tone: "is-gain", label: "Best window", title: `${anInstruments[0].asset} is producing the cleanest flow`, text: `${anMoney(anInstruments[0].netPnl)} over ${anInstruments[0].count} trade${anInstruments[0].count === 1 ? "" : "s"} with ${anInstruments[0].wins} win${anInstruments[0].wins === 1 ? "" : "s"}.` },
    anTrim && { tone: "is-warn", label: "Trim first", title: `${anTrim.name} needs the next review pass`, text: `${anMoney(anTrim.item.netPnl)} with ${anTrim.item.winRate.toFixed(0)}% win rate. Check whether the condition is genuinely helping.` },
  ].filter(Boolean);
  const overviewV2 = <div className="an2">
    <div className="an2-g an2-a1">
      <section className="an2-card an2-pad an2-hero">
        <div className="an2-sh"><div><div className="an2-eb">All-time equity</div><div className="an2-bal"><b className="an2-num"><CountText value={currentEquity} format={fmtBalance}/></b><span>live balance</span></div></div><div className="an2-rt"><b className={`an2-num ${equityChangePct >= 0 ? "is-gain" : "is-loss"}`}>{equityChangePct >= 0 ? "+" : ""}{equityChangePct.toFixed(2)}%</b><small>{stats.total} trades tracked</small><small className={anTone(currentMonthPnl)}>{anMoney(currentMonthPnl)} this month · {currentMonthPct >= 0 ? "+" : ""}{currentMonthPct.toFixed(2)}%</small></div></div>
        <p className="an2-mut an2-hero-copy">Starts at {fmtBalance(openingBalance)}. Trade results and dated account cash movements roll into this balance line; trade metrics remain trade-only.</p>
        <div className="an2-equity"><ResponsiveContainer width="100%" height={300} debounce={100}><AreaChart data={anEquityData} margin={{ top: 22, right: 12, bottom: 4, left: 0 }}><defs><linearGradient id="an2Equity" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="var(--accent)" stopOpacity={.28}/><stop offset="100%" stopColor="var(--accent)" stopOpacity={0}/></linearGradient></defs><CartesianGrid stroke="var(--border)" strokeDasharray="3 5" vertical={false}/><XAxis dataKey="index" hide/><YAxis width={64} tickLine={false} axisLine={false} tick={{ fill: "var(--muted)", fontSize: 12 }} tickFormatter={(value) => fmtBalanceShort(value)} domain={["dataMin", "dataMax"]}/><Tooltip content={<CompactChartTooltip metric="Equity" neutral/>}/><ReferenceLine y={openingBalance} stroke="var(--muted)" strokeOpacity={.5} strokeDasharray="2 4" label={{ value: `Base ${fmtBalance(openingBalance)}`, position: "insideTopRight", fill: "var(--muted)", fontSize: 12 }}/><Area {...getChartAnimation("line")} type="monotone" dataKey="equity" stroke="var(--accent)" fill="url(#an2Equity)" strokeWidth={2.6} dot={false}/><ReferenceDot x={anHigh.index} y={anHigh.equity} r={4.5} fill="var(--surface)" stroke="var(--tj-green)" strokeWidth={2} label={{ value: `High-water ${fmtBalance(anHigh.equity)}`, position: "top", fill: "var(--tj-green)", fontSize: 12, fontWeight: 600 }}/><ReferenceDot x={anLow.index} y={anLow.equity} r={4.5} fill="var(--surface)" stroke="var(--loss)" strokeWidth={2} label={{ value: `Low ${fmtBalance(anLow.equity)}`, position: "bottom", fill: "var(--loss)", fontSize: 12, fontWeight: 600 }}/></AreaChart></ResponsiveContainer></div>
        <div className="an2-strip">
          <AnStat label="Base" value={fmtBalance(openingBalance)} sub="Original starting balance"/>
          <AnStat label="Low print" value={fmtBalance(lowestEquity)} sub="Lowest balance so far" tone="is-loss"/>
          <AnStat label="Month base" value={fmtBalance(monthBase)} sub="Compounding reset point"/>
          <AnStat label="High-water" value={fmtBalance(highestEquity)} sub="Best balance so far" tone="is-gain"/>
          <AnStat label="Peak to low" value={`−${maxDrawdown.pct.toFixed(2)}%`} sub={`${anMoney(-maxDrawdown.amount)} drawdown`} tone="is-loss"/>
          <AnStat label="Now" value={fmtBalance(currentEquity)} sub="Live balance right now" extra="is-now"/>
        </div>
      </section>
      <section className="an2-card an2-pad an2-engine">
        <div className="an2-sh"><div className="an2-eb">Trading engine</div><div className="an2-seg" role="tablist" aria-label="Trading engine view">{[["overview", "Overview"], ["confluences", "Confluences"]].map(([id, label]) => <button key={id} type="button" role="tab" aria-selected={(engineTab === "confluences" ? "confluences" : "overview") === id} className={(engineTab === "confluences" ? "confluences" : "overview") === id ? "is-on" : ""} onClick={() => setEngineTab(id)}>{label}</button>)}</div></div>
        {engineTab !== "confluences" ? <>
          <div className="an2-eng-top"><div><div className={`an2-bigp an2-num ${anTone(stats.netPnl)}`}>{anMoney(stats.netPnl)}</div><div className="an2-chips"><span className="an2-chip is-on">{periodReturnPct >= 0 ? "+" : ""}{periodReturnPct.toFixed(2)}% return · {analyticsPeriodLabel}</span><span className="an2-chip">{anMoney(stats.total ? stats.netPnl / stats.total : 0)} expectancy / trade</span><span className="an2-chip">{averageRR.toFixed(2)} avg RR</span></div></div><AnRing value={stats.thunderScore} main={stats.thunderScore} sub={executionLabel}/></div>
          <div className="an2-kg">
            <AnStat label="Win rate" value={`${stats.winRate.toFixed(0)}%`} sub={`${stats.wins} wins from ${stats.total} trades`} tone={stats.winRate >= 55 ? "is-gain" : stats.winRate >= 40 ? "is-warn" : "is-loss"}/>
            <AnStat label="Profit factor" value={formatRatio(stats.profitFactor)} sub="Gross profit vs gross loss"/>
            <AnStat label="Consistency" value={stats.consistency.toFixed(0)} sub={`${stats.bestWinStreak}W best run · ${stats.bestLossStreak}L max loss run`}/>
            <AnStat label="Recovery" value={`${stats.recovery.toFixed(0)}%`} sub="How often the next trade recovers a loss"/>
            <AnStat label="Largest win" value={anLargestWin === null ? "—" : anMoney(anLargestWin)} sub={anBestTrade ? `${anBestTrade.asset || "Trade"} · ${anBestTrade.date || ""}` : ""} tone="is-gain"/>
            <AnStat label="Largest loss" value={anLargestLoss === null ? "—" : anMoney(anLargestLoss)} sub={anWorstTrade ? `${anWorstTrade.asset || "Trade"} · ${anWorstTrade.date || ""}` : ""} tone="is-loss"/>
          </div>
          <div className="an2-mix"><div className="an2-row"><span className="an2-eb2">Trade mix</span><b className="an2-num">{stats.wins}W / {stats.losses}L / {stats.be} B/E</b></div><div className="an2-mixb"><i className="is-gain" data-chart-fill="horizontal" style={{ width: `${stats.total ? stats.wins / stats.total * 100 : 0}%` }}/><i className="is-loss" data-chart-fill="horizontal" style={{ width: `${stats.total ? stats.losses / stats.total * 100 : 0}%` }}/></div></div>
        </> : <>
          <div className="an2-eng-top"><div><div className="an2-bigp">{anConfluences[0]?.name || "No confluence yet"}</div><div className="an2-chips">{anConfluences[0] && <><span className="an2-chip is-on">{anMoney(anConfluences[0].netPnl)}</span><span className="an2-chip">{anConfluences[0].winRate.toFixed(0)}% WR</span><span className="an2-chip">{anConfluences[0].avgRR.toFixed(2)} avg RR</span></>}<span className="an2-chip">{trades.filter((trade) => (trade.confluence || trade.types || []).length).length}/{stats.total} trades tagged</span></div></div><div className="an2-bestc"><small>Best confluence</small><b>{anConfluences[0]?.grade || "—"}</b><span>{anConfluences[0] ? `${anConfluences[0].count} trade${anConfluences[0].count === 1 ? "" : "s"} · ${anConfluences[0].winRate.toFixed(0)}% win rate` : "Build a tagged sample"}</span></div></div>
          {anConfluences.length ? <div className="an2-cg">{anConfluences.map((item, index) => <div key={item.id} className={`an2-cc ${index === 0 ? "is-best" : ""}`}><div className="an2-row"><b>{item.name}</b>{anGrade(item.grade)}</div><div className={`an2-cv an2-num ${anTone(item.netPnl)}`}>{anMoney(item.netPnl)}</div><small>{item.count} trade{item.count === 1 ? "" : "s"} · {item.winRate.toFixed(0)}% WR · {item.avgRR.toFixed(2)} RR</small><div className="an2-bar"><i data-chart-fill="horizontal" className={item.winRate >= 60 ? "is-gain" : item.winRate > 0 ? "is-warn" : "is-loss"} style={{ width: `${item.winRate}%` }}/></div></div>)}</div> : <div className="an2-empty">Tag confluences on your trades to compare them here.</div>}
        </>}
      </section>
    </div>
    {anNotes.length > 0 && <section className="an2-card an2-pad"><div className="an2-sh"><div><h3>Coach notes</h3><small>What the data suggests acting on first</small></div><span className="an2-pill is-gain">Live</span></div><div className="an2-notes">{anNotes.map((note) => <div key={note.label} className={`an2-note ${note.tone}`}><small>{note.label}</small><b>{note.title}</b><span>{note.text}</span></div>)}</div></section>}
    <div className="an2-g"><section className="an2-card an2-pad"><PlanAdherenceCard trades={trades} money={anMoney}/></section></div>
    <PipsSection trades={trades} isRunning={isRunningTrade}/>
    <div className="an2-g an2-a3">
      <button type="button" className="an2-card an2-pad an2-tz" onClick={() => setAnalyticsTab("performance")}><div className="an2-row"><span className="an2-tzi"><Star size={17}/></span><span className="an2-go">Open Edge <ArrowRight size={14}/></span></div><h3>What you trade</h3><div className="an2-tzv">{anModels[0]?.tag || "No entry model yet"}{anModels[0] && <span className="an2-pill is-gain">leads</span>}</div><p className="an2-mut">{anModels[0] ? `${anMoney(anModels[0].netPnl)} · ${anModels[0].winRate.toFixed(0)}% WR${anModels[1] ? ` vs ${anModels[1].tag} ${anMoney(anModels[1].netPnl)} · ${anModels[1].winRate.toFixed(0)}% WR` : ""}` : "Tag an entry model on your trades to compare them."}</p><div className="an2-dbl"><i className="is-accent" data-chart-fill="horizontal" style={{ width: `${anModelShare}%` }}/><i className="is-warn" data-chart-fill="horizontal" style={{ width: `${100 - anModelShare}%` }}/></div></button>
      <button type="button" className="an2-card an2-pad an2-tz" onClick={() => setAnalyticsTab("rhythm")}><div className="an2-row"><span className="an2-tzi"><ClockIcon size={17}/></span><span className="an2-go">Open Rhythm <ArrowRight size={14}/></span></div><h3>When you trade</h3><div className="an2-tzv"><span className={anTone(bestDay?.pnl)}>Best day {bestDay ? anMoney(bestDay.pnl) : "—"}</span></div><p className="an2-mut">{greenDays} green day{greenDays === 1 ? "" : "s"} · {redDays} red day{redDays === 1 ? "" : "s"} · average day {anMoney(avgPerDay)}</p><div className="an2-days" aria-hidden="true">{anRecentDays.map((day) => <i key={day.date} className={day.pnl >= 0 ? "is-gain" : "is-loss"} style={{ height: `${Math.max(8, Math.abs(day.pnl) / anMaxDay * 42)}px` }}/>)}</div></button>
      <button type="button" className="an2-card an2-pad an2-tz" onClick={() => setAnalyticsTab("guardrails")}><div className="an2-row"><span className="an2-tzi"><ShieldCheck size={17}/></span><span className="an2-go">Open Discipline &amp; Risk <ArrowRight size={14}/></span></div><h3>How you operate</h3><div className="an2-tzv">Discipline {anDiscipline}<span className={`an2-pill ${liveGuardrails?.tradeEntryLocked ? "is-loss" : "is-gain"}`}>{liveGuardrails?.tradeEntryLocked ? "Entry locked" : "Guardrails open"}</span></div><p className="an2-mut">{anRulePct.toFixed(0)}% rules followed · {anLinkedPct.toFixed(0)}% markup coverage</p><div className="an2-dbl"><i className="is-accent" data-chart-fill="horizontal" style={{ width: `${anDiscipline}%` }}/><i className="is-track" style={{ flex: 1 }}/></div></button>
    </div>
  </div>;

  return (
    <div className={`tj-analytics tj-analytics-workspace tj-reference-analytics tj-reference-analytics-${analyticsTab}`} onPointerMoveCapture={followAnalyticsPointer}>
      {/* Today's limits and goal bars live on the Dashboard and the Goals page; Analytics looks back. */}
      <Card className="tj-analytics-deck" id="analytics-overview">
        <div className="tj-analytics-deck-copy"><span>ANALYTICS DECK</span></div>
        <div className="tj-analytics-deck-controls">{balances.length > 1 && <ThemeSelect value={selectedBalanceId} onChange={(event) => onSelectBalance?.(event.target.value)} label="Analytics account" leading={selectedBalanceId ? balances.findIndex((balance) => balance.id === selectedBalanceId) + 1 : "A"} variant="analytics-account"><option value="">All accounts</option>{balances.map((balance) => <option key={balance.id} value={balance.id}>{balance.name}{challengeTagLabel(balance.id)}</option>)}</ThemeSelect>}<div className="tj-analytics-deck-tabs" role="tablist" aria-label="Analytics sections">{[["overview", "Overview", "analytics-overview"], ["performance", "Edge", "analytics-performance"], ["rhythm", "Rhythm", "analytics-rhythm"], ["guardrails", "Discipline & Risk", "analytics-guardrails"]].map(([id, label, target]) => <button key={id} type="button" role="tab" aria-selected={analyticsTab === id} className={analyticsTab === id ? "tj-analytics-deck-tab-active" : ""} onClick={() => { setAnalyticsTab(id); if (!window.matchMedia(MOBILE_MEDIA).matches && id !== "performance" && id !== "overview") setTimeout(() => document.getElementById(target)?.scrollIntoView({ behavior: "smooth", block: "start" }), 0); }}><span className="tj-analytics-desktop-tab">{{overview:<BarChart3 size={16} aria-hidden="true"/>,performance:<Star size={16} aria-hidden="true"/>,rhythm:<ClockIcon size={16} aria-hidden="true"/>,guardrails:<ShieldCheck size={16} aria-hidden="true"/>}[id]}{label}</span><span className="tj-analytics-phone-tab">{{overview:"Overview",performance:"Metrics",rhythm:"Rhythm",guardrails:"Risk"}[id]}</span></button>)}</div></div>
        <div className="tj-analytics-period-wrap tj-has-year" ref={periodRef}>
          <YearSwitch years={analyticsDataYears} value={analyticsYear} allLabel="All time" onChange={(year) => { setAnalyticsYear(year); setSelectedAnalyticsMonths([]); setPeriodOpen(false); }} label="analytics year"/>
          <button type="button" className={`tj-analytics-period ${periodOpen ? "tj-analytics-period-open" : ""}`} title="Choose analytics months" aria-haspopup="dialog" aria-expanded={periodOpen} onClick={() => setPeriodOpen((open) => !open)}>
            <CalendarIcon size={14}/><span>{analyticsPeriodLabel}</span>{periodOpen ? <ChevronUp size={14}/> : <ChevronDown size={14}/>} 
          </button>
          {periodOpen && <div className="tj-analytics-period-popover" role="dialog" aria-label="Filter analytics by month">
            <header><strong>YEAR</strong><button type="button" aria-pressed={!analyticsYear && !selectedAnalyticsMonths.length} onClick={() => { setAnalyticsYear(null); setSelectedAnalyticsMonths([]); setPeriodOpen(false); }}>All time</button></header>
            {analyticsYears.length > 1 && <div className="tj-analytics-year-picker" role="group" aria-label="Choose analytics year">{analyticsYears.map((year) => <button type="button" key={year} className={analyticsYear === year ? "tj-analytics-year-active" : ""} onClick={() => { setAnalyticsYear(year); setSelectedAnalyticsMonths([]); }}>{year}</button>)}</div>}
            <h4>MONTHS</h4><p>Pick one month or stack several, like Feb and Sep.</p>
            <div>{monthOptions.map((month) => {
              const selected = selectedAnalyticsMonths.includes(month.key);
              return <button type="button" key={month.key} disabled={!month.count} className={selected ? "tj-analytics-month-active" : ""} aria-pressed={selected} onClick={() => setSelectedAnalyticsMonths((current) => current.includes(month.key) ? current.filter((key) => key !== month.key) : [...current, month.key])}>{month.short} <span>{month.count} trades</span></button>;
            })}</div><footer><span>{analyticsPeriodLabel} · {stats.total} trades</span><button type="button" onClick={() => setSelectedAnalyticsMonths([])}>Clear</button></footer>
          </div>}
        </div>
      </Card>

      <div className="tj-view-transition" key={analyticsTab}>
      {analyticsTab === "performance" ? <PerformanceMetricsView account={account} trades={trades} monthlyYear={pickerYear} markups={analyticsMarkups} cap={cap} stats={stats} tagStats={tagStats} confluenceStats={confluenceStats} pairingStats={pairingStats} instrumentStats={instrumentStats} onViewMarkups={onViewMarkups} onOpenTradeReview={(trade) => setTradeEditor({ trade })}/> : analyticsTab === "rhythm" ? <ExecutionRhythmView account={account} trades={trades} cap={cap} stats={stats} monthlyYear={pickerYear} sessionStats={sessionStats}/> : analyticsTab === "guardrails" ? <RiskGuardrailsView growth={growthCard} capsSetPerAccount={balances.length > 1 && !selectedBalanceId && balances.some((item) => Number(item.guardrails?.dailyLossLimitPct) > 0 || Number(item.guardrails?.monthlyLossLimitPct) > 0)} onSaveLossCaps={onSaveLossCaps && !(balances.length > 1 && !selectedBalanceId) ? (caps) => onSaveLossCaps(caps, selectedBalanceId || null) : undefined} onOpenAccountSettings={onOpenAccountSettings} account={account} trades={trades} cap={cap} stats={stats} confluenceStats={confluenceStats} instrumentStats={instrumentStats}/> : overviewV2}
      </div>
      {tradeEditor && <TradeReviewEditorModal readOnly trade={tradeEditor.trade} trades={trades} existing={reviews.find((review) => review.tradeId === tradeEditor.trade.id)} reviews={reviews} markups={markups} account={account} onClose={() => setTradeEditor(null)} onSave={onSaveTradeReview}/>} 
    </div>
  );
}

function PerformanceTable({ title, rows, unitLabel }) {
  if (rows.length === 0) return <div className="tj-empty">No data yet.</div>;
  const best = rows.reduce((a, b) => (b.pnl > a.pnl ? b : a));
  const worst = rows.reduce((a, b) => (b.pnl < a.pnl ? b : a));
  const avg = rows.reduce((s, r) => s + r.pnl, 0) / rows.length;
  return (
    <>
      <Card className="tj-panel tj-calendar-period-panel">
        <div className="tj-panel-head"><span>{title}</span><span className="tj-muted-txt" style={{ fontSize: 13 }}>{rows.length} {unitLabel}{rows.length !== 1 ? "s" : ""}</span></div>
        <div className="tj-table-wrap">
          <table className="tj-simple-table tj-perf-table">
            <thead><tr><th>{unitLabel.toUpperCase()}</th><th>NET P&L</th><th>% GAIN</th><th>TRADES</th><th>WIN RATE</th><th>RESULT</th></tr></thead>
            <tbody>
              {[...rows].reverse().map((r) => (
                <tr key={r.key}>
                  <td className="tj-bold">{r.label}</td>
                  <td className={r.pnl >= 0 ? "tj-green" : "tj-red"}>{fmtMoney(r.pnl)}</td>
                  <td><span className={`tj-pill ${r.pctGain >= 0 ? "tj-pill-green" : "tj-pill-red"}`}>{r.pctGain >= 0 ? "+" : ""}{r.pctGain.toFixed(2)}%</span></td>
                  <td className="tj-purple-txt tj-bold">{r.count}</td>
                  <td><div className="tj-inline-bar"><div className="tj-bar-track" style={{ width: 90 }}><div data-chart-fill="horizontal" className={`tj-bar-fill ${wrBarClass(r.winRate)}`} style={{ width: `${r.winRate}%` }} /></div><span className={wrColorClass(r.winRate)}>{r.winRate.toFixed(0)}%</span></div></td>
                  <td><span className={`tj-statuspill tj-statuspill-${r.pnl >= 0 ? "win" : "loss"}`}>{r.pnl >= 0 ? "PROFIT" : "LOSS"}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
      <div className="tj-perf-summary-grid">
        <Card className="tj-panel tj-perf-summary-card">
          <div className="tj-mlabel">BEST {unitLabel.toUpperCase()}</div>
          <div className="tj-green tj-bold" style={{ fontSize: 21.6 }}>{fmtMoney(best.pnl)}</div>
          <div className="tj-muted-txt" style={{ fontSize: 13 }}>{best.label}</div>
        </Card>
        <Card className="tj-panel tj-perf-summary-card">
          <div className="tj-mlabel">WORST {unitLabel.toUpperCase()}</div>
          <div className="tj-red tj-bold" style={{ fontSize: 21.6 }}>{fmtMoney(worst.pnl)}</div>
          <div className="tj-muted-txt" style={{ fontSize: 13 }}>{worst.label}</div>
        </Card>
        <Card className="tj-panel tj-perf-summary-card">
          <div className="tj-mlabel">AVG {unitLabel.toUpperCase()}LY</div>
          <div className={`tj-bold ${avg >= 0 ? "tj-green" : "tj-red"}`} style={{ fontSize: 21.6 }}>{fmtMoney(avg)}</div>
          <div className="tj-muted-txt" style={{ fontSize: 13 }}>Average</div>
        </Card>
      </div>
    </>
  );
}

function DailyPerformanceView({ trades, cap }) {
  const rows = computeDayOfWeekPerformance(trades, cap);
  if (rows.length === 0) return <Card className="tj-panel"><div className="tj-empty">No data yet.</div></Card>;
  const maxAbs = Math.max(1, ...rows.map((r) => Math.abs(r.pnl)));
  const most = rows[0];
  const least = rows[rows.length - 1];
  return (
    <>
      <Card className="tj-panel tj-calendar-daily-panel">
        <div className="tj-panel-head"><span>Performance by Day of Week</span></div>
        <div className="tj-dow-list">
          {rows.map((r, i) => (
            <div key={r.dow} className="tj-dow-row">
              <span className="tj-dow-label">{r.label}</span>
              <span className={`tj-dow-pnl ${r.pnl >= 0 ? "tj-green" : "tj-red"}`}>{fmtMoney(r.pnl)}</span>
              {i === 0 && <span className="tj-daytag tj-daytag-today">BEST</span>}
              <div className="tj-bar-track tj-dow-bar"><div data-chart-fill="horizontal" className={`tj-bar-fill ${r.pnl >= 0 ? "tj-bar-green" : "tj-bar-red"}`} style={{ width: `${(Math.abs(r.pnl) / maxAbs) * 100}%` }} /></div>
              <span className={`tj-dow-wr ${wrColorClass(r.winRate)}`}>{r.winRate.toFixed(0)}% WR</span>
              <span className="tj-purple-txt tj-bold tj-dow-count">{r.count}t</span>
            </div>
          ))}
        </div>
      </Card>
      <div className="tj-perf-summary-grid" style={{ gridTemplateColumns: "1fr 1fr" }}>
        <Card className="tj-panel tj-perf-summary-card">
          <div className="tj-mlabel">MOST PROFITABLE DAY</div>
          <div className="tj-green tj-bold" style={{ fontSize: 21.6 }}>{DOW_FULL[["Sun","Mon","Tue","Wed","Thu","Fri","Sat"].indexOf(most.label)]}</div>
          <div className="tj-muted-txt" style={{ fontSize: 13 }}>{fmtMoney(most.pnl)} · <span className={wrColorClass(most.winRate)}>{most.winRate.toFixed(0)}% WR</span></div>
        </Card>
        <Card className="tj-panel tj-perf-summary-card">
          <div className="tj-mlabel">LEAST PROFITABLE DAY</div>
          <div className={`tj-bold ${least.pnl >= 0 ? "tj-green" : "tj-red"}`} style={{ fontSize: 21.6 }}>{DOW_FULL[["Sun","Mon","Tue","Wed","Thu","Fri","Sat"].indexOf(least.label)]}</div>
          <div className="tj-muted-txt" style={{ fontSize: 13 }}>{fmtMoney(least.pnl)} · <span className={wrColorClass(least.winRate)}>{least.winRate.toFixed(0)}% WR</span></div>
        </Card>
      </div>
    </>
  );
}

/* Desktop Calendar v2 (aaicorefx-desktop-calendar.html). Phones use MobileCalendarV2. */
const CALENDAR_V2 = true;

function CxBarTip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const row = payload[0].payload;
  return <div className="cx2-tip"><b>{row.label}</b><span className={row.pnl > 0 ? "is-gain" : row.pnl < 0 ? "is-loss" : ""}>{fmtMoney(row.pnl)}</span><small>{row.count} trade{row.count === 1 ? "" : "s"}</small></div>;
}

function DesktopCalendarV2({ account, monthCursor, setMonthCursor, onDayClick, insightView, setInsightView }) {
  const year = monthCursor.getFullYear(), month = monthCursor.getMonth();
  const monthKey = `${year}-${String(month + 1).padStart(2, "0")}`;
  const cap = account.breakevenCap;
  const base = Number(account.balance) || 0;
  const today = todayISO();
  const tone = (value) => Number(value) > 0 ? "is-gain" : Number(value) < 0 ? "is-loss" : "";
  // Whole amounts inside the day cells; exact amounts stay in the label and the focus strip.
  const short = (value) => `${Number(value) < 0 ? "−" : "+"}${currencySymbol(account.baseCurrency)}${Math.abs(Math.round(Number(value) || 0)).toLocaleString()}`;
  const pct = (value) => base ? `${value > 0 ? "+" : value < 0 ? "−" : ""}${Math.abs(value / base * 100).toFixed(2)}%` : "—";
  const byDay = groupByDay(account.trades, cap);
  (account.financeMovements || []).forEach((movement) => {
    if (!movement.date) return;
    const item = byDay[movement.date] || { pnl: 0, count: 0, cls: "be" };
    item.cash = (item.cash || 0) + financeTradingImpact(movement);
    item.cashCount = (item.cashCount || 0) + 1;
    byDay[movement.date] = item;
  });
  const weeks = buildMonthGrid(year, month, byDay);
  const snapshots = computeWeeklyBreakdown(account.trades, year, month, cap);
  const monthTrades = account.trades.filter((trade) => trade.date?.slice(0, 7) === monthKey);
  const monthStats = computeStats(monthTrades, cap);
  const days = monthStats.dayClasses;
  const winDays = days.filter((day) => day.cls === "win").length;
  const lossDays = days.filter((day) => day.cls === "loss").length;
  const beDays = days.length - winDays - lossDays;
  const monthMax = Math.max(1, ...weeks.flat().filter((cell) => cell?.count).map((cell) => Math.abs(cell.pnl)));
  const cells = weeks.flat().filter(Boolean);
  const defaultDay = cells.find((cell) => cell.iso === today)?.iso || cells.find((cell) => cell.count)?.iso || cells[0]?.iso;
  const [selected, setSelected] = useState(defaultDay);
  useEffect(() => { setSelected(defaultDay); }, [monthKey]); // eslint-disable-line react-hooks/exhaustive-deps
  const focus = cells.find((cell) => cell.iso === selected);
  const headline = !days.length ? ["Fresh month.", "Nothing logged yet."] : monthStats.netPnl > 0 ? ["Your edge is showing.", "Protect the green days."] : monthStats.netPnl < 0 ? ["Your rhythm is taking shape.", "Review the difficult days."] : ["Flat month.", "Wait for your setups."];
  // Cumulative P&L through the month, one point per calendar day up to today.
  let running = 0;
  const spark = cells.filter((cell) => cell.iso <= today).map((cell) => { if (cell.count) running += cell.pnl; return { day: cell.day, value: +running.toFixed(2), traded: !!cell.count }; });
  const sparkTone = monthStats.netPnl < 0 ? "var(--loss)" : "var(--tj-green)";
  const label = (iso) => new Date(`${iso}T00:00:00`).toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" });
  const view = insightView === "weekly" || insightView === "monthly" ? insightView : "daily";
  const dowRows = computeDayOfWeekPerformance(account.trades, cap);
  const periodRows = view === "weekly" ? computeWeeklyPerformanceAll(closedTrades(account.trades), cap, base) : view === "monthly" ? computeMonthlyPerformance(closedTrades(account.trades), cap, base) : [];
  const recentRows = [...periodRows].reverse().slice(0, view === "weekly" ? 5 : 6);
  const dowMax = Math.max(1, ...dowRows.map((row) => Math.abs(row.pnl)));
  const best = (rows) => rows.length ? rows.reduce((a, b) => b.pnl > a.pnl ? b : a) : null;
  const worst = (rows) => rows.length ? rows.reduce((a, b) => b.pnl < a.pnl ? b : a) : null;
  const insightRows = view === "daily" ? dowRows : periodRows;
  const foot = view === "daily"
    ? [["Most profitable day", best(dowRows)], ["Least profitable day", worst(dowRows)]]
    : [[`Best ${view === "weekly" ? "week" : "month"}`, best(periodRows)], [`Worst ${view === "weekly" ? "week" : "month"}`, worst(periodRows)], [`Avg ${view === "weekly" ? "weekly" : "monthly"}`, periodRows.length ? { label: "Average", pnl: periodRows.reduce((sum, row) => sum + row.pnl, 0) / periodRows.length } : null]];
  const chartRows = [...recentRows].reverse().map((row) => ({ ...row, short: view === "weekly" ? formatDate(row.key).slice(0, 5) : row.label }));
  return <div className="cx2">
    <section className="cx2-card cx2-hero">
      <div className="cx2-hero-copy"><span className="cx2-eb">{MONTH_NAMES[month]} {year}</span><h1><em>{headline[0]}</em><br/>{headline[1]}</h1><p>{days.length ? `The selected month includes recorded trades, and net P&L is ${monthStats.netPnl > 0 ? "positive" : monthStats.netPnl < 0 ? "negative" : "flat"}. Calendar placement uses the open date.` : "No trades have been recorded for this month. Calendar placement uses the open date."}</p></div>
      <div className="cx2-kpis">
        <div className="cx2-k"><small>Month net</small><b className={`cx2-num ${tone(monthStats.netPnl)}`}>{fmtMoney(monthStats.netPnl)}</b><span className={tone(monthStats.netPnl)}>{days.length ? `${pct(monthStats.netPnl)} of start balance` : "—"}</span></div>
        <div className="cx2-k"><small>Active days</small><b className="cx2-num">{days.length}</b><span>{monthStats.total} trade{monthStats.total === 1 ? "" : "s"} logged</span></div>
        <div className="cx2-k"><small>Win / Loss / B·E</small><b className="cx2-num cx2-wl"><i className="is-gain">{winDays}</i><u>/</u><i className="is-loss">{lossDays}</i><u>/</u><i className="is-accent">{beDays}</i></b><span>{days.length ? `${Math.round(winDays / days.length * 100)}% winning days` : "—"}</span></div>
      </div>
      <div className="cx2-spark"><small>Cumulative month P&amp;L</small>{spark.length > 1 ? <ResponsiveContainer width="100%" height={84} debounce={100}><AreaChart data={spark} margin={{ top: 8, right: 6, bottom: 4, left: 6 }}><defs><linearGradient id="cx2Spark" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={sparkTone} stopOpacity={.28}/><stop offset="100%" stopColor={sparkTone} stopOpacity={0}/></linearGradient></defs><XAxis dataKey="day" hide/><YAxis hide domain={["dataMin", "dataMax"]}/><ReferenceLine y={0} stroke="var(--border)" strokeDasharray="3 4"/><Area {...getChartAnimation("line")} type="linear" dataKey="value" stroke={sparkTone} strokeWidth={2.4} fill="url(#cx2Spark)" dot={(props) => props.payload.traded ? <circle key={props.index} cx={props.cx} cy={props.cy} r={3.6} fill="var(--surface)" stroke={sparkTone} strokeWidth={2}/> : <g key={props.index}/>}/></AreaChart></ResponsiveContainer> : <div className="cx2-spark-empty">No days to plot yet.</div>}</div>
    </section>
    <div className="cx2-main">
      <section className="cx2-card cx2-cal">
        <div className="cx2-tb">
          <div className="cx2-nav"><button type="button" aria-label="Previous month" onClick={() => setMonthCursor(new Date(year, month - 1, 1))}><ChevronLeft size={16} strokeWidth={2.4}/></button><b>{MONTH_NAMES[month]} {year}</b><button type="button" aria-label="Next month" onClick={() => setMonthCursor(new Date(year, month + 1, 1))}><ChevronRight size={16} strokeWidth={2.4}/></button><button type="button" className="cx2-this" onClick={() => setMonthCursor(new Date(new Date().getFullYear(), new Date().getMonth(), 1))}>This month</button></div>
          <div className="cx2-leg"><span><i className="is-gain"/>Profit</span><span><i className="is-loss"/>Loss</span><span><i className="is-ring"/>Today</span></div>
        </div>
        <div className="cx2-wd" aria-hidden="true">{displayWeekdays().map((day) => <span key={day}>{day}</span>)}<span>Week</span></div>
        <div className="cx2-grid" role="grid" aria-label={`${MONTH_NAMES[month]} ${year} calendar`}>
          {weeks.map((week, weekIndex) => <React.Fragment key={`w${weekIndex}`}>
            {week.map((cell, dayIndex) => {
              if (!cell) return <div className="cx2-d is-out" key={`o${weekIndex}-${dayIndex}`} aria-hidden="true"/>;
              const traded = cell.count > 0, cash = cell.cashCount > 0;
              const kind = traded ? (cell.pnl > 0 ? "is-gain" : cell.pnl < 0 ? "is-loss" : "is-flat") : "";
              const heat = traded ? Math.round(10 + Math.min(1, Math.abs(cell.pnl) / monthMax) * 20) : 0;
              return <button type="button" role="gridcell" key={cell.iso} className={`cx2-d ${kind} ${cell.iso === today ? "is-today" : ""} ${cell.iso === selected ? "is-sel" : ""} ${cell.iso > today ? "is-fut" : ""}`} style={traded ? { "--cx2-h": `${heat}%` } : undefined} aria-pressed={cell.iso === selected} aria-label={`${label(cell.iso)}${traded ? `, ${fmtMoney(cell.pnl)}, ${cell.count} trade${cell.count === 1 ? "" : "s"}` : ""}`} onClick={() => setSelected(cell.iso)} onDoubleClick={() => (traded || cash) && onDayClick(cell.iso)}>
                <b>{cell.day}</b>{cell.iso === today && <em className="cx2-td">Today</em>}
                {traded ? <><span className="cx2-v"><strong className={`cx2-num ${tone(cell.pnl)}`}>{short(cell.pnl)}</strong><span>{cell.count} trade{cell.count === 1 ? "" : "s"}</span></span><i className="cx2-bar"><s data-chart-fill="horizontal" style={{ width: `${Math.max(18, Math.abs(cell.pnl) / monthMax * 100)}%` }}/></i></> : cash ? <span className="cx2-v"><strong className="cx2-num">{short(cell.cash)}</strong><span>Cash movement</span></span> : null}
              </button>;
            })}
            {(() => { const snap = snapshots[weekIndex] || { pnl: 0, count: 0, winRate: 0 }; const upcoming = !snap.count && week.every((cell) => !cell || cell.iso > today); return <div key={`wk${weekIndex}`} className={`cx2-w ${snap.count ? (snap.pnl > 0 ? "is-gain" : snap.pnl < 0 ? "is-loss" : "") : ""}`}><small>Week {weekIndex + 1}</small><strong className={`cx2-num ${tone(snap.pnl)}`}>{snap.count ? pct(snap.pnl) : upcoming ? "—" : "0.00%"}</strong><i className="cx2-bar"><s data-chart-fill="horizontal" style={{ width: `${snap.count && base ? Math.max(10, Math.min(100, Math.abs(snap.pnl / base * 100) * 4)) : 0}%` }}/></i><span>{snap.count ? `${snap.count} day${snap.count === 1 ? "" : "s"} · ${Math.round(snap.winRate)}% win` : upcoming ? "Upcoming" : "Quiet week"}</span></div>; })()}
          </React.Fragment>)}
        </div>
        {focus && (focus.count || focus.cashCount ? <div className="cx2-f is-on"><div className="cx2-fd"><small>{label(focus.iso)}</small><b className={`cx2-num ${tone(focus.count ? focus.pnl : focus.cash)}`}>{fmtMoney(focus.count ? focus.pnl : focus.cash)}</b></div><div className="cx2-fs"><span><small>Trades</small><b>{focus.count}</b></span><span><small>Return</small><b className={tone(focus.pnl)}>{focus.count ? pct(focus.pnl) : "—"}</b></span><span><small>vs month net</small><b>{focus.count && monthStats.netPnl ? `${Math.round(Math.abs(focus.pnl / monthStats.netPnl * 100))}%` : "—"}</b></span></div><button type="button" className="cx2-link" onClick={() => onDayClick(focus.iso)}>Open day details <ArrowRight size={14} aria-hidden="true"/></button></div>
          : <div className="cx2-f"><div className="cx2-fd"><small>{label(focus.iso)}</small><b>{focus.iso === today ? "Today" : focus.iso > today ? "Upcoming" : "No trades"}</b></div><p>{focus.iso > today ? "Nothing to review yet." : focus.iso === today ? "No trades logged yet today. Plan the session with a premarket trade plan." : "No trades were opened on this day."}</p></div>)}
      </section>
      <aside className="cx2-card cx2-in" aria-label="Calendar performance insights">
        <div className="cx2-ih"><div><h3>Performance insights</h3><small>{view === "daily" ? "Performance by day of week" : `${periodRows.length} ${view === "weekly" ? "week" : "month"}${periodRows.length === 1 ? "" : "s"}`}</small></div><div className="cx2-seg" role="group" aria-label="Performance period">{[["daily", "Daily"], ["weekly", "Weekly"], ["monthly", "Monthly"]].map(([id, text]) => <button key={id} type="button" aria-pressed={view === id} className={view === id ? "is-on" : ""} onClick={() => setInsightView(id)}>{text}</button>)}</div></div>
        <div className="cx2-ib">{!insightRows.length ? <div className="cx2-empty">No data yet.</div> : view === "daily"
          ? <div className="cx2-dw">{dowRows.map((row) => <div className="cx2-dr" key={row.label}><b>{row.label}</b><div className="cx2-trk">{row.count > 0 && <s data-chart-fill="horizontal" className={row.pnl >= 0 ? "is-gain" : "is-loss"} style={{ width: `${Math.max(4, Math.abs(row.pnl) / dowMax * 100)}%` }}/>}</div><span className={tone(row.pnl)}>{row.count ? fmtMoney(row.pnl) : "No trades"}</span><small>{row.count ? `${Math.round(row.winRate)}% WR · ${row.count} tr` : ""}</small></div>)}</div>
          : <><div className="cx2-t" role="table"><div className="cx2-th" role="row"><span>{view === "weekly" ? "Week" : "Month"}</span><span>Net P&amp;L</span><span>% Gain</span><span>Trades</span><span>Win rate</span><span>Result</span></div>{recentRows.map((row) => <div className="cx2-tr" role="row" key={row.key}><b>{row.label}</b><span className={tone(row.pnl)}>{fmtMoney(row.pnl)}</span><em className={row.pctGain < 0 ? "is-loss" : "is-gain"}>{row.pctGain >= 0 ? "+" : "−"}{Math.abs(row.pctGain).toFixed(2)}%</em><span className="cx2-tn">{row.count}</span><span className="cx2-wr"><i><s data-chart-fill="horizontal" className={row.winRate >= 50 ? "is-gain" : "is-warn"} style={{ width: `${row.winRate}%` }}/></i>{Math.round(row.winRate)}%</span><u className={row.pnl >= 0 ? "is-gain" : "is-loss"}>{row.pnl >= 0 ? "Profit" : "Loss"}</u></div>)}</div>
            <div className="cx2-cap">Net P&amp;L</div><div className="cx2-bars"><ResponsiveContainer width="100%" height={150} debounce={100}><BarChart data={chartRows} margin={{ top: 6, right: 4, bottom: 0, left: 4 }}><XAxis dataKey="short" tickLine={false} axisLine={false} tick={{ fill: "var(--muted)", fontSize: 12 }}/><YAxis hide/><ReferenceLine y={0} stroke="var(--border)"/><Tooltip cursor={{ fill: "var(--raised)" }} content={<CxBarTip/>}/><Bar {...getChartAnimation("bar")} dataKey="pnl" radius={[7, 7, 7, 7]} maxBarSize={46}>{chartRows.map((row) => <Cell key={row.key} fill={row.pnl >= 0 ? "var(--tj-green)" : "var(--loss)"}/>)}</Bar></BarChart></ResponsiveContainer></div></>}
        </div>
        <div className={`cx2-if n${foot.length}`}>{foot.map(([title, row]) => <div key={title}><small>{title}</small><b className={tone(row?.pnl)}>{row ? (view === "daily" && title.includes("day") ? { Mon: "Monday", Tue: "Tuesday", Wed: "Wednesday", Thu: "Thursday", Fri: "Friday", Sat: "Saturday", Sun: "Sunday" }[row.label] || row.label : fmtMoney(row.pnl)) : "—"}</b><span>{row ? (view === "daily" ? `${fmtMoney(row.pnl)} · ${Math.round(row.winRate)}% WR` : row.label) : ""}</span></div>)}</div>
      </aside>
    </div>
    <CalendarPerformanceNarrative view={view} trades={account.trades} cap={cap} balance={base}/>
  </div>;
}

function CalendarPage({ account, monthCursor, setMonthCursor, onDayClick }) {
  const [insightView, setInsightView] = usePageState('calendar', 'tj-nav-insightView', "daily");
  if (CALENDAR_V2) return <DesktopCalendarV2 account={account} monthCursor={monthCursor} setMonthCursor={setMonthCursor} onDayClick={onDayClick} insightView={insightView} setInsightView={setInsightView}/>;
  return (
    <div className="tj-calendar-page">
      <div className="tj-calendar-workspace">
        <AttachedPnlCalendar account={account} monthCursor={monthCursor} setMonthCursor={setMonthCursor} onDayClick={onDayClick} className="tj-main-attached-calendar"/>
        <aside className="tj-calendar-insights" aria-label="Calendar performance insights">
          <div className="tj-calendar-insights-head"><div><strong>Performance insights</strong></div><nav aria-label="Performance period"><button type="button" className={insightView === "daily" ? "tj-calendar-insight-active" : ""} onClick={() => setInsightView("daily")}>Daily</button><button type="button" className={insightView === "weekly" ? "tj-calendar-insight-active" : ""} onClick={() => setInsightView("weekly")}>Weekly</button><button type="button" className={insightView === "monthly" ? "tj-calendar-insight-active" : ""} onClick={() => setInsightView("monthly")}>Monthly</button></nav></div>
          <section className="tj-calendar-insight-section tj-view-transition" key={insightView}>
            {insightView === "monthly" && <PerformanceTable title="Monthly Performance" unitLabel="month" rows={computeMonthlyPerformance(closedTrades(account.trades), account.breakevenCap, account.balance)} />}
            {insightView === "weekly" && <PerformanceTable title="Weekly Performance" unitLabel="week" rows={computeWeeklyPerformanceAll(closedTrades(account.trades), account.breakevenCap, account.balance)} />}
            {insightView === "daily" && <DailyPerformanceView trades={account.trades} cap={account.breakevenCap} />}
          </section>
        </aside>
      </div>
      <CalendarPerformanceNarrative view={insightView} trades={account.trades} cap={account.breakevenCap} balance={account.balance} />
    </div>
  );
}

/* =============================== PSYCHOLOGY ============================= */

const PSYCHOLOGY_V2 = true;

function PsychologyPage({ account, challenge }) {
  const trades = closedTrades(account.trades);
  const data = useMemo(() => psychologyMetrics(trades, account.breakevenCap), [account.trades, account.breakevenCap]);
  const riskStats = useMemo(() => computeStats(trades, account.breakevenCap), [account.trades, account.breakevenCap]);
  const percentage = value => value == null ? "—" : `${value.toFixed(0)}%`;
  const topMistake = data.mistakes[0];
  const [reviewOpen, setReviewOpen] = useState(false);
  const [exitReviewOpen, setExitReviewOpen] = useState(false);
  const reviewTrades = topMistake ? trades.filter(trade => trade.mistakes?.includes(topMistake.name)) : [];
  const [phone, setPhone] = useState(() => window.matchMedia(MOBILE_MEDIA).matches);
  useEffect(() => { const media = window.matchMedia(MOBILE_MEDIA); const update = () => setPhone(media.matches); media.addEventListener('change', update); return () => media.removeEventListener('change', update); }, []);
  const reviewModal = reviewOpen && <Modal title={`Review ${topMistake?.name || "mistakes"}`} onClose={() => setReviewOpen(false)} centered className="tj-psychology-review-modal"><p className="tj-muted-txt">{reviewTrades.length} trades with this mistake tag. Review the notes and process, not only the result.</p><div className="tj-psychology-review-trades">{reviewTrades.map(trade => <article key={trade.id}><header><strong>{trade.asset || trade.instrument || trade.symbol || "Trade"}</strong><span>{formatDate(trade.date)}</span><b className={Number(trade.pnl) >= 0 ? "tj-green" : "tj-red"}>{fmtMoney(trade.pnl)}</b></header><small>{trade.moodBefore || "No entry mood"} → {trade.moodAfter || "No exit mood"}</small><p>{trade.context || trade.notes || trade.note || "No notes saved for this trade."}</p></article>)}</div></Modal>;
  if (phone) {
    const insights = psychologyInsightsData(account);
    return <><MobilePsychologyLab data={data} money={fmtMoney} moneyShort={fmtMoneyShort} risk={riskInsightsData(account, trades, riskStats)} riskStats={riskStats} insights={insights} briefing={insights.trades.length ? journalBriefingData({ account, trades:insights.trades, stats:insights.stats, bestTag:insights.bestTag, bestSession:insights.bestSession, challenge }) : null} formatRatio={formatRatio} onOpenReview={() => setReviewOpen(true)}/>{reviewModal}</>;
  }
  if (PSYCHOLOGY_V2) {
    const insights = psychologyInsightsData(account);
    const briefing = insights.trades.length ? journalBriefingData({ account, trades:insights.trades, stats:insights.stats, bestTag:insights.bestTag, bestSession:insights.bestSession, challenge }) : null;
    const ordered = [...trades].sort((a, b) => `${a.date}${a.time || ""}`.localeCompare(`${b.date}${b.time || ""}`));
    const exitTrades = ordered.filter(trade => Number(trade.rr) < 1);
    const exitModal = exitReviewOpen && <Modal title="Review exits" onClose={() => setExitReviewOpen(false)} centered className="tj-psychology-review-modal"><p className="tj-muted-txt">{exitTrades.length} trades closed below 1R. Check where the exit and the invalidation sat against the plan.</p><div className="tj-psychology-review-trades">{exitTrades.map(trade => <article key={trade.id}><header><strong>{trade.asset || trade.instrument || trade.symbol || "Trade"}</strong><span>{formatDate(trade.date)}</span><b className={Number(trade.pnl) >= 0 ? "tj-green" : "tj-red"}>{fmtMoney(trade.pnl)}</b></header><small>{Number(trade.rr || 0).toFixed(2)}R · {trade.moodBefore || "No entry mood"} → {trade.moodAfter || "No exit mood"}</small><p>{trade.context || trade.notes || trade.note || "No notes saved for this trade."}</p></article>)}</div></Modal>;
    return <><DesktopPsychologyV2 data={data} trades={ordered} account={account} risk={riskInsightsData(account, trades, riskStats)} riskStats={riskStats} insights={insights} briefing={briefing} money={fmtMoney} moneyShort={fmtMoneyShort} formatRatio={formatRatio} onOpenReview={() => setReviewOpen(true)} onReviewExits={() => setExitReviewOpen(true)}/>{reviewModal}{exitModal}</>;
  }
  const head = (title, note, badge) => <div className="tj-panel-head"><div><span>{title}</span><small>{note}</small></div>{badge && <small className="tj-pill">{badge}</small>}</div>;
  return <div className="tj-psychology-workspace tj-psychology-organized">
    <Card className="tj-psychology-hero"><div><span>BEHAVIORAL JOURNAL</span><h2>Psychology Lab</h2><p>See which emotional states support clean execution, where mistakes cluster, and what deserves a closer review.</p></div><div className="tj-psychology-score"><div className="tj-psychology-clean-ring" style={{background:`conic-gradient(var(--tj-purple) ${data.cleanRate || 0}%, var(--tj-border) 0)`}}><strong>{percentage(data.cleanRate)}</strong></div><div><small>VERIFIED CLEAN EXECUTION</small><span>{data.clean} of {data.total} trades with mood, all saved rules checked, and no mistake tag.</span></div></div></Card>
    <div className="tj-psychology-summary">
      <Card><small>MOOD COVERAGE</small><strong>{percentage(data.coverage)}</strong><span>{data.tagged} of {data.total} trades tagged</span></Card>
      <Card><small>MISTAKE TAG RATE</small><strong>{percentage(data.mistakeRate)}</strong><span>{data.mistakeTrades} trades with a mistake tag</span></Card>
      <Card><small>LEADING STATE · 3+ TRADES</small><strong className="tj-green">{data.leading?.mood || "Not enough data"}</strong><span>{data.leading ? `${percentage(data.leading.winRate)} win rate across ${data.leading.count} trades` : "At least 3 trades in one state required"}</span></Card>
      <Card><small>TOP MISTAKE</small><strong className="tj-red">{topMistake?.name || "None recorded"}</strong><span>{topMistake ? `${topMistake.count} tagged trades` : "No mistake tags saved"}</span></Card>
    </div>
    <div className="tj-psychology-diagnostics">
      <Card className="tj-psychology-diagnostic">{head("Emotion × Rule Adherence", "Which pre-entry states keep the plan intact.", `${data.moodRows.length} states`)}<div className="tj-psychology-rule-list">{data.moodRows.length ? data.moodRows.map(mood => <div key={mood.mood}><div><strong>{mood.mood}</strong><small>{mood.evaluated} trade{mood.evaluated === 1 ? "" : "s"} evaluated</small></div><b className="tj-green">{percentage(mood.adherence)}</b><i><em data-chart-fill="horizontal" style={{width:`${mood.adherence || 0}%`}}/></i></div>) : <p className="tj-muted-txt">Log moods and rule checks to see this.</p>}</div><div className="tj-psychology-stat-line"><small>Overall rule adherence</small><strong>{percentage(data.overallAdherence)}</strong></div></Card>
      <Card className="tj-psychology-diagnostic">{head("State Shifts", "What changes between entry and exit.", `${data.changed}/${data.statePairs} changed`)}<div className="tj-psychology-shift-list">{data.shifts.length ? data.shifts.map(shift => <div key={shift.label}><strong>{shift.label}</strong><span><small>{shift.count} trade{shift.count === 1 ? "" : "s"}</small><b className={shift.pnl >= 0 ? "tj-green" : "tj-red"}>{fmtMoney(shift.pnl)}</b></span></div>) : <p className="tj-muted-txt">{data.statePairs ? "No mood shifts recorded." : "Log both entry and exit moods to compare."}</p>}</div><div className="tj-psychology-stat-line"><small>Stable state through execution</small><strong>{percentage(data.stableRate)}</strong></div></Card>
      <Card className="tj-psychology-diagnostic">{head("After-Loss Recovery", "How the next trade behaves after a losing result.", `${data.recoveryCount} next trades`)}<div className="tj-psychology-stat-line"><small>Next-trade win rate</small><strong>{percentage(data.recoveryWinRate)}</strong></div><div className="tj-psychology-stat-line"><small>No mistake tagged</small><strong>{percentage(data.recoveryCleanRate)}</strong></div><div className="tj-psychology-stat-line"><small>Average next P&L</small><strong className={data.recoveryPnl >= 0 ? "tj-green" : "tj-red"}>{data.recoveryPnl == null ? "—" : fmtMoney(data.recoveryPnl)}</strong></div><p className="tj-psychology-reset-note">Use a short reset before the next entry: name the loss, re-check the setup, then decide.</p></Card>
    </div>
    <div className="tj-psychology-main">
      <Card className="tj-psychology-emotions">{head("Win Rate by Emotion", "How your pre-entry state is showing up in outcomes.", `${data.moodRows.length} states`)}{data.moodRows.length ? <div className="tj-mood-list">{data.moodRows.map(mood => <div key={mood.mood} className="tj-psychology-mood-row"><div className="tj-mood-header"><strong>{mood.mood}</strong><strong className={wrColorClass(mood.winRate)}>{percentage(mood.winRate)}</strong></div><div className="tj-bar-track"><div data-chart-fill="horizontal" className={`tj-bar-fill ${wrBarClass(mood.winRate)}`} style={{width:`${mood.winRate}%`}}/></div><div className="tj-psychology-mood-meta"><span>{mood.count} trades</span><strong className={mood.pnl >= 0 ? "tj-green" : "tj-red"}>{fmtMoney(mood.pnl)}</strong></div></div>)}</div> : <div className="tj-empty">Log trades with a mood to see this.</div>}</Card>
      <Card className="tj-psychology-read">{head("Next Review", "One useful action from your current journal sample.")}<Brain size={17} className="tj-purple-txt"/><div className="tj-psychology-callout"><strong>{topMistake ? `Review ${topMistake.name}` : data.evaluated ? "Protect your clean process" : "Build your behavioral baseline"}</strong><span>{topMistake ? `${topMistake.count} trades carry this tag. Read those notes for the moment the plan changed.` : "Record mood before and after the trade, complete your rule checks, and review the result."}</span>{topMistake && <button type="button" className="tj-psychology-review-link" onClick={() => setReviewOpen(true)}>Open the {topMistake.count} trades →</button>}</div><p className="tj-psychology-reset-note">{data.overallAdherence == null ? "Save rule checks to measure process adherence independently of profit." : `Your saved rule adherence is ${percentage(data.overallAdherence)}. Keep checking the plan before entry, not after the result.`}</p></Card>
    </div>
    <Card className="tj-psychology-mistakes">{head("Mistake Patterns", "Where execution is drifting from the plan.", `${data.mistakes.length} patterns`)}{data.mistakes.length ? <div className="tj-psychology-mistake-grid">{data.mistakes.map(mistake => <div key={mistake.name}><header><strong>{mistake.name}</strong><span>{mistake.count}</span></header><i><b data-chart-fill="horizontal" style={{width:`${mistake.share}%`}}/></i><small>{percentage(mistake.share)} of all trades</small></div>)}</div> : <div className="tj-empty">No mistakes recorded. Keep tagging trades to protect the clean baseline.</div>}</Card>
    <RiskManagementInsightsView account={account} trades={trades} stats={riskStats}/>
    {reviewModal}
    <section className="tj-psychology-intelligence"><div className="tj-panel-head"><div><span>Journal Intelligence</span><small>Your existing journal briefing, edge analysis, and next steps—together in one place.</small></div><Brain size={18} className="tj-purple-txt"/></div><PsychologyInsightsSection account={account} challenge={challenge}/></section>
  </div>;
}

/* ========================= PSYCHOLOGY INSIGHTS ========================== */

function journalBriefingData({ account, trades, stats, bestTag, bestSession, challenge }) {
  const guardrails = accountGuardrails(account, trades);
  const averageRR = trades.reduce((sum, trade) => sum + (Number(trade.rr) || 0), 0) / trades.length;
  const sortedTrades = [...trades].sort((a, b) => `${a.date}${a.time || ""}`.localeCompare(`${b.date}${b.time || ""}`));
  let peak = Number(account.balance) || 0; let equity = peak; let maxDrawdown = 0;
  sortedTrades.forEach((trade) => { equity += Number(trade.pnl) || 0; peak = Math.max(peak, equity); maxDrawdown = Math.max(maxDrawdown, peak - equity); });
  const drawdownPct = peak ? maxDrawdown / peak * 100 : 0;
  const dailyPnl = Object.values(trades.reduce((map, trade) => { map[trade.date] = (map[trade.date] || 0) + Number(trade.pnl || 0); return map; }, {}));
  const bestDay = Math.max(...dailyPnl); const worstDay = Math.min(...dailyPnl);
  const financeOn = true; // Finance is always on; it no longer has an account-level switch.
  const finance = financeOn ? financeTotals(account) : null;
  const challengeOn = isChallengeEnabled(account);
  const passedLevels = challengeOn && !challenge?.loading ? Object.values(challenge?.state?.statuses || {}).filter((status) => status === "Pass").length : 0;
  const challengeLevelCount = buildChallengePlan(account.balance, challenge?.state?.automation?.mode || "risk", challenge?.state?.automation?.levelCount).length;
  const activeLevel = challengeOn && !challenge?.loading ? clamp(Number(challenge?.state?.activeLevel) || 1, 1, challengeLevelCount) : 1;
  const goalProgress = guardrails.monthlyGoal ? Math.max(0, guardrails.monthlyPnl) / guardrails.monthlyGoal * 100 : 0;
  const yearProgress = guardrails.yearlyGoal ? Math.max(0, guardrails.yearlyPnl) / guardrails.yearlyGoal * 100 : 0;
  const nextFocus = guardrails.tradeEntryLocked
    ? "A loss guardrail is currently reached. Pause new risk until the reset window opens and review the trades that consumed the limit."
    : stats.bestLossStreak >= 3
      ? `The main execution risk is the ${stats.bestLossStreak}-trade losing run. Reduce frequency after consecutive losses instead of trying to recover the result immediately.`
      : averageRR < 1
        ? `Average reward is ${averageRR.toFixed(2)}R. Improve exits or reduce invalidation distance before increasing position size.`
        : `Risk posture is stable. Keep position sizing consistent and prioritize the conditions behind ${bestSession?.session || "your strongest session"}.`;

  const sections = [
    { key:'performance', className:'tj-insight-card-performance', show:true, label:<>PERFORMANCE QUALITY</>, title:<>{stats.netPnl >= 0 ? "The journal is profitable, but quality matters more than the total." : "The journal is under pressure and needs selective recovery."}</>, body:<>{stats.wins} wins, {stats.losses} losses and {stats.be} breakeven trade{stats.be === 1 ? "" : "s"} produced <b className={stats.netPnl >= 0 ? "tj-green" : "tj-red"}>{fmtMoney(stats.netPnl)}</b>. Best day: <b className="tj-green">{fmtMoney(bestDay)}</b>; worst day: <b className="tj-red">{fmtMoney(worstDay)}</b>. The current recovery rate after a loss is {stats.recovery.toFixed(0)}%.</> },
    { key:'edge', className:'tj-insight-card-edge', show:true, label:<>EXECUTION EDGE</>, title:<>{bestSession ? `${bestSession.session} is the strongest execution window.` : "Session data needs a larger sample."}</>, body:<>{bestSession ? <><b>{bestSession.session}</b> has returned <b className="tj-green">{fmtMoney(bestSession.netPnl)}</b> from {bestSession.count} trades at {bestSession.winRate.toFixed(0)}% win rate. </> : null}{bestTag ? <><b>{bestTag.tag}</b> is the strongest tagged setup at <b className="tj-green">{fmtMoney(bestTag.netPnl)}</b> across {bestTag.count} trades. </> : "Tag setups and sessions to isolate the repeatable edge. "}Best winning run: {stats.bestWinStreak} trades; maximum losing run: {stats.bestLossStreak} trades.</> },
    { key:'goals', className:'tj-insight-card-goals', show:true, label:<>RISK &amp; GOALS</>, title:<>{guardrails.tradeEntryLocked ? "Risk limit reached — trading is paused." : guardrails.enabled ? "Goals and guardrails are actively monitoring the account." : "No account goals or loss caps are enabled."}</>, body:<>{guardrails.monthlyGoal ? <>Monthly goal: <b>{fmtMoney(guardrails.monthlyGoal)}</b>; current month: <b className={guardrails.monthlyPnl >= 0 ? "tj-green" : "tj-red"}>{fmtMoney(guardrails.monthlyPnl)}</b> ({goalProgress.toFixed(0)}% complete). </> : "No monthly profit target is set. "}{guardrails.yearlyGoal ? <>Yearly goal progress is {yearProgress.toFixed(0)}%. </> : null}{guardrails.dailyLossCap ? <>Daily loss buffer: <b>{fmtMoney(Math.max(0, guardrails.dailyLossCap + Math.min(0, guardrails.dailyPnl)))}</b> remaining. </> : "No daily loss cap is set. "}{guardrails.monthlyLossCap ? <>Monthly buffer: <b>{fmtMoney(Math.max(0, guardrails.monthlyLossCap + Math.min(0, guardrails.monthlyPnl)))}</b> remaining.</> : null}</> },
    { key:'challenge', className:'tj-insight-card-challenge', show:challengeOn, label:<>CHALLENGE STATUS</>, title:<>{challenge?.loading ? "Challenge progress is loading." : `Level ${activeLevel} is the current challenge focus.`}</>, body:<>Challenge mode uses this account's balance of <b>{fmtMoney(account.balance)}</b>. {challenge?.loading ? "Progress will appear when the challenge record is ready." : <>{passedLevels} of {challengeLevelCount} levels have passed. Keep trade risk aligned with the current level rather than using the journal's strongest historic result as a sizing signal.</>}</> },
    { key:'finance', className:'tj-insight-card-finance', show:financeOn, label:<>CAPITAL &amp; FINANCE</>, title:<>{finance?.savings > 0 ? "Trading capital and savings are being tracked separately." : "Finance tracking is active for this account."}</>, body:<>Live trading capital is <b>{fmtMoney(finance?.tradingBalance)}</b>; savings total <b>{fmtMoney(finance?.savings)}</b>; combined capital is <b className="tj-green">{fmtMoney(finance?.totalCapital)}</b>. Deposits total {fmtMoney(finance?.deposits)} and withdrawals total {fmtMoney(finance?.withdrawals)}. Trading P&amp;L remains separate from cash movements.</> },
    { key:'discipline', className:'tj-insight-card-discipline', show:!challengeOn, label:<>PROCESS DISCIPLINE</>, title:<>{stats.consistency >= 70 ? "Your execution is becoming more consistent." : "Consistency needs more attention than the result."}</>, body:<>Your consistency score is <b className={stats.consistency >= 70 ? "tj-green" : "tj-amber-txt"}>{stats.consistency.toFixed(0)}%</b>. Best winning run: <b>{stats.bestWinStreak} trades</b>; maximum losing run: <b>{stats.bestLossStreak} trades</b>. Keep size and setup selection stable through the next sample.</> },
    { key:'focus', className:'tj-local-briefing-focus', show:true, label:<>NEXT FOCUS</>, title:<>Use the evidence before the next trade.</>, body:<>{nextFocus}</> },
  ].filter(section => section.show);
  return { averageRR, drawdownPct, maxDrawdown, sections };
}

function JournalPerformanceBriefing({ account, trades, stats, bestTag, bestSession, challenge }) {
  if (!trades.length) return <Card className="tj-local-briefing"><div className="tj-empty">Log trades to build your detailed performance briefing.</div></Card>;
  const { averageRR, drawdownPct, maxDrawdown, sections } = journalBriefingData({ account, trades, stats, bestTag, bestSession, challenge });
  return <Card className="tj-local-briefing">
    <div className="tj-local-briefing-head"><div><h2>Your journal, risk plan, and capital in one read</h2></div><div className={`tj-local-briefing-result ${stats.netPnl >= 0 ? "tj-green" : "tj-red"}`}><small>NET JOURNAL RESULT</small><strong>{fmtMoney(stats.netPnl)}</strong><span>{stats.total} trades · {stats.winRate.toFixed(0)}% win rate</span></div></div>
    <div className="tj-local-briefing-metrics"><section className="tj-insight-metric-profit"><small>PROFIT FACTOR</small><strong>{formatRatio(stats.profitFactor)}</strong><span>{formatRatio(stats.avgWinLoss)} average win/loss</span></section><section className="tj-insight-metric-expectancy"><small>EXPECTANCY</small><strong className={stats.netPnl >= 0 ? "tj-green" : "tj-red"}>{fmtMoney(stats.netPnl / stats.total)}</strong><span>Expected result per trade</span></section><section className="tj-insight-metric-rr"><small>AVERAGE RISK / REWARD</small><strong className="tj-purple-txt">{averageRR.toFixed(2)}R</strong><span>Across the full journal</span></section><section className="tj-insight-metric-drawdown"><small>MAX DRAWDOWN</small><strong className="tj-red">-{drawdownPct.toFixed(2)}%</strong><span>{fmtMoney(-maxDrawdown)} peak to floor</span></section></div>
    <div className="tj-local-briefing-grid">{sections.map(section => <section className={section.className} key={section.key}><span>{section.label}</span><h3>{section.title}</h3><p>{section.body}</p></section>)}</div>
  </Card>;
}

function psychologyInsightsData(account) {
  const trades = closedTrades(account.trades);
  const cap = account.breakevenCap;
  const stats = computeStats(trades, cap);
  const tagMap = Object.create(null);
  trades.forEach((t) => {
    const tag = entryTypeKey(t);
    if (!tag) return;
    if (!tagMap[tag]) tagMap[tag] = { id:tag, tag:entryTypeLabel(t), count: 0, netPnl: 0, wins: 0 };
    tagMap[tag].count++; tagMap[tag].netPnl += Number(t.pnl) || 0;
    if (classify(t.pnl, cap) === "win") tagMap[tag].wins++;
  });
  const tagStats = Object.values(tagMap).map((t) => ({ ...t, winRate: (t.wins / t.count) * 100 }));
  const bestTag = tagStats.slice().sort((a, b) => b.netPnl - a.netPnl)[0];

  const sessionMap = {};
  trades.forEach((t) => {
    const session = t.entrySession || t.session;
    if (!session) return;
    if (!sessionMap[session]) sessionMap[session] = { session, count: 0, netPnl: 0, wins: 0 };
    sessionMap[session].count++; sessionMap[session].netPnl += Number(t.pnl) || 0;
    if (classify(t.pnl, cap) === "win") sessionMap[session].wins++;
  });
  const sessionStats = Object.values(sessionMap).map((s) => ({ ...s, winRate: (s.wins / s.count) * 100 }));
  const bestSession = sessionStats.slice().sort((a, b) => b.netPnl - a.netPnl)[0];

  const expectancy = trades.length ? trades.reduce((s, t) => s + (Number(t.pnl) || 0), 0) / trades.length : 0;
  const currentEquity = Number(account.balance || 0) + stats.netPnl;
  const compoundedReturn = account.balance ? stats.netPnl / account.balance * 100 : 0;
  return { trades, stats, bestTag, bestSession, expectancy, currentEquity, compoundedReturn };
}

function PsychologyInsightsSection({ account, challenge }) {
  const { trades, stats, bestTag, bestSession, expectancy, currentEquity, compoundedReturn } = psychologyInsightsData(account);
  return (
    <div className="tj-insights-workspace">
      <Card className="tj-insights-hero">
        <div className="tj-insights-hero-copy"><span>INSIGHT · JOURNAL INTELLIGENCE</span><h2>Edge Optimization</h2><p>Turn real execution history into clearer decisions on risk, growth, and where discipline needs tightening.</p><div className="tj-insights-pills"><i>{bestSession ? `${bestSession.session} is the strongest session` : "Build a session sample"}</i><i>{bestTag ? `${bestTag.tag} is the strongest tagged setup` : "Tag entry models to find the edge"}</i><i>{fmtMoney(expectancy)} expectancy per trade</i></div></div>
        <div className="tj-insights-return"><small>COMPOUNDED RETURN</small><strong className={compoundedReturn >= 0 ? "tj-green" : "tj-red"}>{compoundedReturn >= 0 ? "+" : ""}{compoundedReturn.toFixed(2)}%</strong><span>{fmtMoney(currentEquity)} live balance</span></div>
      </Card>
      <JournalPerformanceBriefing account={account} trades={trades} stats={stats} bestTag={bestTag} bestSession={bestSession} challenge={challenge} />
    </div>
  );
}

const MOCK_HOLIDAYS = [
  { date: "Aug 25", country: "UK", name: "Summer Bank Holiday" },
  { date: "Sep 1", country: "US/CA", name: "Labor Day" },
  { date: "Oct 13", country: "US/CA", name: "Thanksgiving (CA) / Columbus Day (US)" },
  { date: "Nov 11", country: "US", name: "Veterans Day" },
];

const DOW_FULL = ["SUNDAY", "MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY"];

const WEEK_LABELS = { "-1": "Last Week", "0": "This Week", "1": "Next Week" };

const NEWS_CURRENCY_FLAGS = { USD:"🇺🇸", EUR:"🇪🇺", GBP:"🇬🇧", JPY:"🇯🇵", AUD:"🇦🇺", CAD:"🇨🇦", CHF:"🇨🇭", NZD:"🇳🇿" };

const NEWS_EVENT_CATEGORIES = ["Inflation", "Employment", "Central banks & rates", "Economic growth", "Trade", "Government & bonds", "Consumer & housing", "Energy & commodities", "Other"];

const newsEventCategory = (event) => {
  const label = `${event.title || ""} ${event.currency || ""}`.toLowerCase();
  if (/inflation|cpi|ppi|price index/.test(label)) return "Inflation";
  if (/employment|unemployment|jobless|payroll|earnings/.test(label)) return "Employment";
  if (/ecb|fed|boe|bank of|interest rate|monetary policy|central bank/.test(label)) return "Central banks & rates";
  if (/gdp|pmi|manufactur|industrial|retail sales|growth/.test(label)) return "Economic growth";
  if (/auction|bill|bond|treasury|budget/.test(label)) return "Government & bonds";
  if (/housing|consumer|confidence|sentiment/.test(label)) return "Consumer & housing";
  if (/oil|gas|energy|commodity|crude/.test(label)) return "Energy & commodities";
  if (/trade|import|export/.test(label)) return "Trade";
  return "Other";
};

const fmtShortDate = (d) => formatDate(localDateKey(d));

// Calendar headings represent dates, not midnight timestamps in the profile zone.
const fmtLongDate = (d) => formatDate(localDateKey(d));

function newsReleaseSummary(event) {
  const label = `${event.title || ""} ${event.description || ""}`.toLowerCase();
  if (/cpi|consumer price|inflation/.test(label)) return {
    measure: "Tracks changes in consumer prices and is a key measure of inflation.",
    effect: "A result above forecast can support the currency; a lower result can weigh on it.",
    why: "Inflation helps shape central-bank rate expectations and market volatility.",
  };
  if (/employment|payroll|jobless|unemployment|claim/.test(label)) return {
    measure: "Reports labour-market conditions, including jobs, wages, or unemployment.",
    effect: "A stronger-than-expected labour result can support the currency.",
    why: "Employment and wage pressure influence growth and rate expectations.",
  };
  if (/gdp|growth|production|pmi|manufactur|services/.test(label)) return {
    measure: "Signals the pace of economic activity in the relevant sector or economy.",
    effect: "Markets usually react most when the result differs materially from forecast.",
    why: "Growth data can change expectations for rates, demand, and risk appetite.",
  };
  if (/rate|central bank|fomc|boe|ecb|rba|rbnz|boc/.test(label)) return {
    measure: "Communicates a central-bank decision or the conditions guiding monetary policy.",
    effect: "Unexpected policy changes or guidance can move the currency quickly.",
    why: "Interest-rate expectations are a major driver of currency pricing.",
  };
  return {
    measure: event.description || "An economic release that may affect the listed currency.",
    effect: "Markets compare the published actual with the forecast and previous result.",
    why: "A meaningful surprise can increase volatility around the release time.",
  };
}

function sameNewsEvent(left, right) {
  return !!left && !!right && left.isoDate === right.isoDate && left.currency === right.currency && left.title === right.title;
}

function NewsEventDetails({ event, feed, timezone, gmtLabel, onClose }) {
  const date = new Date(event.isoDate || event.dateKey);
  const relatedPairs = ["EUR/USD","GBP/USD","USD/JPY","AUD/USD","USD/CAD","USD/CHF","NZD/USD","GBP/JPY","EUR/GBP","AUD/JPY"].filter((pair) => event.currency === "All" || pair.split("/").includes(event.currency));
  const available = (value) => value === undefined || value === null || value === "" || value === "—" ? "Not provided" : String(value);
  return <Modal title="News release details" onClose={onClose} centered wide className="tj-news-event-modal">
    <section className="tj-news-release-heading"><span className={`tj-impactpill tj-impactpill-${event.impact}`}>{event.impact.toUpperCase()}</span><span className="tj-sesspill">{event.currency}</span><h2>{event.title}</h2><p>{date.toLocaleDateString(undefined,{weekday:"long",day:"numeric",month:"long",year:"numeric"})} · {event.time} · {timezone} {gmtLabel}</p></section>
    <div className="tj-news-release-values">{[["Actual", event.actual],["Forecast", event.forecast],["Previous", event.previous]].map(([label,value]) => <div key={label}><small>{label}</small><strong>{available(value)}</strong></div>)}</div>
    <section className="tj-news-release-specs"><h3>Release information</h3><dl><div><dt>Currency</dt><dd>{event.currency === "All" ? "All currencies" : event.currency}</dd></div><div><dt>Expected impact</dt><dd>{event.impact === "holiday" ? "Bank holiday" : `${event.impact[0].toUpperCase() + event.impact.slice(1)} impact`}</dd></div><div><dt>Calendar source</dt><dd>ForexFactory / Fair Economy · {feed.source === "live" ? "Live feed" : "Cached feed"}</dd></div>{feed.fetchedAt && <div><dt>Feed retrieved</dt><dd>{new Date(feed.fetchedAt).toLocaleString()}</dd></div>}<div><dt>Related pairs</dt><dd>{relatedPairs.join(", ") || "Not listed"}</dd></div></dl>{event.description && <p>{event.description}</p>}</section>
    <section className="tj-news-release-note"><strong>Specifications and release history</strong><p>The calendar export does not include the full source specifications, historical releases, or related stories shown on ForexFactory. “Not provided” means this feed has no value—not zero or a confirmed result. Cached figures may not reflect a newly released actual.</p><a className="tj-btn-outline" href="https://www.forexfactory.com/calendar" target="_blank" rel="noopener noreferrer">View full calendar on ForexFactory ↗</a></section>
  </Modal>;
}

function NewsEventDropdown({ event, feed, timezone, gmtLabel, onClose }) {
  const available = (value) => value === undefined || value === null || value === "" || value === "—" ? "Not provided" : String(value);
  const summary = newsReleaseSummary(event);
  return <section className="tj-news-event-dropdown" aria-label={`${event.title} details`}>
    <header><div><span className={`tj-impactpill tj-impactpill-${event.impact}`}>{event.impact.toUpperCase()}</span><strong>{event.title}</strong><small>{event.time} · {timezone} {gmtLabel}</small></div><button type="button" aria-label="Close release details" onClick={onClose}>×</button></header>
    <div className="tj-news-dropdown-values">{[["Actual", event.actual],["Forecast", event.forecast],["Previous", event.previous],["Currency", event.currency]].map(([label,value]) => <div key={label}><small>{label}</small><strong>{available(value)}</strong></div>)}</div>
    <div className="tj-news-dropdown-summary">
      <div><small>WHAT IT MEASURES</small><p>{summary.measure}</p></div>
      <div><small>USUAL MARKET EFFECT</small><p>{summary.effect}</p></div>
      <div><small>WHY TRADERS CARE</small><p>{summary.why}</p></div>
    </div>
    <footer className="tj-news-dropdown-status">Live values refresh every minute after the release. Last checked: {feed.fetchedAt ? new Date(feed.fetchedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "not yet available"}.</footer>
    <a href="https://www.forexfactory.com/calendar" target="_blank" rel="noopener noreferrer">View release on ForexFactory ↗</a>
  </section>;
}

const NEWS_V2 = true;

function NewsPage({userId}) {
  const [phone, setPhone] = useState(() => window.matchMedia(MOBILE_MEDIA).matches);
  useEffect(() => { const media = window.matchMedia(MOBILE_MEDIA), change = () => setPhone(media.matches); media.addEventListener('change', change); return () => media.removeEventListener('change', change); }, []);
  const [filters, setFilters] = useState(() => { try { return readNewsFilters(window.localStorage,userId); } catch { return readNewsFilters({getItem:()=>null},userId); } });
  const impact = filters.impact;
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [expandedNewsDays, setExpandedNewsDays] = useState({});
  const [newsCategories, setNewsCategories] = usePageState('news', 'tj-nav-categories', NEWS_EVENT_CATEGORIES);
  const [filterSaveFailed, setFilterSaveFailed] = useState(false);
  const [newsQuery, setNewsQuery] = useState("");
  const [showHolidays, setShowHolidays] = usePageState('news', 'tj-nav-showHolidays', true);
  useEffect(() => {
    try { saveNewsFilters(window.localStorage,filters,userId); setFilterSaveFailed(false); }
    catch { setFilterSaveFailed(true); }
    window.dispatchEvent(new Event("tj-news-filters-changed"));
  }, [filters]);
  const [tab, setTab] = usePageState('news', 'tj-nav-tab', "calendar");
  const [weekOffset, setWeekOffset] = usePageState('news', 'tj-nav-weekOffset', 0);
  const [monthCursor, setMonthCursor] = usePageState('news', 'tj-nav-monthCursor', null);
  const [selectedNewsDayKey, setSelectedNewsDayKey] = usePageState('news', 'tj-nav-selectedNewsDayKey', "");
  const [calendarWindow, setCalendarWindow] = usePageState('news', 'tj-nav-calendarWindow', () => ({archive:readNewsArchive(window.localStorage),results:[],loading:true,archiveSaved:true}));
  const selectedWeekKey = newsWeekKey(weekOffset);
  const loadedWeek = calendarWindow.results.find((result) => result.weekKey === selectedWeekKey);
  const archivedWeek = calendarWindow.archive[selectedWeekKey];
  const feed = loadedWeek?.events ? loadedWeek : archivedWeek ? {...archivedWeek,source:"stale-cache"} : calendarWindow.loading ? {events:null,source:"loading",fetchedAt:null} : {events:[],source:"unavailable",fetchedAt:null};
  const currencies = ["ALL", ...NEWS_CURRENCIES];

  const tz = (() => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone; } catch (e) { return "Local"; } })();
  const offsetMin = -new Date().getTimezoneOffset();
  const gmtLabel = `GMT${offsetMin >= 0 ? "+" : ""}${(offsetMin / 60).toFixed(offsetMin % 60 === 0 ? 0 : 1)}`;

  useEffect(() => {
    let cancelled = false;
    let refreshing = false;
    const refreshCalendar = (force = false) => {
      if (refreshing) return;
      refreshing = true;
      getCalendarWindow((progress) => { if (!cancelled) setCalendarWindow({...progress,loading:!force}); }, { force }).then((result) => {
        if (!cancelled) setCalendarWindow({...result,loading:false});
      }).catch(() => {
        if (!cancelled) setCalendarWindow((current) => ({...current,loading:false}));
      }).finally(() => { refreshing = false; });
    };
    refreshCalendar();
    const refreshTimer = window.setInterval(() => refreshCalendar(true), 60 * 1000);
    return () => { cancelled = true; window.clearInterval(refreshTimer); };
  }, []);

  const events = feed.events || [];
  const filtered = events.filter((event) => matchesNewsFilters(event, filters) && newsCategories.includes(newsEventCategory(event)));
  // "View event" from an alert banner: open that event in the list once the feed has it.
  const [focusRequest, setFocusRequest] = useState(() => { try { return JSON.parse(window.sessionStorage.getItem(NEWS_FOCUS_EVENT_KEY) || "null"); } catch { return null; } });
  useEffect(() => {
    const pick = () => { try { const value = JSON.parse(window.sessionStorage.getItem(NEWS_FOCUS_EVENT_KEY) || "null"); if (value) setFocusRequest(value); } catch {} };
    window.addEventListener("tj-news-focus-event", pick);
    return () => window.removeEventListener("tj-news-focus-event", pick);
  }, []);
  useEffect(() => {
    if (!focusRequest) return;
    const offset = [-1, 0, 1].find((value) => newsWeekKey(value) === newsWeekKey(0, new Date(focusRequest.isoDate)));
    if (offset === undefined) { setFocusRequest(null); try { window.sessionStorage.removeItem(NEWS_FOCUS_EVENT_KEY); } catch {} return; }
    if (tab !== "calendar") setTab("calendar");
    if (weekOffset !== offset) { setWeekOffset(offset); return; }
    const match = (feed.events || []).find((event) => event.isoDate === focusRequest.isoDate && event.title === focusRequest.title && event.currency === focusRequest.currency);
    if (!match) { if (feed.source !== "loading") { setFocusRequest(null); try { window.sessionStorage.removeItem(NEWS_FOCUS_EVENT_KEY); } catch {} } return; }
    setSelectedEvent(match);
    setFocusRequest(null);
    try { window.sessionStorage.removeItem(NEWS_FOCUS_EVENT_KEY); } catch {}
    window.setTimeout(() => document.querySelector('.nw2-row.is-open, .tj-event-row[aria-expanded="true"]')?.scrollIntoView({ block: "center", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }), 120);
  }, [focusRequest, feed, weekOffset, tab]); // eslint-disable-line react-hooks/exhaustive-deps

  const byDay = {};
  filtered.forEach((e) => { (byDay[e.dateKey] = byDay[e.dateKey] || []).push(e); });
  const calendarByDay = {};
  archivedNewsEvents(calendarWindow.archive).filter((event) => matchesNewsFilters(event, filters) && newsCategories.includes(newsEventCategory(event))).forEach((event) => { (calendarByDay[event.dateKey] ||= []).push(event); });
  const dayKeysSorted = Object.keys(byDay).sort((a, b) => new Date(a) - new Date(b));
  const todayKey = new Date().toDateString();

  const highCount = filtered.filter((e) => e.impact === "high").length;
  const medCount = filtered.filter((e) => e.impact === "medium").length;
  const currencyCount = new Set(filtered.map((e) => e.currency)).size;
  const nextRelease = filtered.find((event) => event.impact !== "holiday") || events.find((event) => event.impact !== "holiday");
  const pairWatchlist = ["EUR/USD", "GBP/USD", "USD/JPY", "AUD/USD", "USD/CAD", "USD/CHF", "NZD/USD", "GBP/JPY", "EUR/GBP", "AUD/JPY"];
  const pairRisk = pairWatchlist.map((pair) => {
    if (feed.source === "unavailable") return { pair, level: "unavailable", events: 0, detail: "Calendar data is unavailable" };
    const currenciesInPair = pair.split("/");
    const related = events.filter((event) => currenciesInPair.includes(event.currency) && event.impact !== "holiday");
    const high = related.filter((event) => event.impact === "high");
    const medium = related.filter((event) => event.impact === "medium");
    return {
      pair,
      level: high.length ? "high" : medium.length ? "medium" : "low",
      events: high.length || medium.length,
      detail: high.length ? `${high.length} high-impact event${high.length === 1 ? "" : "s"}` : medium.length ? `${medium.length} medium-impact event${medium.length === 1 ? "" : "s"}` : "No major events",
    };
  });

  const rangeFallback = getWeekRangeFromEvents(weekOffset);
  const rangeStart = dayKeysSorted.length ? new Date(dayKeysSorted[0]) : rangeFallback.sunday;
  const rangeEnd = dayKeysSorted.length ? new Date(dayKeysSorted[dayKeysSorted.length - 1]) : rangeFallback.saturday;
  const newsDateRange = `${rangeStart.toLocaleDateString("en-GB", { day: "numeric", month: "short" })} – ${rangeEnd.toLocaleDateString("en-GB", { day: "numeric", month: "short" })}`;
  const newsLocation = `${tz === "Africa/Accra" ? "Accra" : tz.split("/").pop()?.replaceAll("_", " ") || tz} · ${gmtLabel}`;
  const newsMonth = monthCursor || new Date(rangeStart.getFullYear(), rangeStart.getMonth(), 1);
  const newsCalendarStart = new Date(newsMonth);
  const newsLeadingDays = weekStartOffset(newsMonth);
  newsCalendarStart.setDate(1 - newsLeadingDays);
  const newsDaysInMonth = new Date(newsMonth.getFullYear(), newsMonth.getMonth() + 1, 0).getDate();
  const newsWeekCount = Math.ceil((newsLeadingDays + newsDaysInMonth) / 7);
  const newsCalendarDays = Array.from({ length: newsWeekCount * 7 }, (_, index) => {
    const date = new Date(newsCalendarStart);
    date.setDate(newsCalendarStart.getDate() + index);
    const dayEvents = calendarByDay[date.toDateString()] || [];
    const highestImpact = dayEvents.some((event) => event.impact === "high") ? "high" : dayEvents.some((event) => event.impact === "medium") ? "medium" : dayEvents.some((event) => event.impact === "low") ? "low" : dayEvents.some((event) => event.impact === "holiday") ? "holiday" : "";
    return { date, dayEvents, highestImpact, inMonth: date.getMonth() === newsMonth.getMonth() };
  });
  const newsCalendarWeeks = Array.from({ length: newsWeekCount }, (_, index) => {
    const weekEvents = newsCalendarDays.slice(index * 7, index * 7 + 7).flatMap((day) => day.dayEvents);
    const covered = newsCalendarDays.slice(index * 7,index * 7 + 7).every((day) => calendarWindow.archive[newsWeekKey(0,day.date)]);
    const high = weekEvents.filter((event) => event.impact === "high").length;
    const medium = weekEvents.filter((event) => event.impact === "medium").length;
    const low = weekEvents.filter((event) => event.impact === "low").length;
    const level = high ? "high" : medium ? "medium" : low ? "low" : "quiet";
    return { high, medium, low, level, count: weekEvents.length, covered };
  });
  const selectedNewsDay = newsCalendarDays.find((day) => day.date.toDateString() === selectedNewsDayKey)
    || newsCalendarDays.find((day) => day.date.toDateString() === todayKey)
    || newsCalendarDays[0];
  const newsMonthLabel = newsMonth.toLocaleDateString(undefined, { month: "long", year: "numeric" });

  if (phone) {
    const liveHolidays = events.filter((event) => event.impact === "holiday");
    const holidayRows = (liveHolidays.length ? liveHolidays.map((event) => ({country:event.currency,name:event.title,dateValue:new Date(event.dateKey)})) : MOCK_HOLIDAYS.map((holiday) => ({country:holiday.country,name:holiday.name,dateValue:new Date(`${holiday.date}, ${new Date().getFullYear()}`)}))).map((holiday) => {
      const days = Math.ceil((new Date(holiday.dateValue.getFullYear(),holiday.dateValue.getMonth(),holiday.dateValue.getDate()) - new Date(new Date().toDateString()))/86400000);
      return {...holiday,status:days < 0 ? "Past" : days === 0 ? "Today" : "Upcoming"};
    });
    return <MobileNews tab={tab === "holidays" ? "holidays" : tab === "live" ? "live" : "calendar"} onTab={setTab} feed={feed} dayKeys={dayKeysSorted} byDay={byDay} count={filtered.length} filters={filters} onFilters={setFilters} categories={newsCategories} allCategories={NEWS_EVENT_CATEGORIES} onCategories={setNewsCategories} weekOffset={weekOffset} onWeek={setWeekOffset} canGoBack={weekOffset > -1 || !!calendarWindow.archive[newsWeekKey(weekOffset-1)]} isSelected={(event) => sameNewsEvent(selectedEvent, event)} onSelect={setSelectedEvent} renderDetails={(event) => <NewsEventDropdown event={event} feed={{...feed,source:event.calendarSource || feed.source,fetchedAt:event.calendarFetchedAt || feed.fetchedAt}} timezone={tz} gmtLabel={gmtLabel} onClose={() => setSelectedEvent(null)}/>} holidays={holidayRows} holidayNote={liveHolidays.length ? "Holidays from the loaded news week. The feed supports last, current, and next week." : "Sample dates only — not a verified holiday schedule. Check the live calendar before planning risk."} timezone={tz} gmtLabel={gmtLabel}/>;
  }

  // Desktop News v2 (aaicorefx-desktop-news.html): hero, filter rail, event list or month calendar.
  if (NEWS_V2) {
    const impactName = { high: "High", medium: "Medium", low: "Low", holiday: "Holiday" };
    const matchesQuery = (event) => !newsQuery.trim() || `${event.title} ${event.currency}`.toLowerCase().includes(newsQuery.trim().toLowerCase());
    const showEvent = (event) => (event.impact === "holiday" ? showHolidays : matchesNewsFilters(event, filters) && newsCategories.includes(newsEventCategory(event))) && matchesQuery(event);
    const timeOrder = (event) => Date.parse(event.isoDate || "") || 0;
    const weekRange = getWeekRangeFromEvents(weekOffset);
    const weekDays = Array.from({ length: 7 }, (_, index) => { const date = new Date(weekRange.sunday); date.setDate(weekRange.sunday.getDate() + index); return date; });
    const weekEvents = events.filter(showEvent);
    const dayEvents = (date) => weekEvents.filter((event) => event.dateKey === date.toDateString()).sort((a, b) => timeOrder(a) - timeOrder(b));
    const marketEvents = weekEvents.filter((event) => event.impact !== "holiday");
    const busiest = weekDays.map((date) => [date, marketEvents.filter((event) => event.dateKey === date.toDateString()).length]).sort((a, b) => b[1] - a[1])[0];
    const holidaysThisWeek = events.filter((event) => event.impact === "holiday").length;
    const today = new Date(new Date().toDateString());
    const dots = (list) => list.slice(0, 8).map((event, index) => <i key={index} className={`nw2-dot is-${event.impact}`}/>);
    const calendarEvents = (date) => (calendarByDay[date.toDateString()] || []).filter(showEvent).sort((a, b) => ({ high: 0, medium: 1, low: 2, holiday: 3 }[a.impact] - { high: 0, medium: 1, low: 2, holiday: 3 }[b.impact]) || timeOrder(a) - timeOrder(b));
    const selectedDayEvents = selectedNewsDay ? calendarEvents(selectedNewsDay.date).slice().sort((a, b) => timeOrder(a) - timeOrder(b)) : [];
    const holidayRows = (events.some((event) => event.impact === "holiday") ? events.filter((event) => event.impact === "holiday").map((event) => ({ country: event.currency, name: event.title, dateValue: new Date(event.dateKey) })) : MOCK_HOLIDAYS.map((holiday) => ({ ...holiday, dateValue: new Date(`${holiday.date}, ${new Date().getFullYear()}`) }))).sort((a, b) => a.dateValue - b.dateValue);
    const sampleHolidays = !events.some((event) => event.impact === "holiday");
    const value = (field) => field === undefined || field === null || field === "" ? "—" : field;
    const goToDay = (date) => { const block = document.getElementById(`nw2-day-${date.toDateString().replace(/\s/g, "-")}`); const scroller = block?.closest(".tj-content"); if (block && scroller) scroller.scrollTo({ top: scroller.scrollTop + block.getBoundingClientRect().top - scroller.getBoundingClientRect().top - 90, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); };
    const listView = <section className="nw2-card nw2-main">
      <div className="nw2-mh"><div className="nw2-wn"><button type="button" aria-label="Previous news week" disabled={weekOffset <= -1 && !calendarWindow.archive[newsWeekKey(weekOffset - 1)]} onClick={() => setWeekOffset((w) => w - 1)}><ChevronLeft size={15} strokeWidth={2.4}/></button><button type="button" aria-label="Next news week" disabled={weekOffset >= 1} onClick={() => setWeekOffset((w) => w + 1)}><ChevronRight size={15} strokeWidth={2.4}/></button><b>{WEEK_LABELS[String(weekOffset)] || "Week"} · {weekRange.sunday.toLocaleDateString(undefined, { month: "short", day: "numeric" })} – {weekRange.saturday.toLocaleDateString(undefined, { month: "short", day: "numeric" })}</b></div><span className="nw2-clk">{new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })} ({gmtLabel})</span></div>
      <div className="nw2-strip">{weekDays.map((date) => { const list = dayEvents(date), high = list.filter((event) => event.impact === "high").length; return <button type="button" key={date.toDateString()} className={`nw2-sd ${date.toDateString() === todayKey ? "is-today" : ""} ${high ? "is-hot" : ""}`} onClick={() => goToDay(date)}><small>{DOW_FULL[date.getDay()].slice(0, 3)}</small><b>{date.getDate()}</b><span className="nw2-dd">{list.length ? dots(list) : <em>Quiet</em>}</span><span className="nw2-sd-note">{high ? `${high} high` : `${list.length} event${list.length === 1 ? "" : "s"}`}</span></button>; })}</div>
      <div className="nw2-th" aria-hidden="true"><span/><span/><span>Time</span><span>Currency</span><span>Impact</span><span>Event</span><span className="nw2-r">Actual</span><span className="nw2-r">Forecast</span><span className="nw2-r">Previous</span></div>
      {feed.source === "loading" ? <div className="nw2-empty"><div className="tj-spinner"/><span>Loading calendar…</span></div>
        : !weekEvents.length ? <div className="nw2-empty"><CalendarIcon size={28} strokeWidth={1.6} aria-hidden="true"/><b>{feed.source === "unavailable" ? "Calendar feed unavailable" : "No events match your filters"}</b><span>{feed.source === "unavailable" ? "No live or cached calendar data is available. Check ForexFactory directly before planning around releases." : "The feed covers last, current and next week. Try resetting filters."}</span></div>
        : weekDays.map((date) => { const list = dayEvents(date), key = date.toDateString(), isToday = key === todayKey, past = date < today; return <div key={key} id={`nw2-day-${key.replace(/\s/g, "-")}`} className={`nw2-day ${isToday ? "is-today" : ""}`}>
          <div className="nw2-dhd"><b>{DOW_FULL[date.getDay()].slice(0, 3)}</b><strong>{String(date.getDate()).padStart(2, "0")}</strong><span className="nw2-dd">{dots(list)}</span><span className="nw2-dhd-n">{list.length ? `${list.length} event${list.length === 1 ? "" : "s"}` : "No events"}</span>{isToday ? <em className="nw2-td">Today</em> : past ? <em className="nw2-ps">Past</em> : null}</div>
          {list.map((event, index) => { const open = sameNewsEvent(selectedEvent, event); return <div key={`${event.isoDate}-${event.title}-${index}`} className={`nw2-row ${open ? "is-open" : ""}`}>
            <button type="button" className={`nw2-rb is-${event.impact}`} aria-expanded={open} aria-label={`Event details: ${event.title}, ${event.currency}, ${event.time}`} onClick={() => setSelectedEvent(open ? null : event)}>
              <i className="nw2-bar"/><span className="nw2-pl"><Plus size={13} strokeWidth={2.4}/></span><span className="nw2-t">{event.time}</span><span className="nw2-cu">{event.currency}</span><span className={`nw2-im is-${event.impact}`}><i className={`nw2-dot is-${event.impact}`}/>{impactName[event.impact] || event.impact}</span><span className="nw2-n">{event.title}{event.impact === "holiday" && <u>Holiday</u>}</span><span className="nw2-v">{value(event.actual)}</span><span className="nw2-v is-f">{value(event.forecast)}</span><span className="nw2-v">{value(event.previous)}</span>
            </button>
            {open && <div className="nw2-dt"><NewsEventDropdown event={event} feed={{ ...feed, source: event.calendarSource || feed.source, fetchedAt: event.calendarFetchedAt || feed.fetchedAt }} timezone={tz} gmtLabel={gmtLabel} onClose={() => setSelectedEvent(null)}/></div>}
          </div>; })}
        </div>; })}
    </section>;
    const calendarView = <div className="nw2-cg">
      <section className="nw2-card nw2-main">
        <div className="nw2-mh"><div className="nw2-wn"><button type="button" aria-label="Previous month" onClick={() => setMonthCursor(new Date(newsMonth.getFullYear(), newsMonth.getMonth() - 1, 1))}><ChevronLeft size={15} strokeWidth={2.4}/></button><button type="button" aria-label="Next month" onClick={() => setMonthCursor(new Date(newsMonth.getFullYear(), newsMonth.getMonth() + 1, 1))}><ChevronRight size={15} strokeWidth={2.4}/></button><b>{newsMonthLabel}</b><button type="button" className="nw2-tm" onClick={() => { setMonthCursor(null); setSelectedNewsDayKey(todayKey); }}>This month</button></div><div className="nw2-lg"><span><i className="nw2-dot is-high"/>High</span><span><i className="nw2-dot is-medium"/>Medium</span><span><i className="nw2-dot is-holiday"/>Bank holiday</span></div></div>
        <div className="nw2-cal">{displayWeekdays().map((day) => <span key={day} className="nw2-wh">{day}</span>)}
          {newsCalendarDays.map((day) => { const list = calendarEvents(day.date), key = day.date.toDateString(); if (!day.inMonth) return <div key={key} className="nw2-c is-out"><b>{day.date.getDate()}</b></div>; return <button type="button" key={key} className={`nw2-c ${key === todayKey ? "is-today" : ""} ${selectedNewsDay?.date.toDateString() === key ? "is-sel" : ""}`} aria-pressed={selectedNewsDay?.date.toDateString() === key} onClick={() => setSelectedNewsDayKey(key)}>
            <span className="nw2-ch"><b>{day.date.getDate()}</b>{list.length > 0 && <em>{list.length}</em>}</span>
            {list.slice(0, 2).map((event, index) => <span key={index} className={`nw2-ev is-${event.impact}`}><i className={`nw2-dot is-${event.impact}`}/><u>{event.currency}</u>{event.title}</span>)}
            {list.length > 2 && <small className="nw2-more">+{list.length - 2} more</small>}
          </button>; })}
        </div>
      </section>
      <aside className="nw2-side">
        <div className="nw2-card nw2-sel"><span className="nw2-eb2">Selected day</span><h3>{selectedNewsDay ? selectedNewsDay.date.toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "long" }) : "—"}{selectedNewsDay?.date.toDateString() === todayKey && <em className="nw2-td">Today</em>}</h3><small>{selectedDayEvents.length} event{selectedDayEvents.length === 1 ? "" : "s"}</small>
          <div className="nw2-sl">{selectedDayEvents.length ? selectedDayEvents.map((event, index) => <div key={index} className={`nw2-si is-${event.impact}`}><i className="nw2-bar"/><div><b>{event.title}</b><span>{event.time} · {event.currency}</span></div><u className={`is-${event.impact}`}>{impactName[event.impact] || event.impact}</u></div>) : <div className="nw2-empty is-sm"><span>{selectedNewsDay && !newsCalendarWeeks[Math.floor(newsCalendarDays.indexOf(selectedNewsDay) / 7)]?.covered ? "This week is outside the loaded news feed." : "No scheduled news is available for this day."}</span></div>}</div>
          <p className="nw2-tz">All times shown in {tz} {gmtLabel} · <a href="https://www.forexfactory.com/calendar" target="_blank" rel="noopener noreferrer">Open FF <ArrowRight size={11} aria-hidden="true"/></a></p>
        </div>
        <div className="nw2-card nw2-hc"><div className="nw2-hh"><span className="nw2-hi"><Flag size={16} aria-hidden="true"/></span><div><h3>Bank holidays</h3><small>{sampleHolidays ? "Sample dates only — not a verified schedule" : "Thin liquidity and gaps are common around these dates"}</small></div></div>
          {holidayRows.map((holiday, index) => { const days = Math.ceil((new Date(holiday.dateValue.getFullYear(), holiday.dateValue.getMonth(), holiday.dateValue.getDate()) - today) / 86400000); return <div key={index} className={`nw2-hr ${days < 0 ? "is-past" : ""}`}><div className="nw2-hd"><small>{holiday.dateValue.toLocaleDateString(undefined, { month: "short" })}</small><b>{holiday.dateValue.getDate()}</b></div><div><b>{holiday.name}</b><span>{holiday.country}</span></div><u className={days < 0 ? "is-past" : "is-up"}>{days < 0 ? "Past" : days === 0 ? "Today" : `${days} day${days === 1 ? "" : "s"}`}</u></div>; })}
        </div>
      </aside>
    </div>;
    const allCurrencies = currencies.filter((currency) => currency !== "ALL");
    return <div className="nw2">
      <section className="nw2-card nw2-hero">
        <div className="nw2-hl"><span className="nw2-eb">Insights · News</span><h1><em>Plan around market events.</em><br/>Know the high-impact windows.</h1><p>Use the calendar to identify high-impact releases and bank holidays before choosing a session or placing risk.</p></div>
        <div className="nw2-hk">
          <div className="nw2-k"><small>High impact</small><b className="is-loss">{marketEvents.filter((event) => event.impact === "high").length}</b><span>{WEEK_LABELS[String(weekOffset)]?.toLowerCase() || "this week"}</span></div>
          <div className="nw2-k"><small>Busiest day</small><b>{busiest && busiest[1] ? DOW_FULL[busiest[0].getDay()].slice(0, 1) + DOW_FULL[busiest[0].getDay()].slice(1, 3).toLowerCase() : "—"}</b><span>{busiest && busiest[1] ? `${busiest[1]} event${busiest[1] === 1 ? "" : "s"}` : "Quiet week"}</span></div>
          <div className="nw2-k"><small>Bank holidays</small><b className="is-holiday">{holidaysThisWeek}</b><span>{WEEK_LABELS[String(weekOffset)]?.toLowerCase() || "this week"}</span></div>
        </div>
        <div className="nw2-nx"><NewsAlertControls/></div>
      </section>
      {filterSaveFailed && <small className="tj-news-filter-persistence" role="status">Browser storage is unavailable. Filters apply now but cannot be saved.</small>}
      <div className="nw2-toolbar"><div className="nw2-seg" role="tablist" aria-label="News view">{[["calendar", "Event list", <List key="i" size={15} aria-hidden="true"/>], ["month", "Calendar", <CalendarIcon key="i" size={15} aria-hidden="true"/>], ["live", "Live", <span key="i" className="aai-live-dot" aria-hidden="true"/>]].map(([id, label, icon]) => { const view = tab === "live" ? "live" : tab === "month" || tab === "holidays" ? "month" : "calendar"; return <button key={id} type="button" role="tab" aria-selected={view === id} className={view === id ? "is-on" : ""} onClick={() => setTab(id)}>{icon}{label}</button>; })}</div><span className="nw2-note">Bank holidays are merged into both views. Toggle them in the filters.</span></div>
      {tab === "live" ? <LiveEconomicCalendar/> : <div className="nw2-grid">
        <aside className="nw2-card nw2-rail" aria-label="News filters">
          <div className="nw2-rh"><b>Filters</b><button type="button" onClick={() => { setFilters((current) => ({ ...current, impact: { high: true, medium: true, low: true }, currencies: [] })); setNewsCategories(NEWS_EVENT_CATEGORIES); setShowHolidays(true); setNewsQuery(""); setWeekOffset(0); }}><RotateCcw size={13} strokeWidth={2.2} aria-hidden="true"/>Reset</button></div>
          <label className="nw2-sr"><Search size={15} aria-hidden="true"/><input placeholder="Search events" aria-label="Search events" value={newsQuery} onChange={(event) => setNewsQuery(event.target.value)}/></label>
          <div className="nw2-sec"><div className="nw2-st"><small>Currencies</small><button type="button" onClick={() => setFilters((current) => ({ ...current, currencies: [] }))}>All</button></div><div className="nw2-chs">{allCurrencies.map((currency) => { const on = !filters.currencies.length || filters.currencies.includes(currency); return <button type="button" key={currency} aria-pressed={on} className={`nw2-ch ${on ? "is-on" : ""}`} onClick={() => setFilters((current) => ({ ...current, currencies: toggleNewsCurrency(current.currencies, currency) }))}>{currency}</button>; })}</div></div>
          <div className="nw2-sec"><div className="nw2-st"><small>Impact</small><button type="button" onClick={() => setFilters((current) => ({ ...current, impact: { high: true, medium: true, low: true } }))}>All</button></div><div className="nw2-ims">{["high", "medium", "low"].map((level) => <button type="button" key={level} aria-pressed={!!impact[level]} className={`nw2-imb ${impact[level] ? "is-on" : ""}`} onClick={() => setFilters((current) => ({ ...current, impact: { ...current.impact, [level]: !current.impact[level] } }))}><i className={`nw2-dot is-${level}`}/>{impactName[level]}</button>)}</div></div>
          <button type="button" role="switch" aria-checked={showHolidays} className={`nw2-hol ${showHolidays ? "is-on" : ""}`} onClick={() => setShowHolidays((value) => !value)}><span className="nw2-hi"><Flag size={16} aria-hidden="true"/></span><span><b>Bank holidays</b><small>Show closures and clock changes</small></span><i className="nw2-sw"><s/></i></button>
          <div className="nw2-sec"><div className="nw2-st"><small>Categories</small><button type="button" onClick={() => setNewsCategories(NEWS_EVENT_CATEGORIES)}>All</button></div><div className="nw2-cks">{NEWS_EVENT_CATEGORIES.map((category) => { const on = newsCategories.includes(category); return <label key={category} className={`nw2-ck ${on ? "is-on" : ""}`}><input type="checkbox" checked={on} onChange={() => setNewsCategories((current) => current.includes(category) ? current.filter((item) => item !== category) : [...current, category])}/><span aria-hidden="true"><Check size={12} strokeWidth={3}/></span>{category}</label>; })}</div></div>
        </aside>
        <div className="nw2-col">{tab === "month" || tab === "holidays" ? calendarView : listView}</div>
      </div>}
    </div>;
  }

  return (
    <Card className="tj-panel tj-news-workspace" onWheelCapture={(event) => {
      if (!(event.target instanceof Element) || !event.target.closest('.tj-news-event-board')) event.preventDefault();
    }}>
      <div className="tj-news-navigation"><div className="tj-news-tabs"><span className="tj-news-title">Economic Calendar</span>
        <button className={`tj-newstab ${tab === "calendar" ? "tj-newstab-active" : ""}`} aria-pressed={tab === "calendar"} onClick={() => setTab("calendar")}>Event list</button>
        <button className={`tj-newstab ${tab === "month" ? "tj-newstab-active" : ""}`} aria-pressed={tab === "month"} onClick={() => setTab("month")}>Calendar</button>
        <button className={`tj-newstab ${tab === "holidays" ? "tj-newstab-active" : ""}`} aria-pressed={tab === "holidays"} onClick={() => setTab("holidays")}><span className="tj-news-desktop-copy">Bank holidays</span><span className="tj-news-phone-copy">Holidays</span></button>
      </div><div className="tj-news-top-alert"><NewsAlertControls/></div></div>
          {filterSaveFailed && <small className="tj-news-filter-persistence" role="status">Browser storage is unavailable. Filters apply now but cannot be saved.</small>}
      <div className="tj-view-transition" key={tab}>
      {tab === "calendar" && (
        <>
          <div className="tj-news-list-layout">
          <aside className="tj-news-filter-panel" aria-label="News filters">
            <header><strong>Filters</strong><button type="button" onClick={() => { setFilters((current) => ({...current, impact:{high:true,medium:true,low:true},currencies:[]})); setNewsCategories(NEWS_EVENT_CATEGORIES); setWeekOffset(0); }}>Reset</button></header>
            <section className="tj-news-filter-date"><span>{fmtShortDate(rangeStart)}</span><i>→</i><span>{fmtShortDate(rangeEnd)}</span></section>
            <div className="tj-news-filter-quick"><button type="button" onClick={() => setWeekOffset(0)}>Today</button><button type="button" onClick={() => setWeekOffset(0)}>This week</button><button type="button" onClick={() => setWeekOffset(1)}>Next week</button><button type="button" onClick={() => setWeekOffset(-1)}>Last week</button></div>
            <section className="tj-news-filter-section"><header><strong>Currencies</strong><button type="button" onClick={() => setFilters((current) => ({...current,currencies:[]}))}>All</button></header><div className="tj-news-filter-currencies">{currencies.filter((currency) => currency !== "ALL").map((currency) => <label key={currency}><input type="checkbox" checked={!filters.currencies.length || filters.currencies.includes(currency)} onChange={() => setFilters((current) => ({...current,currencies:toggleNewsCurrency(current.currencies,currency)}))}/><span className="tj-news-currency-flag" aria-hidden="true">{NEWS_CURRENCY_FLAGS[currency]}</span><span>{currency}</span></label>)}</div></section>
            <section className="tj-news-filter-section"><header><strong>Impact</strong><button type="button" onClick={() => setFilters((current) => ({...current,impact:{high:true,medium:true,low:true}}))}>All</button></header>{["high","medium","low"].map((level) => <label key={level}><input type="checkbox" checked={impact[level]} onChange={() => setFilters((current) => ({...current,impact:{...current.impact,[level]:!current.impact[level]}}))}/><i className={`tj-impact-dot tj-impact-dot-${level}`}/><span>{level[0].toUpperCase()+level.slice(1)}</span></label>)}</section>
            <section className="tj-news-filter-section"><header><strong>Categories</strong><button type="button" onClick={() => setNewsCategories(NEWS_EVENT_CATEGORIES)}>All</button></header>{NEWS_EVENT_CATEGORIES.map((category) => <label key={category}><input type="checkbox" checked={newsCategories.includes(category)} onChange={() => setNewsCategories((current) => current.includes(category) ? current.filter((item) => item !== category) : [...current,category])}/><span>{category}</span></label>)}</section>
          </aside>
          <div className="tj-news-list-content">
<div className="tj-news-summary"><section className="tj-news-side-card"> <h2>Week at a glance</h2>          <div className="tj-news-stats">
            <div><div className="tj-mnum">{filtered.length}</div><div className="tj-mlabel">EVENTS</div></div>
            <div><div className="tj-mnum tj-red">{highCount}</div><div className="tj-mlabel">HIGH</div></div>
            <div><div className="tj-mnum" style={{ color: "var(--color-ink-20)" }}>{medCount}</div><div className="tj-mlabel">MEDIUM</div></div>
            <div><div className="tj-mnum tj-purple-txt">{currencyCount}</div><div className="tj-mlabel"><span className="tj-news-desktop-copy">CURRENCIES</span><span className="tj-news-phone-copy">{"CURRENCIES".slice(0,4)+"."}</span></div></div>
          </div></section>
          <section className="tj-pair-risk-card tj-news-side-card" aria-label="Weekly pair risk assessment">
            <div className="tj-pair-risk-head">
              <div>
              <div className="tj-pair-risk-title">PAIRS AT HIGH RISK THIS WEEK · reduce size or wait through the release window</div>
                
              </div>
              <a href="https://www.forexfactory.com/calendar" target="_blank" rel="noopener noreferrer" className="tj-openff">Open FF ↗</a>
            </div>
            <div className="tj-pair-risk-grid">
              {pairRisk.map((item) => (
                <div key={item.pair} className={`tj-pair-risk-item tj-pair-risk-${item.level}`} title={item.detail}>
                  <strong>{item.pair}</strong>
                  <small>{item.events ? `${item.events} event${item.events === 1 ? "" : "s"}` : item.level === "unavailable" ? "Check feed" : "Clear calendar"}</small>
                </div>
              ))}
            </div>
          </section><section className="tj-news-today-window tj-news-side-card"><h2>Today's window</h2><div><strong>{nextRelease?.time || "—"}</strong><span>{nextRelease ? `${nextRelease.currency} release` : "No release scheduled"}</span></div><div><strong>{highCount} high</strong><span>{medCount} medium</span></div><b>{nextRelease ? `${nextRelease.currency} · ${nextRelease.title}` : "Check calendar"}</b></section></div>




          {feed.source === "loading" ? (
            <div className="tj-empty-block"><div className="tj-spinner" style={{ margin: "0 auto" }} /><div className="tj-empty-sub" style={{ marginTop: 10 }}>Loading calendar…</div></div>
          ) : dayKeysSorted.length === 0 ? (
            <div className="tj-empty-block">
              <div style={{ fontSize: 34.56 }}>📅</div>
              <div className="tj-empty-title">{feed.source === "unavailable" ? "Calendar feed unavailable" : "No events match your filters this week"}</div>
              <div className="tj-empty-sub">{feed.source === "unavailable" ? "No live or cached calendar data is available. Check ForexFactory directly before planning around releases." : "Try adjusting the impact filter or switching weeks"}</div>
            </div>
          ) : (
            <div className="tj-news-event-board"><header className="tj-news-list-range"><div><button aria-label="Previous news week" className="tj-icon-btn" disabled={weekOffset <= -1 && !calendarWindow.archive[newsWeekKey(weekOffset-1)]} onClick={() => setWeekOffset((w) => w - 1)}><ChevronLeft size={16}/></button><button aria-label="Next news week" className="tj-icon-btn" disabled={weekOffset >= 1} onClick={() => setWeekOffset((w) => w + 1)}><ChevronRight size={16}/></button><strong>{WEEK_LABELS[String(weekOffset)] || "This week"}, {newsDateRange}</strong></div><span>{new Date().toLocaleTimeString([], {hour:"2-digit",minute:"2-digit"})} ({gmtLabel})</span></header><div className="tj-news-column-head" aria-hidden="true"><span></span><span>TIME</span><span>CURRENCY</span><span>IMPACT</span><span>EVENT</span><span>ACTUAL</span><span>FORECAST</span><span>PREVIOUS</span></div>{dayKeysSorted.map((key) => {
              const d = new Date(key);
              const isToday = key === todayKey;
              const isPast = d < new Date(new Date().toDateString());
              const redFolderCount = byDay[key].filter((e) => e.impact === "high").length;
              const dayEvents = byDay[key];
              const dayImpact = dayEvents.some((event) => event.impact === "high") ? "high" : dayEvents.some((event) => event.impact === "medium") ? "medium" : dayEvents.some((event) => event.impact === "low") ? "low" : dayEvents.some((event) => event.impact === "holiday") ? "holiday" : "";
              const isExpanded = !!expandedNewsDays[key];
              const visibleEvents = isExpanded ? dayEvents : dayEvents.slice(0, 6);
              return (
                <div key={key} className={`tj-news-day-block ${dayImpact ? `tj-news-day-impact-${dayImpact}` : ""} ${isToday ? "tj-news-day-today" : ""} ${isPast ? "tj-news-day-past" : ""}`}>
                  <div className="tj-news-day-head">
                    <span className="tj-news-day-title"><small>{DOW_FULL[d.getDay()].slice(0,3)}</small><strong>{String(d.getDate()).padStart(2,"0")}</strong><i>{byDay[key].map((e,i)=><b key={i} className={`tj-impact-dot tj-impact-dot-${e.impact}`}/>)}</i></span>
                    {isToday && <span className="tj-daytag tj-daytag-today">TODAY</span>}
                    {isPast && !isToday && <span className="tj-daytag tj-daytag-past">PAST</span>}
                    <span className="tj-news-day-count">{dayEvents.length} event{dayEvents.length !== 1 ? "s" : ""}{redFolderCount > 0 ? "" : ""}</span>
                  </div>
                  <div className="tj-event-list">
                    {visibleEvents.map((e, i) => {
                      const isOpen = sameNewsEvent(selectedEvent, e);
                      return <React.Fragment key={i}>
                      <button type="button" aria-label={`Event details: ${e.title}, ${e.currency}, ${e.time}`} aria-expanded={isOpen} onClick={() => setSelectedEvent(isOpen ? null : e)} className={`tj-event-row tj-event-row-${e.impact}`}>
                        <span className="tj-event-expand">+</span>
                        <span className="tj-event-time tj-mono">{e.time}</span>
                        <span className="tj-sesspill tj-news-row-currency" style={{ minWidth: 34, textAlign: "center" }}><span className="tj-news-currency-flag" aria-hidden="true">{NEWS_CURRENCY_FLAGS[e.currency]}</span>{e.currency}</span>
                        <span className={`tj-impact-dot tj-impact-dot-${e.impact}`}/>
                        <span className="tj-event-title">{e.title}</span>
                        <span className="tj-event-actual tj-mono">{e.actual === undefined || e.actual === null || e.actual === "" ? "—" : e.actual}</span>
                        <span className="tj-event-forecast tj-mono">{e.forecast === undefined || e.forecast === null || e.forecast === "" ? "—" : e.forecast}</span>
                        <span className="tj-event-previous tj-mono">{e.previous === undefined || e.previous === null || e.previous === "" ? "—" : e.previous}</span>
                      </button>
                      {isOpen && <NewsEventDropdown event={e} feed={{...feed,source:e.calendarSource || feed.source,fetchedAt:e.calendarFetchedAt || feed.fetchedAt}} timezone={tz} gmtLabel={gmtLabel} onClose={() => setSelectedEvent(null)}/>}</React.Fragment>;
                    })}
                    {dayEvents.length > 6 && <button type="button" className="tj-news-show-more" onClick={() => setExpandedNewsDays((current) => ({...current,[key]:!isExpanded}))}>{isExpanded ? "Show less" : `Show ${dayEvents.length - 6} more`}</button>}
                  </div>
                </div>
              );
            })}</div>
          )}
          <div className="tj-news-infobar">
            <span>⚡ All times shown in: <span className="tj-purple-txt">{tz} {gmtLabel}</span></span>
            <a href="https://www.forexfactory.com/calendar" target="_blank" rel="noopener noreferrer" className="tj-openff">Open FF ↗</a>
          </div>
          </div></div>
        </>
      )}

      {tab === "holidays" && (
        <div className="tj-holiday-list"><header><strong>Upcoming bank holidays</strong><p>Thin liquidity and gaps are common around these dates.</p></header>
          {(events.some(e => e.impact === "holiday") ? events.filter(e => e.impact === "holiday").map(e => ({date:new Date(e.dateKey).toLocaleDateString("en-US",{month:"short",day:"numeric"}),country:e.currency,name:e.title,dateValue:new Date(e.dateKey)})) : MOCK_HOLIDAYS.map(h=>({...h,dateValue:new Date(`${h.date}, ${new Date().getFullYear()}`)}))).map((h, i) => { const days = Math.ceil((new Date(h.dateValue.getFullYear(),h.dateValue.getMonth(),h.dateValue.getDate()) - new Date(new Date().toDateString()))/86400000); return (
            <div key={i} className={`tj-holiday-row ${days < 0 ? "tj-holiday-past" : "tj-holiday-upcoming"}`}>
              <span className="tj-mono tj-purple-txt" style={{ width: 60 }}>{h.date}</span>
              <span className="tj-sesspill">{h.country}</span>
              <strong>{h.name}</strong><span className="tj-holiday-status">{days < 0 ? "PAST" : days === 0 ? "TODAY" : "UPCOMING"}</span><span className="tj-holiday-countdown">{days < 0 ? "—" : days === 0 ? "Today" : `in ${days} days`}</span>
            </div>
          );})}
          <div className="tj-muted-txt" style={{ fontSize: 13, marginTop: 8 }}>{events.some(e => e.impact === "holiday") ? "Holidays from the loaded news week. The feed supports last, current, and next week." : "Sample dates only — not a verified holiday schedule. Check the live calendar before planning risk."}</div>
        </div>
      )}

      {tab === "month" && (
        <section className="tj-news-month" aria-label={`${newsMonthLabel} economic news calendar`}>
          <header className="tj-news-month-head">
            <div><button type="button" className="tj-icon-btn" aria-label="Previous calendar month" onClick={()=>setMonthCursor(new Date(newsMonth.getFullYear(),newsMonth.getMonth()-1,1))}><ChevronLeft size={14}/></button><strong>{newsMonthLabel}</strong><button type="button" className="tj-icon-btn" aria-label="Next calendar month" onClick={()=>setMonthCursor(new Date(newsMonth.getFullYear(),newsMonth.getMonth()+1,1))}><ChevronRight size={14}/></button><button type="button" className="tj-chip" onClick={()=>setMonthCursor(new Date(new Date().getFullYear(),new Date().getMonth(),1))}>This month</button></div>
            <div className="tj-news-month-legend"><span className="tj-news-impact-key tj-news-impact-high">High</span><span className="tj-news-impact-key tj-news-impact-medium">Medium</span><span className="tj-news-impact-key tj-news-impact-holiday">Bank holiday</span></div>
          </header>
          {feed.source === "loading" ? <div className="tj-empty-block"><div className="tj-spinner" style={{ margin: "0 auto" }} /><div className="tj-empty-sub" style={{ marginTop: 10 }}>Loading news calendar…</div></div> : <><div className="tj-news-month-board"><div className="tj-news-month-days"><div className="tj-news-month-dow">{displayWeekdays().map((day) => <span key={day}>{day.slice(0, 3)}</span>)}</div><div className="tj-news-month-grid">{newsCalendarDays.map(({ date, dayEvents, highestImpact, inMonth }) => <button type="button" key={date.toISOString()} aria-label={`${date.toLocaleDateString("en-GB", {day:"numeric", month:"long", year:"numeric"})}, ${dayEvents.length} events`} aria-pressed={date.toDateString() === selectedNewsDay?.date.toDateString()} onClick={() => setSelectedNewsDayKey(date.toDateString())} className={`tj-news-month-day ${inMonth ? "" : "tj-news-month-day-outside"} ${highestImpact ? `tj-news-month-impact-${highestImpact}` : ""} ${date.toDateString() === todayKey ? "tj-news-month-day-today" : ""} ${date.toDateString() === selectedNewsDay?.date.toDateString() ? "tj-news-month-day-selected" : ""}`}><span className="tj-news-month-date">{date.getDate()}<small>{dayEvents.length || ""}</small></span><div className="tj-news-month-events">{dayEvents.slice(0, 2).map((event, index) => <div onClick={(click) => { click.stopPropagation(); setSelectedNewsDayKey(date.toDateString()); setSelectedEvent(event); }} key={`${event.title}-${index}`} className={`tj-news-month-event tj-news-month-event-${event.impact}`} title={`${event.time} ${event.currency} · ${event.title}`}><em>{event.currency} · </em><span>{event.title}</span></div>)}{dayEvents.length > 2 && <small>+{dayEvents.length - 2} more</small>}</div></button>)}</div></div><aside className="tj-news-month-weeks"><span>WEEK</span>{newsCalendarWeeks.map((week, index) => <div key={index} className={`tj-news-month-week tj-news-month-week-${week.level}`}><strong>Week {index + 1}</strong><b>{week.high ? `${week.high} high impact` : week.medium ? `${week.medium} medium impact` : week.low ? `${week.low} low impact` : week.covered ? "No matching events" : "No saved data"}</b><i><em data-chart-fill="horizontal" style={{ width: `${Math.min(100, week.high * 50 + week.medium * 25 + week.low * 10)}%` }}/></i><small>{week.count ? `${week.count} news event${week.count === 1 ? "" : "s"}` : week.covered ? "No matching events" : "Outside saved coverage"}</small></div>)}</aside></div><section className="tj-news-month-detail"><header><div><small>SELECTED DAY</small><span>{selectedNewsDay ? `${DOW_FULL[selectedNewsDay.date.getDay()]}, ${fmtLongDate(selectedNewsDay.date)}` : "Select a day"}</span>{selectedNewsDay?.date.toDateString() === todayKey && <i className="tj-daytag tj-daytag-today">TODAY</i>}<strong>{selectedNewsDay?.dayEvents.length || 0} event{selectedNewsDay?.dayEvents.length === 1 ? "" : "s"}</strong></div><small>Click another day to update this readout.</small></header>{selectedNewsDay?.dayEvents.length ? <div>{selectedNewsDay.dayEvents.map((event, index) => <button type="button" aria-label={`Event details: ${event.title}, ${event.currency}, ${event.time}`} onClick={() => setSelectedEvent(event)} key={`${event.title}-${index}`} className={`tj-news-month-detail-event tj-news-month-detail-event-${event.impact}`}><span>{event.time}</span><b>{event.currency}</b><strong>{event.title}</strong><small>Previous: {event.previous} · Forecast: {event.forecast}</small><em>{event.impact === "high" ? "High" : event.impact === "medium" ? "Medium" : event.impact === "low" ? "Low" : "Holiday"}</em></button>)}</div> : <p>No scheduled news is available for this day.</p>}<footer>⚡ All times shown in {tz} {gmtLabel} · <a href="https://www.forexfactory.com/calendar" target="_blank" rel="noopener noreferrer">Open FF ↗</a></footer></section></>}
        </section>
      )}

      </div>
      {selectedEvent && tab !== "calendar" && <NewsEventDetails event={selectedEvent} feed={{...feed,source:selectedEvent.calendarSource || feed.source,fetchedAt:selectedEvent.calendarFetchedAt || feed.fetchedAt}} timezone={tz} gmtLabel={gmtLabel} onClose={() => setSelectedEvent(null)}/>} 
    </Card>
  );
}

/* ================================== RULES ================================ */

function RulesPage({ account, ruleOrdering, onAddRule, onUpdateRule, onRemoveRule, managementView = false, phone = false }) {
  const [newRule, setNewRule] = useState("");
  const [ruleSearch, setRuleSearch] = useState("");
  const [editingRule, setEditingRule] = useState(null);
  const [listOpen, setListOpen] = useState(managementView);
  const addRule = () => { if (!newRule.trim()) return; onAddRule(newRule.trim()); setNewRule(""); setListOpen(true); };
  const saveRuleEdit = () => {
    const text = editingRule?.text?.trim();
    if (!text || !editingRule) return;
    onUpdateRule(editingRule.id, text);
    setEditingRule(null);
  };
  const rules = account.rules || [];
  if (phone) return <MobileSetupList orderControls={ruleOrdering?.controls} orderStatus={ruleOrdering?.status} type="rule" emptyNote="Add the rules you trade by." rows={rules.map(rule => ({id:rule.id, label:rule.text, autoCheck:rule.autoCheck}))} onAdd={onAddRule} onRename={(id, text) => onUpdateRule(id, text)} onDelete={onRemoveRule} onSaveAuto={(row, check) => onUpdateRule(row.id, row.label, check)}/>;

  return (
    <Card className="tj-panel">
      <div className="tj-bold" style={{ fontSize: 17.28 }}>Trading Rules</div>
      {managementView ? <><small className="tj-management-count">{rules.length} trading rules</small>{rules.length > 0 && <input className="tj-input tj-management-search" aria-label="Search trading rules" placeholder="Search this list..." value={ruleSearch} onChange={(event) => setRuleSearch(event.target.value)}/>}</> : <div className="tj-muted-txt" style={{ fontSize: 14, margin: "5px 0 12px" }}>Rules shown when logging and evaluating a trade.</div>}
      <div className="tj-inline-add"><input className="tj-input" placeholder="Add a trading rule..." value={newRule} onChange={(event) => setNewRule(event.target.value)} onKeyDown={(event) => event.key === "Enter" && addRule()} /><button className="tj-btn-primary" onClick={addRule}>Add</button></div>
      <button type="button" className="tj-management-list-toggle" aria-expanded={listOpen} onClick={() => setListOpen((open) => !open)}>{listOpen ? "Hide list" : `View list (${rules.length})`}{listOpen ? <ChevronUp size={15}/> : <ChevronDown size={15}/>}</button>
      {listOpen && <div className="tj-rule-list tj-management-reveal-list" style={{ marginTop: 12 }}>{rules.length ? rules.filter((rule) => rule.text.toLowerCase().includes(ruleSearch.trim().toLowerCase())).map((rule) => { const editing = editingRule?.id === rule.id; return <div key={rule.id} className="tj-rule-row">{editing ? <input autoFocus className="tj-input" value={editingRule.text} onChange={(event) => setEditingRule({ ...editingRule, text: event.target.value })} onKeyDown={(event) => { if (event.key === "Enter") saveRuleEdit(); if (event.key === "Escape") setEditingRule(null); }} /> : <span>{rule.text}</span>}<span className="tj-rule-actions">{editing ? <><button className="tj-icon-btn" title="Save rule" onClick={saveRuleEdit}><CheckCircle2 size={15} /></button><button className="tj-icon-btn" title="Cancel edit" onClick={() => setEditingRule(null)}><X size={15} /></button></> : <button className="tj-icon-btn" title="Edit rule" onClick={() => setEditingRule({ id: rule.id, text: rule.text })}><Pencil size={14} /></button>}<ConfirmDeleteButton className="tj-icon-btn" title="Delete rule" onClick={() => onRemoveRule(rule.id)}><Trash2 size={14} /></ConfirmDeleteButton></span></div>; }) : <div className="tj-empty">Nothing added yet.</div>}</div>}
    </Card>
  );
}

export { AnalyticsPage, TradeLogPage, NewsPage, ReviewLibraryPage, CalendarPage, FinancePage, PsychologyPage, ManagementPage };
