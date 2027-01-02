import {journalWriteSafetyEnabled} from './journalWriteSafety.js';
const AnalyticsPage = lazyPage(() => import('./DesktopPages.jsx').then(module => ({default: module.AnalyticsPage})), {label:"Loading analytics"});
const TradeLogPage = lazyPage(() => import('./DesktopPages.jsx').then(module => ({default: module.TradeLogPage})), {label:"Loading trade logs"});
const NewsPage = lazyPage(() => import('./DesktopPages.jsx').then(module => ({default: module.NewsPage})), {label:"Loading news"});
const ReviewLibraryPage = lazyPage(() => import('./DesktopPages.jsx').then(module => ({default: module.ReviewLibraryPage})), {label:"Loading reviews"});
const CalendarPage = lazyPage(() => import('./DesktopPages.jsx').then(module => ({default: module.CalendarPage})), {label:"Loading calendar"});
const FinancePage = lazyPage(() => import('./DesktopPages.jsx').then(module => ({default: module.FinancePage})), {label:"Loading finance"});
const PsychologyPage = lazyPage(() => import('./DesktopPages.jsx').then(module => ({default: module.PsychologyPage})), {label:"Loading psychology"});
const ManagementPage = lazyPage(() => import('./DesktopPages.jsx').then(module => ({default: module.ManagementPage})), {label:"Loading journal setup"});
import {backtestCloudModelLinksEnabled,backtestModelLinksEnabled,backtestModelWorkspace,backtestModelLabel,selectBacktestModel,presentBacktestEntryModel,rawBacktestEntryModel} from './backtestEntryModel.js';
import {EntryTypeControl,ConfluenceControls} from './EntryConfluenceControls.jsx';
import {readEntryConfluenceLibrary} from './entryConfluenceLibrary.js';
import {EntryConfluenceSetup, useRuleOrdering} from './WorkspaceClassification.jsx';
import {assertClassificationRecovery, classificationLookup, classificationSection, classificationSaveRequest, classificationWritingEnabled,
  classifiedTags, confluenceLabels, entryTypeKey, entryTypeLabel, entryTypeOptions, orderedRules,
  presentTradeClassification, rawTradeClassification} from './workspaceClassification.js';
import { setImageUploadsPaused } from './sharedImageStorage.js';
import {useProfileImage} from './useProfileImage.js';
import {LOCAL_IMAGE_WARNING} from './imagePolicy.js';
import {restorePortableDraftRecovery,withDurableDeviceRecovery,preservePortableDurableRecovery,verifyDeviceRecovery} from './deviceRecovery.js';
import { createPortal } from 'react-dom';
import React, { useState, useEffect, useMemo, useRef, useCallback, useContext } from "react";
import {PanelPrefsContext} from './panelPrefsContext.js';
import {beginEntryEditor, clearEntryEditor} from './entryEditorSession.js';
import {normaliseEntryPanelBehavior, normaliseEntryPanelPosition} from './entryPanelPosition.js';
import {useConfirmation} from './ConfirmationDialog.jsx';
import {netDayCashMovement} from './calendarDaySummary.js';
import {MARKUP_STATUSES, markupStatus, expiredUnlinkedMarkups} from './markupLifecycle.js';
import {applySessionRepairs, accountRemovalSnapshotMatches, STALE_ACCOUNT_MESSAGE, PARTIAL_SETTINGS_MESSAGE} from './tradeUpdateSafety.js';
import {followAnalyticsPointer} from './analyticsTooltip.js';
import {reconcileImportedBases} from './importedAccountBase.js';
import {brokerProfitValues} from './brokerProfitColumns.js';
import {brokerImportHasRows, matchBrokerTrades} from './brokerImportPlan.js';
import { readBrokerImportSnapshot, saveBrokerImport, listMt5Links, createMt5Link, revokeMt5Link, readMt5Inbox, clearMt5Inbox, attachMt5Link, readMt5LinkAccounts, saveMt5Rules, createMt5RunningTrade, findMt5Trade, fillMt5Levels, closeMt5Trade } from './db.js';
import { useNewAccountLiveSync } from './NewAccountLiveSync.jsx';
import { startingAfterLink, mt5Snapshot } from './newAccountLiveSync.js';
import MT5LiveSyncPhone from './MT5LiveSyncPhone.jsx';
import { positionToTrade, runningRow, sortInbox, MT5_RUNNING_MARKER, mt5TicketOf, mt5TradeId, runningPositionToTrade, closingFields } from './mt5Sync.js';
import { accountInsertRows, balanceRow, toTrade } from './db.js';
import {usePhoneTradeDialog} from './usePhoneTradeDialog.js';
import {MobileMarkupOverview,MobileMarkupForm} from './MobileMarkups.jsx';
const MobileMarkupsV2 = lazyPage(() => import('./MobileMarkupsV2.jsx'), {variant:'list', label:'Loading trade plans'});
import MarkupsRedesign from './MarkupsRedesign.jsx';
import { DEFAULT_QUESTIONS as REVIEW_DEFAULT_QUESTIONS } from './reviewQuestions.js';

const CaseStudyLibrary = lazyPage(() => import('./CaseStudyLibrary.jsx'), {variant:'list', label:'Loading case studies'});
const GoalsPage = lazyPage(() => import('./GoalsPage.jsx'), {variant:'list', label:'Loading goals'});
const MobileCaseStudies = lazyPage(() => import('./MobileCaseStudies.jsx'), {variant:'list', label:'Loading case studies'});
import './sidebarNav.css';
import SidebarShell from './SidebarShell?sidebar-divider=2';
import {lazyPage} from './lazyPage.jsx';
import AAIAssistant from './aai/AAIAssistant.jsx';
import {AAIContext} from './aai/AAIProfileSection.jsx';
import {cardStyleFrom, onAAISoundChange, onCardStyleChange, onShowAAIChange, setAAICardStyle, setAAISound, setShowAAI, showAAIFrom, soundFrom} from './aai/aaiTeachStore.js';
import {setAAISoundPrefs} from './aai/aaiSounds.js';
import {lastMarkupMemory, lastTradeMemory} from './logMemory.js';
import {PairMemory} from './PairMemory.jsx';
import {coachFrom, onCoachChange, setAAICoach} from './aai/aaiTeachStore.js';
import {signalMoment} from './aai/aaiMoments.js';
const TeachAAIPage = lazyPage(() => import('./aai/TeachAAIPage.jsx'), {variant:'list', label:'Loading Teach AAI'});
// Opened by AAI for an Owner ("turn AAI off for Kofi"); the office's own door and PIN confirm still apply.
const AdminOfficeForAAI = lazyPage(() => import('./AdminOffice.jsx'), {variant:'list', label:'Loading admin office'});
import MobileShell from './MobileShell.jsx';
import MobileDashboardV6 from './MobileDashboardV6.jsx';

import PhoneHeaderSlot, {PHONE_HEADER_SLOT_ID} from './PhoneHeaderSlot.jsx';
import PhoneAccountPill from './PhoneAccountPill.jsx';
import './phoneHeader.css';
import MobileCalendarV2, {CalendarReadoutNotes} from './MobileCalendarV2.jsx';
import AnalyticsViewChips from './AnalyticsViewChips.jsx';
import BacktestFilterRail from './BacktestFilterRail.jsx';
import {BacktestViewSession} from './BacktestViewSession.jsx';
import {NavigationSession, PageScrollMemory, usePageState, useWhenChanged} from './NavigationSession.jsx';
import MobilePageStage, {pageMoveDuration, useStepMotion} from './MobilePageStage.jsx';
import SidePanel from './SidePanel.jsx';
import './desktopDashboard.css';
import './desktopTradeLogs.css';
import './tradeLogsV3.css';
import './desktopAnalytics.css';
import './desktopCalendar.css';
import './desktopNews.css';
import NewsCurrencyRail from './NewsCurrencyRail.jsx';
import {MOBILE_MEDIA} from './mobileNavigation.js';
import {compactCalendarAmount, mobileCalendarWeeks} from './mobileCalendar.js';
import {buildCalendarMonthGrid as buildMonthGrid, calendarDayOfWeekPerformance, calendarMonthlyPerformance, calendarWeeklyBreakdown as computeWeeklyBreakdown, calendarWeeklyPerformance, groupCalendarTradesByDay as groupByDay} from './calendarAggregation.js';

import SavingsSetupWindow from './SavingsSetupWindow.jsx';

import MembershipManagement from './MembershipManagement.jsx';

import { adminOfficeUiEnabled } from './adminOfficeApi.js';
import JournalPromotion from './JournalPromotion.jsx';
import { membershipAdminUiEnabled, readMembershipAdmin } from './membershipAdmin.js';
import CertificateArchive from './CertificateArchive.jsx';
import DesktopProfilePanel from './DesktopProfilePanel.jsx';
import SettingsPage from './SettingsPage.jsx';
import { AccountSheet, AccountTrack, LockedValue, NameField, SheetChip, SheetSection, SingleStrip, duplicateNames } from './AccountSheet.jsx';
import CreateAccountPage from './CreateAccountPage.jsx';
import ImportTradesPage from './ImportTradesPage.jsx';
import { AccountPicks, Chapter, ChapterRail, MoodChips, PositionTool, ResultRow, RiskCard } from './TradePanelParts.jsx';
import { PtChips, PtRow, PtSection, PtTicket, PtTrio } from './PhoneTrade.jsx';
import PhoneSheet from './PhoneSheet.jsx';
import { Crosshair as PtCrosshair, ArrowUpDown as PtArrowUpDown, Clock3 as PtClock3, Map as PtMap, Percent as PtPercent, ArrowUpRight as PtArrowUpRight, ArrowDownRight as PtArrowDownRight, Wallet as PtWallet, ListChecks as PtListChecks, Image as PtImage } from 'lucide-react';
import { BiasCompass, Conditions, KeyLevels, PhaseSwitch, PlayedOut } from './MarkupPanelParts.jsx';
import './desktopShell.css';
import SidebarGlyph from './sidebarGlyphs.jsx';
import './desktopAccount.css';
import './desktopTradeReview.css';
import './reviewPanel.css';
// Desktop shell v2 (after aaicorefx-desktop-shell.html): sidebar and header. false brings back the old shell.
const SHELL_V2 = true;
import MobileSetupHome from './MobileSetupHome.jsx';
import './mobileSetupThree.css';
import MobileAccountSettings, { ChoiceChips, Group, Icon, TextField } from './MobileAccountSettings.jsx';
import {emptyPhoneTradeFilters,matchesPhoneTrade} from './mobileTradeFilters.js';
import { scopedFinanceProfitCycle as financeProfitCycle, savingsBalance as financeSavingsBalance, savingsOwner, savingsForBalance } from './financeScope';
import { balanceResultNetPnl } from './balanceResultPnl.js';
import { savingsAllocation, savingsReminderDue, londonSavingsWindow } from './savingsSchedule';
import { claimSavingsReminder } from './savingsReminderClock';
import { playAlertSound, unlockAlertSounds, stopAlertSound } from './alertSounds';
import SavingsSoundControls, { useSavingsSoundEnabled } from './SavingsSoundControls';
import SavingsReminderPopup from './SavingsReminderPopup.jsx';
import { TraderNameContext } from './ChallengeCelebration';
import { readSavingsSoundChoice, saveSavingsSound, saveSavingsSoundChoice, SAVINGS_SOUND_EVENT } from './savingsSoundSettings';
import { getChartAnimation, CHART_MOTION_QUERY, pauseChartMotion } from './chartMotion';
import { useDisclosureScroll } from './useDisclosureScroll';
import DailyRoutinePopup, { DailyRoutineManagement } from './DailyRoutine.jsx';
import {createRoutineEntryGate} from './routineEntryGate.js';
import { useDailyRoutine } from './useDailyRoutine';
import { activeRoutineItems, completeRoutine, isRoutineTradingDay, normalizeRoutine, routineProgress, routineRequired } from './dailyRoutine';
import { disclosurePair, disclosureColumns } from './disclosurePairs';
import { summarizeClosedTrades } from './journalStats';
import {financeOverdraftWarning, financialValidationMessage, validateAccountFinancialData, validateFinanceMovement, validateTradeFinancialData} from './financialValidation.js';
import { balanceResultsForTradeEditor, hasSavedBalanceResult, hasTradeResult, validateTradeForm } from './tradeFormValidation.js';
import { monthlyPnlRange } from './monthlyPnl';
import './chartMotion.css';
import './tradeRuleCards.css';
import './entryComposer.css?panel-scroll=17';
import './workspaceAdaptive.css?workspace=1';
import './challengePlannerOrder.css';
import './accountPickerRedesign.css';
import './newsCalendarRedesign.css';
import './markupStatus.css';
import './financeReferenceRefinements.css';
import SavingsPlanCard from './SavingsPlanCard.jsx';
import './accountSettingsRedesign.css';
import SettingsDangerZone from './SettingsDangerZone';
import SingleAccountSwitchDialog from './SingleAccountSwitchDialog';
import ProfileDeleteDialog from './ProfileDeleteDialog';
import MemberAccessNotice, { useMemberAccess } from './MemberAccessNotice.jsx';
import { aaiOff, goalsAreReadOnly, accountSlots, accountsFull, applyMemberAccess, brokerImportAccessError, featureOff, imageUploadsAreExplicitlyPaused, memberAccessUiEnabled, writesAreExplicitlyPaused } from './memberAccess.js';
import FeatureReadOnly from './FeatureReadOnly.jsx';
import { setCloudWritesPaused } from './db.js';
import { AccountCapacityContext } from './capacityContext.js';
import MemberBell from './MemberBell.jsx';
import { postNotice , readNotices } from './appNotices.js';
import { tradeNotices, tradesToReview } from './tradeNotices.js';
import NeedsReviewPanel from './NeedsReviewPanel.jsx';
import PlanAdherenceCard from './PlanAdherenceCard.jsx';
import StackedExposureCard from './StackedExposureCard.jsx';
import { firstRoutineOfWeek, lastWeekTotal, weekPnlPercent, weekStartMs, weeklyChallengeRows } from './weeklyChallenge.js';
const MobileProfileSettings = lazyPage(() => import('./MobileProfileSettings'), {variant:'list', label:'Loading settings'});

import MobileWorkspaceMenu from './MobileWorkspaceMenu';
import AccountNameEdit from './AccountNameEdit';
import GuardrailsCard from './GuardrailsCard';
import GuardrailsRow from './GuardrailsRow.jsx';
import { guardrailsView } from './guardrailsView.js';
import MobileNewWorkspace from './MobileNewWorkspace';
import {isTopLevelPage, OVERLAY_STEP} from './backNavigation.js';
import {getBackNavigation, useNavStep} from './useBackNavigation.js';
import {installPhoneViewport} from './phoneViewport.js';
import {installSheetDrag} from './sheetDrag.js';
import {nextHeaderState} from './phoneHeaderScroll.js';
import BackButton from './BackButton.jsx';
import {MobileRiskPresets, MobileSetupList} from './MobileSetupLists';
import {useBalancePrivacy, BalancePrivacyButton, useAmountVisibility} from './BalancePrivacy';
import {displayPreferences, normaliseDisplayPreferences, setDisplayPreferences, displayMetadata, weekStartOffset, startOfDisplayWeek, displayWeekdays, resolveStartPage} from './displayPreferences';
import './profileSettingsRedesign.css?panel-position=2';
import './interactiveAccent.css';
import LanguageSelector, { useLanguage } from './LanguageSelector';
import { setLanguage, translate } from './localization';
import BacktestAccounts from './BacktestAccounts';
import {scopeBacktests} from './backtestWorkspace.js';
import * as backtestCloud from './backtestCloud.js';
import { createLocalBacktestApi } from './backtestLocal.js';
import { readCloudJournalRecovery } from './journalCloudRecovery.js';
import {loadProfileCaseStudyLibrary,saveProfileCaseStudyLibrary} from './caseStudyCloud.js';
import {resolveProfileCaseStudyVisibility} from './profileCaseStudyVisibility.js';
import {readTemporaryCaseStudyLibrary,saveTemporaryCaseStudyLibrary} from './temporaryCaseStudyLibrary.js';
import {cloudSyncState,planPendingLibraryRecovery,planTemporaryLibraryUpload,sameProfileCaseStudyLibrary} from './profileCaseStudySync.js';
import {clearCaseStudySyncOutbox, confirmCaseStudySyncOutbox, conflictCaseStudySnapshot, pendingCaseStudySnapshot, readCaseStudySyncOutbox, saveCaseStudySyncOutbox} from './caseStudySyncOutbox.js';
import {prepareProfileLibraryDeviceCopy} from './profileCaseStudyRecovery.js';
import {createCaseStudyReconciliationProposal} from './caseStudyReconciliation.js';
import {readSidebarExpanded, writeSidebarExpanded} from './sidebarPreference.js';
import {
  ResponsiveContainer as RechartsResponsiveContainer, AreaChart, Area, BarChart, Bar, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ReferenceLine, ReferenceDot, RadarChart, PolarGrid,
  PolarAngleAxis, Radar,
} from "recharts";
import {
  Bookmark, List, CircleCheck, Smile, CreditCard, User,
  LayoutGrid, FileText, BarChart2, Calendar as CalendarIcon, Brain, Minus, BookOpen,
  Lightbulb, Newspaper, Settings, LogOut, Plus, X, Star,
  ChevronLeft, ChevronRight, Trash2, Pencil, Search, ChevronDown,
  ChevronUp, Trophy, Key, DollarSign, ShieldCheck, Satellite, Snowflake, Copy,
  ImagePlus, ClipboardCheck, ClipboardList, ScanLine, CheckCircle2, SlidersHorizontal, ArrowDownUp, FileUp,
  AlertTriangle, Sun, Moon, Monitor, Landmark, ArrowDownToLine, ArrowUpFromLine, Repeat2, RefreshCw, RotateCcw, WalletCards, UserRound, Banknote, BadgeDollarSign, PanelLeftClose, PanelLeftOpen, FlaskConical,
  Sparkles, Target, LineChart as LineChartIcon, Check, Info,
  BarChart3, Clock as ClockIcon, ArrowRight, Flag,
  Layers, Link2, Zap, Briefcase,
  ArrowLeftRight, MinusCircle,
} from "lucide-react";
const PublicSite = React.lazy(() => import('./PublicSite'));
import ChallengePage from './ChallengePage';
import { readAlertPrefs } from './challengeAlerts.js';
import { applyProfilePalettes, useProfilePalettes, useSiteTheme } from './siteTheme?theme-tokens=5';
import ThemePairPicker from './ThemePairPicker.jsx';
import { palettesFor, THEME_PAIRS } from './themePairs.js';
import { readActiveAccount, rememberActiveAccount, readActivePage, rememberActivePage, resolveActiveAccount } from './activeAccount';
import JournalPreloader from './JournalPreloader?preloader-start=1';
import { ThemedFields, ThemeSelect, ThemeTime, ThemeDate, ConfirmDeleteButton, ThemeInstrument, ThemeRiskReward } from './JournalControls';
import JournalSignalHeader from './JournalSignalHeader';
import { tradeTimingError } from './tradeTiming';
import { localDateKey } from './dateUtils';
import { getLoginQuote } from "./loginQuote";
import { DEFAULT_INSTRUMENTS, INSTRUMENT_GROUPS, instrumentGroup, normalizeInstrument, sameInstrument } from './instrumentCatalog';
import { calculatePositionSize, getInstrumentSpec } from './positionSizing.js';
import { sessionFromTime } from './sessionClock.js';
import useChallenge from './useChallenge';
import useBalanceChallenge from './useBalanceChallenge';
import {ChallengeCompatibleDialog} from './ChallengeModeSettings';
import { normaliseAdaptiveStepBack } from "./challengeRules";
import { buildChallengePlan, isChallengeEnabled, canUseLossStreak, challengeModeActivationRule, challengeDepositFundingRule, defaultChallengeReward, snapChallengeReward } from "./challengeModel";
import {scopeChallengeAccount, linkedChallengeTrades, challengeLifecycle, liveChallengeBalance, fundedChallengeLevel, challengeMoney, challengeStartingBalance, challengePauses, isChallengePaused} from './challengeLifecycle';
import {useNavigationCache as useChallengeProgressCache} from './NavigationSession.jsx';
import {accountLossGuardrails, tradeEntryLockReason} from './accountRisk';
import {psychologyMetrics} from './psychologyMetrics';
import {replayChallenge, resetAutomation, reviseChallengePlan, adaptiveProjectedPlan, resolveChallengeProgress} from './challengeAutomation';
import { mt5EaRules, mt5EaRulesKey } from './mt5EaRules.js';
import { activeBalances, isMultiBalanceWorkspace, normaliseBalance, targetableBalances, WORKSPACE_TYPES } from "./balanceModel";
import ChallengeTag, { ChallengeTagsProvider, ChallengeModeIcon, challengeTagLabel } from "./ChallengeTag.jsx";
import { challengeTagData, challengeModeName } from "./challengeModes.js";
import ResetPasswordForm from "./ResetPasswordForm";
import { FinancialDisclaimerGate } from './FinancialDisclaimer.jsx';
import { acceptFinancialDisclaimer, getFinancialDisclaimerStatus } from './financialDisclaimer.js';
import { supabase } from "./supabaseClient";
import { readCloudSyncAccess } from './storageAccess';
import { onAuthStateChange, getSession, signOut, signOutAll, updatePassword, updateProfile, requestProfileDeletion, checkProfileDeletionReady, checkSession } from "./auth";
import { membershipPreviewEnabled, resolveJournalMembership } from './membership.js';
import { getCalendarWindow } from "./forexFactory";
import { newsWeekKey, archivedNewsEvents, readNewsArchive } from "./newsArchive";
import { NewsAlertsProvider, NewsAlertControls, NEWS_FOCUS_EVENT_KEY } from "./NewsAlerts";
import PhoneNotificationsRunner from "./PhoneNotificationsRunner.jsx";
import AppUpdateBanner from "./AppUpdateBanner.jsx";
import { NEWS_CURRENCIES, readNewsFilters, saveNewsFilters, toggleNewsCurrency, matchesNewsFilters } from "./newsPreferences";
import { readJournalCache, writeJournalCache } from "./journalCache";
import { hydrateJournalImages, writeJournalImageCache } from "./journalImageCache";
import { loadJournalImage, loadPeriodReviewContent } from "./journalCloudCache";
import {useJournalDataSafety} from './journalDataSafety.js';
import {savedOutcome,failedOutcome,unknownOutcome,conflictOutcome} from './syncOutcome.js';
import {cloudMediaComplete,mergeHydratedMedia} from './journalMediaProjection.js';
import { privateCache, activatePrivateUser } from './privateCacheRuntime';
import { clearPendingTradeSave, pendingTradeSaves, queueTradeSave } from './tradeSaveOutbox';
import { validateImageFile, shouldHandleImagePaste } from './mediaMutation';
import {
  fetchAllUserData as cloudFetchAllUserData, createAccount as cloudCreateAccount, updateAccount as cloudUpdateAccount, saveWorkspaceClassification as cloudSaveWorkspaceClassification, addRewardPreset as cloudAddRewardPreset, deleteAccount as cloudDeleteAccount, resetAccountData as cloudResetAccountData,
  createTrade as cloudCreateTrade, updateTrade as cloudUpdateTrade, updateTradeMistakes as cloudUpdateTradeMistakes, deleteTrade as cloudDeleteTrade, createRule as cloudCreateRule, updateRule as cloudUpdateRule, deleteRule as cloudDeleteRule, setCheckin as cloudSetCheckin,
  saveManagedLists as cloudSaveManagedLists, createMarkup as cloudCreateMarkup, updateMarkup as cloudUpdateMarkup, deleteMarkup as cloudDeleteMarkup, saveTradeReview as cloudSaveTradeReview, savePeriodReview as cloudSavePeriodReview, hasMigratedLocalData as cloudHasMigratedLocalData, markLocalDataMigrated as cloudMarkLocalDataMigrated, importLegacyAccount as cloudImportLegacyAccount, replaceSavingsAccounts as cloudReplaceSavingsAccounts, saveFinanceSettings as cloudSaveFinanceSettings, createSavingsAccount as cloudCreateSavingsAccount, updateSavingsAccount as cloudUpdateSavingsAccount, deleteSavingsAccount as cloudDeleteSavingsAccount, createFinanceMovement as cloudCreateFinanceMovement, updateFinanceMovement as cloudUpdateFinanceMovement, deleteFinanceMovement as cloudDeleteFinanceMovement, createWorkspaceBalance as cloudCreateWorkspaceBalance, updateWorkspaceBalance as cloudUpdateWorkspaceBalance, deleteWorkspaceBalance as cloudDeleteWorkspaceBalance, saveTradeBalanceResults as cloudSaveTradeBalanceResults, deleteTradeBalanceResultsNotIn as cloudDeleteTradeBalanceResultsNotIn,
} from "./db";
import * as localJournal from './localJournalDb';
import { PRESET_MISTAKE_TAGS, sameTags, tradeTags, visibleMistakeTags } from './mistakeCosts.js';
import { createAccountPatch, mergeAccountPatch } from './accountPatch.js';
import { challengeDb } from './challengeDb';
import { paceFromSetup } from './challengeGoals.js';
import {evaluateAutoRules, syncAutoEvaluations} from './ruleAutoCheck.js';
import './ruleAuto.css';
import {readChallengeSetupBaseline, removeCloudChallenge, verifyCloudChallengeDeletion, withChallengeProgress, withoutChallengeProgress} from './challengeStorage.js';

const journalStorage = (local, cloud) => (...args) => localJournal.isLocalJournal() ? local(...args) : cloud(...args);
const mergePendingTradeSaves = (accounts, pending) => (accounts || []).map(account => {
  const queued = (pending || []).filter(item => item.accountId === account.id).map(item => ({
    ...item.trade,
    _syncState: 'failed',
    _pendingCreate: item.kind === 'create',
    _pendingUpdate: item.kind === 'update',
  }));
  if (!queued.length) return account;
  const queuedIds = new Set(queued.map(item => item.id));
  return { ...account, trades:[...(account.trades || []).filter(item => !queuedIds.has(item.id)), ...queued] };
});
const fetchAllUserData = journalStorage(localJournal.fetchAllUserData, cloudFetchAllUserData);
const createAccount = journalStorage(localJournal.createAccount, cloudCreateAccount);
const updateAccount = journalStorage(localJournal.updateAccount, cloudUpdateAccount);
const saveWorkspaceClassification = journalStorage(localJournal.saveWorkspaceClassification, cloudSaveWorkspaceClassification);
const addRewardPreset = journalStorage(localJournal.addRewardPreset, cloudAddRewardPreset);
const deleteAccount = journalStorage(localJournal.deleteAccount, cloudDeleteAccount);
const resetAccountData = journalStorage(localJournal.resetAccountData, cloudResetAccountData);
const createTrade = journalStorage(localJournal.createTrade, cloudCreateTrade);
const updateTrade = journalStorage(localJournal.updateTrade, cloudUpdateTrade);
const updateTradeMistakes = journalStorage(localJournal.updateTradeMistakes, cloudUpdateTradeMistakes);
const deleteTrade = journalStorage(localJournal.deleteTrade, cloudDeleteTrade);
const createRule = journalStorage(localJournal.createRule, cloudCreateRule);
const updateRule = journalStorage(localJournal.updateRule, cloudUpdateRule);
const deleteRule = journalStorage(localJournal.deleteRule, cloudDeleteRule);
const setCheckin = journalStorage(localJournal.setCheckin, cloudSetCheckin);
const saveManagedLists = journalStorage(localJournal.saveManagedLists, cloudSaveManagedLists);
const createMarkup = journalStorage(localJournal.createMarkup, cloudCreateMarkup);
const updateMarkup = journalStorage(localJournal.updateMarkup, cloudUpdateMarkup);
const deleteMarkup = journalStorage(localJournal.deleteMarkup, cloudDeleteMarkup);
const saveTradeReview = journalStorage(localJournal.saveTradeReview, cloudSaveTradeReview);
const savePeriodReview = journalStorage(localJournal.savePeriodReview, cloudSavePeriodReview);
const hasMigratedLocalData = journalStorage(localJournal.hasMigratedLocalData, cloudHasMigratedLocalData);
const markLocalDataMigrated = journalStorage(localJournal.markLocalDataMigrated, cloudMarkLocalDataMigrated);
const importLegacyAccount = journalStorage(localJournal.importLegacyAccount, cloudImportLegacyAccount);
const saveFinanceSettings = journalStorage(localJournal.saveFinanceSettings, cloudSaveFinanceSettings);
const replaceSavingsAccounts = journalStorage(localJournal.replaceSavingsAccounts, cloudReplaceSavingsAccounts);
const createSavingsAccount = journalStorage(localJournal.createSavingsAccount, cloudCreateSavingsAccount);
const updateSavingsAccount = journalStorage(localJournal.updateSavingsAccount, cloudUpdateSavingsAccount);
const deleteSavingsAccount = journalStorage(localJournal.deleteSavingsAccount, cloudDeleteSavingsAccount);
const createFinanceMovement = journalStorage(localJournal.createFinanceMovement, cloudCreateFinanceMovement);
const updateFinanceMovement = journalStorage(localJournal.updateFinanceMovement, cloudUpdateFinanceMovement);
const deleteFinanceMovement = journalStorage(localJournal.deleteFinanceMovement, cloudDeleteFinanceMovement);
const createWorkspaceBalance = journalStorage(localJournal.createWorkspaceBalance, cloudCreateWorkspaceBalance);
const updateWorkspaceBalance = journalStorage(localJournal.updateWorkspaceBalance, cloudUpdateWorkspaceBalance);
const deleteWorkspaceBalance = journalStorage(localJournal.deleteWorkspaceBalance, cloudDeleteWorkspaceBalance);
const saveTradeBalanceResults = journalStorage(localJournal.saveTradeBalanceResults, cloudSaveTradeBalanceResults);
const deleteTradeBalanceResultsNotIn = journalStorage(localJournal.deleteTradeBalanceResultsNotIn, cloudDeleteTradeBalanceResultsNotIn);

// Recharts observes every intermediate pixel during a layout resize. Batching
// that observer work keeps chart-heavy pages (especially Dashboard) responsive
// while the navigation rail is moving. A caller can still opt out with
// debounce={0} when an immediate resize is genuinely needed.
function ResponsiveContainer({ debounce = 180, ...props }) {
  return <RechartsResponsiveContainer {...props} debounce={debounce} />;
}

/* ----------------------------- constants ----------------------------- */

const SESSIONS = ["Sydney", "Tokyo", "London", "NYC AM", "NYC PM", "Off Hours"];
const isUsDaylightSavingDate = (value) => {
  const matched = String(value || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const now = new Date();
  const year = matched ? Number(matched[1]) : now.getUTCFullYear();
  const month = matched ? Number(matched[2]) : now.getUTCMonth() + 1;
  const day = matched ? Number(matched[3]) : now.getUTCDate();
  const firstSunday = (monthIndex) => {
    const firstDay = new Date(Date.UTC(year, monthIndex, 1)).getUTCDay();
    return 1 + ((7 - firstDay) % 7);
  };
  const secondSundayMarch = firstSunday(2) + 7;
  const firstSundayNovember = firstSunday(10);
  if (month < 3 || month > 11) return false;
  if (month > 3 && month < 11) return true;
  if (month === 3) return day >= secondSundayMarch;
  return day < firstSundayNovember;
};
// Session label from the open time; follows UK and US summer time (see sessionClock.js).
const entrySessionFromOpenTime = (value, date) => sessionFromTime(value, date);
const normalizeSession = (value) => ({ "Asia": "Tokyo", "NY AM": "NYC AM", "NY PM": "NYC PM" }[value] || value);
const MOODS = ["Confident", "Neutral", "Fear", "FOMO", "Revenge", "Disciplined", "Anxious", "Excited"];
const DEFAULT_MISTAKE_TAGS = [...PRESET_MISTAKE_TAGS];
const allMistakeTags = (customTags = []) => [
  ...DEFAULT_MISTAKE_TAGS,
  ...customTags.filter((tag) => !DEFAULT_MISTAKE_TAGS.some((preset) => preset.toLowerCase() === String(tag).toLowerCase())),
];
const customInstrumentSymbol = (instrument) => typeof instrument === 'string' ? instrument : instrument?.symbol;
const normalizedCustomInstruments = (values = []) => {
  const seen = new Set();
  return values.map((item) => {
    const symbol = normalizeInstrument(customInstrumentSymbol(item));
    const group = INSTRUMENT_GROUPS.includes(item?.group) ? item.group : instrumentGroup(symbol);
    return { symbol, group };
  }).filter(({symbol}) => symbol && !DEFAULT_INSTRUMENTS.some((preset) => sameInstrument(preset, symbol))).filter(({symbol}) => {
    if (seen.has(symbol)) return false;
    seen.add(symbol); return true;
  });
};
const MARKUP_BIASES = ["Bullish", "Bearish", "Neutral"];
const ACCOUNT_CURRENCIES = [
  { code: "USD", label: "US Dollar", symbol: "$" },
  { code: "EUR", label: "Euro", symbol: "€" },
  { code: "GBP", label: "British Pound", symbol: "£" },
  { code: "GHS", label: "Ghana Cedi", symbol: "₵" },
];
const NAV = [
  { id: "dashboard", label: "Dashboard", icon: LayoutGrid },
  { id: "markups", label: "Trade Plans", icon: ClipboardList },
  { id: "tradelog", label: "Trade Logs", icon: FileText },
  { id: "reviews", label: "Review", icon: ClipboardCheck },
  { id: "case-studies", label: "Case Studies", icon: BookOpen },
  { id: "analytics", label: "Analytics", icon: BarChart2 },
  { id: "calendar", label: "Calendar", icon: CalendarIcon },
  { id: "goals", label: "Goals", icon: Target },
  { id: "challenge", label: "Challenge", icon: Trophy },
  { id: "finance", label: "Finance", icon: Landmark },
  { id: "psychology", label: "Psychology", icon: Brain },
  { id: "news", label: "News", icon: Newspaper },
  { id: "management", label: "Journal Setup", icon: SlidersHorizontal },
  { id: "backtest", label: "Strategy Testing", icon: FlaskConical },
];
const SIDEBAR_ICONS = {dashboard:LayoutGrid,markups:Bookmark,tradelog:List,reviews:CircleCheck,"case-studies":BookOpen,analytics:BarChart2,calendar:CalendarIcon,psychology:Smile,news:Newspaper,goals:Target,challenge:Trophy,finance:Landmark,backtest:FlaskConical,management:SlidersHorizontal};
// The sidebar draws its own fine-line set (sidebarGlyphs.jsx); SIDEBAR_ICONS stays for other places.
function SidebarIcon({id}) { return <SidebarGlyph id={id}/>; }
const PAGE_GROUPS = {settings:"Setup","teach-aai":"Setup","new-account":"Setup","import-trades":"Setup","live-sync":"Tools",dashboard:"Trading",journal:"Trading",markups:"Trading",tradelog:"Trading",reviews:"Trading","case-studies":"Insights",analytics:"Insights",calendar:"Insights",psychology:"Insights",news:"Insights",goals:"Grow",challenge:"Grow",finance:"Grow",backtest:"Grow",management:"Setup"};

function JournalHeaderSearch({ account, markups, reviews, onNavigate }) {
  const [query, setQuery] = useState("");
  const [focused, setFocused] = useState(false);
  const inputRef = useRef(null);
  useEffect(() => {
    const shortcut = (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") { event.preventDefault(); inputRef.current?.focus(); }
      if (event.key === "Escape") { setQuery(""); setFocused(false); inputRef.current?.blur(); }
    };
    window.addEventListener("keydown", shortcut);
    return () => window.removeEventListener("keydown", shortcut);
  }, []);
  const records = [
    ...(account.trades || []).map((trade) => ({id:`trade-${trade.id}`,page:"tradelog",title:`${trade.asset || "Trade"} · ${trade.date || ""}`,kind:"Trade",text:[trade.context,trade.notes,entryTypeLabel(trade),trade.strategy].filter(Boolean).join(" · ")})),
    ...markups.map((markup) => ({id:`markup-${markup.id}`,page:"markups",title:`${markup.instrument || "Trade plan"} · ${markup.date || ""}`,kind:"Trade plan",text:[markup.bias,markup.notes,markup.structure].filter(Boolean).join(" · ")})),
    ...reviews.map((review) => ({id:`review-${review.id}`,page:"reviews",title:`Review · ${review.date || ""}`,kind:"Review",text:[review.notes,review.lesson,review.summary].filter(Boolean).join(" · ")}))
  ];
  const matches = query.trim() ? records.filter((record) => `${record.title} ${record.text}`.toLowerCase().includes(query.trim().toLowerCase())) : [];
  return <div className="tj-header-search" onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false); }}>
    <Search size={14} aria-hidden="true"/><input ref={inputRef} aria-label="Search trades, trade plans, notes" placeholder="Search trades, trade plans, notes..." value={query} onFocus={() => setFocused(true)} onChange={(event) => setQuery(event.target.value)}/><kbd>⌘K</kbd>
    {focused && query.trim() && <div className="tj-header-search-results" role="region" aria-label="Journal search results"><small>{matches.length} matching records in this journal</small>{matches.slice(0,8).map((record) => <button type="button" key={record.id} onClick={() => {setQuery("");setFocused(false);onNavigate(record.page);}}><span>{record.kind}</span><strong>{record.title}</strong>{record.text && <p>{record.text}</p>}</button>)}{!matches.length && <p>No matching trades, trade plans, or notes.</p>}</div>}
  </div>;
}
const JOURNAL_PATHS = Object.freeze({...Object.fromEntries(NAV.map(({ id }) => [id, `/${id === NAV[2].id ? `${id.slice(0, 5)}-${id.slice(5)}` : id === NAV[3].id ? id.slice(0, -1) : id}`])),markups:'/trade-plans',journal:'/journal-hub',settings:'/settings','teach-aai':'/teach-aai','new-account':'/new-account','import-trades':'/import-trades','live-sync':'/live-sync'});
const LEGACY_JOURNAL_PATH = `/${['j', 'o', 'u', 'r', 'n', 'a', 'l'].join('')}`;
const JOURNAL_PAGES_BY_PATH = Object.freeze({ ...Object.fromEntries(Object.entries(JOURNAL_PATHS).map(([page, path]) => [path, page])), [LEGACY_JOURNAL_PATH]: NAV[0].id, '/markups': 'markups' });
const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July",
  "August", "September", "October", "November", "December"];
const MONTH_ABBR = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
const DOW = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

const uid = () => Math.random().toString(36).slice(2, 10);
// Cloud trade and markup rows use UUID primary keys. Keep the general short
// UI-id helper above for temporary rows, but give newly created persisted
// entries a retry-safe UUID before their first save.
const persistentEntryId = () => globalThis.crypto?.randomUUID?.()
  || 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (token) => {
    const value = Math.floor(Math.random() * 16);
    return (token === 'x' ? value : (value & 3) | 8).toString(16);
  });
const backtestStorageKey = (userId, scope = 'profile') => `aaicorefx:backtest-trades:${userId}:${scope}`;
const readStoredBacktestTrades = (userId, scope) => {
  try {
    const saved = JSON.parse(window.localStorage.getItem(backtestStorageKey(userId, scope)) || "[]");
    return Array.isArray(saved) ? saved : [];
  } catch { return []; }
};
// Old device-only tests used the account ID as their storage suffix. Merge
// those already-local records into the profile view without touching the
// workspace keys, so the migration remains recoverable and repeatable.
const readBacktestTrades = (userId, accounts = []) => {
  const seen = new Set();
  return ['profile', ...accounts.map(account => account.id)].flatMap(scope => readStoredBacktestTrades(userId, scope)).filter(trade => {
    const key = String(trade?.id || JSON.stringify(trade));
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};

const cTraderOpeningWasEnteredManually = (trade) => /\[opening-time:manual\]/i.test(trade?.context || "");
const NavSymbol = ({ src, className = "" }) => <span className={`tj-nav-symbol tj-nav-symbol-mask ${className}`.trim()} style={{'--nav-symbol-image': `url("${src}")`}} aria-hidden="true" />;
const uuid = () => globalThis.crypto?.randomUUID?.() || "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (character) => {
  const value = Math.random() * 16 | 0;
  return (character === "x" ? value : (value & 0x3) | 0x8).toString(16);
});
let activeRegionalPreferences = { timezone: "Africa/Accra", dateFormat: "DD/MM/YYYY", timeFormat: "12" };
const setActiveRegionalPreferences = (preferences = {}) => {
  activeRegionalPreferences = {
    timezone: preferences.timezone || "Africa/Accra",
    dateFormat: ["DD/MM/YYYY", "MM/DD/YYYY", "YYYY-MM-DD"].includes(preferences.dateFormat) ? preferences.dateFormat : "DD/MM/YYYY",
    timeFormat: preferences.timeFormat === "24" ? "24" : "12",
  };
};
const formatDate = (value) => {
  if (!value) return "Date not set";
  const match = String(value).match(/^(\d{4})-(\d{2})-(\d{2})/);
  let year, month, day;
  if (match) [, year, month, day] = match;
  else {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "Date not set";
    const parts = new Intl.DateTimeFormat("en-CA", { timeZone: activeRegionalPreferences.timezone, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(date);
    const part = (type) => parts.find((item) => item.type === type)?.value;
    year = part("year"); month = part("month"); day = part("day");
  }
  if (activeRegionalPreferences.dateFormat === "MM/DD/YYYY") return `${month}/${day}/${year}`;
  if (activeRegionalPreferences.dateFormat === "YYYY-MM-DD") return `${year}-${month}-${day}`;
  return `${day}/${month}/${year}`;
};
const formatMonthYear = (value) => {
  const match = String(value || "").match(/^(\d{4})-(\d{2})/);
  if (!match) return "Date not set";
  const [, year, month] = match;
  return activeRegionalPreferences.dateFormat === "YYYY-MM-DD" ? `${year}-${month}` : `${month}/${year}`;
};
const regionalNowParts = (date = new Date()) => {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: activeRegionalPreferences.timezone, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(date);
  const part = (type) => parts.find((item) => item.type === type)?.value;
  return { year: part("year"), month: part("month"), day: part("day"), hour: part("hour"), minute: part("minute") };
};
const todayISO = () => { const { year, month, day } = regionalNowParts(); return `${year}-${month}-${day}`; };
const localDateISO = (date = new Date()) => { const { year, month, day } = regionalNowParts(date); return `${year}-${month}-${day}`; };
const nowTime = () => { const { hour, minute } = regionalNowParts(); return `${hour}:${minute}`; };
const formatTime = (time) => {
  if (!time) return "Time not set";
  const [hours, minutes] = String(time).slice(0, 5).split(":").map(Number);
  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) return "Time not set";
  if (activeRegionalPreferences.timeFormat === "24") return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
  const suffix = hours >= 12 ? "PM" : "AM";
  return `${((hours + 11) % 12) + 1}:${String(minutes).padStart(2, "0")} ${suffix}`;
};
let activeMoneyCurrency = "USD";
const normalizeCurrency = (currency) => ACCOUNT_CURRENCIES.some((item) => item.code === currency) ? currency : "USD";
const setActiveMoneyCurrency = (currency) => { activeMoneyCurrency = normalizeCurrency(currency); };
const currencySymbol = (currency = activeMoneyCurrency) => ACCOUNT_CURRENCIES.find((item) => item.code === normalizeCurrency(currency))?.symbol || "$";
// Dashboard greeting on phones: by the hour, with the member's first name when we have one.
const greetingFor = (hour, name) => { const word = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening"; const first = String(name || "").trim().split(/\s+/)[0]; return first ? `${word}, ${first}` : word; };
const accountInitial = (name) => String(name || "A").trim().charAt(0).toUpperCase() || "A";
const fmtMoney = (n, currency = activeMoneyCurrency) => {
  const v = Number(n) || 0;
  const sign = v > 0 ? "+" : v < 0 ? "-" : "";
  return `${sign}${currencySymbol(currency)}${Math.abs(v).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};
const fmtBalance = (n, currency) => fmtMoney(n, currency).replace(/^\+/, "");
const fmtMoneyShort = (n, currency = activeMoneyCurrency) => {
  const v = Number(n) || 0;
  const sign = v > 0 ? "+" : v < 0 ? "-" : "";
  return `${sign}${currencySymbol(currency)}${Math.abs(v).toLocaleString(undefined, { maximumFractionDigits: 0 })}`;
};

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const importedAccountBaseNote = "[Imported account base]";
const financeTradingImpact = (movement) => movement.type === "deposit" ? (movement.note?.startsWith(importedAccountBaseNote) ? 0 : movement.amount) : movement.source === "trading" ? -movement.amount : 0;
const currentTradeNetPnl = (account, trade) => {
  const activeIds = new Set(activeBalances(account).map((balance) => balance.id));
  const results = (trade.balanceResults || []).filter((result) => activeIds.has(result.balanceId));
  return results.length ? results.reduce((sum, result) => sum + Number(result.netPnl ?? ((Number(result.grossPnl) || 0) - (Number(result.commission) || 0) - (Number(result.swap) || 0))), 0) : Number(trade.pnl || 0);
};
const accountWithCurrentTradeTotals = (account) => {
  if (!account) return account;
  const lookup = classificationLookup(account);
  return { ...reconcileImportedBases(account),
    rules:orderedRules(account.rules,classificationSection(account,'ruleOrder').ids),
    trades:(account.trades || []).map(trade => presentTradeClassification({...trade,pnl:currentTradeNetPnl(account,trade)},lookup)),
  };
};
const PLACEHOLDER_ACCOUNT = {
  id: null, isPlaceholder: true, name: '', baseCurrency: 'USD', balance: 0, breakevenCap: 0,
  trades: [], balances: [], financeMovements: [], savingsAccounts: [], rules: [],
  challengeEnabled: false, positionSizeEnabled: false, defaultCommission: 0,
  defaultRiskPct: 1, defaultRiskMethod: 'price', defaultStopLossPips: '',
  workspaceType: 'standard', typeTags: [], mistakeTags: [], hiddenMistakeTags: [], confluenceSessions: [],
  rewardPresets: [], importMappings: [], goalPresets: [], riskPresets: [],
};
const balanceTradePnl = (account, balanceId) => (account.trades || []).reduce((sum, trade) => {
  if (!balanceId) return sum + currentTradeNetPnl(account, trade);
  const result = (trade.balanceResults || []).find((item) => item.balanceId === balanceId);
  return sum + (result ? balanceResultNetPnl(result) : 0);
}, 0);
const financeMovementBelongsToBalance = (account, movement, balanceId) => {
  if (!balanceId || movement.balanceId === balanceId) return true;
  // Finance history recorded before multi-account targeting belongs to the
  // original account, which becomes Account 1 after conversion.
  return !movement.balanceId && activeBalances(account)[0]?.id === balanceId;
};
// `accounts.balance` is the latest saved balance for a workspace. It must not
// be used as an opening figure and then have every trade added again. Prefer
// the balance records' immutable starting amounts whenever they exist.
const tradingOpeningBalance = (account, balanceId = null) => {
  const balances = activeBalances(account);
  if (balanceId) return Number(balances.find((balance) => balance.id === balanceId)?.startingBalance ?? account?.balance ?? 0) || 0;
  if (balances.length) return balances.reduce((sum, balance) => sum + (Number(balance.startingBalance) || 0), 0);
  return Number(account?.balance) || 0;
};
const financeTotals = (account, balanceId = null) => {
  const movements = (account.financeMovements || []).filter((movement) => financeMovementBelongsToBalance(account, movement, balanceId));
  const movementTotal = movements.reduce((sum, movement) => sum + financeTradingImpact(movement), 0);
  const tradeTotal = balanceTradePnl(account, balanceId);
  const tradingBalance = tradingOpeningBalance(account, balanceId) + tradeTotal + movementTotal;
  const savings = savingsForBalance(account, balanceId).reduce((sum, item) => sum + financeSavingsBalance(account, item.id), 0);
  const deposits = movements.filter((item) => item.type === "deposit").reduce((sum, item) => sum + item.amount, 0);
  const withdrawals = movements.filter((item) => item.type === "withdrawal").reduce((sum, item) => sum + item.amount, 0);
  return { tradingBalance, savings, totalCapital: tradingBalance + savings, deposits, withdrawals, movementTotal };
};
const norm = (v, max) => clamp((v / max) * 100, 0, 100);
const formatRatio = value => value === Infinity ? '∞' : value.toFixed(2);
const formatAccountBasePercent = value => {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return "—";
  return `${numeric >= 0 ? "+" : ""}${numeric.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%`;
};
const classify = (pnl, cap) => (Math.abs(pnl) <= cap ? "be" : pnl > 0 ? "win" : "loss");
const RUNNING_TRADE_MARKER = "[aaicorefx-running-trade]";
const isRunningTrade = (trade) => {
  const accountResults = trade?.balanceResults || [];
  // A multi-account trade is closed when at least one selected account has a
  // recorded result. Older rows may still carry the previous open marker.
  if (accountResults.length) return !accountResults.some(hasSavedBalanceResult);
  return trade?.pnl === null || trade?.pnl === "" || String(trade?.context || "").includes(RUNNING_TRADE_MARKER);
};
const tradeNote = (trade) => String(trade?.context || "").replace(RUNNING_TRADE_MARKER, "").trim();
// A note written straight on Trade Logs keeps the markers the journal stores beside the note.
const contextWithNote = (context, note) => {
  const current = String(context || "");
  const imported = current.match(/Imported cTrader position #.*?\[close-only\]/)?.[0] || "";
  const text = String(note || "").replace(/\s*\[opening-time:manual\]/g, "").trim();
  return [imported && !text.includes(imported) ? imported : "", text, current.includes("[opening-time:manual]") ? "[opening-time:manual]" : "", current.includes(RUNNING_TRADE_MARKER) ? RUNNING_TRADE_MARKER : ""].filter(Boolean).join(" ");
};
const closedTrades = (trades) => (Array.isArray(trades) ? trades : []).filter((trade) => trade && !isRunningTrade(trade));

const clsColor = (cls) => (cls === "win" ? "tj-green" : cls === "loss" ? "tj-red" : "tj-blue");
// Win-rate percentage system: >50% green, 30-50% muted theme amber, <30% red.
// Bars retain their existing colors so the percentage is the only changing part.
const wrColorClass = (wr) => (wr > 50 ? "tj-green" : wr >= 30 ? "tj-wr-yellow" : "tj-red");

const UI_COLORS = { primary: "var(--tj-green)", danger: "var(--tj-red)", warning: "var(--tj-amber)", info: "var(--tj-blue)", purple: "var(--tj-purple)" };

const wrHex = (wr) => (wr > 50 ? UI_COLORS.primary : wr >= 30 ? UI_COLORS.warning : UI_COLORS.danger);

/* ------------------------------ seed data ----------------------------- */
/* Exact dataset so every derived stat (totals, tag %, session P&L, day
   score, emotion win-rates) matches the reference screenshots 1:1.       */

/* ---------------------------- stats engine ---------------------------- */

function computeStats(trades, cap = 0) {
  return summarizeClosedTrades(closedTrades(trades), cap);
}
// One account's view of a multi-account workspace: its trades, goals, guardrails and finance movements.
function scopeAccountToBalance(account, balances, balanceId) {
    if (!account || !balanceId) return account;
    const selectedBalance = balances.find((balance) => balance.id === balanceId);
    if (!selectedBalance) return account;
    const primaryBalanceId = balances[0]?.id;
    const scopedTrades = (account.trades || []).flatMap((trade) => {
      const recordedResult = (trade.balanceResults || []).find((item) => item.balanceId === selectedBalance.id);
      // Workspaces converted before account targets existed have legacy trades
      // without a balance result. Their original account is Account 1.
      const result = recordedResult || (!(trade.balanceResults || []).length && selectedBalance.id === primaryBalanceId ? {
        balanceId: selectedBalance.id,
        grossPnl: trade.grossPnl ?? trade.pnl,
        commission: trade.commission ?? 0,
        swap: trade.swap ?? 0,
        netPnl: trade.pnl,
      } : null);
      if (!result) return [];
      const netPnl = result.netPnl ?? ((Number(result.grossPnl) || 0) - (Number(result.commission) || 0) - (Number(result.swap) || 0));
      return [{ ...trade, pnl: Number(netPnl) || 0, grossPnl: result.grossPnl, commission: result.commission, swap: result.swap, balanceResults: [{ ...result, netPnl: Number(netPnl) || 0 }] }];
    });
    return { ...account,...selectedBalance.goals,...selectedBalance.guardrails, balance: Number(selectedBalance.startingBalance) || 0, trades: scopedTrades, balances: [selectedBalance], financeMovements: (account.financeMovements || []).filter((movement) => financeMovementBelongsToBalance(account, movement, selectedBalance.id)) };
}

function accountGuardrails(account, trades, now = new Date()) {
  trades = closedTrades(trades);
  const monthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const yearKey = String(now.getFullYear());
  const dateKey = localDateKey(now);
  const total = (items) => items.reduce((sum, item) => sum + Number(item.pnl || 0), 0);
  const monthlyPnl = total(trades.filter((trade) => trade.date?.slice(0, 7) === monthKey));
  const yearlyPnl = total(trades.filter((trade) => trade.date?.slice(0, 4) === yearKey));
  const dailyPnl = total(trades.filter((trade) => trade.date === dateKey));
  // Loss limits move with live trading balance: starting balance, realised
  // trade P&L, deposits, withdrawals, and transfers affecting trading capital.
  const guardrailBalance = Math.max(0, Number(financeTotals(account).tradingBalance) || 0);
  const balance = guardrailBalance;
  const monthlyGoalSource = account.monthlyGoalSource === "amount" ? "amount" : "percentage";
  const yearlyGoalSource = account.yearlyGoalSource === "amount" ? "amount" : "percentage";
  const monthlyGoalAmount = Math.max(0, Number(account.monthlyGoalAmount) || 0);
  const yearlyGoalAmount = Math.max(0, Number(account.yearlyGoalAmount) || 0);
  const monthlyGoal = monthlyGoalSource === "amount" && monthlyGoalAmount > 0 ? monthlyGoalAmount : balance * Math.max(0, Number(account.monthlyGoalPct) || 0) / 100;
  const yearlyGoal = yearlyGoalSource === "amount" && yearlyGoalAmount > 0 ? yearlyGoalAmount : balance * Math.max(0, Number(account.yearlyGoalPct) || 0) / 100;
  const monthlyGoalPct = balance > 0 ? monthlyGoal / balance * 100 : Math.max(0, Number(account.monthlyGoalPct) || 0);
  const yearlyGoalPct = balance > 0 ? yearlyGoal / balance * 100 : Math.max(0, Number(account.yearlyGoalPct) || 0);
  const dailyLossLimitPct = Math.max(0, Number(account.dailyLossLimitPct) || 0);
  const monthlyLossLimitPct = Math.max(0, Number(account.monthlyLossLimitPct) || 0);
  const dailyLossCap = guardrailBalance * dailyLossLimitPct / 100;
  const monthlyLossCap = guardrailBalance * monthlyLossLimitPct / 100;
  const {dailyLossHit, monthlyLossHit} = accountLossGuardrails(account,now);
  return {
    enabled: [monthlyGoalPct, yearlyGoalPct, dailyLossLimitPct, monthlyLossLimitPct].some((value) => value > 0),
    monthlyPnl, yearlyPnl, dailyPnl, monthlyGoal, yearlyGoal, dailyLossCap, monthlyLossCap, guardrailBalance,
    monthlyGoalPct, yearlyGoalPct, dailyLossLimitPct, monthlyLossLimitPct,
    dailyLossHit, monthlyLossHit, tradeEntryLocked: dailyLossHit || monthlyLossHit,
  };
}

function progressPct(value, target) {
  if (!target) return 0;
  return clamp((Math.max(0, value) / target) * 100, 0, 100);
}

/* ------------------------------ calendar ------------------------------ */

/* ============================= UI PRIMITIVES =========================== */

function Card({ children, style, className = "", ...props }) {
  return <div className={`tj-card ${className}`} style={style} {...props}>{children}</div>;
}


function MultiRing({ segments, size = 64 }) {
  const r = 26, c = 2 * Math.PI * r;
  const total = segments.reduce((s, seg) => s + seg.value, 0) || 1;
  let acc = 0;
  return (
    <svg className="tj-chart-ring" width={size} height={size} viewBox="0 0 64 64">
      <circle cx="32" cy="32" r={r} fill="none" stroke="var(--tj-border)" strokeWidth="6" />
      {segments.map((seg, i) => {
        if (seg.value <= 0) return null;
        const len = (seg.value / total) * c;
        const el = (
          <circle key={i} cx="32" cy="32" r={r} fill="none" stroke={seg.color} strokeWidth="6"
            strokeDasharray={`${len} ${c - len}`} strokeDashoffset={-acc} strokeLinecap="butt"
            transform="rotate(-90 32 32)" />
        );
        acc += len;
        return el;
      })}
    </svg>
  );
}

function StatCard({ label, children }) {
  return (
    <Card className="tj-stat">
      <div className="tj-stat-label">{label}</div>
      {children}
    </Card>
  );
}

let tradeEntryValidation = { active:false, errors:{} };
const tradeEntryValidationListeners = new Set();
const publishTradeEntryValidation = (next) => {
  tradeEntryValidation = next;
  tradeEntryValidationListeners.forEach(listener => listener());
};
const useTradeEntryValidation = () => {
  const [state, setState] = useState(tradeEntryValidation);
  useEffect(() => {
    const listener = () => setState(tradeEntryValidation);
    tradeEntryValidationListeners.add(listener);
    return () => tradeEntryValidationListeners.delete(listener);
  }, []);
  return state;
};
const tradeValidationKeyForLabel = (label) => {
  const normalized = String(label || '').replace(' *', '');
  if (normalized === 'Instrument') return 'asset';
  if (normalized === 'Direction') return 'direction';
  if (normalized === 'Open date') return 'date';
  if (normalized === 'Open time') return 'time';
  if (normalized === 'Close date') return 'closeDate';
  if (normalized === 'Close time') return 'closeTime';
  if (normalized === 'Gross P&L') return 'grossPnl';
  if (normalized === 'Commission') return 'commission';
  if (normalized === 'Swap') return 'swap';
  if (normalized.startsWith('Entry Price')) return 'entryPrice';
  if (normalized.startsWith('Stop Loss Price')) return 'stopLossPrice';
  if (normalized.startsWith('Actual Exit Price')) return 'exitPrice';
  if (normalized.startsWith('Stop Loss (')) return 'stopLossPips';
  if (normalized.startsWith('Actual Closed ')) return 'exitPips';
  return '';
};
function TradeValidationSummary({ validation }) {
  const entries = [...new Set(Object.values(validation.errors || {}))];
  if (!validation.active || !entries.length) return null;
  return <div className="tj-trade-validation-summary" role="alert" tabIndex="-1"><strong>Complete the highlighted fields before saving.</strong><ul>{entries.map(message => <li key={message}>{message}</li>)}</ul></div>;
}

// The panel opens after the rail collapses, but its maximum must be based on
// the rail's expanded desktop footprint so it never consumes more than half
// of the original application workspace.
function entryPanelMaximumWidth() {
  const root = document.querySelector('.tj-root');
  const expandedRail = Number.parseFloat(getComputedStyle(root || document.documentElement).getPropertyValue('--tj-expanded-sidebar-width')) || 252;
  return Math.max(360, Math.floor((window.innerWidth - expandedRail) * .5));
}

let modalNavSteps = 0;
function Modal({ title, onClose, children, wide, className = "", centered = false, headerActions = null, headerNote = null, closeLabel = "Cancel", sheet = false, entryPanel = false, entryPanelOpen = true, entryPanelPosition = 'right', entryPanelBehavior = 'push', entryPanelUserId = null, entryPanelWidth = undefined, entryMode = null, onEntryModeChange, navKey, navVia = 'page' }) {
  const validation = useTradeEntryValidation();
  const dialogRef = useRef(null);
  // Desktop entry panels use the SidePanel shell; phones keep their bottom sheet.
  const [phone, setPhone] = useState(() => window.matchMedia(MOBILE_MEDIA).matches);
  useEffect(() => { const media = window.matchMedia(MOBILE_MEDIA), update = () => setPhone(media.matches); media.addEventListener('change', update); return () => media.removeEventListener('change', update); }, []);
  const desktopPanel = entryPanel && !phone;
  // Form drafts create fresh close callbacks as fields change. Keep the modal's
  // focus lifecycle independent from those callback identities so a keystroke
  // cannot run the cleanup that restores focus to the original opener.
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  // On phones every popup window is a history step, so Back closes it rather than leaving the page.
  const navStepKey = useRef(navKey || `modal:${++modalNavSteps}`).current;
  useNavStep(navStepKey, entryPanel ? entryPanelOpen : true, () => onCloseRef.current?.(), {via:navVia});
  const panelDrag = useRef(null);
  const [panelOpen, setPanelOpen] = useState(false);
  const [panelWidth, setPanelWidth] = useState(() => {
    try { return Math.max(360, Math.min(entryPanelMaximumWidth(), Number(window.localStorage.getItem('aai-entry-panel-width')) || 480)); } catch { return 480; }
  });
  const setEntryPanelWidth = useCallback((next, persist = false) => {
    const maximum = entryPanelMaximumWidth();
    const width = Math.max(360, Math.min(maximum, next));
    setPanelWidth(width);
    if (persist) try { window.localStorage.setItem('aai-entry-panel-width', String(width)); } catch {}
  }, []);
  const trackPanelDrag = useCallback(event => {
    if (panelDrag.current !== event.pointerId) return;
    const panelBounds = dialogRef.current?.getBoundingClientRect();
    const nextWidth = entryPanelPosition === 'left'
      ? event.clientX - (panelBounds?.left || 0)
      : (panelBounds?.right || window.innerWidth) - event.clientX;
    setEntryPanelWidth(nextWidth);
  }, [entryPanelPosition, setEntryPanelWidth]);
  const finishPanelDrag = useCallback((event, persist = true) => {
    if (panelDrag.current === null || (event && panelDrag.current !== event.pointerId)) return;
    if (event) {
      const panelBounds = dialogRef.current?.getBoundingClientRect();
      const nextWidth = entryPanelPosition === 'left'
        ? event.clientX - (panelBounds?.left || 0)
        : (panelBounds?.right || window.innerWidth) - event.clientX;
      setEntryPanelWidth(nextWidth, persist);
    }
    panelDrag.current = null;
    document.removeEventListener('pointermove', trackPanelDrag);
    document.removeEventListener('pointerup', finishPanelDrag);
    document.removeEventListener('pointercancel', finishPanelDrag);
    requestAnimationFrame(() => document.body.classList.remove('tj-entry-panel-dragging'));
  }, [setEntryPanelWidth, trackPanelDrag]);
  const beginPanelDrag = useCallback(event => {
    if (event.button !== 0 && event.pointerType !== 'touch') return;
    event.preventDefault();
    event.currentTarget.setPointerCapture?.(event.pointerId);
    panelDrag.current = event.pointerId;
    document.body.classList.add('tj-entry-panel-dragging');
    document.addEventListener('pointermove', trackPanelDrag);
    document.addEventListener('pointerup', finishPanelDrag);
    document.addEventListener('pointercancel', finishPanelDrag);
  }, [finishPanelDrag, trackPanelDrag]);
  useEffect(() => () => {
    document.removeEventListener('pointermove', trackPanelDrag);
    document.removeEventListener('pointerup', finishPanelDrag);
    document.removeEventListener('pointercancel', finishPanelDrag);
    document.body.classList.remove('tj-entry-panel-dragging');
  }, [finishPanelDrag, trackPanelDrag]);
  useEffect(() => {
    if (!entryPanel) return undefined;
    const clampPanelToViewport = () => setEntryPanelWidth(panelWidth, true);
    window.addEventListener('resize', clampPanelToViewport);
    return () => window.removeEventListener('resize', clampPanelToViewport);
  }, [entryPanel, panelWidth, setEntryPanelWidth]);
  useEffect(() => {
    if (!entryPanel) return undefined;
    if (!entryPanelOpen) {
      setPanelOpen(false);
      return undefined;
    }
    setPanelOpen(false);
    const frame = requestAnimationFrame(() => setPanelOpen(true));
    return () => cancelAnimationFrame(frame);
  }, [entryPanel, entryPanelOpen]);
  useEffect(() => {
    const closeWithEscape = event => {
      if (event.key !== "Escape") return;
      // A closed phone entry form stays mounted to keep its draft, so it must not react here.
      if (dialogRef.current && getComputedStyle(dialogRef.current).visibility === "hidden") return;
      event.preventDefault();
      event.stopPropagation();
      onCloseRef.current();
    };
    document.addEventListener("keydown", closeWithEscape);
    const opener = document.activeElement;
    const frame = requestAnimationFrame(() => dialogRef.current?.querySelector('.tj-modal-close')?.focus());
    return () => { cancelAnimationFrame(frame); document.removeEventListener("keydown", closeWithEscape); opener?.isConnected && opener.focus?.(); };
  }, []);
  const Dialog = 'div';
  const dialog = (
    <Dialog ref={dialogRef} className={`tj-modal ${wide ? "tj-modal-wide" : ""} ${className} ${entryPanel ? "tj-entry-panel" : ""}`} role={desktopPanel ? undefined : "dialog"} aria-modal={entryPanel ? undefined : "true"} aria-label={desktopPanel ? undefined : typeof title === 'string' ? title : sheet ? 'Day details' : undefined} tabIndex="-1">
      {entryPanel && !desktopPanel && <div className="tj-entry-panel-grip" role="separator" aria-orientation="vertical" aria-label="Resize entry panel" aria-valuemin={360} aria-valuenow={panelWidth} tabIndex="0" onPointerDown={beginPanelDrag} onDoubleClick={() => setEntryPanelWidth(480, true)} onKeyDown={event => { const grows = entryPanelPosition === 'left' ? event.key === 'ArrowRight' : event.key === 'ArrowLeft'; const shrinks = entryPanelPosition === 'left' ? event.key === 'ArrowLeft' : event.key === 'ArrowRight'; if (grows) { setEntryPanelWidth(panelWidth + 24, true); event.preventDefault(); } if (shrinks) { setEntryPanelWidth(panelWidth - 24, true); event.preventDefault(); } }} />}
      {sheet && <button type="button" className="tj-day-sheet-handle" aria-label="Close day details" onClick={onClose} onTouchStart={event => {event.currentTarget.dataset.startY=event.touches[0].clientY;}} onTouchEnd={event => {if(event.changedTouches[0].clientY-Number(event.currentTarget.dataset.startY)>60)onClose();}}><span/></button>}
      <div className="tj-modal-head">
        <div className="tj-modal-title">{title}</div>
        {headerNote && <span className="tj-modal-header-note">{headerNote}</span>}
        <div className="tj-modal-head-actions">{headerActions}<button type="button" className="tj-icon-btn tj-modal-close" title={closeLabel} aria-label={closeLabel} onClick={onClose}><X size={18} /></button></div>
      </div>
      <TradeValidationSummary validation={validation} />
      <ThemedFields.Provider value={true}><div className="tj-modal-body">{children}</div></ThemedFields.Provider>
    </Dialog>
  );
  if (desktopPanel) return (
    <SidePanel open={panelOpen && entryPanelOpen} side={entryPanelPosition} behavior={entryPanelBehavior} userId={entryPanelUserId} defaultWidth={entryPanelWidth} label={typeof title === 'string' ? title : 'Entry panel'}>
      <div className="tj-entry-panel-inner">{dialog}</div>
    </SidePanel>
  );
  if (entryPanel) return (
    <aside className={`tj-entry-panel-outer tj-entry-panel-${entryPanelPosition} ${panelOpen && entryPanelOpen ? 'tj-entry-panel-open' : ''}`} style={{'--tj-entry-panel-width': `${panelWidth}px`}} aria-label="Trade entry panel">
      <div className="tj-entry-panel-inner">{dialog}</div>
    </aside>
  );
  return (
    <div className={`tj-modal-overlay ${centered ? "tj-modal-overlay-centered" : ""} ${entryPanel ? "tj-entry-panel-overlay" : ""}`} onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      {dialog}
    </div>
  );
}

function InstrumentPicker({value, onChange, options = DEFAULT_INSTRUMENTS, ...accessibility}) { return <ThemeInstrument value={value} onChange={onChange} options={options} {...accessibility}/>; }

function Field({ label, labelAction, children, className = "", error = "", id = "", required = false }) {
  const validation = useTradeEntryValidation();
  const key = tradeValidationKeyForLabel(label);
  const resolvedError = error || (validation.active && key ? validation.errors[key] || '' : '');
  const resolvedId = id || (key ? `trade-field-${key}` : '');
  const errorId = React.useId();
  const content = React.Children.map(children, child => {
    if (!React.isValidElement(child)) return child;
    const accessibility = resolvedError ? { 'aria-invalid':true, 'aria-describedby':errorId } : {};
    if (child.type === 'select' || child.type === ThemeSelect) return <ThemeSelect {...child.props} {...accessibility} label={child.props.label || label}/>;
    if (child.type === 'input' && child.props.type === 'time') return <ThemeTime {...child.props} {...accessibility} format={activeRegionalPreferences.timeFormat} label={label}/>;
    if (child.type === 'input' && child.props.type === 'date') return <ThemeDate {...child.props} {...accessibility} label={label}/>;
    return React.cloneElement(child, accessibility);
  });
  return <div id={resolvedId} className={`tj-field ${className} ${resolvedError ? 'tj-field-error' : ''}`} aria-invalid={resolvedError ? true : undefined}><div className="tj-field-label">{label}{required && <b className="sp-req" aria-hidden="true">*</b>}{labelAction}</div>{content}{resolvedError && <small id={errorId} className="tj-field-error-message" role="alert">{resolvedError}</small>}</div>;
}

function TagPicker({ options, selected, onToggle, color = "purple" }) {
  return (
    <div className="tj-tagwrap">
      {options.map((opt) => (
        <button key={opt} type="button"
          className={`tj-tag tj-tag-${color} ${selected.includes(opt) ? "tj-tag-active" : ""}`}
          aria-pressed={selected.includes(opt)}
          onClick={() => onToggle(opt)}>{opt}</button>
      ))}
    </div>
  );
}

function Stars({ value, onChange }) {
  return (
    <div className="tj-stars">
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} size={20} fill={n <= value ? "var(--color-ink-20)" : "none"}
          stroke={n <= value ? "var(--color-ink-20)" : "var(--tj-muted)"} onClick={() => onChange(n)} style={{ cursor: "pointer" }} />
      ))}
      <span className="tj-stars-label">{value ? `${value}/5` : "Not rated"}</span>
    </div>
  );
}

const GRADE_LABELS = ["C-", "C", "B", "A", "A+"];
const GRADE_COLORS = [UI_COLORS.danger, UI_COLORS.warning, UI_COLORS.info, UI_COLORS.primary, UI_COLORS.primary];

function GradeRating({ value, onChange, size = "md" }) {
  return (
    <div className={`tj-grades tj-grades-${size}`}>
      {GRADE_LABELS.map((label, i) => {
        const tier = i + 1;
        const achieved = tier <= value;
        return (
          <span key={label}
            className={`tj-grade-pip ${achieved ? "tj-grade-pip-on" : ""}`}
            style={achieved ? { background: `${GRADE_COLORS[i]}26`, color: GRADE_COLORS[i], borderColor: GRADE_COLORS[i] } : {}}
            onClick={onChange ? () => onChange(tier) : undefined}
          >{label}</span>
        );
      })}
    </div>
  );
}

function RatingDisplay({ value = 0, noRules = false, showValue = false }) {
  if (noRules) return <span className="tj-muted-txt">No rules configured</span>;
  const rating = clamp(Number(value) || 0, 0, 5);
  return <span className="tj-rating-readout" aria-label={`${rating.toFixed(2)} out of 5 stars`}>
    {[1, 2, 3, 4, 5].map((star) => <span key={star} className={rating >= star ? "tj-star-full" : rating >= star - 0.5 ? "tj-star-half" : "tj-star-empty"}>{rating >= star ? "★" : rating >= star - 0.5 ? "◐" : "☆"}</span>)}
    {showValue && <span className="tj-stars-label">{rating.toFixed(2)}/5</span>}
  </span>;
}


/* ============================ SHARED IMAGE VIEWER ======================= */

const ImageViewerContext = React.createContext(() => {});
// Shell v2: where side panels open, for panels opened from deep inside a page (the trade review).

function ImageViewer({ src, alt = "Full-size image", onClose }) {
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const dragRef = useRef(null);
  const stageRef = useRef(null);
  const imageRef = useRef(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    if (!src) return undefined;
    setZoom(1);
    setPan({ x: 0, y: 0 });
    const onKeyDown = (event) => { if (event.key === "Escape") closeRef.current(); };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [src]);

  const changeZoom = (amount) => setZoom((current) => {
    const next = Math.min(4, Math.max(0.5, Math.round((current + amount) * 100) / 100));
    setPan({ x: 0, y: 0 });
    dragRef.current = null;
    return next;
  });
  const startPan = (event) => {
    if (zoom <= 1) return;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    const stage = stageRef.current?.getBoundingClientRect();
    const image = imageRef.current?.getBoundingClientRect();
    const maxX = stage && image ? Math.max(0, (image.width - stage.width) / 2) : 0;
    const maxY = stage && image ? Math.max(0, (image.height - stage.height) / 2) : 0;
    dragRef.current = { x: event.clientX, y: event.clientY, panX: pan.x, panY: pan.y, maxX, maxY, moved: false };
  };
  const movePan = (event) => {
    if (!dragRef.current) return;
    const offsetX = event.clientX - dragRef.current.x;
    const offsetY = event.clientY - dragRef.current.y;
    if (!dragRef.current.moved && Math.hypot(offsetX, offsetY) < 8) return;
    dragRef.current.moved = true;
    setPan({ x: Math.max(-dragRef.current.maxX, Math.min(dragRef.current.maxX, dragRef.current.panX + offsetX)), y: Math.max(-dragRef.current.maxY, Math.min(dragRef.current.maxY, dragRef.current.panY + offsetY)) });
  };
  const stopPan = () => { dragRef.current = null; };
  const zoomWithWheel = (event) => {
    event.preventDefault();
    event.stopPropagation();
    changeZoom(event.deltaY < 0 ? .2 : -.2);
  };

  if (!src) return null;
  return <div className="tj-image-viewer" role="dialog" aria-modal="true" aria-label={alt} onMouseDown={onClose}>
    <button className="tj-image-viewer-close" aria-label="Close image viewer" onClick={onClose}><X size={20}/></button>
    <div className="tj-image-viewer-controls" onMouseDown={(event) => event.stopPropagation()}>
      <button type="button" onClick={() => changeZoom(-0.25)} disabled={zoom <= 0.5} aria-label="Zoom out"><Minus size={17}/></button>
      <button type="button" className="tj-image-viewer-zoom-level" onClick={() => setZoom(1)} aria-label="Reset zoom">{Math.round(zoom * 100)}%</button>
      <button type="button" onClick={() => changeZoom(0.25)} disabled={zoom >= 4} aria-label="Zoom in"><Plus size={17}/></button>
    </div>
    <div ref={stageRef} className={`tj-image-viewer-stage ${zoom > 1 ? "tj-image-viewer-stage-pannable" : ""}`} onMouseDown={(event) => event.stopPropagation()} onWheel={zoomWithWheel} onPointerDown={startPan} onPointerMove={movePan} onPointerUp={stopPan} onPointerCancel={stopPan} onPointerLeave={stopPan}>
      <img ref={imageRef} src={src} alt={alt} draggable="false" style={{ transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})` }} />
    </div>
  </div>;
}

function ImagePreview({ src, media = null, displaySrc = "", alt = "Uploaded image", className = "", selected = false, onSelect }) {
  const openImage = React.useContext(ImageViewerContext);
  const [resolved, setResolved] = useState("");
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const previewRef = useRef(null);
  useEffect(() => {
    let active = true;
    setResolved(""); setError("");
    // Strategy Testing resolves its private shared-media references before it
    // opens this form. Use that verified display URL instead of sending the
    // raw tj-shared-media reference through the Trade Journal resolver.
    const load = () => (displaySrc ? Promise.resolve(displaySrc) : loadJournalImage(media || src)).then(value => { if (active) setResolved(value); }).catch(reason => { if (active) setError(reason.message || "Image unavailable"); });
    // Hidden sections and off-screen review screenshots don't trigger downloads.
    const observer = typeof IntersectionObserver === "undefined" ? null : new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) { observer.disconnect(); load(); }
    });
    if (observer && previewRef.current) observer.observe(previewRef.current); else load();
    return () => { active = false; observer?.disconnect(); };
  }, [src, media?.cloudRef, displaySrc, attempt]);
  return <button ref={previewRef} type="button" className={`tj-image-preview ${selected ? "tj-image-preview-selected" : ""} ${className}`} title={error || alt} onClick={(event) => { event.stopPropagation(); if (error) { setAttempt(value => value + 1); return; } if (!resolved) return; onSelect?.(src); openImage(resolved); }} aria-label={error ? `Retry ${alt}` : `View ${alt}`}>{resolved ? <img src={resolved} alt={alt} loading="lazy" /> : <span style={{color:"var(--tj-muted)",fontSize:"var(--text-min)"}}>{error ? "Retry image" : "Loading…"}</span>}</button>;
}

const screenshotSource = (screenshot) => typeof screenshot === "string" ? screenshot : screenshot?.src || "";
const screenshotCaption = (screenshot) => typeof screenshot === "object" && screenshot ? screenshot.caption || "" : "";
const resolvedScreenshotSource = (screenshot) => typeof screenshot === "object" && screenshot ? screenshot.displaySrc || "" : "";

/* ============================ SCREENSHOT UPLOADER ======================= */

function readImageData(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function ScreenshotUploader({ screenshots, onChange, max = 2, captions = false, emptyLabel = null, previewSource = null }) {
  const [dragOver, setDragOver] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [localImageNotice,setLocalImageNotice] = useState('');
  const fileRef = useRef(null);
  const pasteTargetRef = useRef(null);

  const addFiles = useCallback(async (files) => {
    setUploadError('');
    const room = max - screenshots.length;
    if (room <= 0) { setUploadError(`This uploader holds ${max} images. Remove an image before adding another.`); return; }
    const list = Array.from(files).slice(0, Math.max(0, room));
    for (const f of list) {
      const error = validateImageFile(f);
      if (error) { setUploadError(error); continue; }
      try {
        const dataUrl = await readImageData(f);
        setLocalImageNotice(LOCAL_IMAGE_WARNING);
        onChange((prev) => (prev.length >= max ? prev : [...prev, captions ? { src: dataUrl, caption: "" } : dataUrl]));
      } catch (e) { setUploadError('This image could not be read. The existing images have not been changed.'); }
    }
  }, [screenshots.length, onChange, max]);

  const pasteImage = (event) => {
    if (!shouldHandleImagePaste(event, pasteTargetRef.current)) return;
    const items = Array.from(event.clipboardData?.items || []).filter((item) => item.type.startsWith("image/"));
    if (!items.length) return;
    event.preventDefault();
    event.stopPropagation();
    addFiles(items.map((item) => item.getAsFile()));
  };

  const chooseFile = (event) => {
    event.stopPropagation();
    fileRef.current?.click();
  };

  return (
    <div className="tj-field">
      <div
        ref={pasteTargetRef}
        data-image-uploader="true"
        tabIndex={0}
        role="group"
        aria-label="Image session. Click to select for image paste; double-click to choose a file."
        className={`tj-dropzone ${dragOver ? "tj-dropzone-active" : ""}`}
        onClick={(event) => { if (event.target === event.currentTarget || event.target.closest(".tj-shot-grid") === null) pasteTargetRef.current?.focus(); }}
        onDoubleClick={chooseFile}
        onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); pasteTargetRef.current?.focus(); } }}
        onPaste={pasteImage}
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => { e.preventDefault(); setDragOver(false); addFiles(e.dataTransfer.files); }}
      >
        {screenshots.length === 0 ? (
          emptyLabel ? <button type="button" className="tj-trade-add-image" onClick={chooseFile}><ImagePlus className="tj-phone-image-icon" size={22} aria-hidden="true"/>{emptyLabel}</button> : <ImagePlus size={20} color="var(--tj-muted)" aria-label="Add screenshot" />
        ) : (
          <div className="tj-shot-grid">
            {screenshots.map((screenshot, i) => (
              <div key={i} className="tj-shot-thumb">
                <ImagePreview src={screenshotSource(screenshot)} displaySrc={previewSource?.(screenshot) || ""} alt={`Screenshot ${i + 1}`} />
                <ConfirmDeleteButton type="button" className="tj-shot-remove"
                  aria-label="Remove screenshot" onClick={async (e) => { e.stopPropagation(); onChange((prev) => prev.filter((_, idx) => idx !== i)); }}>
                  <X size={12} />
                </ConfirmDeleteButton>
                {captions && <input className="tj-shot-caption" value={screenshotCaption(screenshot)} placeholder="Caption" aria-label={`Caption for screenshot ${i + 1}`} onClick={(event) => event.stopPropagation()} onChange={(event) => onChange((prev) => prev.map((item, index) => index === i ? { src: screenshotSource(item), caption: event.target.value } : item))} />}
              </div>
            ))}
            {screenshots.length < max && (
              <button type="button" className="tj-shot-add" onClick={chooseFile} aria-label="Choose an image file"><Plus size={16} color="var(--tj-muted)" /></button>
            )}
          </div>
        )}
        <input ref={fileRef} type="file" accept="image/*" multiple style={{ display: "none" }}
          onChange={(e) => { addFiles(e.target.files); e.target.value = ""; }} />
      </div>
      {localImageNotice && <p role="status" className="tj-settings-hint">{localImageNotice}</p>}{uploadError && <small role="alert" style={{color:'var(--tj-red)'}}>{uploadError}</small>}
    </div>
  );
}

const tradeImageSessions = (screenshots) => {
  if (screenshots && !Array.isArray(screenshots) && typeof screenshots === "object") {
    return { entry: Array.isArray(screenshots.entry) ? screenshots.entry : [], exit: Array.isArray(screenshots.exit) ? screenshots.exit : [] };
  }
  const images = Array.isArray(screenshots) ? screenshots : [];
  return { entry: images.slice(0, 2), exit: images.slice(2, 4) };
};
const tradeScreenshotItems = (screenshots) => {
  const sessions = tradeImageSessions(screenshots);
  const seenSources = new Set();
  return [
    ...sessions.entry.map((screenshot, index) => ({ screenshot, label: "Entry", key: `entry-${index}` })),
    ...sessions.exit.map((screenshot, index) => ({ screenshot, label: "Exit", key: `exit-${index}` })),
  ].filter(({ screenshot }) => {
    const source = screenshotSource(screenshot);
    if (!source || seenSources.has(source)) return false;
    seenSources.add(source);
    return true;
  });
};

/* ============================== NEW TRADE MODAL ========================= */

function JournalEntryLayout({ children, initialPanel = 0, activePanel, onPanelChange, label = "Entry sections", compactNumbers = false, stacked = false }) {
  const panels = React.Children.toArray(children);
  const [internalActive, setInternalActive] = useState(initialPanel);
  const active = activePanel ?? internalActive;
  const selectPanel = index => { setInternalActive(index); onPanelChange?.(index); };
  const layoutId = React.useId();
  return <div className={`tj-entry-composer ${stacked ? "tj-entry-composer-stacked" : ""}`}>
    {!stacked && <div className="tj-entry-composer-tabs" role="tablist" aria-label={label}>{panels.map((panel,index) => <button key={panel.props.title} type="button" role="tab" aria-selected={active===index} id={`${layoutId}-tab-${index}`} aria-controls={`${layoutId}-panel-${index}`} onClick={()=>selectPanel(index)}><i>{compactNumbers ? `${index+1} ·` : String(index+1).padStart(2,"0")}</i>{panel.props.title}</button>)}</div>}
    <div className="tj-entry-composer-scroll">{panels.map((panel,index) => <div key={panel.props.title} role="tabpanel" id={`${layoutId}-panel-${index}`} aria-labelledby={`${layoutId}-tab-${index}`} hidden={!stacked && active!==index}>{panel.props.children}</div>)}</div>
  </div>;
}

// The level a balance's challenge card shows is the replay of its saved progress
// over its trades. Trade sizing must read that same level, not re-derive one
// from the live balance, or the two screens disagree.
export function savedBalanceChallengeLevel(progress, scoped) {
  if (!progress?.automation?.startedAt || !scoped) return null;
  const automation = { ...progress.automation, rewardRatio: progress.automation.rewardRatio ?? scoped.challengeReward };
  const baseline = { activeLevel: progress.activeLevel ?? progress.active_level ?? 1, statuses: progress.statuses || {}, notes: progress.notes || {}, automation };
  const start = challengeStartingBalance(baseline, scoped);
  if (!(start > 0)) return null;
  const mode = automation.mode || scoped.challengeMode || 'risk';
  const replay = replayChallenge(baseline, scoped);
  const currentPlan = replay.automation;
  const plan = adaptiveProjectedPlan(buildChallengePlan(start, mode, currentPlan.levelCount || scoped.challengeLevelCount || 30, currentPlan.rewardRatio, currentPlan), replay);
  if (!plan.length) return null;
  return { level: Math.min(Math.max(Number(replay.activeLevel) || 1, 1), plan.length), plan, mode };
}
export function NewTradeModal({ onClose, onSave, editing, draft, onDraftChange, panelStep, onPanelStepChange, onModeChange, onRequestCloseChange, onDiscardCheckChange, typeTags, mistakeTags, confluenceSessions, markups, rules, instruments = [], defaultCommission, account, riskPresets = [], challengeState = null, challengeStateFor = null, backtest = false, backtestLocalOnly = false, entryModelWorkspace = null, entryModelWorkspaces = null, testType = "backtest", lockedInstrument = null, saving: externalSaving = false, embedded = false, phoneDialogActive = true, onSaveAndNew = null }) {
  const confirm=useConfirmation();
  const {phone,summary}=usePhoneTradeDialog(onClose,phoneDialogActive);
  const testLabel = testType === "forward" ? "Forward Test" : "Backtest";
  const testTradeLabel = testType === "forward" ? "forward-test" : "simulated";
  const [confluenceOpen,setConfluenceOpen]=useState(false);
  const [ptTab,setPtTab]=useState("trade");
  const [ptSheet,setPtSheet]=useState(null);
  const [saveAttempted,setSaveAttempted]=useState(false);
  const [saving,setSaving]=useState(false);
  const [saveError,setSaveError]=useState("");
  const saveInFlight=useRef(false);
  // Desktop panel chapters: which are unfolded. Editing opens everything; a new trade starts on Plan, Prices and Process.
  const [ltOpen, setLtOpen] = useState(() => editing ? { plan:true, prices:true, timing:true, result:true, process:true, mind:true } : { plan:true, prices:true, process:true });
  // A new trade starts with the last trade's pair and direction (journal only, never when editing).
  const [tradeMemory] = useState(() => !editing && !draft && !backtest ? lastTradeMemory(account?.trades) : { asset: "", direction: "", recent: [] });
  const [startedFromMemory, setStartedFromMemory] = useState(() => !!tradeMemory.asset);
  const [form, setForm] = useState(() => {
    const currentTime = nowTime();
    const base = { id: persistentEntryId(), date: todayISO(), time: currentTime, closeDate: "", closeTime: "", asset: tradeMemory.asset || "", direction: tradeMemory.direction || "BUY", calculationMethod: account?.defaultRiskMethod || "price", riskPreset: "", riskPct: account?.defaultRiskPct || 1, stopLossPips: account?.defaultStopLossPips || "", takeProfitPips: "", exitPips: "", entryPrice: "", exitPrice: "", stopLossPrice: "", takeProfitPrice: "", plannedRr: null, realizedRr: null, grossPnl: "", commission: defaultCommission || 0, swap: 0, pnl: "", rr: "", entryType: "", entrySession: entrySessionFromOpenTime(currentTime, todayISO()), session: entrySessionFromOpenTime(currentTime, todayISO()), confluence: [], types: [], mistakes: [], moodBefore: "Neutral", moodAfter: "Neutral", context: "", screenshots: { entry: [], exit: [] }, premarketMarkupId: null, ruleEvaluations: [], strategy: "", timeframe: "", manualConversionRates:{} };
    const defaultBalanceResults = isMultiBalanceWorkspace(account) ? targetableBalances(account).filter(balance=>!account.lockedBalanceIds?.includes(balance.id)).slice(0, 1).map((balance) => ({ balanceId: balance.id, riskPct: base.riskPct, positionSize: "", grossPnl: "", commission: defaultCommission || 0, swap: 0, status: "closed" })) : [];
    if (!editing && !draft) return { ...base, balanceResults: defaultBalanceResults };
    const source = rawTradeClassification(backtest ? rawBacktestEntryModel(editing || draft) : editing || draft);
    const openTime = editing ? (source.time || "") : (source.time || currentTime);
    return { ...base, ...source, ...(!backtest ? {entryType:entryTypeKey(source)} : {}), calculationMethod: editing ? (source.calculationMethod || "legacy") : (source.calculationMethod || base.calculationMethod), balanceResults: Array.isArray(source.balanceResults) && source.balanceResults.length ? (editing ? balanceResultsForTradeEditor(source.balanceResults) : source.balanceResults) : defaultBalanceResults, grossPnl: isRunningTrade(source) ? "" : source.grossPnl, time: openTime, entryType: source.entryType || source.confluenceSession || "", entrySession: entrySessionFromOpenTime(openTime, source.date) || normalizeSession(source.entrySession || source.session || SESSIONS[2]), confluence: source.confluence || source.types || [], ruleEvaluations: source.ruleEvaluations || [] };
  });
  useEffect(() => { if (!backtest) onDraftChange?.(form); }, [backtest, form, onDraftChange]);
  const initialForm = useRef(null);
  useEffect(() => { if (initialForm.current === null) initialForm.current = JSON.stringify(form); }, []);
  const confirmDiscard = useCallback(async () => {
    return initialForm.current === null || JSON.stringify(form) === initialForm.current || await confirm({title:'Discard unsaved changes?',description:'You have unsaved trade changes. Closing now will discard them.',confirmLabel:'Discard Changes',cancelLabel:'Keep Editing'});
  }, [form, confirm]);
  const requestClose = useCallback(async () => {
    if (!await confirmDiscard()) return;
    onClose();
  }, [confirmDiscard, onClose]);
  useEffect(() => {
    onRequestCloseChange?.(requestClose);
    return () => onRequestCloseChange?.(null);
  }, [onRequestCloseChange, requestClose]);
  useEffect(() => {
    onDiscardCheckChange?.(confirmDiscard);
    return () => onDiscardCheckChange?.(null);
  }, [confirmDiscard, onDiscardCheckChange]);
  const multiBalance = isMultiBalanceWorkspace(account);
  const balanceTargets = targetableBalances(account);
  const selectedBalanceIdsForTrade = (form.balanceResults || []).map((result) => result.balanceId);
  const challengeSource = useMemo(() => {
    if (!multiBalance) return account;
    if (selectedBalanceIdsForTrade.length !== 1) return null;
    const selectedBalance = balanceTargets.find((balance) => balance.id === selectedBalanceIdsForTrade[0]);
    return selectedBalance ? scopeChallengeAccount(account, selectedBalance) : null;
  }, [account, balanceTargets, multiBalance, selectedBalanceIdsForTrade.join('|')]);
  const challengeRisk = useMemo(() => {
    if (backtest || editing || !challengeSource?.challengeEnabled) return null;
    // A paused challenge doesn't size trades: the account uses its normal risk until it resumes.
    if (isChallengePaused((multiBalance ? challengeStateFor?.(challengeSource.id) : challengeState)?.automation)) return null;
    let mode = multiBalance ? (challengeSource.challengeMode || 'risk') : (challengeState?.automation?.mode || challengeSource.challengeMode || 'risk');
    const levels = multiBalance ? (challengeSource.challengeLevelCount || 30) : (challengeState?.automation?.levelCount || challengeSource.challengeLevelCount || 30);
    const reward = multiBalance ? (challengeSource.challengeReward ?? null) : (challengeState?.automation?.rewardRatio ?? challengeSource.challengeReward ?? null);
    const automation = multiBalance ? null : challengeState?.automation;
    const startingBalance = Number(automation?.startingBalance ?? challengeSource.challengeStartingBalance ?? challengeSource.balance);
    const settings = automation || {adaptiveRiskPct: challengeSource.challengeAdaptiveRiskPct};
    let plan = buildChallengePlan(startingBalance, mode, levels, reward, settings);
    // Adaptive sizes the active level from the real balance.
    if (!multiBalance && challengeState) plan = adaptiveProjectedPlan(plan, challengeState);
    if (!plan.length) return null;
    let level = mode === 'adaptive'
      ? (multiBalance ? 1 : Math.min(challengeState?.activeLevel || 1, plan.length))
      : fundedChallengeLevel(plan, liveChallengeBalance(challengeSource));
    const saved = multiBalance ? savedBalanceChallengeLevel(challengeStateFor?.(challengeSource.id), challengeSource) : null;
    if (saved) { plan = saved.plan; level = saved.level; mode = saved.mode; }
    const row = plan[level - 1];
    if (!row) return null;
    return { ...row, mode };
  }, [account, backtest, balanceTargets, challengeSource, challengeState, challengeStateFor, editing, multiBalance, selectedBalanceIdsForTrade.join('|')]);
  const challengePresetName = challengeRisk ? `Challenge · Level ${challengeRisk.level}` : '';
  useEffect(() => {
    if (!challengeRisk) return;
    setForm((current) => ({ ...current, riskPreset: challengePresetName, riskPct: String(Number(challengeRisk.riskPct.toFixed(2))) }));
  }, [challengePresetName, challengeRisk?.riskPct]);
  const activeRules = rules.filter((rule) => rule.active);
  const classificationPanel = !backtest && (classificationWritingEnabled || !!account?.classification);
  const entryChoices = classificationPanel ? entryTypeOptions(account,form.entryType)
    : confluenceSessions.map(name=>({id:name,name}));
  const modelWorkspaces=entryModelWorkspaces || [entryModelWorkspace || account];
  const modelWorkspace=backtest ? backtestModelWorkspace(form,modelWorkspaces,entryModelWorkspace || account) || entryModelWorkspace || account : account;
  const entryConfluenceLibrary=readEntryConfluenceLibrary(modelWorkspace,modelWorkspace?.typeTags || typeTags,modelWorkspace?.confluenceSessions || confluenceSessions);
  const modelValue=backtestModelLabel(form,modelWorkspaces);
  const selectEntryModel=(value,choice)=>{
    if (!backtest) {set('entryType',value);return;}
    try {
      const next=(backtestModelLinksEnabled(backtestLocalOnly && localJournal.isLocalJournal()) || backtestCloudModelLinksEnabled(!backtestLocalOnly && !localJournal.isLocalJournal()))
        ? selectBacktestModel(form,modelWorkspace,value,choice) : {...form,strategy:value,entryType:value};
      setForm(next);setSaveError('');
    } catch(error) {setSaveError(error.message);}
  };
  const entryTypeField = <Field label="Entry Type"><EntryTypeControl library={entryConfluenceLibrary}
    valueMode={backtest ? 'label' : 'id'} value={backtest ? modelValue : form.entryType}
    onChange={selectEntryModel}/></Field>;
  const confluencePanel = classificationPanel ? <ConfluenceControls library={entryConfluenceLibrary}
    selected={form.confluence} onChange={value=>set("confluence",value)}/> : null;
  const recentMarkups = useMemo(() => [...markups].sort((a, b) => `${b.date || ""} ${b.time || ""}`.localeCompare(`${a.date || ""} ${a.time || ""}`)).slice(0, 3), [markups]);
  const liveBalance = Number(account?.balance || 0) + (account?.trades || []).reduce((sum, trade) => sum + Number(trade.pnl || 0), 0);
  const riskAmount = challengeRisk ? Number(challengeRisk.risk) : Math.max(0, liveBalance * (Number(form.riskPct) || 0) / 100);
  const riskAmountLabel = `${fmtMoney(riskAmount, account?.baseCurrency)} at risk`;
  const selectedSizingSpec = useMemo(() => getInstrumentSpec(form.asset, account?.positionSizing?.instrumentSpecifications || account?.instrumentSpecifications || {}).spec, [account?.instrumentSpecifications, account?.positionSizing?.instrumentSpecifications, form.asset]);
  const stopDistanceUnitLabel = selectedSizingSpec?.pipSize ? 'Pips' : 'Ticks';
  const manualRatesFor = (spec, currency) => {
    const pair = spec?.profitCurrency && currency ? `${spec.profitCurrency}${currency}` : '';
    const rate = Number(form.manualConversionRates?.[pair]);
    return rate > 0 ? { [pair]:{ rate, updatedAt:new Date().toISOString(), source:'manual trade entry' } } : {};
  };
  const setManualConversionRate = (pair, value) => setForm((current) => ({ ...current, manualConversionRates:{ ...(current.manualConversionRates || {}), [pair]:value } }));
  const positionSuggestion = useMemo(() => {
    if (!account?.positionSizeEnabled) return null;
    const currency = normalizeCurrency(account.baseCurrency);
    const result = calculatePositionSize({
      instrument: form.asset, accountCurrency: currency, riskAmount,
      entryPrice: form.entryPrice, stopLossPrice: form.stopLossPrice,
      stopLossDistance: form.stopLossPips,
      distanceUnit: form.calculationMethod === 'pips' ? (selectedSizingSpec?.pipSize ? 'pips' : 'ticks') : 'price',
      specifications: account.positionSizing?.instrumentSpecifications || account.instrumentSpecifications || {},
      conversionRates: manualRatesFor(selectedSizingSpec, currency),
    });
    const unit = result.spec?.pipSize ? 'pip' : 'tick';
    const stopDistance = result.ok ? (result.spec?.pipSize ? result.distance / result.spec.pipSize : result.ticks) : 0;
    return { ...result, currency, lots:result.volume || 0, pips:stopDistance, stopUnit:unit, supported:result.ok, riskAmount };
  }, [account, form.asset, form.calculationMethod, form.entryPrice, form.manualConversionRates, form.stopLossPips, form.stopLossPrice, riskAmount, selectedSizingSpec]);
  const multiChallengeSizing = useMemo(() => {
    if (!multiBalance || backtest || editing) return [];
    return (form.balanceResults || []).flatMap((result) => {
      const balance = balanceTargets.find((item) => item.id === result.balanceId);
      if (!balance) return [];
      const scoped = scopeChallengeAccount(account, balance);
      if (!scoped.challengeEnabled || isChallengePaused(challengeStateFor?.(balance.id)?.automation)) return [];
      let mode = scoped.challengeMode || "risk";
      let plan = buildChallengePlan(Number(scoped.challengeStartingBalance ?? scoped.balance), mode, scoped.challengeLevelCount || 30, scoped.challengeReward ?? null, {adaptiveRiskPct: scoped.challengeAdaptiveRiskPct});
      if (!plan.length) return [];
      let level = mode === "adaptive" ? 1 : fundedChallengeLevel(plan, liveChallengeBalance(scoped));
      const saved = savedBalanceChallengeLevel(challengeStateFor?.(balance.id), scoped);
      if (saved) { plan = saved.plan; level = saved.level; mode = saved.mode; }
      const row = plan[level - 1];
      if (!row) return [];
      const currency = normalizeCurrency(scoped.baseCurrency);
      const scopedSpecifications = scoped.positionSizing?.instrumentSpecifications || scoped.instrumentSpecifications || account.positionSizing?.instrumentSpecifications || {};
      const scopedSpec = getInstrumentSpec(form.asset, scopedSpecifications).spec;
      const sizing = calculatePositionSize({
        instrument:form.asset, accountCurrency:currency, riskAmount:Number(row.risk), entryPrice:form.entryPrice,
        stopLossPrice:form.stopLossPrice, stopLossDistance:form.stopLossPips,
        distanceUnit:form.calculationMethod === 'pips' ? (scopedSpec?.pipSize ? 'pips' : 'ticks') : 'price',
        specifications:scopedSpecifications,
        conversionRates:manualRatesFor(scopedSpec, currency),
      });
      const pips = sizing.ok ? (sizing.spec?.pipSize ? sizing.distance / sizing.spec.pipSize : sizing.ticks) : 0;
      return [{ balance, row, mode, currency, pips, lots:sizing.volume || 0, supported:sizing.ok, sizing }];
    });
  }, [account, backtest, balanceTargets, editing, form.asset, form.balanceResults, form.calculationMethod, form.entryPrice, form.manualConversionRates, form.stopLossPips, form.stopLossPrice, multiBalance, challengeStateFor]);
  const completedRules = activeRules.filter((rule) => form.ruleEvaluations.some((entry) => entry.ruleId === rule.id && entry.checked)).length;
  const ruleRating = activeRules.length ? (completedRules / activeRules.length) * 2 : 0;
  // Multi-account trades are completed per selected account. The shared
  // workspace P&L field is intentionally empty in that flow, so it must not
  // decide whether the trade is still open.
  const hasCompletedAccountResult = (form.balanceResults || []).some(result => hasTradeResult(result.grossPnl));
  const backtestExit = backtest && (form.calculationMethod === "pips"
    ? hasTradeResult(form.exitPips)
    : form.calculationMethod === "price" && hasTradeResult(form.exitPrice));
  const isRunning = multiBalance ? !hasCompletedAccountResult : !hasTradeResult(form.grossPnl) && !backtestExit;
  const liveNetPnl = (Number(form.grossPnl) || 0) - (Number(form.commission) || 0) - (Number(form.swap) || 0);
  const isLossResult = liveNetPnl < 0;
  const riskCalculation = useMemo(() => {
    const number = (value) => value === "" || value == null ? NaN : Number(value);
    const round = (value) => Number.isFinite(value) ? Number(value.toFixed(2)) : null;
    const method = form.calculationMethod || "legacy";
    if (method === "pips") {
      const stop = number(form.stopLossPips), target = number(form.takeProfitPips), closed = number(form.exitPips);
      return {
        planned: stop > 0 && target > 0 ? round(target / stop) : null,
        realized: stop > 0 && Number.isFinite(closed) ? round(closed / stop) : null,
      };
    }
    if (method === "price") {
      const entry = number(form.entryPrice), stop = number(form.stopLossPrice), target = number(form.takeProfitPrice), exit = number(form.exitPrice);
      const riskDistance = form.direction === "SELL" ? stop - entry : entry - stop;
      const targetDistance = form.direction === "SELL" ? entry - target : target - entry;
      const exitDistance = form.direction === "SELL" ? entry - exit : exit - entry;
      return {
        planned: riskDistance > 0 && targetDistance > 0 ? round(targetDistance / riskDistance) : null,
        realized: riskDistance > 0 && Number.isFinite(exit) ? round(exitDistance / riskDistance) : null,
      };
    }
    return { planned: null, realized: null };
  }, [form.calculationMethod, form.direction, form.entryPrice, form.stopLossPrice, form.takeProfitPrice, form.stopLossPips, form.takeProfitPips, form.exitPrice, form.exitPips, isRunning]);
  // Rules set to Auto in Journal Setup are checked from the trade itself (ruleAutoCheck.js).
  const autoRuleResults = useMemo(() => {
    if (backtest || !activeRules.some((rule) => rule.autoCheck)) return {};
    const number = (value) => value === "" || value == null ? NaN : Number(value);
    const pipSize = Number(selectedSizingSpec?.pipSize) || 0;
    const priceStop = Math.abs(number(form.entryPrice) - number(form.stopLossPrice));
    const stopPips = form.calculationMethod === "pips" ? number(form.stopLossPips)
      : positionSuggestion?.supported && positionSuggestion.pips > 0 ? positionSuggestion.pips
      : pipSize && Number.isFinite(priceStop) && priceStop > 0 ? priceStop / pipSize : NaN;
    // Challenge accounts are held to their own level's plan; other accounts to the rule's fixed limit.
    const planFor = (balanceId) => multiChallengeSizing.find((item) => item.balance.id === balanceId)?.row;
    const plainResults = multiBalance ? (form.balanceResults || []).filter((result) => !planFor(result.balanceId)) : [];
    const risks = multiBalance ? plainResults.map((result) => number(result.riskPct)).filter((value) => value > 0) : [number(form.riskPct)];
    const firstPlan = multiBalance && !plainResults.length ? planFor(form.balanceResults?.[0]?.balanceId) : null;
    return evaluateAutoRules(activeRules, {
      id: form.id, date: form.date, time: form.time,
      dayTrades: (account?.trades || []).filter((trade) => trade.date === form.date),
      cap: account?.breakevenCap || 0,
      stopPips, targetR: riskCalculation.planned,
      riskPct: firstPlan ? firstPlan.riskPct : risks.length ? Math.max(...risks) : NaN,
      challenge: challengeRisk ? { level: challengeRisk.level, riskPct: challengeRisk.riskPct } : firstPlan ? { level: firstPlan.level, riskPct: firstPlan.riskPct } : null,
    });
  }, [account?.breakevenCap, account?.trades, activeRules, backtest, challengeRisk, multiChallengeSizing, form.balanceResults, form.calculationMethod, form.date, form.entryPrice, form.id, form.riskPct, form.stopLossPips, form.stopLossPrice, form.time, multiBalance, positionSuggestion, riskCalculation.planned, selectedSizingSpec]);
  const autoRuleKey = JSON.stringify(autoRuleResults);
  // A trade already saved keeps the rule ticks it was saved with; the check only shows beside each rule.
  useEffect(() => {
    if (backtest || editing) return;
    setForm((current) => { const next = syncAutoEvaluations(current.ruleEvaluations, activeRules, autoRuleResults); return next === current.ruleEvaluations ? current : { ...current, ruleEvaluations: next }; });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoRuleKey, backtest, editing]);
  const autoMissed = editing ? [] : activeRules.filter((rule) => autoRuleResults[rule.id]?.status === "missed");
  const autoNote = autoMissed.length ? <p className="ra-note">{autoMissed.length === 1 ? `1 rule missed: ${autoRuleResults[autoMissed[0].id].detail}.` : `${autoMissed.length} rules missed.`} You can still save the trade.</p> : null;
  const autoLine = (rule) => { const outcome = autoRuleResults[rule.id]; return outcome ? <span className={`ra-auto ${outcome.status === "missed" ? "is-missed" : ""}`}>⚡ Auto · {outcome.detail}</span> : null; };
  const isAutoRule = (rule) => !editing && !!autoRuleResults[rule.id] && autoRuleResults[rule.id].status !== "unknown";
  const resultRating = liveNetPnl > 0 ? 1 : liveNetPnl < 0 ? -1 : 0;
  const markupRating = backtest ? 0 : (form.premarketMarkupId ? 2 : 0);
  const mistakePenalty = form.mistakes.length;
  // Hidden tags stay tappable on a trade that already has them.
  const mistakeOptions = [...mistakeTags, ...form.mistakes.filter((tag) => !mistakeTags.some((item) => String(item).toLowerCase() === String(tag).toLowerCase()))];
  const calculatedRating = clamp(ruleRating + resultRating + markupRating - mistakePenalty, 0, 5);
  const tradeValidation = useMemo(() => validateTradeForm({
    form,
    accountId:account?.id,
    multiBalance,
    validBalanceIds:balanceTargets.map(balance=>balance.id),
    isRunning,
    realizedR:riskCalculation.realized,
  }), [account?.id, balanceTargets, form, isRunning, multiBalance, riskCalculation.realized]);
  useEffect(() => {
    publishTradeEntryValidation({ active:saveAttempted, errors:tradeValidation.errors });
    return () => publishTradeEntryValidation({ active:false, errors:{} });
  }, [saveAttempted, tradeValidation.errors]);
  const focusFirstValidationError = () => {
    const target = tradeValidation.firstField && (document.getElementById(`trade-field-${tradeValidation.firstField}`) || document.querySelector('.tj-balance-target-picks'));
    window.setTimeout(() => { target?.scrollIntoView?.({block:'center',behavior:'smooth'}); target?.querySelector?.('input, select, button')?.focus?.(); }, 0);
  };
  const set = (key, value) => setForm((current) => ({ ...current, [key]: value }));
  const rememberedTrade = startedFromMemory && form.asset === tradeMemory.asset && form.direction === (tradeMemory.direction || "BUY");
  // Log trade: the last instrument is picked silently; nothing is shown under the picker.
  const pairMemory = null;
  const applyRiskPreset = (name) => {
    const preset = riskPresets.find((item) => item.name === name);
    setForm((current) => ({
      ...current,
      riskPreset: name,
      ...(preset ? {
        riskPct: preset.risk,
        ...(current.calculationMethod === "pips" && Number(current.stopLossPips) > 0 ? { takeProfitPips: String(Number(current.stopLossPips) * Number(preset.rr)) } : {}),
        ...(current.calculationMethod === "price" && Number(current.entryPrice) > 0 && Number(current.stopLossPrice) > 0 ? (() => {
          const distance = current.direction === "SELL" ? Number(current.stopLossPrice) - Number(current.entryPrice) : Number(current.entryPrice) - Number(current.stopLossPrice);
          if (!(distance > 0)) return {};
          return { takeProfitPrice: String(current.direction === "SELL" ? Number(current.entryPrice) - distance * Number(preset.rr) : Number(current.entryPrice) + distance * Number(preset.rr)) };
        })() : {}),
        balanceResults: (current.balanceResults || []).map((result) => ({ ...result, riskPct: preset.risk })),
      } : {}),
    }));
  };
  const selectedBalanceIds = new Set((form.balanceResults || []).map((result) => result.balanceId));
  const toggleBalanceTarget = (balance, checked) => setForm((current) => {
    const currentResults = current.balanceResults || [];
    if (!checked) return { ...current, balanceResults: currentResults.filter((result) => result.balanceId !== balance.id) };
    return { ...current, balanceResults: [...currentResults, { balanceId: balance.id, riskPct: current.riskPct, positionSize: "", grossPnl: current.grossPnl, commission: current.commission, swap: current.swap, status: current.grossPnl === "" ? "open" : "closed" }] };
  });
  const setBalanceResult = (balanceId, key, value) => setForm((current) => ({ ...current, balanceResults: (current.balanceResults || []).map((result) => result.balanceId === balanceId ? { ...result, [key]: value } : result) }));
  const setOpenTime = (value) => setForm((current) => ({ ...current, time: value, entrySession: entrySessionFromOpenTime(value, current.date) || current.entrySession }));
  const toggleArr = (key, value) => setForm((current) => ({
    ...current, [key]: current[key].includes(value) ? current[key].filter((item) => item !== value) : [...current[key], value],
  }));
  const setScreenshots = (session) => (updater) => setForm((current) => {
    const sessions = tradeImageSessions(current.screenshots);
    sessions[session] = updater(sessions[session]);
    return { ...current, mediaEdited: true, screenshots: sessions };
  });
  const toggleRule = (rule, checked) => setForm((current) => ({
    ...current,
    ruleEvaluations: [...current.ruleEvaluations.filter((entry) => entry.ruleId !== rule.id), { ruleId: rule.id, name: rule.text, checked }],
  }));
  const save = async (andNew = false) => {
    if (saving || externalSaving || saveInFlight.current) return;
    setSaveError("");
    setSaveAttempted(true);
    // The side panel shows the Execution tab, where every required field lives, before focusing the first one.
    if (!tradeValidation.valid) { if (embedded && !phone) onPanelStepChange?.(0); focusFirstValidationError(); return; }
    if (positionSizingError) return;
    const grossPnl = isRunning ? null : Number(form.grossPnl), commission = Number(form.commission) || 0, swap = Number(form.swap) || 0;
    if (!multiBalance && !isRunning && !Number.isFinite(grossPnl)) return;
    const manualCTraderOpening = /Imported cTrader position #.*\[close-only\]/i.test(form.context || "") && !cTraderOpeningWasEnteredManually(form) && form.date && form.time;
    const note = tradeNote(form);
    const context = `${manualCTraderOpening ? `${note} [opening-time:manual]` : note}${isRunning ? ` ${RUNNING_TRADE_MARKER}` : ""}`.trim();
    const entrySession = entrySessionFromOpenTime(form.time, form.date) || form.entrySession;
    const balanceResults = multiBalance ? (form.balanceResults || []).map((result) => {
      const resultIsRunning = !hasTradeResult(result.grossPnl);
      // Keep the lot size and risk each account was sized with, so Trade Logs can show them later.
      // A challenge account always records its own level's planned risk, even when no lot size could be worked out.
      const planned = multiChallengeSizing.find((item) => item.balance.id === result.balanceId);
      const sized = planned && planned.supported && planned.lots > 0 ? planned : null;
      const sizedFields = { ...(planned ? { riskPct: Number(planned.row.riskPct.toFixed(2)) } : {}), ...(sized ? { positionSize: result.positionSize === "" || result.positionSize == null ? Number(sized.lots.toFixed(3)) : result.positionSize } : {}) };
      return { ...result, ...sizedFields, entryPrice: result.entryPrice ?? form.entryPrice, exitPrice: result.exitPrice ?? form.exitPrice, closeDate: resultIsRunning ? null : result.closeDate || form.closeDate, closeTime: resultIsRunning ? null : result.closeTime || form.closeTime, grossPnl: resultIsRunning ? 0 : Number(result.grossPnl), commission: Number(result.commission) || 0, swap: Number(result.swap) || 0, netPnl: (Number(result.grossPnl) || 0) - (Number(result.commission) || 0) - (Number(result.swap) || 0), status: resultIsRunning ? "open" : "closed" };
    }) : [];
    if (multiBalance && !balanceResults.length) return;
    const multiGrossPnl = balanceResults.reduce((total, result) => total + (Number(result.grossPnl) || 0), 0);
    const multiCommission = balanceResults.reduce((total, result) => total + (Number(result.commission) || 0), 0);
    const multiSwap = balanceResults.reduce((total, result) => total + (Number(result.swap) || 0), 0);
    const savedGrossPnl = multiBalance ? multiGrossPnl : grossPnl;
    const savedCommission = multiBalance ? multiCommission : commission;
    const savedSwap = multiBalance ? multiSwap : swap;
    const calculated = isRunning ? null : riskCalculation.realized;
    const legacyRr = form.calculationMethod === "legacy" && form.rr !== "" && form.rr != null ? Number(form.rr) : null;
    const { manualConversionRates, ...savedForm } = form;
    saveInFlight.current=true;
    setSaving(true);
    try {
      const saved = await (andNew && onSaveAndNew ? onSaveAndNew : onSave)({ ...savedForm, plannedRr: riskCalculation.planned, realizedRr: calculated, balanceResults, entrySession, context, session: entrySession, types: form.confluence, confluenceSession: form.entryType, closeDate: isRunning ? null : form.closeDate, closeTime: isRunning ? null : form.closeTime, grossPnl: isRunning ? 0 : savedGrossPnl, commission: savedCommission, swap: savedSwap, pnl: isRunning ? 0 : savedGrossPnl - savedCommission - savedSwap, rr: backtest && (form.rr === "" || form.rr == null) ? null : calculated ?? legacyRr, rating: isRunning ? ruleRating + markupRating : calculatedRating });
      if (saved === false) setSaveError("Trade was not saved to this device. Check storage access, then retry.");
    } catch (error) {
      setSaveError(error?.message || "Trade was not saved to this device. Check storage access, then retry.");
    } finally {
      saveInFlight.current=false;
      setSaving(false);
    }
  };
  const timingError = isRunning ? "" : tradeTimingError(form);
  const multiSizingFailure = account?.positionSizeEnabled && multiChallengeSizing.length > 1
    ? multiChallengeSizing.find(({ supported, lots }) => !supported || !(lots > 0))
    : null;
  const positionSizingError = account?.positionSizeEnabled && !backtest && !editing
    ? (multiSizingFailure?.sizing?.error || (!multiBalance && (!positionSuggestion?.supported || !(positionSuggestion.lots > 0)) ? (positionSuggestion?.error || "Enter a valid entry and stop loss, or a positive stop distance.") : ""))
    : "";
  // Position sizing blocks saving until a valid entry and stop are supplied.
  // Keep the visual required indicator aligned with that validation rule.
  const positionSizeRequired = account?.positionSizeEnabled && !backtest && !editing;
  // Desktop side panel layout (sidePanelTrade.css). Same form state, handlers, calculations,
  // validation and save as the phone and backtest layout below; only the markup differs.
  const desk = (embedded || backtest) && !phone;
  const deskMissing = Object.keys(tradeValidation.errors).filter((key) => !key.includes("-")).length;
  const entryStopRequired = positionSizeRequired || (!isRunning && form.calculationMethod === "price");
  const pipsStopRequired = positionSizeRequired || (!isRunning && form.calculationMethod === "pips");
  const multiSizing = multiChallengeSizing.length > 1;
  const deskRiskAmount = multiSizing ? multiChallengeSizing.reduce((total, item) => total + (Number(item.row.risk) || 0), 0) : riskAmount;
  const deskRiskPct = challengeRisk ? challengeRisk.riskPct : (Number(form.riskPct) || 0);
  const riskCurrencyCode = multiSizing ? multiChallengeSizing[0].currency : account?.baseCurrency;
  const riskParts = new Intl.NumberFormat(undefined, { minimumFractionDigits:2, maximumFractionDigits:2 }).formatToParts(Math.abs(deskRiskAmount || 0));
  const decimalAt = riskParts.findIndex((part) => part.type === "decimal");
  const riskWhole = riskParts.slice(0, decimalAt < 0 ? riskParts.length : decimalAt).map((part) => part.value).join("");
  const riskCents = decimalAt < 0 ? "" : riskParts.slice(decimalAt).map((part) => part.value).join("");
  const riskBadge = multiSizing ? `${multiChallengeSizing.length} challenge accounts` : challengeRisk ? `${challengePresetName} · ${challengeModeName(challengeRisk.mode)}` : (form.riskPreset || "Custom risk");
  const singleSized = !multiSizing && positionSuggestion?.supported && positionSuggestion.lots > 0;
  const sizingNotice = multiSizing ? null : !form.asset
    ? { tone:"", text:"Select an instrument and add a stop loss to calculate position size." }
    : positionSuggestion?.conversionRequired ? null
    : positionSuggestion && !positionSuggestion.spec ? { tone:"error", text:positionSuggestion.error }
    : !singleSized ? { tone:"", text:positionSuggestion?.error === "Enter a positive risk amount." ? positionSuggestion.error : "Add a stop loss to calculate position size." } : null;
  const ringOffset = 263.89 * (1 - Math.min(Math.max(deskRiskPct, 0), 100) / 100);
  const deskCard = (Icon, title, subtitle, aside = null) => <header className="sp-card-head"><i aria-hidden="true"><Icon size={16} strokeWidth={2.2}/></i><div><h3>{title}</h3>{subtitle && <small>{subtitle}</small>}</div>{aside && <div className="sp-card-aside">{aside}</div>}</header>;
  const deskChip = (label, selected, onToggle, tone = "", disabled = false, reason = undefined) => <button key={label} title={reason} aria-label={reason ? `${label}. ${reason}` : undefined} type="button" className={`sp-chip ${tone} ${selected ? "is-on" : ""}`} aria-pressed={selected} disabled={disabled} onClick={onToggle}><span className="sp-chip-check" aria-hidden="true"><Check size={11} strokeWidth={3}/></span>{label}</button>;
  const deskSegment = (options, value, onChange, tone) => <div className={`sp-seg ${tone}`} role="group">{options.map(([option, label]) => <button key={option} type="button" data-value={option} aria-pressed={value === option} onClick={() => onChange(option)}>{label}</button>)}</div>;
  // Desktop side panel (redesign): ticket + position tool, then six folding chapters (TradePanelParts.jsx).
  const ltPrice = form.calculationMethod === "price";
  const ltChapters = [
    ["plan", "Plan", !!form.asset ? "done" : "todo"],
    ["prices", "Prices", form.calculationMethod === "legacy" ? (form.rr !== "" && form.rr != null ? "done" : "todo") : (ltPrice ? (form.entryPrice && form.stopLossPrice ? "done" : form.entryPrice || form.stopLossPrice ? "part" : "todo") : (form.stopLossPips ? "done" : "todo"))],
    ["timing", "Timing", form.date && form.time && (isRunning || (form.closeDate && form.closeTime)) ? "done" : form.date || form.time ? "part" : "todo"],
    ["result", "Result", isRunning ? "part" : "done"],
    ["process", "Process", (activeRules.length && completedRules === activeRules.length) || form.context?.trim() || form.mistakes.length || form.confluence.length ? "done" : "todo"],
    ["mind", "Mind", (tradeImageSessions(form.screenshots).entry || []).length || (tradeImageSessions(form.screenshots).exit || []).length ? "done" : "todo"],
  ];
  const ltDone = ltChapters.filter(([, , state]) => state === "done").length;
  const ltToggle = (id) => setLtOpen((current) => ({ ...current, [id]: !current[id] }));
  const ltJump = (id) => { setLtOpen((current) => ({ ...current, [id]: true })); window.setTimeout(() => document.getElementById(`lt-ch-${id}`)?.scrollIntoView({ behavior:"smooth", block:"start" }), 40); };
  const ltChapter = (id, n, title, sub, summary, children, bare = false) => <Chapter key={id} id={id} n={n} icon={id} title={title} sub={sub} summary={summary} done={ltChapters.find((item) => item[0] === id)?.[2] === "done"} open={!!ltOpen[id]} onToggle={() => ltToggle(id)} bare={bare}>{children}</Chapter>;
  const ltRiskText = deskRiskAmount > 0 ? `−${fmtMoney(deskRiskAmount, riskCurrencyCode).replace(/^[+-]/, "")}` : null;
  const ltRewardText = riskCalculation.planned != null && riskAmount > 0 && !multiSizing ? `+${fmtMoney(riskAmount * riskCalculation.planned, riskCurrencyCode).replace(/^[+-]/, "")}` : null;
  const ltSave = (next = false) => { if (!tradeValidation.valid) setLtOpen({ plan:true, prices:true, timing:true, result:true, process:true, mind:true }); return save(next); };
  // Risk card: risk + level, and the lot size when the position calculator is on. Prices stay in "Prices & risk".
  const ltCalc = !!account?.positionSizeEnabled;
  const ltMoney = (value, currency) => fmtMoney(value, currency).replace(/^[+-]/, "");
  const ltTag = (name) => String(name || "").replace(/[^A-Za-z0-9 ]/g, "").split(/\s+/).filter(Boolean).map((word) => word[0]).join("").slice(0, 2).toUpperCase() || "AC";
  const ltRiskTiles = multiSizing ? multiChallengeSizing.map(({ balance, row, currency, lots, supported, sizing }) => ({
    key: balance.id, tag: ltTag(balance.name), level: `Level ${row.level}`, risk: ltMoney(row.risk, currency),
    pct: `${(Number(row.riskPct) || 0).toFixed(2)}%`, lots: ltCalc ? (supported && lots > 0 ? `${lots.toFixed(2)}${sizing?.spec?.volumeUnit && sizing.spec.volumeUnit !== "lots" ? ` ${sizing.spec.volumeUnit}` : ""}` : "—") : null,
  })) : [];
  const ltRiskSingle = !multiSizing && (ltCalc || challengeRisk) && deskRiskAmount > 0 ? {
    risk: ltMoney(deskRiskAmount, riskCurrencyCode), pct: deskRiskPct,
    level: challengeRisk ? `${challengeSource?.name ? `${challengeSource.name} · ` : ""}Level ${challengeRisk.level}` : "",
    lots: ltCalc ? (singleSized ? positionSuggestion.lots.toFixed(2) : "—") : null,
  } : null;
  const deskContent = <div className="sp-form sp-trade lt">
    <header className="lt-top"><div><h2>{editing ? (backtest ? `Edit ${testTradeLabel} trade` : "Edit trade") : (backtest ? `Log ${testTradeLabel} trade` : "Log trade")}</h2><p>{backtest && <><b>Simulated</b> · </>}Fields marked <b>*</b> are required</p></div><button type="button" className="tj-modal-close sp-close" aria-label={editing ? (backtest ? `Close edit ${testTradeLabel} trade` : "Close edit trade") : (backtest ? `Close log ${testTradeLabel} trade` : "Close log trade")} title="Close (Esc)" onClick={requestClose}><X size={16} strokeWidth={2.4}/></button></header>
    <div className="sp-scroll">
      <section className="lt-ticket" data-direction={form.direction} ref={summary}>
        <div className="lt-tk-row">
          <span className={`lt-sym ${form.asset ? "" : "is-empty"}`}>{form.asset || "New trade"}</span>
          <div className="lt-dir" role="group" aria-label="Direction">{["BUY", "SELL"].map((value) => <button key={value} type="button" data-value={value} aria-pressed={form.direction === value} onClick={() => set("direction", value)}>{value}</button>)}</div>
          <span className={`lt-status ${isRunning ? "is-running" : "is-closed"}`}>{isRunning ? "Running" : "Closed"}</span>
        </div>
        <RiskCard single={ltRiskSingle} tiles={ltRiskTiles}/>
        {account?.positionSizeEnabled && (sizingNotice || (!multiSizing && positionSuggestion?.conversionRequired)) && <div className="sp-risk-results">
          {sizingNotice && <div className={`sp-risk-note ${sizingNotice.tone === "error" ? "is-error" : ""}`} role={sizingNotice.tone === "error" ? "alert" : undefined}><i aria-hidden="true">{sizingNotice.tone === "error" ? <AlertTriangle size={15}/> : <Info size={15}/>}</i><span>{sizingNotice.text}</span></div>}
          {!multiSizing && positionSuggestion?.conversionRequired && <div className="sp-risk-note sp-risk-convert"><i aria-hidden="true"><Info size={15}/></i><span><strong>Currency conversion required.</strong> Your account is in {positionSuggestion.accountCurrency}, but {form.asset} settles in {positionSuggestion.profitCurrency}. Enter a current {positionSuggestion.conversionRequired} rate. It is used only for this calculation.</span><input type="number" min="0" step="any" className="tj-input" aria-label={`Manual ${positionSuggestion.conversionRequired} rate`} placeholder={`${positionSuggestion.conversionRequired} rate`} value={form.manualConversionRates?.[positionSuggestion.conversionRequired.replace('/','')] || ''} onChange={(event) => setManualConversionRate(positionSuggestion.conversionRequired.replace('/',''), event.target.value)} /></div>}
        </div>}
      </section>
      <ChapterRail items={ltChapters.map(([id, label, state]) => ({ id, label, state: saveAttempted && deskMissing && state !== "done" && ["plan","prices","timing","result"].includes(id) ? "error" : state }))} onJump={ltJump}/>
      {ltChapter("plan", 1, "Plan", "Setup and where it came from", form.asset ? `${form.asset}${form.entrySession ? ` · ${form.entrySession}` : ""}` : "Instrument needed", <div className="sp-grid sp-c2 sp-keep">
        <Field label="Instrument" required><InstrumentPicker value={form.asset} onChange={(value) => set("asset", value)} options={instruments} />{pairMemory}</Field>
        <Field label="Entry Session"><div className="tj-input sp-readonly sp-auto">{form.entrySession || "Set an open time"}<span>Auto</span></div></Field>
        {entryTypeField}
        <Field label="Trade plan"><ThemeSelect className="tj-input" value={form.premarketMarkupId || ""} onChange={(event) => set("premarketMarkupId", event.target.value || null)}><option value="">None</option>{recentMarkups.map((markup) => <option key={markup.id} value={markup.id}>{formatDate(markup.date)} · {markup.instrument || markup.market || "Untitled"} · {markup.bias || "No bias"}</option>)}</ThemeSelect></Field>
      </div>)}
      {ltChapter("prices", 2, "Prices & risk", "Method, risk, then entry, stop and target", form.calculationMethod === "price" && form.entryPrice ? `${form.entryPrice} → ${form.takeProfitPrice || "—"}` : null, <>
        <div className="lt-row lt-row-method">
          <Field label="Method">{deskSegment([["price","Price"],["pips","Pips"]], form.calculationMethod, (value) => set("calculationMethod", value), "sp-seg-method lt-seg-small")}</Field>
          {form.calculationMethod !== "legacy" && <>
          <Field label="Risk preset">{challengeRisk ? <div className="tj-input sp-readonly">{`${challengePresetName} · ${challengeModeName(challengeRisk.mode)}`}</div> : <ThemeSelect className="tj-input" value={form.riskPreset || ""} onChange={(event) => applyRiskPreset(event.target.value)}><option value="">Custom / none</option>{riskPresets.map((preset) => <option key={preset.name} value={preset.name}>{preset.name} · {preset.risk}% · {preset.rr}R</option>)}</ThemeSelect>}</Field>
          <Field label="Risk %"><input type="number" min="0" step="0.1" className={`tj-input ${challengeRisk ? "sp-readonly" : ""}`} readOnly={!!challengeRisk} value={challengeRisk ? challengeRisk.riskPct.toFixed(2) : form.riskPct} onChange={(event) => set("riskPct", event.target.value)} /></Field>
          </>}
        </div>
        {form.calculationMethod === "price" ? <div className="lt-row lt-row-3">
          <Field label="Entry" required={entryStopRequired}><input type="number" min="0" step="any" className="tj-input" placeholder="0.00000" value={form.entryPrice} onChange={(event) => set("entryPrice", event.target.value)} /></Field>
          <Field label="Stop loss" required={entryStopRequired}><input type="number" min="0" step="any" className="tj-input" placeholder="0.00000" value={form.stopLossPrice} onChange={(event) => set("stopLossPrice", event.target.value)} /></Field>
          <Field label="Take profit"><input type="number" min="0" step="any" className="tj-input" placeholder="0.00000" value={form.takeProfitPrice} onChange={(event) => set("takeProfitPrice", event.target.value)} /></Field>
        </div> : form.calculationMethod === "pips" ? <div className="lt-row lt-row-2">
          <Field label={`Stop Loss (${stopDistanceUnitLabel})`} required={pipsStopRequired}><input type="number" min="0" step="0.1" className="tj-input" placeholder="10" value={form.stopLossPips} onChange={(event) => set("stopLossPips", event.target.value)} /></Field>
          <Field label={`Take Profit (${stopDistanceUnitLabel})`}><input type="number" min="0" step="0.1" className="tj-input" placeholder="32" value={form.takeProfitPips} onChange={(event) => set("takeProfitPips", event.target.value)} /></Field>
        </div> : <div className="sp-grid sp-c2"><Field label="Recorded R"><ThemeRiskReward value={form.rr} onChange={(value) => set("rr", value)} customValues={account?.rewardPresets || []} /></Field><p className="sp-hint">This legacy trade keeps its recorded R until you choose Price or Pips and add the details.</p></div>}
      </>)}
      {ltChapter("timing", 3, "Timing", "When it opened and closed", form.date ? `Opened ${formatDate(form.date)}${form.time ? ` · ${form.time}` : ""}${!isRunning && form.closeDate ? ` · closed ${formatDate(form.closeDate)}` : ""}` : "Open date needed", <>
        <div className="lt-row lt-row-4">
          <Field label="Open date" required><input type="date" value={form.date} onChange={event => setForm((current) => ({ ...current, date: event.target.value, entrySession: entrySessionFromOpenTime(current.time, event.target.value) || current.entrySession }))}/></Field>
          <Field label="Open time" required><input type="time" value={form.time} onChange={event=>setOpenTime(event.target.value)}/></Field>
          <Field label="Close date" required={!isRunning}><input type="date" value={form.closeDate || ''} onChange={event=>set('closeDate',event.target.value)}/></Field>
          <Field label="Close time" required={!isRunning}><input type="time" value={form.closeTime || ''} onChange={event=>set('closeTime',event.target.value)}/></Field>
        </div>
        {timingError && <p role="alert" className="sp-error">{timingError}</p>}
      </>)}
      {ltChapter("result", 4, "Result", multiBalance ? "Exit, and what each account made" : "Exit and what it made", isRunning ? "Running" : `${riskCalculation.realized != null ? `${riskCalculation.realized > 0 ? "+" : ""}${riskCalculation.realized}R · ` : ""}${multiBalance ? `${(form.balanceResults || []).length} account${(form.balanceResults || []).length === 1 ? "" : "s"}` : fmtMoney(liveNetPnl, account?.baseCurrency)}`, <>
        {form.calculationMethod !== "legacy" && <div className="sp-grid sp-c2 sp-keep">
          {form.calculationMethod === "price"
            ? <Field label="Actual Exit Price"><input type="number" min="0" step="any" className="tj-input" placeholder={isRunning ? "Enter when closed" : "Required to calculate"} value={form.exitPrice} onChange={(event) => set("exitPrice", event.target.value)} /></Field>
            : <Field label={`Actual Closed ${stopDistanceUnitLabel}`}><input type="number" step="0.1" className="tj-input" placeholder={isRunning ? "Enter when closed" : "Positive or negative"} value={form.exitPips} onChange={(event) => set("exitPips", event.target.value)} /></Field>}
          <Field label="Realized R"><div className={`tj-input sp-readonly ${riskCalculation.realized == null ? "" : riskCalculation.realized < 0 ? "is-loss" : "is-gain"}`}>{riskCalculation.realized == null ? "—" : `${riskCalculation.realized > 0 ? "+" : ""}${riskCalculation.realized}R`}</div></Field>
        </div>}
        <div id="trade-field-balanceTargets">
          {multiBalance && <AccountPicks accounts={balanceTargets.map((balance) => ({ id:balance.id, name:balance.name, lockedReason:account.lockedBalanceReasons?.[balance.id] || (account.lockedBalanceIds?.includes(balance.id) ? "loss limit" : "") }))} selected={selectedBalanceIds} onToggle={toggleBalanceTarget}/>}
          {multiBalance
            ? ((form.balanceResults || []).length ? <div className="la-results">{(form.balanceResults || []).map((result) => { const index = balanceTargets.findIndex((item) => item.id === result.balanceId); const balance = balanceTargets[index]; if (!balance) return null; const sized = multiChallengeSizing.find((item) => item.balance.id === balance.id); return <ResultRow key={balance.id} id={`trade-field-grossPnl-${balance.id}`} tagId={balance.id} index={index} name={balance.name} challenge={sized ? { level:sized.row.level, risk:Number(sized.row.risk), target:Number(sized.row.profit) } : null} gross={result.grossPnl} commission={result.commission} swap={result.swap} money={(value) => fmtMoney(value, balance.baseCurrency)} onGross={(value) => setBalanceResult(result.balanceId, "grossPnl", value)} onCommission={(value) => setBalanceResult(result.balanceId, "commission", value)} onSwap={(value) => setBalanceResult(result.balanceId, "swap", value)}/>; })}
              {(form.balanceResults || []).length > 1 && (() => { const closed = (form.balanceResults || []).filter((result) => hasTradeResult(result.grossPnl) && result.grossPnl !== "-"); const total = closed.reduce((sum, result) => sum + (Number(result.grossPnl) || 0) - (Number(result.commission) || 0) - (Number(result.swap) || 0), 0); return <div className="la-total"><span>Total across {(form.balanceResults || []).length} accounts</span><b className={!closed.length || !total ? "is-muted" : total > 0 ? "is-gain" : "is-loss"}>{closed.length ? fmtMoney(total, account?.baseCurrency) : "Running"}</b></div>; })()}
            </div> : <p className="sp-empty"><b>No account selected</b>Pick at least one account to record results.</p>)
            : <div className="la-results"><ResultRow id="trade-field-grossPnl" tagId={account?.id} name={account?.name || "This account"} challenge={challengeRisk ? { level:challengeRisk.level, risk:Number(challengeRisk.risk), target:Number(challengeRisk.profit) } : null} gross={form.grossPnl} commission={form.commission} swap={form.swap} money={(value) => fmtMoney(value, account?.baseCurrency)} onGross={(value) => set("grossPnl", value)} onCommission={(value) => set("commission", value)} onSwap={(value) => set("swap", value)}/></div>}
        </div>
      </>)}
      {ltChapter("process", 5, "Process", "Rule evaluation, confluences, mistakes and notes", `${calculatedRating.toFixed(2)} / 5${form.mistakes.length ? ` · ${form.mistakes.length} mistake${form.mistakes.length === 1 ? "" : "s"}` : ""}`, <>
        <section className="sp-card">
          {deskCard(CheckCircle2, "Rule evaluation", activeRules.length ? `${completedRules} of ${activeRules.length} rules confirmed.` : "No rules configured. Rule contribution is 0/2 stars.", <><RatingDisplay value={calculatedRating} /><b className="sp-score">{calculatedRating.toFixed(2)}/5</b></>)}
          <div className="sp-minis"><span className="sp-mini">Rules <b>{ruleRating.toFixed(2)}/2</b></span><span className="sp-mini">Result <b>{resultRating > 0 ? "+1" : resultRating < 0 ? "−1" : "0"}</b></span><span className="sp-mini">Trade Plan <b>{markupRating ? "+2" : "0"}</b></span><span className="sp-mini">Mistakes <b className={mistakePenalty ? "is-loss" : ""}>{mistakePenalty ? `−${mistakePenalty}` : "0"}</b></span></div>
          {activeRules.length > 0 && <>
            <div className="sp-progress" aria-hidden="true"><i data-chart-fill="horizontal" style={{width:`${completedRules / activeRules.length * 100}%`}}/></div>
            {autoNote}
            <div className="sp-rules">{activeRules.map((rule, index) => { const checked = !!form.ruleEvaluations.find((entry) => entry.ruleId === rule.id)?.checked; return <button key={rule.id} type="button" role="checkbox" aria-checked={checked} aria-disabled={isAutoRule(rule) || undefined} className={`sp-rule ${checked ? "is-on" : ""}`} onClick={() => { if (!isAutoRule(rule)) toggleRule(rule, !checked); }}><span className="sp-rule-number">{String(index + 1).padStart(2, "0")}</span><span className="sp-rule-text"><b>{rule.text}</b><small>{autoLine(rule) || (checked ? "Confirmed" : "Not checked")}</small></span><span className="sp-rule-check" aria-hidden="true"><Check size={12} strokeWidth={3}/></span></button>; })}</div>
          </>}
        </section>
        <section className="sp-card">
          {deskCard(Sparkles, "Confluences", "What supported your setup?", <span className="sp-mini"><b>{form.confluence.length}</b> selected</span>)}
          {confluencePanel || <><div className="sp-chips">{typeTags.map((tag) => deskChip(tag, form.confluence.includes(tag), () => toggleArr("confluence", tag)))}</div>
          {!form.confluence.length && <p className="sp-hint">Nothing selected yet.</p>}</>}
        </section>
        <section className="sp-card">
          {deskCard(AlertTriangle, "Mistakes", "Any execution errors?", <span className="sp-mini"><b>{form.mistakes.length}</b> selected</span>)}
          <div className="sp-chips">{mistakeOptions.map((tag) => deskChip(tag, form.mistakes.includes(tag), () => toggleArr("mistakes", tag), "is-bad"))}</div>
        </section>
        <section className="sp-card">
          {deskCard(FileText, "Notes", "Context, feelings, what you would repeat or avoid")}
          <textarea aria-label="Notes" className="sp-writing" placeholder="Context…" value={form.context} onChange={(event) => { set("context", event.target.value); event.target.style.height = "auto"; event.target.style.height = `${Math.max(76, event.target.scrollHeight)}px`; }} />
        </section>
      </>, true)}
      {ltChapter("mind", 6, "Mind & screenshots", "How you felt and what you saw", `${form.moodBefore} → ${form.moodAfter}`, <>
        <MoodChips label="Before" value={form.moodBefore} options={MOODS} onChange={(value) => set("moodBefore", value)}/>
        <MoodChips label="After" value={form.moodAfter} options={MOODS} onChange={(value) => set("moodAfter", value)}/>
        <div className="sp-grid sp-c2 sp-shots">
          <div><div className="tj-field-label">Entry screenshot</div><ScreenshotUploader screenshots={tradeImageSessions(form.screenshots).entry} onChange={setScreenshots("entry")} emptyLabel="Add image" previewSource={backtest ? resolvedScreenshotSource : null} /></div>
          <div><div className="tj-field-label">Exit screenshot</div><ScreenshotUploader screenshots={tradeImageSessions(form.screenshots).exit} onChange={setScreenshots("exit")} emptyLabel="Add image" previewSource={backtest ? resolvedScreenshotSource : null} /></div>
        </div>
      </>)}
    </div>
    <footer className="sp-foot">
      <span className="lt-ring" style={{"--p": ltDone / 6 * 100}} aria-label={`${ltDone} of 6 sections done`}><b>{ltDone}/6</b></span>
      <span className={`sp-foot-msg ${saveAttempted && deskMissing ? "is-error" : ""} ${positionSizingError || saveError ? "is-error" : ""}`} role={saveAttempted && deskMissing ? "alert" : undefined}>{saveError || (saveAttempted && deskMissing ? `${deskMissing} required ${deskMissing === 1 ? "field is" : "fields are"} missing` : positionSizingError ? positionSizingError : deskMissing ? `${deskMissing} required ${deskMissing === 1 ? "field" : "fields"} to go` : "Ready to save")}</span>
      <button type="button" className="sp-btn" disabled={saving || externalSaving} onClick={requestClose}>Cancel</button>
      {/* Enabled even with gaps: Save runs the same validation and points at what is missing. */}
      <div className="lt-split"><button type="button" className="sp-btn is-primary" disabled={saving || externalSaving} onClick={() => ltSave(false)}>{saving || externalSaving ? "Saving…" : saveError ? "Retry save" : editing ? "Save changes" : "Save trade"}</button>
      {!editing && !backtest && onSaveAndNew && <button type="button" className="sp-btn is-primary lt-more" title="Save and log another trade" aria-label="Save and log another trade" disabled={saving || externalSaving} onClick={() => ltSave(true)}><Plus size={15} strokeWidth={2.6}/></button>}</div>
    </footer>
  </div>;
  // Phone Log trade (design B): ticket on top, Trade / Process tabs, rows that open a sheet.
  const ptClose = () => setPtSheet(null);
  const ptMoney = (value, currency) => fmtMoney(value, currency || account?.baseCurrency).replace(/^[+-]/, "");
  const ptLotsTotal = multiSizing ? multiChallengeSizing.reduce((total, item) => total + (item.supported && item.lots > 0 ? item.lots : 0), 0) : 0;
  const ptCalc = !!account?.positionSizeEnabled;
  const ptRealized = riskCalculation.realized;
  const ptClosedMoney = multiBalance
    ? (form.balanceResults || []).reduce((total, result) => total + (Number(result.grossPnl) || 0) - (Number(result.commission) || 0) - (Number(result.swap) || 0), 0)
    : liveNetPnl;
  const ptTicket = isRunning
    ? { ring: deskRiskPct, amount: ptMoney(deskRiskAmount), sub: multiSizing ? `at risk · ${multiChallengeSizing.length} accounts` : `at risk${challengeRisk ? ` · ${challengeSource?.name ? `${challengeSource.name} ` : ""}Level ${challengeRisk.level}` : ""} · ${Number(deskRiskPct || 0).toFixed(2)}%`, tone: "" }
    : { ring: null, amount: `${ptClosedMoney >= 0 ? "+" : "−"}${ptMoney(Math.abs(ptClosedMoney))}`, sub: `${ptClosedMoney >= 0 ? "won" : "lost"}${ptRealized != null ? ` · ${ptRealized > 0 ? "+" : ""}${ptRealized}R` : ""} on ${ptMoney(deskRiskAmount)} risk`, tone: ptClosedMoney >= 0 ? "win" : "loss" };
  const ptLots = !ptCalc ? null : multiSizing ? (ptLotsTotal > 0 ? ptLotsTotal.toFixed(2) : "—") : (singleSized ? positionSuggestion.lots.toFixed(2) : "—");
  const ptAccounts = multiSizing ? multiChallengeSizing.map(({ balance, row, currency, lots, supported }) => ({ key: balance.id, name: balance.name, text: ` L${row.level} · ${ptMoney(row.risk, currency)}${ptCalc ? ` · ${supported && lots > 0 ? lots.toFixed(2) : "—"}` : ""}` })) : [];
  const ptPrice = form.calculationMethod === "price";
  const ptPips = form.calculationMethod === "pips";
  const ptVal = (value) => value === "" || value == null ? "—" : String(value);
  const ptWhen = (date, time) => date ? `${formatDate(date)}${time ? ` · ${time}` : ""}` : "";
  const ptMarkup = recentMarkups.find((markup) => markup.id === form.premarketMarkupId);
  const ptEntryType = (entryConfluenceLibrary?.entries || []).find((item) => item.id === form.entryType)?.label || "None";
  const ptTargets = multiBalance ? balanceTargets.filter((balance) => selectedBalanceIds.has(balance.id)) : [];
  const ptShots = tradeImageSessions(form.screenshots);
  const ptShotCount = (ptShots.entry || []).length + (ptShots.exit || []).length;
  const ptResultFields = (value, onField, currency) => <>
    <div className="pt-two">
      <label className="pt-f">Gross P&amp;L<input type="number" inputMode="decimal" className="tj-input" placeholder="-50" value={value.grossPnl ?? ""} onChange={(event) => onField("grossPnl", event.target.value)}/></label>
      <label className="pt-f">Net P&amp;L<input className="tj-input" readOnly value={value.grossPnl === "" || value.grossPnl == null ? "Running" : fmtMoney((Number(value.grossPnl) || 0) - (Number(value.commission) || 0) - (Number(value.swap) || 0), currency)}/></label>
      <label className="pt-f">Commission<input type="number" inputMode="decimal" className="tj-input" value={value.commission ?? 0} onChange={(event) => onField("commission", event.target.value)}/></label>
      <label className="pt-f">Swap<input type="number" inputMode="decimal" className="tj-input" value={value.swap ?? 0} onChange={(event) => onField("swap", event.target.value)}/></label>
    </div>
  </>;
  const ptSheetBody = (() => {
    const key = ptSheet || "";
    if (key === "instrument") return ["Instrument", <><InstrumentPicker value={form.asset} onChange={(value) => set("asset", value)} options={instruments}/></>];
    if (key === "entryType") return ["Entry type", entryTypeField];
    if (key === "markup") return ["Trade plan", <>{[{ id: "", label: "None" }, ...recentMarkups.map((markup) => ({ id: markup.id, label: `${formatDate(markup.date)} · ${markup.instrument || markup.market || "Untitled"} · ${markup.bias || "No bias"}` }))].map((item) => <button key={item.id || "none"} type="button" role="radio" aria-checked={(form.premarketMarkupId || "") === item.id} className="pt-pick" onClick={() => { set("premarketMarkupId", item.id || null); ptClose(); }}>{item.label}<i/></button>)}</>];
    if (key === "prices") return ["Prices", <>
      {ptPrice ? <div className="pt-three">
        <label className="pt-f">Entry<input type="number" inputMode="decimal" min="0" step="any" className="tj-input" placeholder="0.00000" value={form.entryPrice} onChange={(event) => set("entryPrice", event.target.value)}/></label>
        <label className="pt-f">Stop loss<input type="number" inputMode="decimal" min="0" step="any" className="tj-input" placeholder="0.00000" value={form.stopLossPrice} onChange={(event) => set("stopLossPrice", event.target.value)}/></label>
        <label className="pt-f">Take profit<input type="number" inputMode="decimal" min="0" step="any" className="tj-input" placeholder="0.00000" value={form.takeProfitPrice} onChange={(event) => set("takeProfitPrice", event.target.value)}/></label>
      </div> : ptPips ? <div className="pt-two">
        <label className="pt-f">{`Stop loss (${stopDistanceUnitLabel})`}<input type="number" inputMode="decimal" min="0" step="0.1" className="tj-input" placeholder="12" value={form.stopLossPips} onChange={(event) => set("stopLossPips", event.target.value)}/></label>
        <label className="pt-f">{`Take profit (${stopDistanceUnitLabel})`}<input type="number" inputMode="decimal" min="0" step="0.1" className="tj-input" placeholder="32" value={form.takeProfitPips} onChange={(event) => set("takeProfitPips", event.target.value)}/></label>
      </div> : <label className="pt-f">Recorded R<ThemeRiskReward value={form.rr} onChange={(value) => set("rr", value)} customValues={account?.rewardPresets || []}/></label>}
      {riskCalculation.planned != null && <p className="pt-hint">Planned {riskCalculation.planned}R</p>}
      <button type="button" className="pt-done-btn" onClick={ptClose}>Done</button>
    </>];
    if (key === "risk") return ["Risk", <>
      <div className="pt-two">
        <label className="pt-f">Risk preset{challengeRisk ? <input className="tj-input" readOnly value={`${challengePresetName} · ${challengeModeName(challengeRisk.mode)}`}/> : <ThemeSelect className="tj-input" value={form.riskPreset || ""} onChange={(event) => applyRiskPreset(event.target.value)}><option value="">Custom / none</option>{riskPresets.map((preset) => <option key={preset.name} value={preset.name}>{preset.name} · {preset.risk}% · {preset.rr}R</option>)}</ThemeSelect>}</label>
        <label className="pt-f">Risk %<input type="number" inputMode="decimal" min="0" step="0.1" className="tj-input" readOnly={!!challengeRisk} value={challengeRisk ? challengeRisk.riskPct.toFixed(2) : form.riskPct} onChange={(event) => set("riskPct", event.target.value)}/></label>
      </div>
      {challengeRisk && <p className="pt-hint">Set by your challenge level.</p>}
      <button type="button" className="pt-done-btn" onClick={ptClose}>Done</button>
    </>];
    if (key === "opened") return ["Opened", <>
      <div className="pt-two">
        <label className="pt-f">Date<input type="date" value={form.date} onChange={(event) => setForm((current) => ({ ...current, date: event.target.value, entrySession: entrySessionFromOpenTime(current.time, event.target.value) || current.entrySession }))}/></label>
        <label className="pt-f">Time<input type="time" value={form.time} onChange={(event) => setOpenTime(event.target.value)}/></label>
      </div>
      <p className="pt-hint">Session: {form.entrySession || "set an open time"}</p>
      <button type="button" className="pt-done-btn" onClick={ptClose}>Done</button>
    </>];
    if (key === "closed") return ["Closed", <>
      <div className="pt-two">
        <label className="pt-f">Date<input type="date" value={form.closeDate || ""} onChange={(event) => set("closeDate", event.target.value)}/></label>
        <label className="pt-f">Time<input type="time" value={form.closeTime || ""} onChange={(event) => set("closeTime", event.target.value)}/></label>
      </div>
      {timingError && <p className="pt-hint" role="alert">{timingError}</p>}
      <button type="button" className="pt-done-btn" onClick={ptClose}>Done</button>
    </>];
    if (key === "accounts") return ["Log to", <>{balanceTargets.map((balance) => { const locked = !!account.lockedBalanceIds?.includes(balance.id); const on = selectedBalanceIds.has(balance.id); return <button key={balance.id} type="button" role="checkbox" aria-checked={on} disabled={locked} className="pt-pick" onClick={() => toggleBalanceTarget(balance, !on)}><span className="tj-ctag-row">{balance.name}{account.lockedBalanceReasons?.[balance.id] ? ` · Locked (${account.lockedBalanceReasons[balance.id]})` : <ChallengeTag id={balance.id}/>}</span><i/></button>; })}<button type="button" className="pt-done-btn" onClick={ptClose}>Done</button></>];
    if (key === "exit") return ["Exit", <>
      {ptPrice ? <label className="pt-f">Exit price<input type="number" inputMode="decimal" min="0" step="any" className="tj-input" placeholder={isRunning ? "Enter when closed" : ""} value={form.exitPrice} onChange={(event) => set("exitPrice", event.target.value)}/></label>
        : ptPips ? <label className="pt-f">{`Closed ${stopDistanceUnitLabel.toLowerCase()}`}<input type="number" inputMode="decimal" step="0.1" className="tj-input" placeholder="Positive or negative" value={form.exitPips} onChange={(event) => set("exitPips", event.target.value)}/></label>
        : <p className="pt-hint">This trade uses a recorded R.</p>}
      <p className="pt-hint">Realized {ptRealized == null ? "—" : `${ptRealized}R`}</p>
      <button type="button" className="pt-done-btn" onClick={ptClose}>Done</button>
    </>];
    if (key.startsWith("result:")) {
      const id = key.slice(7);
      if (id === "one") return ["P&L", <>{ptResultFields(form, (field, value) => set(field, value), account?.baseCurrency)}<button type="button" className="pt-done-btn" onClick={ptClose}>Done</button></>];
      const result = (form.balanceResults || []).find((item) => item.balanceId === id);
      const balance = balanceTargets.find((item) => item.id === id);
      if (!result || !balance) return null;
      return [balance.name, <>{ptResultFields(result, (field, value) => setBalanceResult(id, field, value), balance.baseCurrency)}<button type="button" className="pt-done-btn" onClick={ptClose}>Done</button></>];
    }
    if (key === "mood") return ["Mood", <>
      <p className="pt-hint">Before</p><PtChips options={MOODS} value={form.moodBefore} onPick={(value) => set("moodBefore", value)}/>
      <p className="pt-hint">After</p><PtChips options={MOODS} value={form.moodAfter} onPick={(value) => set("moodAfter", value)}/>
      <button type="button" className="pt-done-btn" onClick={ptClose}>Done</button>
    </>];
    if (key === "shots") return ["Screenshots", <>
      <div><p className="pt-hint">Entry</p><ScreenshotUploader screenshots={ptShots.entry} onChange={setScreenshots("entry")} emptyLabel="+ Add image"/></div>
      <div><p className="pt-hint">Exit</p><ScreenshotUploader screenshots={ptShots.exit} onChange={setScreenshots("exit")} emptyLabel="+ Add image"/></div>
      <button type="button" className="pt-done-btn" onClick={ptClose}>Done</button>
    </>];
    if (key === "confluence") return ["Confluences", <>{confluencePanel || (typeTags.length ? <TagPicker options={typeTags} selected={form.confluence} onToggle={(value) => toggleArr("confluence", value)} color="purple"/> : <p className="pt-hint">Add confluences in Journal Setup to pick them here.</p>)}<button type="button" className="pt-done-btn" onClick={ptClose}>Done</button></>];
    if (key === "mistakes") return ["Mistakes", <><TagPicker options={mistakeOptions} selected={form.mistakes} onToggle={(value) => toggleArr("mistakes", value)} color="red"/><button type="button" className="pt-done-btn" onClick={ptClose}>Done</button></>];
    return null;
  })();
  const ptSaveDisabled = saving || externalSaving || !form.asset.trim() || !form.time || !!timingError || !!positionSizingError || (multiBalance && !(form.balanceResults || []).length);
  // Phone Log trade: one page, no tabs. Lists you pick from open a sheet; rules, tags, mood, images and notes are filled in place.
  const ptRuleState = (rule) => form.ruleEvaluations.find((entry) => entry.ruleId === rule.id)?.checked;
  const ptKept = activeRules.filter((rule) => ptRuleState(rule) === true).length;
  const ptMissing = [!form.asset.trim() && "instrument", !form.time && "open time", multiBalance && !(form.balanceResults || []).length && "an account"].filter(Boolean);
  const ptResultCards = multiBalance
    ? ((form.balanceResults || []).length ? <div className="la-results">{(form.balanceResults || []).map((result) => { const index = balanceTargets.findIndex((item) => item.id === result.balanceId); const balance = balanceTargets[index]; if (!balance) return null; const sized = multiChallengeSizing.find((item) => item.balance.id === balance.id); return <ResultRow key={balance.id} id={`trade-field-grossPnl-${balance.id}`} tagId={balance.id} index={index} name={balance.name} challenge={sized ? { level:sized.row.level, risk:Number(sized.row.risk), target:Number(sized.row.profit) } : null} gross={result.grossPnl} commission={result.commission} swap={result.swap} money={(value) => fmtMoney(value, balance.baseCurrency)} onGross={(value) => setBalanceResult(result.balanceId, "grossPnl", value)} onCommission={(value) => setBalanceResult(result.balanceId, "commission", value)} onSwap={(value) => setBalanceResult(result.balanceId, "swap", value)}/>; })}
      {(form.balanceResults || []).length > 1 && (() => { const closed = (form.balanceResults || []).filter((result) => hasTradeResult(result.grossPnl) && result.grossPnl !== "-"); const total = closed.reduce((sum, result) => sum + (Number(result.grossPnl) || 0) - (Number(result.commission) || 0) - (Number(result.swap) || 0), 0); return <div className="la-total"><span>Total across {(form.balanceResults || []).length} accounts</span><b className={!closed.length || !total ? "is-muted" : total > 0 ? "is-gain" : "is-loss"}>{closed.length ? fmtMoney(total, account?.baseCurrency) : "Running"}</b></div>; })()}
    </div> : <p className="pt-hint-line">Pick at least one account above to record results.</p>)
    : <div className="la-results"><ResultRow id="trade-field-grossPnl" tagId={account?.id} name={account?.name || "This account"} challenge={challengeRisk ? { level:challengeRisk.level, risk:Number(challengeRisk.risk), target:Number(challengeRisk.profit) } : null} gross={form.grossPnl} commission={form.commission} swap={form.swap} money={(value) => fmtMoney(value, account?.baseCurrency)} onGross={(value) => set("grossPnl", value)} onCommission={(value) => set("commission", value)} onSwap={(value) => set("swap", value)}/></div>;
  const phoneContent = <div className="pt pt-v2">
    <div className="pt-top">
      <PtTicket symbol={form.asset} direction={form.direction} running={isRunning} onClose={requestClose} ring={ptTicket.ring} amount={ptTicket.amount} sub={ptTicket.sub} tone={ptTicket.tone} lots={ptLots} accounts={ptAccounts}/>
    </div>
    <div className="pt-list">
      <PtSection title="Plan">
        <PtRow icon={PtCrosshair} label="Instrument" required value={form.asset || "Choose"} strong={!!form.asset} onClick={() => setPtSheet("instrument")}/>
        {tradeMemory.recent?.length > 0 && <div className="pt-recent" role="group" aria-label="Recent pairs"><small>Recent</small>{tradeMemory.recent.map((pair) => <button key={pair} type="button" aria-pressed={form.asset === pair} className={form.asset === pair ? "is-on" : ""} onClick={() => set("asset", pair)}>{pair}</button>)}</div>}
        <PtRow icon={PtArrowUpDown} label="Direction"><span className="pt-switch">{["BUY", "SELL"].map((direction) => <button key={direction} type="button" aria-pressed={form.direction === direction} className={form.direction === direction ? `is-${direction.toLowerCase()}` : ""} onClick={() => set("direction", direction)}>{direction === "BUY" ? "Buy" : "Sell"}</button>)}</span></PtRow>
        <PtRow icon={PtClock3} label="Session" value={form.entrySession || "From open time"}/>
        <PtRow icon={Zap} label="Entry type" value={ptEntryType} onClick={() => setPtSheet("entryType")}/>
        <PtRow icon={PtMap} label="Trade plan" value={ptMarkup ? `${formatDate(ptMarkup.date)} · ${ptMarkup.bias || ptMarkup.instrument || "Trade plan"}` : "None"} onClick={() => setPtSheet("markup")}/>
      </PtSection>
      <PtSection title="Prices & risk" aside={form.calculationMethod !== "legacy" && <span className="pt-switch">{[["price", "Price"], ["pips", "Pips"]].map(([id, label]) => <button key={id} type="button" aria-pressed={form.calculationMethod === id} className={form.calculationMethod === id ? "is-on" : ""} onClick={() => set("calculationMethod", id)}>{label}</button>)}</span>}>
        {ptPrice ? <PtTrio onClick={() => setPtSheet("prices")} items={[{ label: "Entry", value: ptVal(form.entryPrice), empty: !form.entryPrice, required: positionSizeRequired }, { label: "Stop", value: ptVal(form.stopLossPrice), empty: !form.stopLossPrice, required: positionSizeRequired }, { label: "Target", value: ptVal(form.takeProfitPrice), empty: !form.takeProfitPrice }]}/>
          : ptPips ? <PtTrio onClick={() => setPtSheet("prices")} items={[{ label: `Stop (${stopDistanceUnitLabel.toLowerCase()})`, value: ptVal(form.stopLossPips), empty: !form.stopLossPips, required: positionSizeRequired }, { label: `Target (${stopDistanceUnitLabel.toLowerCase()})`, value: ptVal(form.takeProfitPips), empty: !form.takeProfitPips }, { label: "Planned", value: riskCalculation.planned == null ? "—" : `${riskCalculation.planned}R`, empty: riskCalculation.planned == null }]}/>
          : <PtRow icon={PtPercent} label="Recorded R" value={form.rr ? `${form.rr}R` : "Add"} strong={!!form.rr} onClick={() => setPtSheet("prices")}/>}
        {form.calculationMethod !== "legacy" && <PtRow icon={PtPercent} label="Risk" strong value={`${Number(deskRiskPct || 0).toFixed(2)}%${challengeRisk ? ` · Level ${challengeRisk.level}` : ""}`} onClick={() => setPtSheet("risk")}/>}
        {ptPrice && riskCalculation.planned != null && <PtRow icon={PtArrowUpRight} label="Planned" strong value={`${riskCalculation.planned}R`}/>}
        {account?.positionSizeEnabled && sizingNotice && <p className={`pt-notice${sizingNotice.tone === "error" ? " is-error" : ""}`} role={sizingNotice.tone === "error" ? "alert" : undefined}>{sizingNotice.text}</p>}
        {account?.positionSizeEnabled && !multiSizing && positionSuggestion?.conversionRequired && <div className="pt-notice"><span>{form.asset} settles in {positionSuggestion.profitCurrency}, your account is in {positionSuggestion.accountCurrency}. Enter today's {positionSuggestion.conversionRequired} rate to work out the lots. It is used only for this calculation.</span>
          <input type="number" inputMode="decimal" min="0" step="any" className="pt-line-input" aria-label={`Manual ${positionSuggestion.conversionRequired} rate`} placeholder={`${positionSuggestion.conversionRequired} rate`} value={form.manualConversionRates?.[positionSuggestion.conversionRequired.replace('/','')] || ''} onChange={(event) => setManualConversionRate(positionSuggestion.conversionRequired.replace('/',''), event.target.value)}/></div>}
      </PtSection>
      <PtSection title="Time">
        <PtRow icon={PtArrowUpRight} label="Opened" required strong={!!form.date} value={ptWhen(form.date, form.time) || "Add"} onClick={() => setPtSheet("opened")}/>
        <PtRow icon={PtArrowDownRight} label="Closed" strong={!!form.closeDate} value={ptWhen(form.closeDate, form.closeTime) || "Running"} onClick={() => setPtSheet("closed")}/>
        {timingError && <p className="pt-notice is-error" role="alert">{timingError}</p>}
      </PtSection>
      <PtSection title={multiBalance ? "Accounts & result" : "Result"}>
        {multiBalance && <PtRow icon={Layers} label="Log to" strong={!!ptTargets.length} value={ptTargets.length ? ptTargets.map((balance) => balance.name).join(", ") : "Choose"} onClick={() => setPtSheet("accounts")}/>}
        {form.calculationMethod !== "legacy" && <PtRow icon={PtWallet} label={ptPips ? "Closed pips" : "Exit"} strong value={`${ptPrice ? ptVal(form.exitPrice) : ptVal(form.exitPips)}${ptRealized == null ? "" : ` · ${ptRealized > 0 ? "+" : ""}${ptRealized}R`}`} tone={ptRealized == null ? "" : ptRealized < 0 ? "loss" : "win"} onClick={() => setPtSheet("exit")}/>}
        {ptResultCards}
      </PtSection>
      <PtSection title="Process" aside={<span className="pt-aside">{Number(calculatedRating || 0).toFixed(1)} / 5</span>}>
        <div className="pt-parts"><span>Rules <b>{ruleRating.toFixed(1)}/2</b></span><span>Result <b>{resultRating > 0 ? "+1" : resultRating < 0 ? "−1" : "0"}</b></span><span>Trade Plan <b>{markupRating ? "+2" : "0"}</b></span><span>Mistakes <b>{mistakePenalty ? `−${mistakePenalty}` : "0"}</b></span></div>
        {activeRules.length ? <>
          <div className="pt-kept"><span>Rules</span><b>{ptKept} of {activeRules.length} kept</b></div>
          <div className="pt-kept-bar" aria-hidden="true"><i data-chart-fill="horizontal" style={{width:`${ptKept / activeRules.length * 100}%`}}/></div>
          {autoNote}
          {activeRules.map((rule) => { const state = ptRuleState(rule); if (isAutoRule(rule)) return <div key={rule.id} className="pt-rule"><span>{rule.text}{autoLine(rule)}</span><span className="pt-yn" role="group" aria-label={rule.text}><button type="button" disabled aria-pressed={state === true} className={state === true ? "is-yes" : ""}>Yes</button><button type="button" disabled aria-pressed={state === false} className={state === false ? "is-no" : ""}>No</button></span></div>; return <div key={rule.id} className="pt-rule"><span>{rule.text}</span><span className="pt-yn" role="group" aria-label={rule.text}><button type="button" aria-pressed={state === true} className={state === true ? "is-yes" : ""} onClick={() => toggleRule(rule, true)}>Yes</button><button type="button" aria-pressed={state === false} className={state === false ? "is-no" : ""} onClick={() => toggleRule(rule, false)}>No</button></span></div>; })}
        </> : <p className="pt-hint-line">No rules yet. Add them in Journal Setup.</p>}
        <div className="pt-kept"><span>Confluences</span><b>{form.confluence.length}</b></div>
        {confluencePanel || (typeTags.length ? <TagPicker options={typeTags} selected={form.confluence} onToggle={(value) => toggleArr("confluence", value)} color="purple"/> : <p className="pt-hint-line">Add confluences in Journal Setup to pick them here.</p>)}
        <div className="pt-kept"><span>Mistakes</span><b>{form.mistakes.length}</b></div>
        <TagPicker options={mistakeOptions} selected={form.mistakes} onToggle={(value) => toggleArr("mistakes", value)} color="red"/>
      </PtSection>
      <PtSection title="Mind">
        <p className="pt-sub">Before</p><PtChips options={MOODS} value={form.moodBefore} onPick={(value) => set("moodBefore", value)}/>
        <p className="pt-sub">After</p><PtChips options={MOODS} value={form.moodAfter} onPick={(value) => set("moodAfter", value)}/>
      </PtSection>
      <PtSection title="Screenshots">
        <p className="pt-sub">Entry</p><ScreenshotUploader screenshots={ptShots.entry} onChange={setScreenshots("entry")} emptyLabel="Add image"/>
        <p className="pt-sub">Exit</p><ScreenshotUploader screenshots={ptShots.exit} onChange={setScreenshots("exit")} emptyLabel="Add image"/>
      </PtSection>
      <PtSection title="Notes"><textarea aria-label="Notes" className="pt-note" placeholder="Context, how it felt, what you'd repeat…" value={form.context} onChange={(event) => { set("context", event.target.value); event.target.style.height = "auto"; event.target.style.height = `${Math.max(44, event.target.scrollHeight)}px`; }}/></PtSection>
    </div>
    <div className="pt-ft">
      {ptMissing.length > 0 ? <p className="pt-missing">Add the {ptMissing.join(", ")} to save.</p> : positionSizingError ? <p role="alert" className="pt-missing">{positionSizingError}</p> : null}
      {saveError && <p role="alert" className="pt-missing">{saveError}</p>}
      <div className="pt-ft-row">
        <span className="pt-progress" style={{"--p": ltDone / ltChapters.length * 100}} aria-label={`${ltDone} of ${ltChapters.length} parts done`}><b>{ltDone}/{ltChapters.length}</b></span>
        <button type="button" className="pt-save" disabled={ptSaveDisabled} onClick={() => save(false)}>{saving || externalSaving ? "Saving…" : saveError ? "Retry save" : editing ? "Save changes" : "Save trade"}</button>
        {!editing && !backtest && onSaveAndNew && <button type="button" className="pt-save pt-save-more" disabled={ptSaveDisabled} aria-label="Save and log another trade" title="Save and log another trade" onClick={() => save(true)}><Plus size={20} strokeWidth={2.6}/></button>}
      </div>
    </div>
    <PhoneSheet open={!!ptSheetBody} title={ptSheetBody?.[0] || ""} onClose={ptClose}><div className="pt-sheet">{ptSheetBody?.[1]}</div></PhoneSheet>
  </div>;
  const content = <>
    <div className="tj-entry-identity" ref={summary}><div><small>INSTRUMENT</small><strong>{form.asset || "New trade"}</strong></div><div><small>DIRECTION</small><strong className={form.direction === "BUY" ? "tj-green" : "tj-red"}>{form.direction}</strong></div><div><small>STATUS</small><strong className={isRunning ? 'tj-amber' : ''}>{isRunning ? "Running" : "Closed"}</strong></div></div>
    <JournalEntryLayout compactNumbers activePanel={panelStep} onPanelChange={onPanelStepChange}>
    <section title="Execution">
    {phone && !backtest && <section className="tj-phone-trade-risk" aria-label="Estimated money at risk"><div><small>ESTIMATED MONEY AT RISK</small><strong>{riskAmountLabel}</strong><p>{challengeRisk ? `${challengeRisk.riskPct.toFixed(2)}% challenge risk` : `${Number(form.riskPct || 0).toFixed(2)}% of live balance`}</p></div><b>{Number(form.riskPct || 0).toFixed(1)}%</b></section>}
    <section className={`tj-trade-reference-card tj-trade-reference-setup ${backtest ? "tj-trade-reference-setup-backtest" : ""}`}>{account?.positionSizeEnabled && <h4>Position size</h4>}
    {account?.positionSizeEnabled && (multiChallengeSizing.length > 1 ? <div className="tj-position-multi-challenge"><div className="tj-multi-challenge-sizing-grid">{multiChallengeSizing.map(({ balance, row, mode, currency, pips, lots, supported, sizing }) => <div key={balance.id} className="tj-position-suggestion tj-multi-challenge-sizing-card"><header><strong>{balance.name}</strong><span>Level {row.level} · Mode {mode === "streak" ? "2" : "1"}</span></header><div className="tj-multi-challenge-account-metrics"><div><span>MONEY AT RISK</span><b>{fmtMoney(row.risk, currency)}</b><small>{row.riskPct.toFixed(2)}% at risk</small></div><div><span>SUGGESTED SIZE</span><b>{supported && lots > 0 ? `${lots.toFixed(3)} ${sizing.spec.volumeUnit || 'lots'}` : "—"}</b><small>{supported && lots > 0 ? `${pips.toFixed(1)} ${sizing.spec.pipSize ? 'pip' : 'tick'} stop` : sizing?.error || "Add a valid stop loss"}</small></div></div>{sizing?.conversionRequired && <div className="tj-conversion-prompt"><strong>Currency Conversion Required</strong><p>{balance.name} is {currency}; {form.asset || 'this instrument'} settles in {sizing.profitCurrency}. Enter {sizing.conversionRequired} to continue.</p><input type="number" min="0" step="any" className="tj-input" aria-label={`${sizing.conversionRequired} manual conversion rate for ${balance.name}`} placeholder={`${sizing.conversionRequired} rate`} value={form.manualConversionRates?.[sizing.conversionRequired.replace('/','')] || ''} onChange={(event) => setManualConversionRate(sizing.conversionRequired.replace('/',''), event.target.value)} /></div>}<em>{supported ? `${sizing.estimated ? 'Journal default — confirm broker specification.' : 'Broker specification.'} Actual risk ${fmtMoney(sizing.actualRisk, currency)}.` : 'No sizing recommendation.'}</em></div>)}</div></div> : <div className={`tj-position-suggestion ${positionSuggestion?.supported && positionSuggestion.lots > 0 ? "has-lot-size" : ""}`}>
      <div className="tj-position-risk-summary"><span>MONEY AT RISK</span><strong>{riskAmountLabel}</strong><em>{challengeRisk ? `${challengeRisk.riskPct.toFixed(2)}% for ${challengePresetName}` : `${Number(form.riskPct || 0).toFixed(2)}% of your live balance`}</em>{!(positionSuggestion?.supported && positionSuggestion.lots > 0) && <b>{!form.asset ? "Select an instrument and add a stop loss to calculate position size." : positionSuggestion?.error || "Add a stop loss to calculate position size."}</b>}{positionSuggestion?.conversionRequired && <div className="tj-conversion-prompt"><strong>Currency Conversion Required</strong><p>Your trading account is in {positionSuggestion.accountCurrency}, but {form.asset} calculates profit and loss in {positionSuggestion.profitCurrency}. A current {positionSuggestion.conversionRequired} rate is required. Automatic conversion is not available.</p><label>Manual {positionSuggestion.conversionRequired} rate<input type="number" min="0" step="any" className="tj-input" placeholder="Enter current rate" value={form.manualConversionRates?.[positionSuggestion.conversionRequired.replace('/','')] || ''} onChange={(event) => setManualConversionRate(positionSuggestion.conversionRequired.replace('/',''), event.target.value)} /></label><small>Used only for this calculation; it is not saved as a current rate.</small></div>}</div>
      {positionSuggestion?.supported && positionSuggestion.lots > 0 && <div className="tj-position-lot-summary"><span>SUGGESTED SIZE</span><strong>{positionSuggestion.lots.toFixed(3)} <small>{positionSuggestion.spec.volumeUnit || 'lots'}</small></strong><b>{positionSuggestion.pips.toFixed(1)} {positionSuggestion.stopUnit} stop · {fmtMoney(positionSuggestion.tickValueAccountCurrency, positionSuggestion.currency)} per tick</b><em>Actual risk {fmtMoney(positionSuggestion.actualRisk, positionSuggestion.currency)} of {fmtMoney(positionSuggestion.requestedRisk, positionSuggestion.currency)} · {positionSuggestion.estimated ? 'Journal default — confirm broker specification.' : 'Broker specification.'} {positionSuggestion.conversion?.source ? `Conversion: ${positionSuggestion.conversion.source}.` : ''}</em></div>}
    </div>)}
    {backtest ? <><div className="tj-section-label">{testLabel} Setup</div><div className="tj-grid4 tj-trade-entry-grid"><Field label="Instrument *">{lockedInstrument ? <input className="tj-input" readOnly value={lockedInstrument}/> : <InstrumentPicker value={form.asset} onChange={(value) => set("asset", value)} options={instruments} />}</Field><Field label="Entry Model"><EntryTypeControl label="Entry Model" valueMode="label" library={entryConfluenceLibrary} value={modelValue} onChange={selectEntryModel}/></Field><Field label="Timeframe"><ThemeSelect className="tj-input" value={form.timeframe || ""} onChange={(event) => set("timeframe", event.target.value)}><option value="">Not set</option>{["M1", "M5", "M15", "M30", "H1", "H4", "D1", "W1"].map((timeframe) => <option key={timeframe} value={timeframe}>{timeframe}</option>)}</ThemeSelect></Field><Field label="Entry Session"><input className="tj-input" readOnly value={form.entrySession || "Set an open time"} /></Field></div>{!confluenceSessions.length && <p className="tj-settings-hint">Add entry models in Journal Setup to select one here.</p>}</> : <><div className="tj-section-label">Entry Type &amp; Trade Plan</div><div className="tj-grid4 tj-trade-entry-grid"><Field label="Instrument *"><InstrumentPicker value={form.asset} onChange={(value) => set("asset", value)} options={instruments} /></Field><Field label="Entry Type"><ThemeSelect className="tj-input" value={form.entryType} onChange={(event) => set("entryType", event.target.value)}><option value="">None</option>{confluenceSessions.map((entryType) => <option key={entryType} value={entryType}>{entryType}</option>)}</ThemeSelect></Field><Field label="Trade plan"><ThemeSelect className="tj-input" value={form.premarketMarkupId || ""} onChange={(event) => set("premarketMarkupId", event.target.value || null)}><option value="">None</option>{recentMarkups.map((markup) => <option key={markup.id} value={markup.id}>{formatDate(markup.date)} · {markup.instrument || markup.market || "Untitled"} · {markup.bias || "No bias"}</option>)}</ThemeSelect></Field><Field label="Entry Session"><input className="tj-input" readOnly value={form.entrySession || "Set an open time"} /></Field></div></>}
    </section>
    <section className="tj-trade-reference-card tj-trade-reference-plan"><h4>Trade plan</h4>
    {!backtest && <div className="tj-grid4 tj-trade-plan-context"><Field label="Instrument *"><InstrumentPicker value={form.asset} onChange={(value) => set("asset", value)} options={instruments} />{pairMemory}</Field>{entryTypeField}<Field label="Trade plan"><ThemeSelect className="tj-input" value={form.premarketMarkupId || ""} onChange={(event) => set("premarketMarkupId", event.target.value || null)}><option value="">None</option>{recentMarkups.map((markup) => <option key={markup.id} value={markup.id}>{formatDate(markup.date)} · {markup.instrument || markup.market || "Untitled"} · {markup.bias || "No bias"}</option>)}</ThemeSelect></Field><Field label="Entry Session"><input className="tj-input" readOnly value={form.entrySession || "Set an open time"} /></Field></div>}
    {form.calculationMethod === "price" ? <>
      <div className="tj-grid4 tj-trade-core-grid tj-trade-price-basics">
        <Field label="Direction"><div className="tj-trade-direction-toggle">{["BUY", "SELL"].map(direction => <button key={direction} type="button" aria-pressed={form.direction === direction} onClick={() => set("direction", direction)}>{direction}</button>)}</div></Field>
        <Field label="Calculation method"><div className="tj-trade-direction-toggle tj-calculation-method-toggle">{["price", "pips"].map((method) => <button key={method} type="button" aria-pressed={form.calculationMethod === method} onClick={() => set("calculationMethod", method)}>{method === "price" ? "Price" : "Pips"}</button>)}</div></Field>
        <Field label={positionSizeRequired ? "Entry Price *" : "Entry Price"}><input type="number" min="0" step="any" required={positionSizeRequired} className="tj-input" value={form.entryPrice} onChange={(event) => set("entryPrice", event.target.value)} /></Field>
        <Field label={positionSizeRequired ? "Stop Loss Price *" : "Stop Loss Price"}><input type="number" min="0" step="any" required={positionSizeRequired} className="tj-input" value={form.stopLossPrice} onChange={(event) => set("stopLossPrice", event.target.value)} /></Field>
        <Field label="Take Profit Price"><input type="number" min="0" step="any" className="tj-input" value={form.takeProfitPrice} onChange={(event) => set("takeProfitPrice", event.target.value)} /></Field>
      </div>
      <div className="tj-grid4 tj-trade-risk-results">
        <Field label="Risk preset">{challengeRisk ? <input className="tj-input" readOnly value={`${challengePresetName} · ${challengeModeName(challengeRisk.mode)}`} /> : <ThemeSelect className="tj-input" value={form.riskPreset || ""} onChange={(event) => applyRiskPreset(event.target.value)}><option value="">Custom / none</option>{riskPresets.map((preset) => <option key={preset.name} value={preset.name}>{preset.name} · {preset.risk}% · {preset.rr}R</option>)}</ThemeSelect>}</Field>
        <Field label="Risk %"><input type="number" min="0" step="0.1" className="tj-input" readOnly={!!challengeRisk} value={challengeRisk ? challengeRisk.riskPct.toFixed(2) : form.riskPct} onChange={(event) => set("riskPct", event.target.value)} /></Field>
        <Field label="Planned R:R"><input className="tj-input" readOnly value={riskCalculation.planned == null ? "—" : `${riskCalculation.planned}R`} /></Field>
        <Field label="Actual Exit Price"><input type="number" min="0" step="any" className="tj-input" placeholder={isRunning ? "Enter when closed" : "Required to calculate"} value={form.exitPrice} onChange={(event) => set("exitPrice", event.target.value)} /></Field>
        <Field label="Realized R"><input className={`tj-input ${riskCalculation.realized == null ? "" : riskCalculation.realized < 0 ? "tj-red" : "tj-green"}`} readOnly value={riskCalculation.realized == null ? "—" : `${riskCalculation.realized > 0 ? "+" : ""}${riskCalculation.realized}R`} /></Field>
      </div>
    </> : form.calculationMethod === "pips" ? <>
      <div className="tj-grid4 tj-trade-core-grid">
        <Field label="Direction"><div className="tj-trade-direction-toggle">{["BUY", "SELL"].map(direction => <button key={direction} type="button" aria-pressed={form.direction === direction} onClick={() => set("direction", direction)}>{direction}</button>)}</div></Field>
        <Field label="Calculation method"><div className="tj-trade-direction-toggle tj-calculation-method-toggle">{["price", "pips"].map((method) => <button key={method} type="button" aria-pressed={form.calculationMethod === method} onClick={() => set("calculationMethod", method)}>{method === "price" ? "Price" : "Pips"}</button>)}</div></Field>
        <Field label={positionSizeRequired ? `Stop Loss (${stopDistanceUnitLabel}) *` : `Stop Loss (${stopDistanceUnitLabel})`}><input type="number" min="0" step="0.1" required={positionSizeRequired} className="tj-input" value={form.stopLossPips} onChange={(event) => set("stopLossPips", event.target.value)} /></Field>
        <Field label={`Take Profit (${stopDistanceUnitLabel})`}><input type="number" min="0" step="0.1" className="tj-input" value={form.takeProfitPips} onChange={(event) => set("takeProfitPips", event.target.value)} /></Field>
      </div>
      <div className="tj-grid4 tj-trade-risk-results">
        <Field label="Risk preset">{challengeRisk ? <input className="tj-input" readOnly value={`${challengePresetName} · ${challengeModeName(challengeRisk.mode)}`} /> : <ThemeSelect className="tj-input" value={form.riskPreset || ""} onChange={(event) => applyRiskPreset(event.target.value)}><option value="">Custom / none</option>{riskPresets.map((preset) => <option key={preset.name} value={preset.name}>{preset.name} · {preset.risk}% · {preset.rr}R</option>)}</ThemeSelect>}</Field>
        <Field label="Risk %"><input type="number" min="0" step="0.1" className="tj-input" readOnly={!!challengeRisk} value={challengeRisk ? challengeRisk.riskPct.toFixed(2) : form.riskPct} onChange={(event) => set("riskPct", event.target.value)} /></Field>
        <Field label="Planned R:R"><input className="tj-input" readOnly value={riskCalculation.planned == null ? "—" : `${riskCalculation.planned}R`} /></Field>
        <Field label={`Actual Closed ${stopDistanceUnitLabel}`}><input type="number" step="0.1" className="tj-input" placeholder={isRunning ? "Enter when closed" : "Positive or negative"} value={form.exitPips} onChange={(event) => set("exitPips", event.target.value)} /></Field>
        <Field label="Realized R"><input className={`tj-input ${riskCalculation.realized == null ? "" : riskCalculation.realized < 0 ? "tj-red" : "tj-green"}`} readOnly value={riskCalculation.realized == null ? "—" : `${riskCalculation.realized > 0 ? "+" : ""}${riskCalculation.realized}R`} /></Field>
      </div>
    </> : <div className="tj-grid2"><Field label="Recorded R"><ThemeRiskReward value={form.rr} onChange={(value) => set("rr", value)} customValues={account?.rewardPresets || []} /></Field><p className="tj-settings-hint">This legacy trade keeps its recorded R until you choose Price or Pips and add the details.</p></div>}
    <div className="tj-trade-timing-row">
      <Field label="Open date *"><input type="date" value={form.date} onChange={event => setForm((current) => ({ ...current, date: event.target.value, entrySession: entrySessionFromOpenTime(current.time, event.target.value) || current.entrySession }))}/></Field>
      <Field label="Open time *"><input type="time" value={form.time} onChange={event=>setOpenTime(event.target.value)}/></Field>
      <Field label="Close date" required={!isRunning}><input type="date" required={!isRunning} value={form.closeDate || ''} onChange={event=>set('closeDate',event.target.value)}/></Field>
      <Field label="Close time" required={!isRunning}><input type="time" required={!isRunning} value={form.closeTime || ''} onChange={event=>set('closeTime',event.target.value)}/></Field>
    </div>
    {timingError && <p role="alert" className="tj-trade-timing-error">{timingError}</p>}
    </section>
    <section className="tj-trade-reference-card tj-trade-reference-accounts"><h4>Account results</h4>
    {multiBalance ? <><div className="tj-section-label">Account targets</div><div className="tj-balance-target-picks">{balanceTargets.map((balance) => <label key={balance.id} title={account.lockedBalanceReasons?.[balance.id]}><input type="checkbox" disabled={!!account.lockedBalanceIds?.includes(balance.id)} checked={selectedBalanceIds.has(balance.id)} onChange={(event) => toggleBalanceTarget(balance, event.target.checked)} /> <span className="tj-ctag-row">{balance.name}{account.lockedBalanceReasons?.[balance.id] ? ` · Locked (${account.lockedBalanceReasons[balance.id]})` : <ChallengeTag id={balance.id}/>}</span></label>)}</div>{multiChallengeSizing.length > 1 && <div className="tj-multi-challenge-sizing"><div className="tj-section-label">Challenge sizing</div><p>One shared stop, with sizing calculated separately for each challenge account.</p><div className="tj-multi-challenge-sizing-grid">{multiChallengeSizing.map(({ balance, row, mode, currency, pips, lots, supported }) => <div key={balance.id} className="tj-multi-challenge-sizing-card"><strong>{balance.name}</strong><span>Level {row.level} · Mode {mode === "streak" ? "2" : "1"}</span><div><b>{fmtMoney(row.risk, currency)}</b><small>{row.riskPct.toFixed(2)}% at risk</small></div><em>{supported && lots > 0 ? `${lots.toFixed(2)} lots · ${pips.toFixed(1)} pip stop` : !form.asset ? "Choose a currency pair to size this account." : "Add a valid stop loss to calculate lot size."}</em></div>)}</div></div>}{(form.balanceResults || []).map((result) => { const balance = balanceTargets.find((item) => item.id === result.balanceId); if (!balance) return null; const net = (Number(result.grossPnl) || 0) - (Number(result.commission) || 0) - (Number(result.swap) || 0); const running = result.grossPnl === "" || result.grossPnl == null; return <section key={result.balanceId} className="tj-account-target-result"><strong>{balance.name}</strong><div className="tj-grid4 tj-trade-pnl-grid"><Field label="Gross P&amp;L"><input type="number" className="tj-input" placeholder="-50" value={result.grossPnl ?? ""} onChange={(event) => setBalanceResult(result.balanceId, "grossPnl", event.target.value)} /></Field><Field label="Net P&amp;L"><input className="tj-input" readOnly value={running ? "Running" : fmtMoney(net, balance.baseCurrency)} /></Field><Field label="Commission"><input type="number" className="tj-input" value={result.commission ?? 0} onChange={(event) => setBalanceResult(result.balanceId, "commission", event.target.value)} /></Field><Field label="Swap"><input type="number" className="tj-input" value={result.swap ?? 0} onChange={(event) => setBalanceResult(result.balanceId, "swap", event.target.value)} /></Field></div></section>; })}</> : <div className="tj-grid4 tj-trade-pnl-grid"><Field label="Gross P&amp;L"><input type="number" className="tj-input" placeholder="-50" value={form.grossPnl ?? ""} onChange={(event) => set("grossPnl", event.target.value)} /></Field><Field label="Net P&amp;L"><input className="tj-input" readOnly value={isRunning ? "Running" : fmtMoney(liveNetPnl)} /></Field><Field label="Commission"><input type="number" className="tj-input" value={form.commission} onChange={(event) => set("commission", event.target.value)} /></Field><Field label="Swap"><input type="number" className="tj-input" value={form.swap} onChange={(event) => set("swap", event.target.value)} /></Field></div>}
    </section>
    <section className="tj-trade-reference-card tj-trade-reference-psychology"><h4>Psychology &amp; screenshots</h4><div className="tj-trade-reference-psychology-grid">
    <div className="tj-grid2"><Field label="Before"><ThemeSelect className="tj-input" value={form.moodBefore} onChange={(event) => set("moodBefore", event.target.value)}>{MOODS.map((mood) => <option key={mood} value={mood}>{mood}</option>)}</ThemeSelect></Field><Field label="After"><ThemeSelect className="tj-input" value={form.moodAfter} onChange={(event) => set("moodAfter", event.target.value)}>{MOODS.map((mood) => <option key={mood} value={mood}>{mood}</option>)}</ThemeSelect></Field></div>
    <div className="tj-grid2 tj-trade-image-sessions">
      <div><div className="tj-field-label">Entry screenshot</div><ScreenshotUploader screenshots={tradeImageSessions(form.screenshots).entry} onChange={setScreenshots("entry")} emptyLabel="+ Add image" previewSource={backtest ? resolvedScreenshotSource : null} /></div>
      <div><div className="tj-field-label">Exit screenshot</div><ScreenshotUploader screenshots={tradeImageSessions(form.screenshots).exit} onChange={setScreenshots("exit")} emptyLabel="+ Add image" previewSource={backtest ? resolvedScreenshotSource : null} /></div>
    </div>
    </div></section>
    </section>
    <section title="Process">
    <section className="tj-trade-reference-card tj-trade-process-rules">
    <header className="tj-trade-process-heading"><div><h4>Rule evaluation</h4><p>{activeRules.length ? `${completedRules} of ${activeRules.length} rules confirmed.` : "No rules configured. Rule contribution is 0/2 stars."}</p></div><RatingDisplay value={calculatedRating} showValue /></header>
    <div className="tj-trade-score-pills"><span>Rules <b>{ruleRating.toFixed(2)}/2</b></span><span>Result <b>{resultRating > 0 ? "+1" : resultRating < 0 ? "−1" : "0"}</b></span><span>Trade Plan <b>{markupRating ? "+2" : "0"}</b></span><span>Mistakes <b className={mistakePenalty ? 'tj-red' : ''}>{mistakePenalty ? `−${mistakePenalty}` : '0'}</b></span></div>
    {activeRules.length ? <>
      <div className="tj-rule-verification"><div className="tj-rule-verification-head"><strong>{completedRules} <span>/ {activeRules.length} confirmed</span></strong><div className="tj-rule-verification-track"><i data-chart-fill="horizontal" style={{width:`${activeRules.length ? completedRules / activeRules.length * 100 : 0}%`}}/></div></div><div className="tj-rule-verification-grid">{activeRules.map((rule,index) => { const checked=!!form.ruleEvaluations.find(entry=>entry.ruleId===rule.id)?.checked; return <button key={rule.id} type="button" role="checkbox" aria-checked={checked} aria-disabled={isAutoRule(rule) || undefined} className={`tj-rule-verification-card ${checked ? "is-confirmed" : ""}`} onClick={()=>{ if (!isAutoRule(rule)) toggleRule(rule,!checked); }}><span className="tj-rule-verification-icon">{checked ? <CheckCircle2 size={20}/> : String(index+1).padStart(2,"0")}</span><strong>{rule.text}</strong><small>{autoLine(rule) || (checked ? "Confirmed" : "Not checked")}</small></button>; })}</div></div>
    </> : null}
    </section>
    <section className="tj-trade-reference-card tj-trade-process-confluence tj-phone-process-selection"><header className="tj-phone-process-selection-head"><div><h4>Confluences</h4><p>What supported your setup?</p></div><span>{form.confluence.length} selected</span></header>
    {confluencePanel || <>{!form.confluence.length && <p className="tj-trade-process-hint">Nothing selected yet.</p>}
    {phone&&<><button type="button" className="tj-btn-outline tj-phone-confluence-toggle" aria-expanded={confluenceOpen} disabled={!typeTags.length} onClick={()=>setConfluenceOpen(value=>!value)}>+ Add confluence</button>{!confluenceOpen&&<TagPicker options={form.confluence} selected={form.confluence} onToggle={(value)=>toggleArr('confluence',value)} color="purple"/>}</>}
    <div hidden={phone&&!confluenceOpen}><TagPicker options={typeTags} selected={form.confluence} onToggle={(value) => toggleArr("confluence", value)} color="purple" /></div></>}
    </section>
    <section className="tj-trade-reference-card tj-trade-process-mistakes tj-phone-process-selection"><header className="tj-phone-process-selection-head"><div><h4>Mistakes</h4><p>Any execution errors?</p></div><span>{form.mistakes.length} selected</span></header>
    <TagPicker options={mistakeOptions} selected={form.mistakes} onToggle={(value) => toggleArr("mistakes", value)} color="red" />
    </section>
    <section className="tj-trade-reference-card tj-trade-process-notes"><h4>Notes</h4><textarea aria-label="Notes" className="tj-input tj-textarea" placeholder="Context..." value={form.context} onChange={(event) => set("context", event.target.value)} /></section>
    </section>
    </JournalEntryLayout>
    {positionSizingError && <p role="alert" className="tj-trade-timing-error">{positionSizingError}</p>}
    {saveError && <p className="tj-trade-timing-error" role="alert">{saveError}</p>}
    <div className="tj-modal-actions tj-entry-composer-footer"><button className="tj-btn-outline" disabled={saving || externalSaving} onClick={requestClose}>Cancel</button><button className="tj-btn-primary" disabled={saving || externalSaving || !form.asset.trim() || !form.time || !!timingError || !!positionSizingError || (multiBalance && !(form.balanceResults || []).length)} onClick={save}>{saving || externalSaving ? "Saving…" : saveError ? "Retry Save Trade" : editing ? "Save Changes" : "Save Trade"}</button></div>
  </>;
  if (embedded) return desk ? deskContent : phone && !backtest ? phoneContent : content;
  return <Modal title={editing ? (backtest ? `Edit ${testTradeLabel} trade` : "Edit Trade") : (backtest ? `Log ${testTradeLabel} trade` : "Log trade")} onClose={requestClose} centered wide entryPanel={!phone} entryPanelWidth={backtest ? 880 : undefined} entryMode="trade" onEntryModeChange={onModeChange} className={`tj-entry-composer-modal tj-trade-composer-modal${backtest ? " tj-simulated-trade-panel" : ""}${phone && !backtest && !desk ? " tj-pt-modal" : ""}`} headerNote={backtest ? "Simulated · Fields marked * are required" : "Fields marked * are required"}>{desk ? deskContent : phone && !backtest ? phoneContent : content}</Modal>;
}

/* ============================ ACCOUNT MODALS =========================== */

function AccountSettingsNumberField({ label, value, onChange, placeholder, hint, step = "0.1" }) {
  return <Field label={label}>
    <input type="number" min="0" step={step} className="tj-input" value={value} placeholder={placeholder} onChange={(event) => onChange(event.target.value)} />
    {hint && <div className="tj-muted-txt tj-settings-hint">{hint}</div>}
  </Field>;
}

function LinkedPercentageAmountCards({ label, currency, percentage, amount, onPercentageChange, onAmountChange, compact = false }) {
  if (!compact) return <><AccountSettingsNumberField label={`${label} (%)`} value={percentage} onChange={onPercentageChange}/><AccountSettingsNumberField label={`${label} (${currency || 'USD'})`} value={amount} onChange={onAmountChange} step="0.01"/></>;
  const symbol = ACCOUNT_CURRENCIES.find(item => item.code === currency)?.symbol || currency || '$';
  return <div className="tj-settings-linked-pair"><span className="tj-field-label">{label}</span><div className="tj-settings-linked-inputs">
    <label className="tj-settings-unit-input"><input type="number" min="0" step="0.1" className="tj-input" aria-label={`${label} (%)`} value={percentage} onChange={event => onPercentageChange(event.target.value)}/><span>%</span></label>
    <span className="tj-settings-link-indicator" aria-hidden="true">⇄</span>
    <label className="tj-settings-unit-input tj-settings-unit-prefix"><span>{symbol}</span><input type="number" min="0" step="0.01" className="tj-input" aria-label={`${label} (${currency || 'Currency'})`} value={amount} onChange={event => onAmountChange(event.target.value)}/></label>
  </div></div>;
}


function AccountSettingsSection({ id, title, children, status, statusClass, icon, tone = "", danger = false, referencePosition = false, tradeCosts = null, enabled, onEnabledChange, description }) {
  if (referencePosition) {
    const parts = React.Children.toArray(children);
    const switchParts = React.Children.toArray(parts[0]?.props.children);
    return <section className="tj-reference-position-card">{tradeCosts && <div className="tj-reference-trade-costs">{tradeCosts}</div>}<header><div><h4>{title}</h4><p>Shows live lot size in Log Trade for this account.</p></div>{switchParts[0]}</header>{parts.slice(1)}</section>;
  }
  return <section id={id} className={`tj-settings-section ${tone ? `tj-settings-section-${tone}` : ""} ${danger ? "tj-settings-section-danger" : ""}`}>
    <div className="tj-settings-section-head" style={{cursor:"default"}}>
      <span className="tj-settings-section-title">{icon && <i>{icon}</i>}<span><strong>{title}</strong>{description && <small>{description}</small>}</span></span>{onEnabledChange ? <button type="button" role="switch" aria-label={`Enable ${title}`} aria-checked={enabled} className={`tj-settings-switch ${enabled ? "tj-settings-switch-on" : ""}`} onClick={() => onEnabledChange(!enabled)}><i/></button> : status && <span className="tj-settings-section-end"><em className={statusClass || ''}>{status}</em></span>}
    </div>
    <div className="tj-settings-section-body">{onEnabledChange ? <fieldset className="tj-settings-enabled-fields" disabled={!enabled}>{children}</fieldset> : children}</div>
  </section>;
}

function AccountSettingsModal({ page = null, onOpenImport = null, onOpenLiveSync = null, onBind, journalReadOnly = false, account, onClose, onSave, onDelete, onReset, onImport: importIntoAccount, challenge, userId, canUseMultiBalance = true, initialPane = "account", navVia = 'page', tradePanelPosition = 'right', tradePanelBehavior = 'push' }) {
  const accountRoom = useContext(AccountCapacityContext);
  const savedBalanceCount = useRef(activeBalances(account).length).current;
  const {phone,summary}=usePhoneTradeDialog(onClose, true, {keepBottomBar:true});
  const phoneSnapshot = useRef(null);
  const [name, setName] = useState(account.name);
  const [workspaceType, setWorkspaceType] = useState(account.workspaceType || WORKSPACE_TYPES.STANDARD);
  const [sectionToggles, setSectionToggles] = useState({});
  const multiBalanceWorkspace = workspaceType === WORKSPACE_TYPES.MULTI_BALANCE;
  const [balanceDrafts, setBalanceDrafts] = useState(() => activeBalances(account).map((item) => normaliseBalance(item, account)));
  // Open the first account by default. The settings reference is an
  // account-first editor, so a multi-account workspace should never land on
  // an empty placeholder when the user opens Account Settings.
  const [selectedBalanceId, setSelectedBalanceId] = useState(() => activeBalances(account)[0]?.id || null);
  const [singleConversionWarning, setSingleConversionWarning] = useState(false);
  const [savingSettings, setSavingSettings] = useState(false);
  // Shell v2: on desktop, Account settings is a side panel. Closing slides it out first.
  const [accountPanelOpen, setAccountPanelOpen] = useState(true);
  const accountCloseTimer = useRef(0);
  useEffect(() => () => window.clearTimeout(accountCloseTimer.current), []);
  const [balance, setBalance] = useState(account.balance);
  const platform = account.platform || "Manual";
  const [importFile, setImportFile] = useState(null);
  const [importPreview, setImportPreview] = useState([]);
  const [importError, setImportError] = useState("");
  const [importingTrades, setImportingTrades] = useState(false);
  const [importProgress, setImportProgress] = useState(0);
  const [beCap, setBeCap] = useState(account.breakevenCap);
  const [defaultCommission, setDefaultCommission] = useState(account.defaultCommission || 0);
  const [monthlyGoalPct, setMonthlyGoalPct] = useState(account.monthlyGoalPct || 0);
  const [yearlyGoalPct, setYearlyGoalPct] = useState(account.yearlyGoalPct || 0);
  const [monthlyGoalAmount, setMonthlyGoalAmount] = useState(account.monthlyGoalSource === "amount" ? (account.monthlyGoalAmount || "") : (Math.max(0, financeTotals(account).tradingBalance) * Number(account.monthlyGoalPct || 0) / 100 || ""));
  const [yearlyGoalAmount, setYearlyGoalAmount] = useState(account.yearlyGoalSource === "amount" ? (account.yearlyGoalAmount || "") : (Math.max(0, financeTotals(account).tradingBalance) * Number(account.yearlyGoalPct || 0) / 100 || ""));
  const [monthlyGoalSource, setMonthlyGoalSource] = useState(account.monthlyGoalSource === "amount" ? "amount" : "percentage");
  const [yearlyGoalSource, setYearlyGoalSource] = useState(account.yearlyGoalSource === "amount" ? "amount" : "percentage");
  const [dailyLossLimitPct, setDailyLossLimitPct] = useState(account.dailyLossLimitPct || 0);
  const [monthlyLossLimitPct, setMonthlyLossLimitPct] = useState(account.monthlyLossLimitPct || 0);
  const [positionSizeEnabled, setPositionSizeEnabled] = useState(!!account.positionSizeEnabled);
  const [challengeEnabled, setChallengeEnabled] = useState(isChallengeEnabled(account));
  const [baseCurrency, setBaseCurrency] = useState(account.baseCurrency || "");
  const [defaultRiskPct, setDefaultRiskPct] = useState(account.defaultRiskPct || 1);
  const [defaultStopLossPips, setDefaultStopLossPips] = useState(account.defaultStopLossPips || "");
  const [defaultRiskMethod, setDefaultRiskMethod] = useState(account.defaultRiskMethod || "price");
  const [positionSizing, setPositionSizing] = useState(() => account.positionSizing || { instrumentSpecifications:{}, conversionRates:{} });
  const [sizingInstrument, setSizingInstrument] = useState(DEFAULT_INSTRUMENTS[0]);
  const financeEnabled = true; // Finance has no account-level switch any more.
  const [savingsDraft, setSavingsDraft] = useState(account.savingsAccounts || []);
  const [open, setOpen] = useState({ identity: true, balances: false, defaults: true, goals: true, guardrails: true, challenge: true, finance: true, position: true, danger: true });
  const toggle = (section) => setOpen((current) => ({ ...current, [section]: !current[section] }));
  const goalsEnabled = Number(monthlyGoalPct) > 0 || Number(yearlyGoalPct) > 0;
  const guardrailsEnabled = Number(dailyLossLimitPct) > 0 || Number(monthlyLossLimitPct) > 0;
  const multiBalanceTotal = balanceDrafts.reduce((total, item) => total + (Number(item.startingBalance) || 0), 0);
  const selectedBalance = multiBalanceWorkspace ? balanceDrafts.find((item) => item.id === selectedBalanceId) || null : null;
  // Settings → "Bring in trades": this account's live MT5 link, if it has one (read only).
  const [mt5Links, setMt5Links] = useState([]);
  useEffect(() => { if (!page || !onOpenImport || account.isPlaceholder) return undefined; let alive = true; listMt5Links(account.id).then((result) => { if (alive) setMt5Links(Array.isArray(result?.data) ? result.data : []); }).catch(() => {}); return () => { alive = false; }; }, [page, account.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const mt5Link = (multiBalanceWorkspace ? mt5Links.find((link) => link.balance_id === selectedBalance?.id) : mt5Links.find((link) => !link.balance_id) || mt5Links[0]) || null;
  const savedSelectedBalance = selectedBalance ? (account.balances || []).find((item) => item.id === selectedBalance.id) : null;
  // The first challenge setup stays editable until it is saved. Saving creates
  // its checkpoint and keeps every previously logged trade out of the plan.
  const startingNewBalanceChallenge = !!selectedBalance?.challengeEnabled && !savedSelectedBalance?.challengeEnabled;
  const importedBaseDraft = useRef(null);
  const onImport = async (plan, progress) => {
    importedBaseDraft.current = { id: multiBalanceWorkspace ? selectedBalanceId : activeBalances(account)[0]?.id, base: account.balance,
      starting: (account.balances || []).find(item => item.id === selectedBalanceId)?.startingBalance };
    const ok = !journalReadOnly && await importIntoAccount(plan, progress, multiBalanceWorkspace ? selectedBalanceId : null);
    if (!ok) importedBaseDraft.current = null;
    return ok;
  };
  useEffect(() => {
    const pending = importedBaseDraft.current;
    if (!pending) return;
    const funded = (account.balances || []).find(item => item.id === pending.id);
    if (multiBalanceWorkspace && funded && funded.startingBalance !== pending.starting) {
      setBalanceDrafts(items => items.map(item => item.id === funded.id ? {...item,startingBalance:funded.startingBalance} : item));
      importedBaseDraft.current = null;
    } else if (!multiBalanceWorkspace && account.balance !== pending.base) {
      setBalance(account.balance);importedBaseDraft.current = null;
    }
  }, [account.balances, account.balance, multiBalanceWorkspace]);
  const selectedBalanceIndex = selectedBalance ? balanceDrafts.findIndex((item) => item.id === selectedBalance.id) : -1;
  const activeSizingConfig = multiBalanceWorkspace ? (selectedBalance?.positionSizing || { instrumentSpecifications:{}, conversionRates:{} }) : positionSizing;
  const saveSizingConfig = (next) => multiBalanceWorkspace ? updateSelectedBalance({ positionSizing:next }) : setPositionSizing(next);
  const sizingSpec = getInstrumentSpec(sizingInstrument, activeSizingConfig.instrumentSpecifications || {}).spec;
  const updateSizingSpec = (key, value) => saveSizingConfig({ ...activeSizingConfig, instrumentSpecifications:{ ...(activeSizingConfig.instrumentSpecifications || {}), [normalizeInstrument(sizingInstrument)]:{ ...(activeSizingConfig.instrumentSpecifications?.[normalizeInstrument(sizingInstrument)] || {}), [key]:value, brokerVerified:true } } });
  const settingsBalanceAccount = {...account, balance:Number(balance) || 0, balances:balanceDrafts};
  const settingsLiveBalance = multiBalanceWorkspace
    ? (selectedBalance ? financeTotals(settingsBalanceAccount, selectedBalance.id).tradingBalance : null)
    : financeTotals(settingsBalanceAccount).tradingBalance;
  const selectedBalanceChallenge = useBalanceChallenge({...selectedBalance || balanceDrafts[0],trades:account.trades,balances:account.balances,financeMovements:account.financeMovements}, userId);
  const selectedBalanceChallengeState = startingNewBalanceChallenge
    ? {...selectedBalanceChallenge.state, settingsLocked:false}
    : selectedBalanceChallenge.state;
  const accountBase = multiBalanceWorkspace ? multiBalanceTotal : (Number(balance) || 0);
  const goalBase = Math.max(0, Number(settingsLiveBalance) || 0);
  const moneyFromPercentage = (percentage, base) => Number(percentage) > 0 && base > 0 ? Number((Number(percentage) * base / 100).toFixed(2)) : "";
  const percentageFromMoney = (amount, base) => Number(amount) > 0 && base > 0 ? Number((Number(amount) / base * 100).toFixed(4)) : "";
  const monthlyTarget = monthlyGoalSource === "amount" ? Number(monthlyGoalAmount) || 0 : goalBase * (Number(monthlyGoalPct) || 0) / 100;
  const yearlyTarget = yearlyGoalSource === "amount" ? Number(yearlyGoalAmount) || 0 : goalBase * (Number(yearlyGoalPct) || 0) / 100;
  const guardrailBase = Math.max(0, Number(settingsLiveBalance) || 0);
  const dailyLimit = guardrailBase * (Number(dailyLossLimitPct) || 0) / 100;
  const monthlyLimit = guardrailBase * (Number(monthlyLossLimitPct) || 0) / 100;
  const setMonthlyGoalPercentage = (value) => { setMonthlyGoalPct(value); setMonthlyGoalAmount(moneyFromPercentage(value, goalBase)); setMonthlyGoalSource("percentage"); };
  const setYearlyGoalPercentage = (value) => { setYearlyGoalPct(value); setYearlyGoalAmount(moneyFromPercentage(value, goalBase)); setYearlyGoalSource("percentage"); };
  const setMonthlyGoalMoney = (value) => { setMonthlyGoalAmount(value); setMonthlyGoalPct(percentageFromMoney(value, goalBase)); setMonthlyGoalSource("amount"); };
  const setYearlyGoalMoney = (value) => { setYearlyGoalAmount(value); setYearlyGoalPct(percentageFromMoney(value, goalBase)); setYearlyGoalSource("amount"); };
  const setDailyLossMoney = (value) => setDailyLossLimitPct(percentageFromMoney(value, guardrailBase));
  const setMonthlyLossMoney = (value) => setMonthlyLossLimitPct(percentageFromMoney(value, guardrailBase));
  const setStartingBalance = (value) => {
    if(challenge.state.settingsLocked) return;
    const nextBase = Number(value) || 0;
    const nextGoalBase = Math.max(0, financeTotals({...account,balance:nextBase}).tradingBalance);
    setBalance(value);
    if (monthlyGoalSource === "amount") setMonthlyGoalPct(percentageFromMoney(monthlyGoalAmount, nextGoalBase)); else setMonthlyGoalAmount(moneyFromPercentage(monthlyGoalPct, nextGoalBase));
    if (yearlyGoalSource === "amount") setYearlyGoalPct(percentageFromMoney(yearlyGoalAmount, nextGoalBase)); else setYearlyGoalAmount(moneyFromPercentage(yearlyGoalPct, nextGoalBase));
  };
  // Keep draft text exactly as typed. Normalising here turned an empty name
  // straight back into “Primary account”, which made editing the field impossible.
  const updateBalanceDraft = (id, patch) => {
    const existing=account.balances?.find(item=>item.id===id);
    if(existing?.challengeEnabled && id===selectedBalance?.id && selectedBalanceChallenge.state.settingsLocked && ['startingBalance','challengeMode','challengeReward','challengeLevelCount','challengeAdaptiveRiskPct','challengeAdaptiveDrawdownPct','challengeEnabled'].some(key=>key in patch)) return;
    setBalanceDrafts((items) => items.map((item) => item.id === id ? { ...item, ...patch } : item));
  };
  const addBalanceDraft = () => {
    const id = `draft-${uid()}`;
    setBalanceDrafts((items) => [...items, { ...normaliseBalance({ id, startingBalance: 0, baseCurrency, goals: {}, riskSettings: {}, guardrails: {}, challengeEnabled: false, challengeStartingBalance: 0 }, account), name: "" }]);
    return id;
  };
  const removeBalanceDraft = (id) => setBalanceDrafts((items) => items.length <= 2 ? items : items.filter((item) => item.id !== id));
  const selectWorkspaceType = (nextType, confirmedSingleConversion = false) => {
    if (nextType === workspaceType) return;
    if (nextType === WORKSPACE_TYPES.MULTI_BALANCE && !canUseMultiBalance) return;
    if (nextType === WORKSPACE_TYPES.STANDARD && workspaceType === WORKSPACE_TYPES.MULTI_BALANCE && !confirmedSingleConversion) {
      setSingleConversionWarning(true);
      return;
    }
    if (nextType === WORKSPACE_TYPES.MULTI_BALANCE) {
      const convertingExistingSingle = workspaceType === WORKSPACE_TYPES.STANDARD;
      // A standard workspace already represents one real account. Carry its
      // visible name and starting balance into Account 1 when it becomes multi.
      const primary = normaliseBalance({ ...(balanceDrafts[0] || {}), id: balanceDrafts[0]?.id || `draft-${uid()}`, name: convertingExistingSingle ? (account.name || "Account 1") : (balanceDrafts[0]?.name || "Account 1"), startingBalance: convertingExistingSingle ? (Number(balance) || 0) : (balanceDrafts[0]?.startingBalance ?? (Number(balance) || 0)), baseCurrency, goals: balanceDrafts[0]?.goals && Object.keys(balanceDrafts[0].goals).length ? balanceDrafts[0].goals : { monthlyGoalPct, yearlyGoalPct }, riskSettings: balanceDrafts[0]?.riskSettings && Object.keys(balanceDrafts[0].riskSettings).length ? balanceDrafts[0].riskSettings : { defaultRiskPct, defaultStopLossPips }, guardrails: balanceDrafts[0]?.guardrails && Object.keys(balanceDrafts[0].guardrails).length ? balanceDrafts[0].guardrails : { dailyLossLimitPct, monthlyLossLimitPct }, challengeEnabled, challengeStartingBalance:Number(balance) || 0, challengeMode: challenge.state.automation?.mode || "risk" }, account);
      const drafts = balanceDrafts.length >= 2 ? balanceDrafts : [primary, { ...normaliseBalance({ id: `draft-${uid()}`, startingBalance: 0, baseCurrency, goals: {}, riskSettings: {}, guardrails: {}, challengeEnabled: false, challengeStartingBalance: 0 }, account), name: "" }];
      setBalanceDrafts(drafts);
      // A converted Single account keeps its name; open the new second account so it can be named.
      setSelectedBalanceId((convertingExistingSingle && balanceDrafts.length < 2 ? drafts[1]?.id : drafts[0]?.id) || null);
      setWorkspaceType(nextType);
      return;
    }
    const primary = balanceDrafts[0];
    if (primary) {
      setStartingBalance(primary.startingBalance);
      setMonthlyGoalPct(primary.goals?.monthlyGoalPct || 0);
      setYearlyGoalPct(primary.goals?.yearlyGoalPct || 0);
      setDailyLossLimitPct(primary.guardrails?.dailyLossLimitPct || 0);
      setMonthlyLossLimitPct(primary.guardrails?.monthlyLossLimitPct || 0);
      setDefaultRiskPct(primary.riskSettings?.defaultRiskPct || 0);
      setDefaultStopLossPips(primary.riskSettings?.defaultStopLossPips || "");
      setChallengeEnabled(!!primary.challengeEnabled);
    }
    setSelectedBalanceId(primary?.id || null);
    setWorkspaceType(nextType);
    setSingleConversionWarning(false);
  };
  const updateSelectedBalance = (patch) => selectedBalance && updateBalanceDraft(selectedBalance.id, patch);
  // Preserve draft text, especially an empty input. Convert only for calculations.
  const scopedMonthlyGoalPct = multiBalanceWorkspace ? (selectedBalance?.goals?.monthlyGoalPct ?? 0) : monthlyGoalPct;
  const scopedYearlyGoalPct = multiBalanceWorkspace ? (selectedBalance?.goals?.yearlyGoalPct ?? 0) : yearlyGoalPct;
  const scopedDailyLossLimitPct = multiBalanceWorkspace ? (selectedBalance?.guardrails?.dailyLossLimitPct ?? 0) : dailyLossLimitPct;
  const scopedMonthlyLossLimitPct = multiBalanceWorkspace ? (selectedBalance?.guardrails?.monthlyLossLimitPct ?? 0) : monthlyLossLimitPct;
  const scopedRiskPct = multiBalanceWorkspace ? (selectedBalance?.riskSettings?.defaultRiskPct ?? 0) : defaultRiskPct;
  const scopedStopLossPips = multiBalanceWorkspace ? (selectedBalance?.riskSettings?.defaultStopLossPips ?? "") : defaultStopLossPips;
  const scopedBase = goalBase;
  const scopedMonthlyAmount = multiBalanceWorkspace || monthlyGoalSource === "percentage" ? moneyFromPercentage(scopedMonthlyGoalPct, scopedBase) : monthlyGoalAmount;
  const scopedYearlyAmount = multiBalanceWorkspace || yearlyGoalSource === "percentage" ? moneyFromPercentage(scopedYearlyGoalPct, scopedBase) : yearlyGoalAmount;
  const scopedDailyLimit = guardrailBase * scopedDailyLossLimitPct / 100;
  const scopedMonthlyLimit = guardrailBase * scopedMonthlyLossLimitPct / 100;
  const scopedGoalsEnabled = scopedMonthlyGoalPct > 0 || scopedYearlyGoalPct > 0;
  const scopedGuardrailsEnabled = scopedDailyLossLimitPct > 0 || scopedMonthlyLossLimitPct > 0;
  const sectionScope = multiBalanceWorkspace ? selectedBalance?.id : "single";
  const goalsSwitchEnabled = sectionToggles[sectionScope]?.goals ?? scopedGoalsEnabled;
  const guardrailsSwitchEnabled = sectionToggles[sectionScope]?.guardrails ?? scopedGuardrailsEnabled;
  const toggleSettingsSection = (section, enabled) => {
    setSectionToggles(current => ({...current, [sectionScope]:{...current[sectionScope], [section]:enabled}}));
    if (!enabled) {
      if (multiBalanceWorkspace) updateSelectedBalance(section === "goals" ? {goals:{...selectedBalance.goals,monthlyGoalPct:0,yearlyGoalPct:0}} : {guardrails:{...selectedBalance.guardrails,dailyLossLimitPct:0,monthlyLossLimitPct:0}});
      else if (section === "goals") { setMonthlyGoalPercentage(0); setYearlyGoalPercentage(0); }
      else { setDailyLossLimitPct(0); setMonthlyLossLimitPct(0); }
    }
  };
  // Clearing the last nonzero value must not disable the field mid-edit.
  const editSettingsSection = (section, edit) => {
    setSectionToggles(current => ({...current,[sectionScope]:{...current[sectionScope],[section]:true}}));
    edit();
  };
  const setScopedMonthlyGoalPct = (value) => editSettingsSection("goals", () => multiBalanceWorkspace ? updateSelectedBalance({ goals: { ...selectedBalance.goals, monthlyGoalPct: value } }) : setMonthlyGoalPercentage(value));
  const setScopedYearlyGoalPct = (value) => editSettingsSection("goals", () => multiBalanceWorkspace ? updateSelectedBalance({ goals: { ...selectedBalance.goals, yearlyGoalPct: value } }) : setYearlyGoalPercentage(value));
  const setScopedMonthlyGoalAmount = (value) => editSettingsSection("goals", () => multiBalanceWorkspace ? updateSelectedBalance({ goals: { ...selectedBalance.goals, monthlyGoalPct: percentageFromMoney(value, scopedBase) } }) : setMonthlyGoalMoney(value));
  const setScopedYearlyGoalAmount = (value) => editSettingsSection("goals", () => multiBalanceWorkspace ? updateSelectedBalance({ goals: { ...selectedBalance.goals, yearlyGoalPct: percentageFromMoney(value, scopedBase) } }) : setYearlyGoalMoney(value));
  const setScopedDailyLossLimit = (value) => editSettingsSection("guardrails", () => multiBalanceWorkspace ? updateSelectedBalance({ guardrails: { ...selectedBalance.guardrails, dailyLossLimitPct: value } }) : setDailyLossLimitPct(value));
  const setScopedMonthlyLossLimit = (value) => editSettingsSection("guardrails", () => multiBalanceWorkspace ? updateSelectedBalance({ guardrails: { ...selectedBalance.guardrails, monthlyLossLimitPct: value } }) : setMonthlyLossLimitPct(value));
  const setScopedDailyLossAmount = (value) => multiBalanceWorkspace ? setScopedDailyLossLimit(percentageFromMoney(value, guardrailBase)) : editSettingsSection("guardrails", () => setDailyLossMoney(value));
  const setScopedMonthlyLossAmount = (value) => multiBalanceWorkspace ? setScopedMonthlyLossLimit(percentageFromMoney(value, guardrailBase)) : editSettingsSection("guardrails", () => setMonthlyLossMoney(value));
  const saveSettings = async () => {
    if (!name.trim() || !baseCurrency || savingSettings) return;
    if (multiBalanceWorkspace && (balanceDrafts.length < 2 || balanceDrafts.some((item) => !item.name.trim() || !(Number(item.startingBalance) >= 0)))) return;
    const standardChallengeBalance = Number(balance) || 0;
    setSavingSettings(true);
    try {
      return await onSave({ ...account, workspaceType, challengeEnabled: !multiBalanceWorkspace && challengeEnabled && standardChallengeBalance > 0, challengeStartingBalance: !multiBalanceWorkspace && challengeEnabled ? standardChallengeBalance : 0, financeEnabled, platform, name: name.trim() || "Main Account", icon: baseCurrency, balance: multiBalanceWorkspace ? multiBalanceTotal : (parseFloat(balance) || 0), breakevenCap: parseFloat(beCap) || 0, defaultCommission: parseFloat(defaultCommission) || 0, monthlyGoalPct: parseFloat(monthlyGoalPct) || 0, yearlyGoalPct: parseFloat(yearlyGoalPct) || 0, monthlyGoalAmount: parseFloat(monthlyGoalAmount) || 0, yearlyGoalAmount: parseFloat(yearlyGoalAmount) || 0, monthlyGoalSource, yearlyGoalSource, dailyLossLimitPct: parseFloat(dailyLossLimitPct) || 0, monthlyLossLimitPct: parseFloat(monthlyLossLimitPct) || 0, positionSizeEnabled, positionSizing, baseCurrency, defaultRiskPct: parseFloat(defaultRiskPct) || 0, defaultStopLossPips: parseFloat(defaultStopLossPips) || 0, defaultRiskMethod }, null, { enabled: financeEnabled, savingsAccounts: savingsDraft }, [], balanceDrafts.map((item) => ({ ...item, baseCurrency, challengeStartingBalance:item.challengeEnabled ? Number(item.startingBalance) || 0 : 0 })), selectedBalance?.id || null);
    } finally {
      setSavingSettings(false);
    }
  };
  const prepareSettingsImport = async file => { if (journalReadOnly) return; setImportFile(file); setImportError(""); setImportPreview([]); setImportProgress(0); if (!file) return; try { const parsed = await parseBrokerFile(file); if (!parsed.trades.length) setImportError("No completed BUY or SELL trades were found in this file."); else setImportPreview(parsed); } catch { setImportError("Could not read this trade file. Please choose another file."); } };
  const importTradeField = <div className="tj-settings-import-field"><label className="tj-settings-import-drop" onDragOver={event => event.preventDefault()} onDrop={event => { event.preventDefault(); void prepareSettingsImport(event.dataTransfer.files?.[0] || null); }}><input disabled={journalReadOnly} aria-label="Choose trade import file" type="file" accept=".html,.htm,.csv,.txt,.tsv" onChange={event => void prepareSettingsImport(event.target.files?.[0] || null)}/><strong>Choose a file</strong><span>or drop a CSV here</span></label>{importFile && <div className="tj-settings-hint">{importFile.name}{importPreview.trades?.length ? ` · ${importPreview.trades.length} trades ready${importPreview.cashMovements?.length ? ` · ${importPreview.cashMovements.length} cash movement${importPreview.cashMovements.length === 1 ? "" : "s"}` : ""}` : ""}</div>}{importError && <div className="tj-import-error">{importError}</div>}{importPreview.trades?.length > 0 && <button type="button" className="tj-btn-primary tj-btn-small tj-import-button" disabled={importingTrades || journalReadOnly} onClick={async () => { setImportingTrades(true); setImportProgress(0); const ok = await onImport(importPreview, setImportProgress); if (ok) { setImportFile(null); setImportPreview([]); } setImportingTrades(false); }}>{importingTrades ? <><i className="tj-import-progress" style={{ "--progress": `${importProgress}%` }}>{importProgress}%</i>Importing trades</> : `Import ${importPreview.trades.length} trades now`}</button>}</div>;
  const brokerSpecs = <details className="tj-position-spec-settings"><summary>Broker contract specifications</summary><p>Journal defaults are estimates. Enter your broker's contract data to make this account's sizing broker-specific. When a conversion is required, Trade Log asks for a current manual rate for that calculation only.</p><div className="tj-grid4"><Field label="Instrument"><ThemeSelect className="tj-input" value={sizingInstrument} onChange={(event) => setSizingInstrument(event.target.value)}>{DEFAULT_INSTRUMENTS.map((instrument) => <option key={instrument} value={instrument}>{instrument}</option>)}</ThemeSelect></Field><Field label="Contract size"><input type="number" min="0" step="any" className="tj-input" value={sizingSpec?.contractSize ?? ''} onChange={(event) => updateSizingSpec('contractSize',event.target.value)} /></Field><Field label="Tick size"><input type="number" min="0" step="any" className="tj-input" value={sizingSpec?.tickSize ?? ''} onChange={(event) => updateSizingSpec('tickSize',event.target.value)} /></Field><Field label="Profit currency"><input className="tj-input" maxLength="3" value={sizingSpec?.profitCurrency ?? ''} onChange={(event) => updateSizingSpec('profitCurrency',event.target.value.toUpperCase())} /></Field><Field label="Minimum volume"><input type="number" min="0" step="any" className="tj-input" value={sizingSpec?.volumeMin ?? ''} onChange={(event) => updateSizingSpec('volumeMin',event.target.value)} /></Field><Field label="Maximum volume"><input type="number" min="0" step="any" className="tj-input" value={sizingSpec?.volumeMax ?? ''} onChange={(event) => updateSizingSpec('volumeMax',event.target.value)} /></Field><Field label="Volume step"><input type="number" min="0" step="any" className="tj-input" value={sizingSpec?.volumeStep ?? ''} onChange={(event) => updateSizingSpec('volumeStep',event.target.value)} /></Field><Field label="Tick value (optional)"><input type="number" min="0" step="any" className="tj-input" placeholder="Derived from contract" value={sizingSpec?.tickValue ?? ''} onChange={(event) => updateSizingSpec('tickValue',event.target.value)} /></Field></div></details>;
  // Settings page: report this draft so the page header can save or discard it.
  const pageSnapshot = JSON.stringify({ name, workspaceType, balanceDrafts, balance, baseCurrency, beCap, defaultCommission, monthlyGoalPct, yearlyGoalPct, monthlyGoalAmount, yearlyGoalAmount, dailyLossLimitPct, monthlyLossLimitPct, positionSizeEnabled, challengeEnabled, defaultRiskPct, defaultStopLossPips, defaultRiskMethod, positionSizing, financeEnabled, savingsDraft });
  const deskSnapshot = pageSnapshot;
  if (phoneSnapshot.current === null) phoneSnapshot.current = deskSnapshot;
  const pageCanSave = !!name.trim() && !!baseCurrency && !savingSettings && !(multiBalanceWorkspace && (balanceDrafts.length < 2 || duplicateNames(balanceDrafts.map((item) => item.name)) || balanceDrafts.some((item) => !item.name.trim() || !(Number(item.startingBalance) >= 0))));
  useEffect(() => { if (page && onBind) onBind({ dirty: pageSnapshot !== phoneSnapshot.current, saving: savingSettings, canSave: pageCanSave, save: saveSettings }); });
  if (phone) {
    const plain = value => fmtMoney(value, baseCurrency).replace(/^\+/, "");
    const symbol = ACCOUNT_CURRENCIES.find(item => item.code === baseCurrency)?.symbol || "$";
    const number = (label, value, onChange, suffix, extra = {}) => <TextField label={label} type="number" min="0" step="any" inputMode="decimal" value={value ?? ""} suffix={suffix} onChange={event => onChange(event.target.value)} {...extra}/>;
    const linked = (pct, amount, onPct, onAmount) => <><div className="tj-ma-two">{number("Percent", pct, onPct, "%")}{number("Amount", amount, onAmount, symbol)}</div><p className="tj-ma-note">Type either one. The other updates.</p></>;
    const linkedStat = (key, label, title, hint, pct, amount, onPct, onAmount, resetNote) => ({ key, label, title, hint, empty:!(Number(pct) > 0), value:`${pct}%`, sub:Number(pct) > 0 ? [Number(amount) > 0 ? plain(amount) : "", resetNote].filter(Boolean).join(" · ") : resetNote, node:linked(pct, amount, onPct, onAmount) });
    const startLocked = multiBalanceWorkspace ? selectedBalanceChallengeState.settingsLocked : challenge.state.settingsLocked;
    const accountName = multiBalanceWorkspace ? selectedBalance?.name : name;
    const details = [
      { key:"name", icon:"user", label:"Name", title:"Account name", value:accountName || "Not set", node:<TextField label="Name" value={accountName || ""} onChange={event => multiBalanceWorkspace ? updateSelectedBalance({ name:event.target.value }) : setName(event.target.value)}/> },
      { key:"start", icon:"start", label:"Starting balance", hint:startLocked ? "Locked while this account's challenge has progress." : "Balance when you began tracking.", value:plain(multiBalanceWorkspace ? selectedBalance?.startingBalance : balance), node:number(`Amount (${baseCurrency || "Currency"})`, multiBalanceWorkspace ? selectedBalance?.startingBalance : balance, value => multiBalanceWorkspace ? updateSelectedBalance({ startingBalance:value }) : setStartingBalance(value), symbol, { disabled:startLocked }) },
      { key:"currency", icon:"coin", label:"Currency", hint:"Base currency for this account.", value:baseCurrency || "Not set", node:<ChoiceChips label="Currency" options={ACCOUNT_CURRENCIES.map(item => [item.code, item.code])} value={baseCurrency} onChange={setBaseCurrency}/> },
      { key:"cap", icon:"cap", label:"Breakeven cap", hint:"Trades within this amount count as breakeven.", value:plain(beCap), node:number(`Amount (${baseCurrency || "Currency"})`, beCap, setBeCap, symbol) },
      { key:"commission", icon:"comm", label:"Default commission", hint:"Pre-filled when you log a trade.", value:plain(defaultCommission), node:number(`Amount (${baseCurrency || "Currency"})`, defaultCommission, setDefaultCommission, symbol) },
    ];
    const removeAccount = multiBalanceWorkspace && selectedBalance && balanceDrafts.length > 2 ? { key:"remove", type:"node", node:<ConfirmDeleteButton className="tj-ma-remove" title={`Remove ${selectedBalance.name || "account"}`} onClick={() => { const fallback = balanceDrafts.find(item => item.id !== selectedBalance.id); removeBalanceDraft(selectedBalance.id); setSelectedBalanceId(fallback?.id || null); }}>Remove {selectedBalance.name || "this account"}</ConfirmDeleteButton> } : null;
    const accountTab = <>
      <Group title="Details" items={removeAccount ? [...details, removeAccount] : details}/>
      <Group title="Tools" items={[
        { key:"calc-toggle", type:"toggle", icon:"calc", label:"Position calculator", note:"Live lot size in Log Trade", on:positionSizeEnabled, onChange:() => setPositionSizeEnabled(value => !value) },
        { key:"calc", type:"sub", hidden:!positionSizeEnabled, label:"Calculation", title:"Position calculator", hint:"How new trades are sized.", value:`${defaultRiskMethod === "pips" ? "Pips" : "Price"} · ${Number(scopedRiskPct) || 0}% risk`, node:<>
          <ChoiceChips label="New-trade calculation" options={[["price","Price"],["pips","Pips"]]} value={defaultRiskMethod} onChange={setDefaultRiskMethod}/>
          <div className="tj-ma-two">{number("Risk % per trade", scopedRiskPct, value => multiBalanceWorkspace ? updateSelectedBalance({ riskSettings:{...selectedBalance.riskSettings, defaultRiskPct:value} }) : setDefaultRiskPct(value), "%")}{number("Stop loss (pips)", scopedStopLossPips, value => multiBalanceWorkspace ? updateSelectedBalance({ riskSettings:{...selectedBalance.riskSettings, defaultStopLossPips:value} }) : setDefaultStopLossPips(value), "", { placeholder:"Optional" })}</div>
          {brokerSpecs}
        </> },
      ]}/>
      <div className="tj-ma-drop"><Icon name="file"/><span><strong>Import trades</strong><small>Choose a CSV export</small></span>{importTradeField}</div>
    </>;
    const goalsTab = <>
      <p className="tj-ma-note">Goals are set on the Goals page.</p>
      <Group title="Protection" items={[
        { key:"guard-toggle", type:"toggle", icon:"shield", label:"Risk guardrails", note:"Locks trading at your limits", on:guardrailsSwitchEnabled, onChange:() => toggleSettingsSection("guardrails", !guardrailsSwitchEnabled) },
        { key:"guard", type:"stats", hidden:!guardrailsSwitchEnabled, items:[
          linkedStat("daily", "Daily limit", "Daily loss limit", "Trading locks for the day when reached. Trade plans stay open.", scopedDailyLossLimitPct, scopedDailyLimit ? Number(scopedDailyLimit.toFixed(2)) : "", setScopedDailyLossLimit, setScopedDailyLossAmount, "Resets next day"),
          linkedStat("month", "Monthly limit", "Monthly loss limit", "Trading locks for the month when reached. Trade plans stay open.", scopedMonthlyLossLimitPct, scopedMonthlyLimit ? Number(scopedMonthlyLimit.toFixed(2)) : "", setScopedMonthlyLossLimit, setScopedMonthlyLossAmount, "Resets next month"),
        ] },
      ]}/>

    </>;
    const saveBlocked = !name.trim() || !baseCurrency || savingSettings;
    const snapshot = JSON.stringify({ name, workspaceType, balanceDrafts, balance, baseCurrency, beCap, defaultCommission, monthlyGoalPct, yearlyGoalPct, monthlyGoalAmount, yearlyGoalAmount, dailyLossLimitPct, monthlyLossLimitPct, positionSizeEnabled, challengeEnabled, defaultRiskPct, defaultStopLossPips, defaultRiskMethod, positionSizing, financeEnabled, savingsDraft });
    if (phoneSnapshot.current === null) phoneSnapshot.current = snapshot;
    return <Modal navKey="account" navVia={navVia} title="Account" className="tj-account-settings-hub-modal tj-account-settings-redesign tj-ma-modal" centered wide onClose={() => { if (!savingSettings) onClose(); }}>
      <MobileAccountSettings initialTab={initialPane === "account" ? "account" : "goals"} onClose={() => { if (!savingSettings) onClose(); }} summaryRef={summary} dirty={snapshot !== phoneSnapshot.current} onSave={saveSettings} saveDisabled={saveBlocked} saveTitle={!baseCurrency ? "Choose an account base currency before saving" : ""} saving={savingSettings}
        hero={{ label:`${multiBalanceWorkspace ? selectedBalance?.name || "Selected account" : name || "Account 1"} balance`, value:settingsLiveBalance == null ? "—" : fmtMoney(settingsLiveBalance, baseCurrency), negative:Number(settingsLiveBalance) < 0, accounts:multiBalanceWorkspace ? balanceDrafts.map(item => ({ id:item.id, name:item.name || "Account" })) : [{ id:"single", name:name || "Account 1" }], selectedId:multiBalanceWorkspace ? selectedBalance?.id : "single", onSelect:id => { if (multiBalanceWorkspace) setSelectedBalanceId(id); }, onAdd:multiBalanceWorkspace && balanceDrafts.length < 5 ? () => setSelectedBalanceId(addBalanceDraft()) : null, countLabel:multiBalanceWorkspace ? `${balanceDrafts.length} of 5 accounts` : "" }}
        account={accountTab} goals={goalsTab}
        danger={<SettingsDangerZone inline account={account} accountNames={multiBalanceWorkspace ? activeBalances(account).map(item => item.name) : [account.name]} onReset={onReset} onDelete={onDelete}/>}/>
      {singleConversionWarning && <SingleAccountSwitchDialog keptAccountName={balanceDrafts[0]?.name || 'Account 1'} accountNames={balanceDrafts.slice(1).map(item => item.name)} onCancel={() => setSingleConversionWarning(false)} onConfirm={() => selectWorkspaceType(WORKSPACE_TYPES.STANDARD, true)}/>}
    </Modal>;
  }
  const deskPanel = SHELL_V2 && !phone;
  const deskDirty = deskPanel && deskSnapshot !== phoneSnapshot.current;
  const startingShown = multiBalanceWorkspace ? Number(selectedBalance?.startingBalance) || 0 : Number(balance) || 0;
  const closeAccount = () => {
    if (savingSettings) return;
    if (!deskPanel) { onClose(); return; }
    if (!accountPanelOpen) return;
    setAccountPanelOpen(false);
    accountCloseTimer.current = window.setTimeout(onClose, 420);
  };
  const settingsBody = (
      <div className={`tj-settings-flat${page ? " tj-setp-acc" : ""}`}>
      <AccountSettingsSection id="set-account" title="Account" accountName={name} icon={<Banknote size={15}/>} tone="account" isOpen={open.identity} onToggle={() => toggle("identity")}>
        <><div className="tj-account-picker-heading"><div><strong>Accounts</strong><p>Pick an account to edit. Everything below applies to that account only.</p></div></div><div className="tj-account-context-grid">{multiBalanceWorkspace ? balanceDrafts.map((item, index) => <button key={item.id} type="button" className={`tj-balance-context-card ${item.id === selectedBalance?.id ? "tj-balance-context-card-active" : ""}`} aria-pressed={item.id === selectedBalance?.id} onClick={() => setSelectedBalanceId(item.id)}><small>{item.id === selectedBalance?.id ? `ACCOUNT ${index + 1} · EDITING` : `ACCOUNT ${index + 1}`}</small><strong>{item.name || `Account ${index + 1}`}</strong><span>{fmtMoney(financeTotals(settingsBalanceAccount, item.id).tradingBalance, baseCurrency)}</span></button>) : <button type="button" className="tj-balance-context-card tj-balance-context-card-active" aria-pressed="true"><small>ACCOUNT 1 · EDITING</small><strong>{name || "Account 1"}</strong><span>{fmtMoney(settingsLiveBalance ?? 0, baseCurrency)}</span></button>}{multiBalanceWorkspace && (memberAccessUiEnabled ? balanceDrafts.length - savedBalanceCount < accountRoom : balanceDrafts.length < 5) && <button type="button" className="tj-balance-context-add" onClick={() => setSelectedBalanceId(addBalanceDraft())}><strong><Plus size={14}/> Add account</strong><small>{balanceDrafts.length} of 5 used</small></button>}</div></>
        {multiBalanceWorkspace && selectedBalance && <><div className="tj-settings-selected-balance">Editing Account {selectedBalanceIndex + 1}: <b>{selectedBalance.name || `Account ${selectedBalanceIndex + 1}`}</b></div><div className="tj-grid4 tj-account-details-grid"><Field label="Account Name"><input className="tj-input" value={selectedBalance.name} onChange={(event) => updateSelectedBalance({ name:event.target.value })}/></Field><Field label="Starting balance"><input className="tj-input" type="number" min="0" step="0.01" disabled={selectedBalanceChallengeState.settingsLocked} value={selectedBalance.startingBalance} onChange={(event) => updateSelectedBalance({ startingBalance:event.target.value })}/></Field></div>{balanceDrafts.length > 2 && <div className="tj-balance-context-actions"><ConfirmDeleteButton className="tj-btn-danger-outline tj-btn-small" title="Remove selected" onClick={() => { const fallback = balanceDrafts.find((item) => item.id !== selectedBalance.id); removeBalanceDraft(selectedBalance.id); setSelectedBalanceId(fallback?.id || null); }}>Remove selected</ConfirmDeleteButton></div>}</>}
        {!multiBalanceWorkspace && <><div className="tj-settings-selected-balance">Editing Account 1: <b>{name || "Account 1"}</b></div><div className="tj-grid4 tj-account-details-grid"><Field label="Account Name"><input className="tj-input" value={name} onChange={(event) => setName(event.target.value)}/></Field><Field label="Starting balance"><input className="tj-input" type="number" min="0" step="0.01" disabled={challenge.state.settingsLocked} value={balance} onChange={(event) => setStartingBalance(event.target.value)}/></Field></div></>}
      </AccountSettingsSection>
      {singleConversionWarning && <SingleAccountSwitchDialog keptAccountName={balanceDrafts[0]?.name || 'Account 1'} accountNames={balanceDrafts.slice(1).map(item => item.name)} onCancel={() => setSingleConversionWarning(false)} onConfirm={() => selectWorkspaceType(WORKSPACE_TYPES.STANDARD, true)}/>}
      <AccountSettingsSection id="set-fees" title="Breakeven / Commission" description="Breakeven threshold and default fee" icon={<BadgeDollarSign size={15}/>} status={`B/E ${fmtMoneyShort(Number(beCap) || 0, baseCurrency)} · Fee ${fmtMoneyShort(Number(defaultCommission) || 0, baseCurrency)}`} isOpen={open.defaults} onToggle={() => toggle("defaults")}>
        <div className="tj-grid2"><Field label={`Breakeven Cap (${baseCurrency || "Currency"})`}><input type="number" min="0" className="tj-input" value={beCap} onChange={(e) => setBeCap(e.target.value)} /><div className="tj-chip-row">{[0].map((v) => <button type="button" key={v} className={`tj-chip ${Number(beCap) === v ? "tj-chip-active" : ""}`} onClick={() => setBeCap(v)}>{fmtMoneyShort(v, baseCurrency)}</button>)}</div></Field><Field label="Default Commission"><input type="number" min="0" className="tj-input" value={defaultCommission} onChange={(e) => setDefaultCommission(e.target.value)} /></Field></div>
      </AccountSettingsSection>
      <AccountSettingsSection id="set-sizing" title="Position Size Calculator" description="Live lot suggestions in Log Trade" icon={<DollarSign size={15}/>} note={multiBalanceWorkspace ? `Sizing defaults for ${selectedBalance?.name || "the selected balance"}.` : "Optional risk-based lot sizing for new trades."} status={positionSizeEnabled ? "Enabled" : "Off"} isOpen={open.position} onToggle={() => toggle("position")}>
        <label className="tj-settings-switch-row"><button type="button" role="switch" aria-checked={positionSizeEnabled} className={`tj-settings-switch ${positionSizeEnabled ? "tj-settings-switch-on" : ""}`} onClick={() => setPositionSizeEnabled((enabled) => !enabled)}><i /></button><span><strong>Enable Position Size Calculator</strong><small>Show live risk-based lot suggestions in Log Trade.</small></span></label><div className="tj-grid3"><Field label="New-trade calculation"><ThemeSelect className="tj-input" value={defaultRiskMethod} onChange={(event) => setDefaultRiskMethod(event.target.value)}><option value="price">Price</option><option value="pips">Pips</option></ThemeSelect></Field><Field label="Default Risk % Per Trade"><input type="number" min="0" step="0.1" className="tj-input" disabled={!positionSizeEnabled} value={scopedRiskPct} onChange={(event) => multiBalanceWorkspace ? updateSelectedBalance({ riskSettings:{...selectedBalance.riskSettings, defaultRiskPct:event.target.value} }) : setDefaultRiskPct(event.target.value)} /></Field><Field label="Default Stop Loss (Pips)"><input type="number" min="0" className="tj-input" disabled={!positionSizeEnabled} value={scopedStopLossPips} placeholder="Optional" onChange={(event) => multiBalanceWorkspace ? updateSelectedBalance({ riskSettings:{...selectedBalance.riskSettings, defaultStopLossPips:event.target.value} }) : setDefaultStopLossPips(event.target.value)} /></Field></div>
        {brokerSpecs}
      </AccountSettingsSection>
      <AccountSettingsSection id="set-currency" title="Currency & Import" description="Display currency and trade history" icon={<DollarSign size={15}/>} status={baseCurrency || "Currency required"} statusClass={baseCurrency ? "tj-status-soft" : "tj-status-warn"}>
        <div className="tj-grid2 tj-grid-stack"><Field label="Currency"><ThemeSelect required className="tj-input" value={baseCurrency} onChange={(event) => setBaseCurrency(event.target.value)}><option value="" disabled>Select a currency</option>{ACCOUNT_CURRENCIES.map((currency) => <option key={currency.code} value={currency.code}>{currency.code} — {currency.label} ({currency.symbol})</option>)}</ThemeSelect></Field>{importTradeField}</div>
      </AccountSettingsSection>
      {!page && <AccountSettingsSection title="Risk Guardrails" icon={<ShieldCheck size={15}/>} description="Only the selected account's trade activity locks when its limit is reached. Trade plans remain available." enabled={guardrailsSwitchEnabled} onEnabledChange={enabled => toggleSettingsSection("guardrails",enabled)}>
        <div className="tj-grid4 tj-settings-linked-grid"><LinkedPercentageAmountCards compact label="Daily Loss Limit" currency={baseCurrency} percentage={scopedDailyLossLimitPct} amount={scopedDailyLimit ? Number(scopedDailyLimit.toFixed(2)) : ""} onPercentageChange={setScopedDailyLossLimit} onAmountChange={setScopedDailyLossAmount} /><LinkedPercentageAmountCards compact label="Monthly Loss Limit" currency={baseCurrency} percentage={scopedMonthlyLossLimitPct} amount={scopedMonthlyLimit ? Number(scopedMonthlyLimit.toFixed(2)) : ""} onPercentageChange={setScopedMonthlyLossLimit} onAmountChange={setScopedMonthlyLossAmount} /></div><div className="tj-settings-reset-grid"><div><small>DAILY RESET</small><strong>Next day</strong><span>Stops revenge-trading after a bad session.</span></div><div><small>MONTHLY RESET</small><strong>Next month</strong><span>Caps deeper drawdowns before they compound.</span></div></div>
      </AccountSettingsSection>}
      <div className="tj-settings-danger-row" id="set-danger">
        <SettingsDangerZone panelCard={deskPanel} account={account} accountNames={multiBalanceWorkspace ? activeBalances(account).map(item => item.name) : [account.name]} onReset={onReset} onDelete={onDelete}/>
      </div>
      </div>
  );
  // Settings page: one switcher track and one connected sheet for the picked account (AccountSheet.jsx).
  const sheetIndex = multiBalanceWorkspace ? Math.max(0, selectedBalanceIndex) : 0;
  const sheetName = (multiBalanceWorkspace ? selectedBalance?.name : name)?.trim() || "New account";
  const sheetStart = Number(multiBalanceWorkspace ? selectedBalance?.startingBalance : balance) || 0;
  const sheetLocked = multiBalanceWorkspace ? selectedBalanceChallengeState.settingsLocked : challenge.state.settingsLocked;
  const sheetLive = Number(settingsLiveBalance) || 0;
  const sheetScope = (scope) => multiBalanceWorkspace ? scope : null;
  const sheetItems = multiBalanceWorkspace
    ? balanceDrafts.map((item) => { const live = Number(financeTotals(settingsBalanceAccount, item.id).tradingBalance) || 0; return { id:item.id, name:item.name, balance:fmtBalance(live, baseCurrency), negative:live < 0 }; })
    : [{ id:"single", name, balance:fmtBalance(sheetLive, baseCurrency), negative:sheetLive < 0 }];
  const sheetCanAdd = multiBalanceWorkspace && (memberAccessUiEnabled ? balanceDrafts.length - savedBalanceCount < accountRoom : balanceDrafts.length < 5);
  // Dots beside the switcher: accounts in this group out of what this member may have (5 at most per group).
  const sheetLimit = Math.max(balanceDrafts.length, memberAccessUiEnabled ? Math.min(5, savedBalanceCount + (Number.isFinite(accountRoom) ? accountRoom : 5)) : 5);
  const sheetCurrency = <div className="tj-as-field"><span className="tj-as-label">Currency</span><ThemeSelect required className="tj-input" value={baseCurrency} onChange={(event) => setBaseCurrency(event.target.value)}><option value="" disabled>Select a currency</option>{ACCOUNT_CURRENCIES.map((currency) => <option key={currency.code} value={currency.code}>{currency.code} — {currency.label} ({currency.symbol})</option>)}</ThemeSelect></div>;
  const sheetRiskNow = positionSizeEnabled && Number(scopedRiskPct) > 0 ? fmtBalance(sheetLive * Number(scopedRiskPct) / 100, baseCurrency) : "—";
  const pageBody = (
    <div className="tj-as-root">
      {multiBalanceWorkspace ? <AccountTrack items={sheetItems} activeId={selectedBalance?.id} onPick={setSelectedBalanceId} add={sheetCanAdd ? { onAdd:() => setSelectedBalanceId(addBalanceDraft()), note:`${balanceDrafts.length} of ${sheetLimit}` } : null} count={{ used:balanceDrafts.length, limit:sheetLimit }}/>
        : <SingleStrip name={name} canSwitch={canUseMultiBalance && !journalReadOnly} onSwitch={() => selectWorkspaceType(WORKSPACE_TYPES.MULTI_BALANCE)}/>}
      {singleConversionWarning && <SingleAccountSwitchDialog keptAccountName={balanceDrafts[0]?.name || 'Account 1'} accountNames={balanceDrafts.slice(1).map(item => item.name)} onCancel={() => setSingleConversionWarning(false)} onConfirm={() => selectWorkspaceType(WORKSPACE_TYPES.STANDARD, true)}/>}
      <AccountSheet index={sheetIndex} name={sheetName} tagId={multiBalanceWorkspace ? selectedBalance?.id : account?.id}
        line={`Live balance ${fmtBalance(sheetLive, baseCurrency)} · started with ${fmtBalance(sheetStart, baseCurrency)}`}
        chips={<><SheetChip><b>{baseCurrency || "No currency"}</b></SheetChip><SheetChip>B/E <b>{fmtMoneyShort(Number(beCap) || 0, baseCurrency)}</b> · Fee <b>{fmtMoneyShort(Number(defaultCommission) || 0, baseCurrency)}</b></SheetChip><SheetChip dot={positionSizeEnabled}>Sizing {positionSizeEnabled ? "on" : "off"}</SheetChip></>}
        footer={<div className={`tj-aa${multiBalanceWorkspace ? "" : " is-solo"}`}>
          {multiBalanceWorkspace && <div className="tj-aa-box">
            <div className="tj-aa-kv"><span><small>Account type</small><b>Multi-account · {balanceDrafts.length}</b></span>{!journalReadOnly && <button type="button" className="tj-aa-btn tj-as-tosingle" onClick={() => selectWorkspaceType(WORKSPACE_TYPES.STANDARD)}><ArrowLeftRight size={14} aria-hidden="true"/>Switch to Single</button>}</div>
            {selectedBalance && balanceDrafts.length > 2 && <div className="tj-aa-kv"><span><small>Selected account</small><b>{sheetName}</b></span><ConfirmDeleteButton className="tj-aa-link tj-as-remove" title={`Remove ${sheetName}`} onClick={() => { const fallback = balanceDrafts.find((item) => item.id !== selectedBalance.id); removeBalanceDraft(selectedBalance.id); setSelectedBalanceId(fallback?.id || null); }}><MinusCircle size={14} aria-hidden="true"/>Remove {sheetName}</ConfirmDeleteButton></div>}
          </div>}
          <SettingsDangerZone panelCard={deskPanel} account={account} accountNames={multiBalanceWorkspace ? activeBalances(account).map(item => item.name) : [account.name]} onReset={onReset} onDelete={onDelete}/>
        </div>}>
        <SheetSection id="set-account" icon="basics" title="Basics" text="The name you see everywhere, and the money it started with." scope={sheetScope("account")}>
          <div className="tj-as-full">{multiBalanceWorkspace
            ? <NameField key={selectedBalance?.id} value={selectedBalance?.name ?? ""} onChange={(value) => updateSelectedBalance({ name:value })} taken={balanceDrafts.filter((item) => item.id !== selectedBalance?.id).map((item) => item.name)} autoFocus={!String(selectedBalance?.name || "").trim()} beside={sheetCurrency}/>
            : <NameField value={name} onChange={setName} picks={false} beside={sheetCurrency}/>}</div>
          {sheetLocked ? <LockedValue value={fmtBalance(sheetStart, baseCurrency)} note="Locked while this account's challenge is running. Deposits go in Finance."/> : <label className="tj-as-field"><span className="tj-as-label">Starting balance</span><span className="tj-as-in"><em>{baseCurrency || ""}</em><input aria-label="Starting balance" type="number" min="0" step="0.01" value={multiBalanceWorkspace ? (selectedBalance?.startingBalance ?? "") : balance} onChange={(event) => multiBalanceWorkspace ? updateSelectedBalance({ startingBalance:event.target.value }) : setStartingBalance(event.target.value)}/></span><small className="tj-as-hint">Deposits and withdrawals go in Finance, not here.</small></label>}
          <small className="tj-as-hint tj-as-aside">{multiBalanceWorkspace ? "Every account in this group uses this currency." : "The currency every trade and balance shows in."}</small>
        </SheetSection>
        <SheetSection id="set-fees" icon="costs" title="Costs & breakeven" text="What a trade costs, and how close to zero still counts as breakeven." scope={sheetScope("shared")}>
          <label className="tj-as-field"><span className="tj-as-label">Breakeven cap</span><span className="tj-as-in"><em>±{baseCurrency || ""}</em><input aria-label="Breakeven cap" type="number" min="0" value={beCap} onChange={(e) => setBeCap(e.target.value)}/></span></label>
          <label className="tj-as-field"><span className="tj-as-label">Default commission</span><span className="tj-as-in"><em>{baseCurrency || ""}</em><input aria-label="Default commission" type="number" min="0" value={defaultCommission} onChange={(e) => setDefaultCommission(e.target.value)}/></span></label>
          <small className="tj-as-hint tj-as-full">{Number(beCap) > 0 ? `A result between −${fmtMoneyShort(Number(beCap), baseCurrency)} and +${fmtMoneyShort(Number(beCap), baseCurrency)} is marked breakeven.` : "Only a result of exactly zero is marked breakeven."}</small>
        </SheetSection>
        <SheetSection id="set-sizing" icon="sizing" title="Position sizing" text="Live lot suggestions in Log trade, worked out from your risk and stop." scope={null}>
          <div className="tj-as-switch tj-as-full"><span><b>Suggest lot sizes</b><small>Shows a lot size while you log a trade{multiBalanceWorkspace ? ". This switch covers every account." : "."}</small></span><button type="button" role="switch" aria-checked={positionSizeEnabled} aria-label="Suggest lot sizes" className={`tj-as-tog${positionSizeEnabled ? " is-on" : ""}`} onClick={() => setPositionSizeEnabled((enabled) => !enabled)}><i/></button></div>
          <div className={`tj-as-sub tj-as-full${positionSizeEnabled ? "" : " is-dim"}`}>
            <div className="tj-as-field tj-as-full"><span className="tj-as-label">Work it out from</span><div className="tj-as-seg" role="radiogroup" aria-label="New-trade calculation">{[["price", "Price"], ["pips", "Pips"]].map(([value, label]) => <button key={value} type="button" role="radio" aria-checked={defaultRiskMethod === value} className={defaultRiskMethod === value ? "is-on" : ""} disabled={!positionSizeEnabled} onClick={() => setDefaultRiskMethod(value)}>{label}</button>)}</div></div>
            <label className="tj-as-field"><span className="tj-as-label">Risk per trade{multiBalanceWorkspace ? <i> · {sheetName}</i> : null}</span><span className="tj-as-in"><input aria-label="Default risk percent per trade" type="number" min="0" step="0.1" disabled={!positionSizeEnabled} value={scopedRiskPct} onChange={(event) => multiBalanceWorkspace ? updateSelectedBalance({ riskSettings:{...selectedBalance.riskSettings, defaultRiskPct:event.target.value} }) : setDefaultRiskPct(event.target.value)}/><em>% of balance</em></span></label>
            <label className="tj-as-field"><span className="tj-as-label">Default stop loss{multiBalanceWorkspace ? <i> · {sheetName}</i> : null}</span><span className="tj-as-in"><input aria-label="Default stop loss in pips" type="number" min="0" placeholder="Optional" disabled={!positionSizeEnabled} value={scopedStopLossPips} onChange={(event) => multiBalanceWorkspace ? updateSelectedBalance({ riskSettings:{...selectedBalance.riskSettings, defaultStopLossPips:event.target.value} }) : setDefaultStopLossPips(event.target.value)}/><em>pips</em></span></label>
            <div className="tj-as-call tj-as-full"><div><small>Risk now</small><b>{sheetRiskNow}</b></div><div><small>Stop</small><b>{Number(scopedStopLossPips) > 0 ? `${scopedStopLossPips} pips` : "—"}</b></div><div><small>Method</small><b>{defaultRiskMethod === "pips" ? "Pips" : "Price"}</b></div></div>
            <div className="tj-as-full tj-as-specs">{brokerSpecs}</div>
          </div>
        </SheetSection>
        <SheetSection id="set-currency" icon="import" title="Bring in trades" text="Sync live from MetaTrader 5, or import a broker file." scope={null}>
          {onOpenImport ? <div className="tj-as-full tj-bit">
            {(() => {
              const link = mt5Link;
              const ping = link?.last_ping_at ? Date.parse(link.last_ping_at) : NaN;
              const live = Number.isFinite(ping) && Date.now() - ping < 15 * 60000;
              const ago = Number.isFinite(ping) ? (() => { const mins = Math.max(0, Math.round((Date.now() - ping) / 60000)); return mins < 1 ? "just now" : mins < 60 ? `${mins} min ago` : mins < 1440 ? `${Math.round(mins / 60)} h ago` : `${Math.round(mins / 1440)} d ago`; })() : "";
              const detail = link ? [link.account_server, ago ? `synced ${ago}` : "waiting for MT5", link.key_hint ? `key …${link.key_hint}` : ""].filter(Boolean).join(" · ") : "Not connected. Trades arrive by themselves once the AAI EA is linked.";
              return <div className="tj-bit-row"><span className={`tj-bit-ic${link ? " is-live" : ""}`}><RefreshCw size={17} aria-hidden="true"/></span><span className="tj-bit-tx"><b>Live sync · MetaTrader 5 <i className={`tj-bit-pill${link ? (live ? " is-live" : "") : " is-off"}`}><em aria-hidden="true"/>{link ? (live ? "Live" : "Linked") : "Off"}</i></b><small>{detail}</small></span><button type="button" className="tj-bit-go" disabled={journalReadOnly || !onOpenLiveSync} onClick={() => onOpenLiveSync?.()}>{link ? "Manage" : "Set up"}<ChevronRight size={14} aria-hidden="true"/></button></div>;
            })()}
            <div className="tj-bit-row"><span className="tj-bit-ic"><FileUp size={17} aria-hidden="true"/></span><span className="tj-bit-tx"><b>Import a file</b><small>MT4/MT5 or cTrader HTML, CSV or tab-separated. You check every trade first.</small></span><button type="button" className="tj-bit-go tj-as-import-open" disabled={journalReadOnly} onClick={onOpenImport}>Open import<ChevronRight size={14} aria-hidden="true"/></button></div>
          </div> : <div className="tj-as-full tj-as-import">{importTradeField}</div>}
        </SheetSection>
      </AccountSheet>
    </div>
  );
  // Page mode keeps the panel's classes on a wrapper for the danger-zone styles, without the panel frame.
  if (page) return createPortal(<div className="sp-body tj-setp-spbody"><div className="tj-account-settings-hub-modal tj-account-settings-redesign tj-account-panel-modal tj-setp-accwrap">{pageBody}</div></div>, page);
  return (
    <Modal title={phone?<span className="tj-phone-account-title"><strong>{name}</strong><small>Account settings</small></span>:<span className="tj-symbol-title"><WalletCards size={18} />Account</span>} className={`tj-account-settings-hub-modal tj-account-settings-redesign ${deskPanel ? "tj-account-panel-modal" : ""}`} centered={!deskPanel} entryPanel={deskPanel} entryPanelOpen={accountPanelOpen} entryPanelPosition={tradePanelPosition} entryPanelBehavior={tradePanelBehavior} entryPanelUserId={`${userId}:account`} entryPanelWidth={680} onClose={closeAccount} wide headerActions={<button className="tj-icon-btn tj-modal-save" title="Save Settings" aria-label="Save Settings" disabled={!name.trim() || !baseCurrency || savingSettings} onClick={saveSettings}><CheckCircle2 size={18}/></button>}>
      {deskPanel ? <div ref={summary} className="tj-acct-hero">
        <div className="tj-acct-hero-row">
          <span className="tj-nwp-logo"><WalletCards size={22}/></span>
          <div className="tj-acct-hero-copy"><span>Account settings</span><h2>{multiBalanceWorkspace ? selectedBalance?.name || "Selected account" : name || "Account 1"}</h2></div>
          <button type="button" className="tj-modal-close sp-close tj-account-panel-close" aria-label="Close account settings" title="Close (Esc)" onClick={closeAccount}><X size={16} strokeWidth={2.4}/></button>
        </div>
        <div className="tj-acct-chips"><div className={settingsLiveBalance != null && settingsLiveBalance < 0 ? "is-loss" : "is-hot"}><small>Balance</small><strong>{settingsLiveBalance == null ? "—" : fmtMoney(settingsLiveBalance, baseCurrency)}</strong></div><div><small>Starting</small><strong>{fmtMoney(startingShown, baseCurrency)}</strong></div><div><small>Currency</small><strong>{baseCurrency || "—"}</strong></div></div>
      </div> :
      <div ref={summary} className="tj-settings-account-hero tj-settings-account-hero-no-avatar">
        <div className="tj-settings-hero-copy tj-settings-workspace-heading"><span className="tj-settings-hero-badge">Your account</span><h2>Account</h2></div>
        <div className="tj-settings-workspace-summary"><small>{multiBalanceWorkspace ? selectedBalance?.name || "Selected account" : name || "Account 1"} balance</small><b className={deskPanel && settingsLiveBalance < 0 ? "is-loss" : undefined}>{settingsLiveBalance == null ? "—" : fmtMoney(settingsLiveBalance, baseCurrency)}</b></div>
        {deskPanel && <button type="button" className="tj-modal-close sp-close tj-account-panel-close" aria-label="Close account settings" title="Close (Esc)" onClick={closeAccount}><X size={16} strokeWidth={2.4}/></button>}
      </div>
      }
      {settingsBody}
      <div className="tj-modal-actions tj-settings-hub-footer">
        <span className={deskDirty ? "is-dirty" : ""}>{deskDirty ? <><i aria-hidden="true"/>Unsaved changes</> : "Settings stay private to this account."}</span>
        <button className="tj-btn-outline tj-settings-cancel-text" onClick={closeAccount}>Cancel</button>
        <button className="tj-btn-primary" disabled={!name.trim() || !baseCurrency || savingSettings} title={!baseCurrency ? "Choose an account base currency before saving" : ""} onClick={saveSettings}>{savingSettings ? "Saving…" : "Save Settings"}</button>
      </div>
    </Modal>
  );
}

function ProfilePreferencesLayout({ children, onDelete, onClose }) {
  const [phone,setPhone]=useState(() => window.matchMedia(MOBILE_MEDIA).matches);
  const studio=useRef(null),closeRef=useRef(onClose);closeRef.current=onClose;
  useEffect(() => { const media=window.matchMedia(MOBILE_MEDIA); const update=()=>setPhone(media.matches);media.addEventListener('change',update);return()=>media.removeEventListener('change',update); },[]);
  useEffect(() => {
    if(!phone)return;
    const modal=studio.current.closest('.tj-modal'),prior=document.activeElement;
    modal.setAttribute('role','dialog');modal.setAttribute('aria-modal','true');
    const states=[...document.querySelectorAll('.tj-topbar,.tj-content,.tj-mobile-bottom')].filter(node=>!node.contains(modal)).map(node=>[node,node.inert]);
    states.forEach(([node])=>{node.inert=true;});modal.querySelector('.tj-modal-close')?.focus();
    const keydown=event=>{
      if(event.key==='Escape'){event.stopPropagation();closeRef.current?.();}
      if(event.key==='Tab'){
        const nodes=[...modal.querySelectorAll('button,input,[tabindex="0"]')].filter(node=>!node.disabled&&node.getClientRects().length),first=nodes[0],last=nodes.at(-1);
        if(event.shiftKey&&document.activeElement===first){event.preventDefault();last?.focus();}else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first?.focus();}
      }
    };
    modal.addEventListener('keydown',keydown);
    return()=>{modal.removeEventListener('keydown',keydown);modal.removeAttribute('role');modal.removeAttribute('aria-modal');states.forEach(([node,inert])=>{node.inert=inert;});requestAnimationFrame(()=>prior?.isConnected&&prior.focus());};
  },[phone]);
  const sections = React.Children.toArray(children);
  const has = name => sections.find(child => child.props?.className?.includes(name));
  const appearance = sections.find(child => child.props?.className?.includes("tj-profile-appearance-redesign"));
  return <>{!phone&&has("tj-personal-profile-card")}<div className="tj-profile-studio" ref={studio}><div className="tj-profile-studio-scroll">{phone&&has("tj-personal-profile-card")}<div className="tj-profile-reference-grid">
    <div className="tj-profile-reference-top">{appearance}{has("tj-profile-region-display-card")}{has("tj-profile-panel-position-card")}</div>
    {has("tj-personal-security-card")}
    <section className="tj-personal-appearance-card tj-profile-security-combined"><div className="tj-personal-section-title"><strong>Security &amp; sync</strong><em>Cloud &amp; device</em></div><div className="tj-profile-security-grid">{has("tj-profile-sync")}{has("tj-profile-account-security")}</div></section>
  </div>{phone&&<button type="button" className="tj-danger-button tj-phone-profile-delete" onClick={onDelete}>Delete profile</button>}</div></div></>;
}
function ProfileSettingsModal({ page = null, onBind, navVia = 'page', onLogout, user, account, themeValue, themePreference, paletteValue, tradePanelPosition = 'right', tradePanelBehavior = 'push', onClose, onSave, onPreviewAppearance, onDeleteProfile, onSync, syncing, lastSyncedAt, cloudSyncAccess, cloudSyncEntitled, onOpenPricing, onToggleCloudSync, routine, onUpdateRoutine, onOpenRoutine }) {
  const {phone, summary: phoneSummary} = usePhoneTradeDialog(() => close(), true, {keepBottomBar:true});
  const [language, changeLanguage] = useLanguage();
  const originalLanguage = useRef(language);
  const fallbackName = user.user_metadata?.full_name || user.user_metadata?.display_name || (user.email ? user.email.split("@")[0] : "Trader");
  const fallbackDisplayName = user.user_metadata?.display_name || fallbackName;
  const existingPhoto = user.user_metadata?.avatar_url || user.user_metadata?.picture || "";
  const [fullName, setFullName] = useState(fallbackName);
  const [displayName, setDisplayName] = useState(fallbackDisplayName);
  const [editingDisplayName, setEditingDisplayName] = useState(false);
  const [profileImage, setProfileImage] = useState(existingPhoto);
  const displayedProfileImage = useProfileImage(profileImage,user.id,user.user_metadata?.avatar_cloud_ref,user.user_metadata?.avatar_local_only);
  const [theme, setTheme] = useState(themePreference || themeValue || account.theme || "dark");
  const [palettes, setPalettes] = useState(paletteValue || { light: 'default', dark: 'default' });
  const [previewMode, setPreviewMode] = useState('live');
  const [previewEnabled, setPreviewEnabled] = useState(true);
  const appearanceMode = theme === 'system' ? themeValue : theme;
  const appearanceMood = palettes?.[appearanceMode] || 'default';
  const appearanceStatus = `${appearanceMode === 'light' ? 'Light' : 'Dark'} · ${appearanceMood.charAt(0).toUpperCase()}${appearanceMood.slice(1)}`;
  const [displayDraft, setDisplayDraft] = useState(() => normaliseDisplayPreferences(user.user_metadata));
  const originalDisplayDraft = useRef(displayDraft);
  const [panelPosition, setPanelPosition] = useState(() => normaliseEntryPanelPosition(tradePanelPosition));
  const [panelBehavior, setPanelBehavior] = useState(() => normaliseEntryPanelBehavior(tradePanelBehavior));
  const [timezone, setTimezone] = useState(user.user_metadata?.timezone || "Africa/Accra");
  const [dateFormat, setDateFormat] = useState(user.user_metadata?.date_format || "DD/MM/YYYY");
  const [timeFormat, setTimeFormat] = useState(user.user_metadata?.time_format || "12");
  const savedTimeout = Number(user.user_metadata?.session_timeout_minutes);
  const [sessionTimeoutMinutes, setSessionTimeoutMinutes] = useState(Number.isFinite(savedTimeout) ? savedTimeout : 90);
  const savedPrivacyTimeout = Number(user.user_metadata?.privacy_screen_timeout_minutes);
  const [privacyScreenEnabled, setPrivacyScreenEnabled] = useState(!!user.user_metadata?.privacy_screen_enabled);
  const [privacyScreenTimeoutMinutes, setPrivacyScreenTimeoutMinutes] = useState([5, 15, 60].includes(savedPrivacyTimeout) ? savedPrivacyTimeout : 15);
  const [saving, setSaving] = useState(false);
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordStatus, setPasswordStatus] = useState(null);
  const [changingPassword, setChangingPassword] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deletionReady, setDeletionReady] = useState(false);
  useEffect(() => {
    if (!deleteOpen) return;
    let cancelled = false;
    setDeletionReady(false); setDeleteError('Checking protected deletion service…');
    checkProfileDeletionReady().then(result => { if (!cancelled) {setDeletionReady(result.ready); setDeleteError(result.error || '');} });
    return () => {cancelled = true;};
  }, [deleteOpen]);
  const [deleteConfirmation, setDeleteConfirmation] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const photoRef = useRef(null);
  const [profilePhotoMessage, setProfilePhotoMessage] = useState('');
  // Shell v2: Profile is a side panel on desktop. Closing slides it out first.
  const [profilePanelOpen, setProfilePanelOpen] = useState(true);
  const profileCloseTimer = useRef(0);
  useEffect(() => () => window.clearTimeout(profileCloseTimer.current), []);
  // Preview updates the parent appearance state. Preserve the initial saved
  // values separately so that previewing never makes the Save button think
  // there are no pending profile changes.
  const original = useRef({ fullName: fallbackName, displayName: fallbackDisplayName, profileImage: existingPhoto, theme: themePreference || themeValue || account.theme || "dark", palettes: paletteValue || { light: 'default', dark: 'default' }, timezone: user.user_metadata?.timezone || "Africa/Accra", dateFormat: user.user_metadata?.date_format || "DD/MM/YYYY", timeFormat: user.user_metadata?.time_format || "12", panelPosition:normaliseEntryPanelPosition(tradePanelPosition), panelBehavior:normaliseEntryPanelBehavior(tradePanelBehavior), timeout: Number.isFinite(savedTimeout) ? savedTimeout : 90, privacyEnabled: !!user.user_metadata?.privacy_screen_enabled, privacyTimeout: [5, 15, 60].includes(savedPrivacyTimeout) ? savedPrivacyTimeout : 15 }).current;
  const unchanged = fullName.trim() === original.fullName && displayName.trim() === original.displayName && profileImage === original.profileImage && theme === original.theme && JSON.stringify(palettes) === JSON.stringify(original.palettes) && timezone === original.timezone && dateFormat === original.dateFormat && timeFormat === original.timeFormat && panelPosition === original.panelPosition && panelBehavior === original.panelBehavior && sessionTimeoutMinutes === original.timeout && privacyScreenEnabled === original.privacyEnabled && privacyScreenTimeoutMinutes === original.privacyTimeout;
  const initials = (displayName || fullName).trim().split(/\s+/).map((part) => part[0]).join("").slice(0, 2).toUpperCase() || "T";
  const preview = (nextTheme = theme, nextPalettes = palettes) => {if (previewMode === 'live' && previewEnabled) onPreviewAppearance?.(nextTheme, nextPalettes);};
  const toggleAppearancePreview = () => {
    const nextEnabled = !previewEnabled;
    setPreviewEnabled(nextEnabled);
    onPreviewAppearance?.(nextEnabled && previewMode === 'live' ? theme : original.theme, nextEnabled && previewMode === 'live' ? palettes : original.palettes);
  };
  const uploadProfile = async (files) => {
    const file = files?.[0];
    if (!file) return;
    const validation = validateImageFile(file);
    if (validation) { setProfilePhotoMessage(validation); return; }
    try { setProfileImage(await readImageData(file)); setProfilePhotoMessage(`Original image quality will be kept. ${LOCAL_IMAGE_WARNING}`); } catch (error) { setProfilePhotoMessage('Photo could not be read. Your current avatar is unchanged.'); }
  };
  const save = () => {
    if (!displayName.trim() || saving) return;
    return onSave({ fullName: displayName.trim(), displayName: displayName.trim(), avatarUrl: profileImage, themePreference: theme, themePalettes: palettes, timezone, dateFormat, timeFormat, trade_panel_position: panelPosition, trade_panel_behavior: panelBehavior, language, sessionTimeoutMinutes, privacyScreenEnabled, privacyScreenTimeoutMinutes, ...displayMetadata(displayDraft) });
  };
  const changePassword = async () => {
    if (newPassword.length < 6) return setPasswordStatus({ type: "error", text: "Password must be at least 6 characters." });
    if (newPassword !== confirmPassword) return setPasswordStatus({ type: "error", text: "Passwords do not match." });
    setChangingPassword(true);
    setPasswordStatus(null);
    const result = await updatePassword(newPassword);
    setChangingPassword(false);
    if (result.error) return setPasswordStatus({ type: "error", text: result.error });
    setNewPassword("");
    setConfirmPassword("");
    setPasswordStatus({ type: "success", text: "Password changed successfully." });
  };
  const close = () => { changeLanguage(originalLanguage.current); onPreviewAppearance?.(original.theme, original.palettes); onClose(); };
  const deleteProfile = async () => {
    if (deleteConfirmation !== fallbackDisplayName || deleting || !deletionReady) return;
    setDeleting(true); setDeleteError("");
    try { const result = await onDeleteProfile(); if (result?.error) setDeleteError(result.error); else { setDeleteOpen(false); setDeleteConfirmation(''); } }
    catch { setDeleteError('Scheduling could not be confirmed. Please check your connection and try again.'); }
    finally { setDeleting(false); }
  };
  const openDelete = () => {setDeleteOpen(true);setPasswordOpen(false);setNewPassword('');setConfirmPassword('');setPasswordStatus(null);setDeleteConfirmation('');setDeleteError('');};
  const handleSignOutAll = async () => { const result = await signOutAll(); if (!result.error) onLogout(); };
  // Settings page: report this draft to the page header; Discard puts every value back, and leaving the page
  // without saving undoes the live theme preview.
  const pageDirty = !unchanged || JSON.stringify(displayDraft) !== JSON.stringify(originalDisplayDraft.current);
  const pageSaved = useRef(false);
  const pageDiscard = () => {
    setFullName(original.fullName);setDisplayName(original.displayName);setProfileImage(original.profileImage);setProfilePhotoMessage('');
    setTheme(original.theme);setPalettes(original.palettes);setTimezone(original.timezone);setDateFormat(original.dateFormat);setTimeFormat(original.timeFormat);
    setDisplayDraft(originalDisplayDraft.current);setSessionTimeoutMinutes(original.timeout);setPrivacyScreenEnabled(original.privacyEnabled);setPrivacyScreenTimeoutMinutes(original.privacyTimeout);
    setPanelPosition(original.panelPosition);setPanelBehavior(original.panelBehavior);
    onPreviewAppearance?.(original.theme, original.palettes);
  };
  const pageSave = async () => { const done = await save(); if (done === true) pageSaved.current = true; return done; };
  useEffect(() => { if (page && onBind) onBind({ dirty: pageDirty, saving, canSave: !saving && !!displayName.trim(), save: pageSave, discard: pageDiscard }); });
  const previewRef = useRef(null); previewRef.current = () => { if (!pageSaved.current) { changeLanguage(originalLanguage.current); onPreviewAppearance?.(original.theme, original.palettes); } };
  useEffect(() => () => { if (page) previewRef.current?.(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  if (SHELL_V2 && !phone) {
    const closePassword = () => {setPasswordOpen(false);setNewPassword('');setConfirmPassword('');setPasswordStatus(null);};
    const cancelDelete = () => {setDeleteOpen(false);setDeleteConfirmation('');setDeleteError('');};
    const closePanel = () => {
      if (deleteOpen) { cancelDelete(); return; }
      if (!profilePanelOpen) return;
      setProfilePanelOpen(false);
      profileCloseTimer.current = window.setTimeout(close, 420);
    };
    const cloudOn = cloudSyncAccess === true;
    const syncedAt = lastSyncedAt && new Date(lastSyncedAt).toLocaleString(undefined, {day:'numeric', month:'short', hour:'numeric', minute:'2-digit', hour12:timeFormat === '12'});
    const dirty = !unchanged || JSON.stringify(displayDraft) !== JSON.stringify(originalDisplayDraft.current);
    if (page) return <>
      <DesktopProfilePanel page={page}
        identity={{name:displayName, onName:setDisplayName, editing:editingDisplayName, onEdit:() => setEditingDisplayName(open => !open), email:user.email || '', verified:!!user.email_confirmed_at, memberSince:user.created_at ? formatDate(user.created_at) : '—', lastSignIn:user.last_sign_in_at ? formatDate(user.last_sign_in_at) : '—'}}
        photo={{image:displayedProfileImage, initials, message:profilePhotoMessage, onUpload:uploadProfile}}
        appearance={{theme, mode:appearanceMode, palettes, onTheme:value => {setTheme(value);preview(value);}, onPreview:id => preview(theme, id ? {...palettes, [appearanceMode]:id} : palettes), onPalette:(mode, id) => {const next = {...palettes, [mode]:id};setPalettes(next);preview(theme, next);}, onPair:pair => {const next = palettesFor(pair, palettes);setPalettes(next);preview(theme, next);}, onPreviewPair:pair => preview(theme, pair ? palettesFor(pair, palettes) : palettes)}}
        region={{timezone, onTimezone:setTimezone, dateFormat, onDateFormat:setDateFormat, timeFormat, onTimeFormat:setTimeFormat, weekStart:displayDraft.weekStart, onWeekStart:weekStart => setDisplayDraft(draft => ({...draft, weekStart}))}}
        panels={{position:panelPosition, onPosition:setPanelPosition, behavior:panelBehavior, onBehavior:setPanelBehavior}}
        privacy={{session:sessionTimeoutMinutes, onSession:setSessionTimeoutMinutes, enabled:privacyScreenEnabled, onToggle:() => setPrivacyScreenEnabled(enabled => !enabled), timeout:privacyScreenTimeoutMinutes, onTimeout:setPrivacyScreenTimeoutMinutes}}
        sync={{on:cloudOn, note:cloudOn ? (syncedAt ? `Automatic backup across your devices. Last synced ${syncedAt}.` : 'Automatic backup across your devices.') : cloudSyncEntitled ? 'Cloud sync is turned off on this device.' : 'Automatic backup across your devices. Coming soon.', syncing, onSync, onToggle:() => cloudSyncEntitled ? onToggleCloudSync?.() : onOpenPricing?.()}}
        password={{open:passwordOpen, onOpen:() => {setPasswordOpen(true);setPasswordStatus(null);}, onClose:closePassword, next:newPassword, onNext:setNewPassword, confirm:confirmPassword, onConfirm:setConfirmPassword, busy:changingPassword, status:passwordStatus, onSubmit:changePassword}}
        onDelete={openDelete}
        onSignOutAll={handleSignOutAll}
      />
      {deleteOpen && <ProfileDeleteDialog ready={deletionReady} name={fallbackDisplayName} value={deleteConfirmation} onChange={setDeleteConfirmation} busy={deleting} error={deleteError} onCancel={cancelDelete} onConfirm={deleteProfile}/>}
    </>;
    return <Modal entryPanel entryPanelOpen={profilePanelOpen} entryPanelPosition={panelPosition} entryPanelBehavior={panelBehavior} entryPanelUserId={`${user.id}:profile`} entryPanelWidth={600} title="Profile" className="tj-profile-panel-modal" onClose={closePanel}>
      <DesktopProfilePanel
        identity={{name:displayName, onName:setDisplayName, editing:editingDisplayName, onEdit:() => setEditingDisplayName(open => !open), email:user.email || '', verified:!!user.email_confirmed_at, memberSince:user.created_at ? formatDate(user.created_at) : '—', lastSignIn:user.last_sign_in_at ? formatDate(user.last_sign_in_at) : '—'}}
        photo={{image:displayedProfileImage, initials, message:profilePhotoMessage, onUpload:uploadProfile}}
        appearance={{theme, mode:appearanceMode, palettes, onTheme:value => {setTheme(value);preview(value);}, onPreview:id => preview(theme, id ? {...palettes, [appearanceMode]:id} : palettes), onPalette:(mode, id) => {const next = {...palettes, [mode]:id};setPalettes(next);preview(theme, next);}, onPair:pair => {const next = palettesFor(pair, palettes);setPalettes(next);preview(theme, next);}, onPreviewPair:pair => preview(theme, pair ? palettesFor(pair, palettes) : palettes)}}
        region={{timezone, onTimezone:setTimezone, dateFormat, onDateFormat:setDateFormat, timeFormat, onTimeFormat:setTimeFormat, weekStart:displayDraft.weekStart, onWeekStart:weekStart => setDisplayDraft(draft => ({...draft, weekStart}))}}
        panels={{position:panelPosition, onPosition:setPanelPosition, behavior:panelBehavior, onBehavior:setPanelBehavior}}
        privacy={{session:sessionTimeoutMinutes, onSession:setSessionTimeoutMinutes, enabled:privacyScreenEnabled, onToggle:() => setPrivacyScreenEnabled(enabled => !enabled), timeout:privacyScreenTimeoutMinutes, onTimeout:setPrivacyScreenTimeoutMinutes}}
        sync={{on:cloudOn, note:cloudOn ? (syncedAt ? `Automatic backup across your devices. Last synced ${syncedAt}.` : 'Automatic backup across your devices.') : cloudSyncEntitled ? 'Cloud sync is turned off on this device.' : 'Automatic backup across your devices. Coming soon.', syncing, onSync, onToggle:() => cloudSyncEntitled ? onToggleCloudSync?.() : onOpenPricing?.()}}
        password={{open:passwordOpen, onOpen:() => {setPasswordOpen(true);setPasswordStatus(null);}, onClose:closePassword, next:newPassword, onNext:setNewPassword, confirm:confirmPassword, onConfirm:setConfirmPassword, busy:changingPassword, status:passwordStatus, onSubmit:changePassword}}
        onDelete={openDelete}
        onSignOutAll={handleSignOutAll}
        onClose={closePanel}
        onSave={save}
        saveDisabled={saving || !displayName.trim()}
        saving={saving}
        dirty={dirty}
      />
      {deleteOpen && <ProfileDeleteDialog ready={deletionReady} name={fallbackDisplayName} value={deleteConfirmation} onChange={setDeleteConfirmation} busy={deleting} error={deleteError} onCancel={cancelDelete} onConfirm={deleteProfile}/>}
    </Modal>;
  }
  if (phone) {
    const closePassword = () => {setPasswordOpen(false);setNewPassword('');setConfirmPassword('');setPasswordStatus(null);};
    const discard = () => {
      setFullName(original.fullName);setDisplayName(original.displayName);setProfileImage(original.profileImage);setProfilePhotoMessage('');
      setTheme(original.theme);setPalettes(original.palettes);setTimezone(original.timezone);setDateFormat(original.dateFormat);setTimeFormat(original.timeFormat);
      setDisplayDraft(originalDisplayDraft.current);setSessionTimeoutMinutes(original.timeout);setPrivacyScreenEnabled(original.privacyEnabled);setPrivacyScreenTimeoutMinutes(original.privacyTimeout);
      onPreviewAppearance?.(original.theme, original.palettes);
    };
    const cloudOn = cloudSyncAccess === true;
    const syncedAt = lastSyncedAt && new Date(lastSyncedAt).toLocaleString(undefined, {day:'numeric', month:'short', hour:'numeric', minute:'2-digit', hour12:timeFormat === '12'});
    return <Modal navKey="profile" navVia={navVia} title="Profile" className="tj-ma-modal tj-mp-modal" centered wide onClose={close}>
      <MobileProfileSettings
        summaryRef={phoneSummary}
        onClose={close}
        onDiscard={discard}
        onSave={save}
        saveDisabled={saving || !displayName.trim()}
        saving={saving}
        dirty={!unchanged || JSON.stringify(displayDraft) !== JSON.stringify(originalDisplayDraft.current)}
        identity={{name:displayName, onName:setDisplayName, email:user.email || '', verified:!!user.email_confirmed_at, memberSince:user.created_at ? formatDate(user.created_at) : '—', lastSignIn:user.last_sign_in_at ? formatDate(user.last_sign_in_at) : '—'}}
        photo={{image:displayedProfileImage, initials, message:profilePhotoMessage, onUpload:uploadProfile, onRemove:() => {setProfileImage('');setProfilePhotoMessage('');}}}
        appearance={{theme, mode:appearanceMode, palettes, onTheme:value => {setTheme(value);preview(value);}, onPreview:id => preview(theme, id ? {...palettes, [appearanceMode]:id} : palettes), onPalette:(mode, id) => {const next = {...palettes, [mode]:id};setPalettes(next);preview(theme, next);}, onPair:pair => {const next = palettesFor(pair, palettes);setPalettes(next);preview(theme, next);}, onPreviewPair:pair => preview(theme, pair ? palettesFor(pair, palettes) : palettes)}}
        region={{timezone, onTimezone:setTimezone, dateFormat, onDateFormat:setDateFormat, timeFormat, onTimeFormat:setTimeFormat, weekStart:displayDraft.weekStart, onWeekStart:weekStart => setDisplayDraft(draft => ({...draft, weekStart}))}}
        privacy={{session:sessionTimeoutMinutes, onSession:setSessionTimeoutMinutes, enabled:privacyScreenEnabled, onToggle:() => setPrivacyScreenEnabled(enabled => !enabled), timeout:privacyScreenTimeoutMinutes, onTimeout:setPrivacyScreenTimeoutMinutes}}
        sync={{on:cloudOn, note:cloudOn ? (syncedAt ? `Last synced ${syncedAt}` : 'Automatic backup across your devices.') : cloudSyncEntitled ? 'Cloud sync is turned off on this device.' : 'Automatic backup across your devices. Coming soon.', syncing, onSync, onToggle:() => cloudSyncEntitled ? onToggleCloudSync?.() : onOpenPricing?.()}}
        password={{open:passwordOpen, onOpen:() => setPasswordOpen(true), onClose:closePassword, next:newPassword, onNext:setNewPassword, confirm:confirmPassword, onConfirm:setConfirmPassword, busy:changingPassword, status:passwordStatus, onSubmit:changePassword}}
        onDelete={openDelete}
        onLogout={onLogout}
        onSignOutAll={handleSignOutAll}
      />
      {deleteOpen && <ProfileDeleteDialog ready={deletionReady} name={fallbackDisplayName} value={deleteConfirmation} onChange={setDeleteConfirmation} busy={deleting} error={deleteError} onCancel={() => {setDeleteOpen(false);setDeleteConfirmation('');setDeleteError('');}} onConfirm={deleteProfile}/>}
    </Modal>;
  }
  return (
    <Modal title={<span className="tj-symbol-title"><span className="tj-profile-desktop-title"><UserRound size={18} />Profile</span><span className="tj-profile-phone-title">Profile settings</span></span>} onClose={close} className="tj-profile-modal tj-profile-modal-editing tj-profile-studio-modal tj-profile-redesign" centered wide headerActions={<button className="tj-icon-btn tj-modal-save" title="Save Profile" aria-label="Save Profile" disabled={!displayName.trim() || saving} onClick={save}><CheckCircle2 size={18}/></button>}>
      <ProfilePreferencesLayout onClose={close} onDelete={openDelete}> 
      <div className="tj-personal-profile-card">
        {profilePhotoMessage && <small role="status">{profilePhotoMessage}</small>}
        <div className="tj-profile-reference-head"><div className="tj-profile-avatar-tools"><button type="button" className="tj-personal-profile-avatar" onClick={() => photoRef.current?.click()} aria-label="Change profile photo">{profileImage ? <img src={displayedProfileImage} alt="Profile" /> : <span>{initials}</span>}</button><button type="button" className="tj-profile-avatar-tool" onClick={() => photoRef.current?.click()} title="Upload photo" aria-label="Upload photo"><ImagePlus size={14}/></button><input ref={photoRef} type="file" accept="image/*" style={{display:"none"}} onChange={(event) => { uploadProfile(event.target.files); event.target.value = ""; }} /></div><div className="tj-profile-reference-identity"><div>{editingDisplayName ? <input className="tj-profile-name-input" value={displayName} onChange={(event) => setDisplayName(event.target.value)} onKeyDown={(event) => event.key === "Enter" && setEditingDisplayName(false)} autoFocus aria-label="Display name" /> : <strong>{displayName.trim() || "Your name"}</strong>}{!editingDisplayName && user.email_confirmed_at && <em>Verified</em>}</div><span>{user.email || "No email address"}</span></div><div className="tj-profile-reference-stats"><div><small>MEMBER SINCE</small><strong>{user.created_at ? formatDate(user.created_at) : "—"}</strong></div><div><small>LAST SIGN IN</small><strong>{user.last_sign_in_at ? formatDate(user.last_sign_in_at) : "—"}</strong></div></div><button type="button" className="tj-profile-reference-edit" onClick={() => setEditingDisplayName((open) => !open)}><Pencil size={14}/>{editingDisplayName ? "Done" : "Edit"}</button></div>
      </div>
      <section className="tj-personal-appearance-card tj-profile-appearance-redesign">
        <div className="tj-profile-card-heading"><div><strong>Appearance</strong><span>Pick a theme: it comes with a light and dark look. Hover to preview, click to keep.</span></div><em>15 themes</em></div>
        <div className="tj-theme-choice-row tj-theme-choice-three">{[["light","Light",Sun],["dark","Dark",Moon],["system","System",Monitor]].map(([value,label,Icon]) => <button key={value} type="button" aria-pressed={theme === value} className={`tj-theme-choice ${theme === value ? "tj-chip-active" : ""}`} onClick={() => { setTheme(value); preview(value); }}><Icon size={17}/><span>{label}</span></button>)}</div>
        <ThemePairPicker mode={appearanceMode} palettes={palettes} onPreview={pair => preview(theme, pair ? palettesFor(pair, palettes) : palettes)} onPick={pair => { const next = palettesFor(pair, palettes); setPalettes(next); preview(theme, next); }} />
      </section>
      <section className="tj-personal-appearance-card tj-profile-region-display-card">
        <div className="tj-profile-card-heading"><div><strong>Region &amp; display</strong><span>Applies across the whole app.</span></div><em>App-wide</em></div>
        <div className="tj-personal-profile-fields tj-regional-fields"><Field label="Time zone"><ThemeSelect className="tj-input" value={timezone} onChange={(event) => setTimezone(event.target.value)}><option value="Africa/Accra">Africa/Accra</option><option value="Europe/London">Europe/London</option><option value="America/New_York">America/New_York</option><option value="America/Chicago">America/Chicago</option><option value="America/Los_Angeles">America/Los_Angeles</option><option value="Asia/Dubai">Asia/Dubai</option></ThemeSelect></Field><Field label="Date format"><ThemeSelect className="tj-input" value={dateFormat} onChange={(event) => setDateFormat(event.target.value)}><option value="DD/MM/YYYY">DD/MM/YYYY</option><option value="MM/DD/YYYY">MM/DD/YYYY</option><option value="YYYY-MM-DD">YYYY-MM-DD</option></ThemeSelect></Field><Field label="Time format"><ThemeSelect className="tj-input" value={timeFormat} onChange={(event) => setTimeFormat(event.target.value)}><option value="12">12-hour (AM/PM)</option><option value="24">24-hour</option></ThemeSelect></Field></div>
        <div className="tj-profile-display-row"><div><strong>Week starts on</strong></div><div className="tj-theme-choice-row"><button type="button" aria-pressed={displayDraft.weekStart === "monday"} className={displayDraft.weekStart === "monday" ? "tj-chip-active" : ""} onClick={() => setDisplayDraft(p => ({...p, weekStart:"monday"}))}>Monday</button><button type="button" aria-pressed={displayDraft.weekStart === "sunday"} className={displayDraft.weekStart === "sunday" ? "tj-chip-active" : ""} onClick={() => setDisplayDraft(p => ({...p, weekStart:"sunday"}))}>Sunday</button></div></div>
      </section>
      <section className="tj-personal-appearance-card tj-profile-panel-position-card">
        <div className="tj-profile-card-heading"><div><strong>Trade Panel Position</strong><span>Choose where Log Trade and New Trade Plan open.</span></div></div>
        <div className="tj-panel-position-options" role="radiogroup" aria-label="Trade panel position">
          {[['left','Left side','Panel appears immediately after the navigation sidebar.'],['right','Right side','Panel appears at the right edge of the workspace.']].map(([value,label,description]) => <button key={value} type="button" role="radio" aria-checked={panelPosition === value} className={`tj-panel-position-option ${panelPosition === value ? 'is-selected' : ''}`} onClick={() => setPanelPosition(value)}><span className={`tj-panel-position-preview is-${value}`} aria-hidden="true"><i/><b/><em/></span><span><strong>{label}</strong><small>{description}</small></span>{panelPosition === value && <CheckCircle2 size={16} aria-hidden="true"/>}</button>)}
        </div>
        {!phone && <div className="tj-profile-display-row tj-panel-behavior-row"><div><strong>Panel behavior</strong><small>Push makes room beside the page. Overlay opens over a dimmed page. Narrow windows always overlay.</small></div><div className="tj-theme-choice-row" role="radiogroup" aria-label="Trade panel behavior">{[['push','Push'],['overlay','Overlay']].map(([value,label]) => <button key={value} type="button" role="radio" aria-checked={panelBehavior === value} aria-pressed={panelBehavior === value} className={panelBehavior === value ? "tj-chip-active" : ""} onClick={() => setPanelBehavior(value)}>{label}</button>)}</div></div>}
      </section>
      <section className="tj-personal-appearance-card tj-personal-security-card">
        <div className="tj-personal-section-title"><div><strong>Session &amp; privacy</strong></div><em>{sessionTimeoutMinutes === 90 ? "1h 30m" : "No timeout"}</em></div>
        <div className="tj-profile-session-label">Sign-in session</div>
        <div className="tj-theme-choice-row"><button type="button" aria-pressed={sessionTimeoutMinutes === 90} className={`tj-theme-choice ${sessionTimeoutMinutes === 90 ? "tj-chip-active" : ""}`} onClick={() => setSessionTimeoutMinutes(90)}><span>1h 30m</span></button><button type="button" aria-pressed={sessionTimeoutMinutes === 0} className={`tj-theme-choice ${sessionTimeoutMinutes === 0 ? "tj-chip-active" : ""}`} onClick={() => setSessionTimeoutMinutes(0)}><span>Stay signed in</span></button></div>
        <div className="tj-privacy-setting"><label className="tj-settings-switch-row"><button type="button" role="switch" aria-checked={privacyScreenEnabled} className={`tj-settings-switch ${privacyScreenEnabled ? "tj-settings-switch-on" : ""}`} onClick={() => setPrivacyScreenEnabled((enabled) => !enabled)}><i /></button><span><strong>Privacy Screen</strong><small>Blur the journal after inactivity.</small></span></label><Field label="Privacy timeout"><ThemeSelect className="tj-input" value={privacyScreenTimeoutMinutes} disabled={!privacyScreenEnabled} onChange={(event) => setPrivacyScreenTimeoutMinutes(Number(event.target.value))}><option value={5}>5 minutes</option><option value={15}>15 minutes</option><option value={60}>1 hour</option></ThemeSelect></Field></div>
      </section>
      <section className="tj-personal-appearance-card tj-profile-sync">
        <div className="tj-settings-switch-row tj-cloud-sync-toggle"><button type="button" role="switch" aria-label="Cloud Sync" aria-checked={cloudSyncAccess === true} className={`tj-settings-switch ${cloudSyncAccess === true ? "tj-settings-switch-on" : ""}`} onClick={() => cloudSyncEntitled ? onToggleCloudSync?.() : onOpenPricing?.()}><i /></button><span><strong>Cloud sync</strong><small>{cloudSyncAccess === true ? "Automatic backup across your devices." : cloudSyncEntitled ? "Cloud sync is turned off on this device." : "Automatic backup across your devices. Coming soon."}</small>{cloudSyncAccess === true && lastSyncedAt && <small>Last synced {new Date(lastSyncedAt).toLocaleString()}</small>}</span><em className="tj-cloud-sync-status">{cloudSyncAccess === true ? "Enabled" : "Disabled"}</em>{cloudSyncAccess === true && <button type="button" className="tj-btn-outline tj-btn-small" disabled={syncing} onClick={onSync}>{syncing ? "Syncing…" : "Sync now"}</button>}</div>
      </section>
      <section className="tj-personal-appearance-card tj-profile-account-security">
        <div className="tj-personal-section-title"><div><strong>Account security</strong></div></div>
        <div className="tj-profile-account-security-options"><div className="tj-profile-account-email"><button type="button" className="tj-btn-outline tj-btn-small" aria-expanded={passwordOpen} onClick={() => { setPasswordOpen((open) => !open); setDeleteOpen(false); setDeleteConfirmation(""); setDeleteError(""); setPasswordStatus(null); }}>Change password</button>{passwordOpen && <div className="tj-password-editor"><input type="password" className="tj-input" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} placeholder="New password" autoComplete="new-password" /><input type="password" className="tj-input" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} placeholder="Confirm password" autoComplete="new-password" onKeyDown={(event) => event.key === "Enter" && changePassword()} /><div className="tj-password-actions"><button type="button" className="tj-btn-primary tj-btn-small" disabled={changingPassword} onClick={changePassword}>{changingPassword ? "Saving…" : "Save"}</button></div>{passwordStatus && <span className={passwordStatus.type === "error" ? "tj-red" : "tj-green"}>{passwordStatus.text}</span>}</div>}</div></div>
      </section>
      </ProfilePreferencesLayout>
      <div className="tj-modal-actions tj-profile-studio-footer"><button type="button" className="tj-danger-button" onClick={() => {setDeleteOpen(true);setPasswordOpen(false);setNewPassword('');setConfirmPassword('');setPasswordStatus(null);setDeleteConfirmation('');setDeleteError('');}}>Delete profile</button><button className="tj-btn-outline" onClick={close}>Cancel</button><button className="tj-btn-primary" disabled={saving || !displayName.trim()} onClick={save}>{saving ? "Saving…" : "Save Profile"}</button></div>
      {deleteOpen && <ProfileDeleteDialog ready={deletionReady} name={fallbackDisplayName} value={deleteConfirmation} onChange={setDeleteConfirmation} busy={deleting} error={deleteError} onCancel={() => {setDeleteOpen(false);setDeleteConfirmation('');setDeleteError('');}} onConfirm={deleteProfile}/>}
    </Modal>
  );
}

function ListManager({ title, items, onSave, note }) {
  const [value, setValue] = useState("");
  const [editing, setEditing] = useState(null);
  const add = () => { const v=value.trim(); if(v && !items.some((x)=>x.toLowerCase()===v.toLowerCase())) { onSave([...items,v]); setValue(""); setListOpen(true); } };
  const remove = async (v) => { onSave(items.filter((x) => x !== v)); };
  const rename = (old) => { const next=(editing || "").trim(); if(next && !items.some(x=>x !== old && x.toLowerCase()===next.toLowerCase())) onSave(items.map(x=>x===old?next:x)); setEditing(null); };
  return <Card className="tj-panel"><div className="tj-bold" style={{fontSize: 17.28}}>{title}</div><div className="tj-muted-txt" style={{fontSize: 14,margin:"5px 0 12px"}}>{note}</div><div className="tj-inline-add"><input className="tj-input" value={value} placeholder={`Add ${title.toLowerCase()}...`} onChange={(e)=>setValue(e.target.value)} onKeyDown={(e)=>e.key==="Enter"&&add()} /><button className="tj-btn-primary" onClick={add}>Add</button></div><button type="button" className="tj-management-list-toggle" aria-expanded={listOpen} onClick={()=>setListOpen((open)=>!open)}>{listOpen ? "Hide list" : `View list (${items.length})`}{listOpen ? <ChevronUp size={15}/> : <ChevronDown size={15}/>}</button>{listOpen && <div className="tj-rule-list tj-management-reveal-list" style={{marginTop:12}}>{items.length?items.map((x)=><div className="tj-rule-row" key={x}>{editing !== null && editing.old === x ? <input autoFocus className="tj-input" value={editing.value} onChange={(e)=>setEditing({...editing,value:e.target.value})} onKeyDown={(e)=>e.key==="Enter"&&rename(x)} /> : <span>{x}</span>}<span><button className="tj-icon-btn" title="Edit" onClick={()=>editing?.old===x?rename(x):setEditing({old:x,value:x})}><Pencil size={14}/></button><ConfirmDeleteButton className="tj-icon-btn" title="Remove" onClick={()=>remove(x)}><Trash2 size={14}/></ConfirmDeleteButton></span></div>):<div className="tj-empty">Nothing added yet.</div>}</div>}</Card>;
}


function MistakeManager({ mistakes, onSave }) {
  const [value, setValue] = useState("");
  const [editing, setEditing] = useState(null);
  const [listOpen, setListOpen] = useState(false);
  const isDefault = (mistake) => DEFAULT_MISTAKE_TAGS.some((item) => item.toLowerCase() === mistake.toLowerCase());
  const customMistakes = mistakes.filter((mistake) => !isDefault(mistake));
  const add = () => {
    const next = value.trim();
    if (!next || isDefault(next) || customMistakes.some((item) => item.toLowerCase() === next.toLowerCase())) return;
    onSave([...customMistakes, next]);
    setValue("");
    setListOpen(true);
  };
  const rename = (old) => {
    const next = editing?.value?.trim();
    if (!next || isDefault(next) || customMistakes.some((item) => item !== old && item.toLowerCase() === next.toLowerCase())) return setEditing(null);
    onSave(customMistakes.map((item) => item === old ? next : item));
    setEditing(null);
  };
  const available = allMistakeTags(customMistakes);
  return <Card className="tj-panel"><div className="tj-bold" style={{fontSize: 17.28}}>Mistake Management</div><div className="tj-muted-txt" style={{fontSize: 14,margin:"5px 0 12px"}}>Preset mistakes are available when logging a trade. Add your own below.</div><div className="tj-inline-add"><input className="tj-input" value={value} placeholder="Add a mistake..." onChange={(event) => setValue(event.target.value)} onKeyDown={(event) => event.key === "Enter" && add()} /><button className="tj-btn-primary" onClick={add}>Add</button></div><button type="button" className="tj-management-list-toggle" aria-expanded={listOpen} onClick={()=>setListOpen((open)=>!open)}>{listOpen ? "Hide list" : `View list (${available.length})`}{listOpen ? <ChevronUp size={15}/> : <ChevronDown size={15}/>}</button>{listOpen && <div className="tj-management-list tj-management-reveal-list">{available.map((mistake) => { const fixed = isDefault(mistake); return <div className="tj-rule-row" key={mistake}>{editing?.old === mistake ? <input autoFocus className="tj-input" value={editing.value} onChange={(event) => setEditing({ ...editing, value: event.target.value })} onKeyDown={(event) => event.key === "Enter" && rename(mistake)} /> : <span>{mistake}</span>}<span className="tj-management-row-actions">{fixed ? <em className="tj-management-default">Preset</em> : <><button className="tj-icon-btn" title="Edit custom mistake" onClick={() => editing?.old === mistake ? rename(mistake) : setEditing({ old: mistake, value: mistake })}><Pencil size={14}/></button><ConfirmDeleteButton className="tj-icon-btn" title="Remove custom mistake" onClick={() => onSave(customMistakes.filter((item) => item !== mistake))}><Trash2 size={14}/></ConfirmDeleteButton></>}</span></div>; })}</div>}</Card>;
}


function useDeviceManagementList(userId, name, initial) {
  const key = `aaicorefx-management:${userId}:${name}`;
  const [items, setItems] = useState(() => { try {
    const saved = JSON.parse(window.localStorage.getItem(key));
    if (!Array.isArray(saved)) return initial;
    return saved;
  } catch { return initial; } });
  const update = (next) => { setItems(next); window.localStorage.setItem(key, JSON.stringify(next)); };
  return [items, update];
}


function PlaybooksManager({ playbooks, onSave }) {
  const empty = () => ({id:`playbook-${Date.now()}`,name:'',summary:'',process:'',criteria:[],management:'',exit:'',exitCriteria:[],notes:'',active:true,maxTrades:'',maxDailyLoss:'',maxDailyProfit:'',risk:'',tradingWindow:'',newsBlock:'',setupImage:'',entryImage:''});
  const [selectedId,setSelectedId] = useState(() => playbooks[0]?.id || null);
  const [draft,setDraft] = useState(() => playbooks[0] || empty());
  const [criterion,setCriterion] = useState('');
  const [processItem,setProcessItem] = useState('');
  const [exitItem,setExitItem] = useState('');
  const [editing,setEditing] = useState(() => !playbooks.length);
  const [switchTarget,setSwitchTarget] = useState(null);
  const [deleteTarget,setDeleteTarget] = useState(null);
  const [newPlanMenu,setNewPlanMenu] = useState(false);
  const myPlans = playbooks.filter((plan) => !plan.isPreset);
  const presets = playbooks.filter((plan) => plan.isPreset);
  const activePlan = playbooks.find((plan) => plan.active === true) || playbooks[0] || null;
  const selectedIsActive = activePlan?.id === selectedId;
  const select = (plan) => { setSelectedId(plan.id); setDraft({...plan,criteria:[...(plan.criteria || [])],exitCriteria:[...(plan.exitCriteria || [])]}); setCriterion(''); setProcessItem(''); setExitItem(''); setEditing(false); };
  const start = () => { const plan = empty(); setSelectedId(null); setDraft(plan); setCriterion(''); setProcessItem(''); setExitItem(''); setEditing(true); setNewPlanMenu(false); };
  const startFromPreset = () => {
    const preset = playbooks.find((plan) => plan.isPreset) || activePlan;
    if (!preset) { start(); return; }
    const plan = {...preset,id:`playbook-${Date.now()}`,name:`${preset.name || 'Preset plan'} copy`,active:false,criteria:[...(preset.criteria || [])],exitCriteria:[...(preset.exitCriteria || [])]};
    setSelectedId(null); setDraft(plan); setCriterion(''); setProcessItem(''); setExitItem(''); setEditing(true); setNewPlanMenu(false);
  };
  const save = (close = true) => {
    const name = draft.name.trim();
    if (!name) return;
    const next = {...draft,name,criteria:(draft.criteria || []).filter(Boolean)};
    const exists = playbooks.some((plan) => plan.id === next.id);
    onSave(exists ? playbooks.map((plan) => plan.id === next.id ? next : plan) : [...playbooks,next]);
    setSelectedId(next.id); setDraft(next); setEditing(!close);
  };
  const remove = () => {
    const deletingId = deleteTarget?.id || selectedId;
    if (!deletingId) return;
    const deleting = playbooks.find((plan) => plan.id === deletingId);
    const remainingWithoutDeleted = playbooks.filter((plan) => plan.id !== deletingId);
    const next = remainingWithoutDeleted.find((plan) => !plan.isPreset) || remainingWithoutDeleted[0] || null;
    const remaining = deleting?.active && next
      ? remainingWithoutDeleted.map((plan) => ({...plan, active: plan.id === next.id}))
      : remainingWithoutDeleted;
    onSave(remaining);
    setSelectedId(next?.id || null);
    setDraft(next ? {...next,criteria:[...(next.criteria || [])],exitCriteria:[...(next.exitCriteria || [])]} : empty());
    setCriterion(''); setProcessItem(''); setExitItem(''); setEditing(!next); setDeleteTarget(null);
  };
  const requestDelete = () => {
    if (selectedId) setDeleteTarget(playbooks.find((plan) => plan.id === selectedId) || draft);
  };
  const duplicate = () => {
    const next = {...draft,id:`playbook-${Date.now()}`,name:`${draft.name || 'Untitled plan'} copy`,criteria:[...(draft.criteria || [])],exitCriteria:[...(draft.exitCriteria || [])]};
    onSave([...playbooks,next]); setSelectedId(next.id); setDraft(next); setEditing(false);
  };
  const saveAsPreset = () => {
    if (!selectedId) return;
    const preset = {...draft,id:`playbook-${Date.now()}`,name:`${draft.name || 'Untitled plan'} preset`,active:false,isPreset:true,criteria:[...(draft.criteria || [])],exitCriteria:[...(draft.exitCriteria || [])]};
    onSave([...playbooks,preset]);
  };
  const deactivate = () => {
    onSave(playbooks.map((plan) => plan.id === selectedId ? {...plan,active:false} : plan));
    setDraft((plan) => ({...plan,active:false}));
  };
  const confirmActivation = () => {
    if (!switchTarget) return;
    const next = playbooks.map((plan) => ({...plan,active:plan.id === switchTarget.id}));
    onSave(next); setDraft((plan) => ({...plan,active:true})); setSwitchTarget(null);
  };
  const addCriterion = () => { const next = criterion.trim(); if (!next) return; setDraft((plan) => ({...plan,criteria:[...(plan.criteria || []),next]})); setCriterion(''); };
  const addProcess = () => { const next = processItem.trim(); if (!next) return; setDraft((plan) => ({...plan,process:[plan.process,next].filter(Boolean).join('\n')})); setProcessItem(''); };
  const addExit = () => { const next = exitItem.trim(); if (!next) return; setDraft((plan) => ({...plan,exitCriteria:[...(plan.exitCriteria || []),next]})); setExitItem(''); };
  const setImage = (field, file) => {
    if (!file?.type?.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => setDraft((plan) => ({...plan,[field]:String(reader.result || '')}));
    reader.readAsDataURL(file);
  };
  const processSteps = String(draft.process || '').split('\n').map((step) => step.trim()).filter(Boolean);
  const control = (label,value) => <div><dt>{label}</dt><dd>{value || '—'}</dd></div>;
  const cancelEdit = () => {
    const saved = playbooks.find((plan) => plan.id === selectedId);
    if (saved) { setDraft({...saved,criteria:[...(saved.criteria || [])]}); setEditing(false); }
    else { start(); }
  };
  const section = (title, content, emptyText) => <section className="tj-playbook-read-section"><h3>{title}</h3>{content ? <p>{content}</p> : <p className="tj-playbook-empty-copy">{emptyText}</p>}</section>;
  const exitItems = draft.exitCriteria?.length ? draft.exitCriteria : String(draft.exit || '').split('\n').map((item) => item.trim()).filter(Boolean);
  return <section className="tj-management-collection tj-management-tool tj-playbook-manager">
    <div className="tj-playbook-workspace">
      <aside className="tj-playbook-list" aria-label="Saved playbooks"><header><small>MY PLANS</small><div className="tj-playbook-new-menu"><button type="button" className="tj-icon-btn" title="New playbook" aria-expanded={newPlanMenu} onClick={() => setNewPlanMenu((open) => !open)}><Plus size={15}/></button>{newPlanMenu && <div><button type="button" onClick={start}><Plus size={15}/><span><b>Create Blank Plan</b><small>Start from scratch</small></span></button><button type="button" onClick={startFromPreset}><Copy size={15}/><span><b>Create From Preset</b><small>{presets.length ? 'Begin with a ready-made plan' : 'Copy your current active plan'}</small></span></button></div>}</div></header>{myPlans.length ? myPlans.map((plan) => <button type="button" key={plan.id} className={plan.id === selectedId ? 'tj-playbook-selected' : ''} onClick={() => select(plan)}><i aria-hidden="true"/><strong>{plan.name}</strong>{plan.id === activePlan?.id && <em>Active</em>}<span>{plan.summary || 'No summary yet'}</span></button>) : <button type="button" className="tj-playbook-empty-plan" onClick={start}><i aria-hidden="true"/><strong>Untitled plan</strong><span>Start building your rules</span></button>}<small className="tj-playbook-presets-title">PRESETS</small>{presets.length ? presets.map((plan) => <button type="button" key={plan.id} className={`tj-playbook-preset ${plan.id === selectedId ? 'tj-playbook-selected' : ''}`} onClick={() => select(plan)}><i aria-hidden="true"/><strong>{plan.name}</strong><span>{plan.summary || 'Ready-made plan'}</span></button>) : <p className="tj-playbook-presets-empty">Save a plan as a preset to reuse it.</p>}</aside>
      {editing ? <div className="tj-playbook-editor tj-playbook-reference-editor">
        <main className="tj-playbook-edit-canvas"><label className="tj-playbook-name-field"><span aria-hidden="true"/><input className="tj-input" value={draft.name} placeholder="Enter trade plan name" onChange={(event) => setDraft({...draft,name:event.target.value})}/></label>
          <label className="tj-playbook-plan-type">Plan type<input className="tj-input" value={draft.summary} placeholder="e.g. Weekly Range, Liquidity Sweep, Break & Retest" onChange={(event) => setDraft({...draft,summary:event.target.value})}/></label>
          <div className="tj-playbook-edit-top"><section className="tj-playbook-edit-section"><header><h3>Charting process</h3><button type="button" className="tj-playbook-add-button" onClick={addProcess}><Plus size={13}/>Add</button></header>{processSteps.map((step,index) => <div className="tj-playbook-step-input" key={`${index}-${step}`}><b>{index + 1}</b><input className="tj-input" value={step} onChange={(event) => setDraft({...draft,process:processSteps.map((item,position) => position === index ? event.target.value : item).join('\n')})}/><button type="button" className="tj-icon-btn" title="Remove step" onClick={() => setDraft({...draft,process:processSteps.filter((_,position) => position !== index).join('\n')})}><X size={14}/></button></div>)}<div className="tj-playbook-step-input"><b>{processSteps.length + 1}</b><input className="tj-input" value={processItem} placeholder="e.g. Mark HTF levels (4H/1H) + daily bias" onChange={(event) => setProcessItem(event.target.value)} onKeyDown={(event) => event.key === 'Enter' && addProcess()}/></div></section>
          <section className="tj-playbook-edit-section"><header><h3>Entry criteria</h3><button type="button" className="tj-playbook-add-button" onClick={addCriterion}><Plus size={13}/>Add</button></header>{(draft.criteria || []).map((item,index) => <div className="tj-playbook-inline-rule" key={`${item}-${index}`}><span aria-hidden="true"/><input className="tj-input" value={item} onChange={(event) => setDraft({...draft,criteria:draft.criteria.map((entry,position) => position === index ? event.target.value : entry)})}/><button type="button" className="tj-icon-btn" title="Remove criterion" onClick={() => setDraft({...draft,criteria:draft.criteria.filter((_,position) => position !== index)})}><X size={14}/></button></div>)}<div className="tj-playbook-inline-rule"><span aria-hidden="true"/><input className="tj-input" value={criterion} placeholder="Add the conditions that must be true before you enter" onChange={(event) => setCriterion(event.target.value)} onKeyDown={(event) => event.key === 'Enter' && addCriterion()}/></div></section></div>
          <section className="tj-playbook-edit-section"><header><h3>Entry models</h3></header><div className="tj-playbook-editor-images"><label>Setup screenshot<span className="tj-playbook-upload">{draft.setupImage ? <img src={draft.setupImage} alt="Setup screenshot preview"/> : <><ImagePlus size={20}/><b>Upload image</b></>}<input type="file" accept="image/*" onChange={(event) => setImage('setupImage',event.target.files?.[0])}/></span></label><label>Entry examples<span className="tj-playbook-upload">{draft.entryImage ? <img src={draft.entryImage} alt="Entry example preview"/> : <><ImagePlus size={20}/><b>Upload image</b></>}<input type="file" accept="image/*" onChange={(event) => setImage('entryImage',event.target.files?.[0])}/></span></label></div></section>
          <div className="tj-playbook-edit-rules"><label className="tj-playbook-edit-section tj-playbook-text-rule"><header><h3>Trade management rules</h3></header><textarea className="tj-input" value={draft.management} placeholder="e.g. Partial at 1R, move SL to BE after 1R, set and forget etc." onChange={(event) => setDraft({...draft,management:event.target.value})}/></label>
          <section className="tj-playbook-edit-section"><header><h3>Exit criteria</h3><button type="button" className="tj-playbook-add-button" onClick={addExit}><Plus size={13}/>Add</button></header>{(draft.exitCriteria || []).map((item,index) => <div className="tj-playbook-inline-rule" key={`${item}-${index}`}><span aria-hidden="true"/><input className="tj-input" value={item} onChange={(event) => setDraft({...draft,exitCriteria:draft.exitCriteria.map((entry,position) => position === index ? event.target.value : entry)})}/><button type="button" className="tj-icon-btn" title="Remove exit criterion" onClick={() => setDraft({...draft,exitCriteria:draft.exitCriteria.filter((_,position) => position !== index)})}><X size={14}/></button></div>)}<div className="tj-playbook-inline-rule"><span aria-hidden="true"/><input className="tj-input" value={exitItem} placeholder="Add your exit rules so you don't freestyle" onChange={(event) => setExitItem(event.target.value)} onKeyDown={(event) => event.key === 'Enter' && addExit()}/></div></section></div>
          <label className="tj-playbook-edit-section tj-playbook-text-rule"><header><h3>Trading notes</h3></header><textarea className="tj-input" value={draft.notes} placeholder="Why this works • Common mistakes • Non-negotiables • Reminders under pressure" onChange={(event) => setDraft({...draft,notes:event.target.value})}/></label>
        </main><aside className="tj-playbook-controls-rail"><section><header><h3>Trading window</h3></header><label>Trading hours<input className="tj-input" value={draft.tradingWindow || ''} placeholder="08:00 – 17:00" onChange={(event) => setDraft({...draft,tradingWindow:event.target.value})}/></label><label>News block<textarea className="tj-input" value={draft.newsBlock || ''} placeholder="Blocks all new trades 15 min before and after high-impact events." onChange={(event) => setDraft({...draft,newsBlock:event.target.value})}/></label></section></aside>
        <footer><span><CheckCircle2 size={18}/>All changes saved<small>Saved on this device</small></span><div>{selectedId && <button type="button" className="tj-btn-outline tj-btn-danger" onClick={requestDelete}><Trash2 size={15}/>Delete plan</button>}<button type="button" className="tj-btn-outline" onClick={cancelEdit}>Cancel</button><button type="button" className="tj-btn-outline" onClick={() => save(false)}>Save now</button><button type="button" className="tj-btn-primary" onClick={() => save(true)}>Save &amp; close</button></div></footer>
      </div> : <article className="tj-playbook-read tj-playbook-reference-read">
        <header className="tj-playbook-read-head"><div className="tj-playbook-plan-identity"><span className="tj-playbook-plan-status" aria-hidden="true"><i/></span><div><h2>{draft.name || 'Untitled plan'}</h2><p>{draft.summary || 'Add a short summary that tells you exactly what this setup is for.'}</p></div></div><div className="tj-playbook-read-actions">{!draft.isPreset && <button type="button" className="tj-icon-btn" title="Save as preset" onClick={saveAsPreset}><Copy size={15}/></button>}<button type="button" className="tj-icon-btn tj-btn-danger" title="Delete playbook" onClick={requestDelete}><Trash2 size={15}/></button><button type="button" className="tj-btn-outline" onClick={() => setEditing(true)}><Pencil size={14}/>Edit</button></div></header>
        <label className="tj-playbook-active-control"><input type="checkbox" checked={selectedIsActive} onChange={(event) => event.target.checked ? setSwitchTarget(draft) : deactivate()}/><span/><b>{selectedIsActive ? 'Active' : 'Inactive'}</b><small>{selectedIsActive ? 'Plan stats appear while a plan is active' : 'Activate this plan to use it for your trades'}</small></label>
        <div className="tj-playbook-review-rail-layout"><main className="tj-playbook-review-canvas"><div className="tj-playbook-reference-body"><div className="tj-playbook-reference-top"><section className="tj-playbook-reference-card"><h3>Charting process</h3>{processSteps.length ? <ol className="tj-playbook-read-criteria">{processSteps.map((step,index) => <li key={`${step}-${index}`}><span>{step}</span></li>)}</ol> : <p className="tj-playbook-empty-copy">No charting process added yet.</p>}</section><section className="tj-playbook-reference-card"><h3>Entry criteria</h3>{draft.criteria?.length ? <ul className="tj-playbook-checkboxes">{draft.criteria.map((item,index) => <li key={`${item}-${index}`}><span aria-hidden="true"/>{item}</li>)}</ul> : <p className="tj-playbook-empty-copy">No entry criteria added yet.</p>}</section></div>
          <section className="tj-playbook-reference-card tj-playbook-model-card"><h3>Entry models</h3><div className="tj-playbook-images"><figure>{draft.setupImage ? <img src={draft.setupImage} alt="Setup screenshot"/> : <span><ImagePlus size={21}/>Setup screenshot</span>}</figure><figure>{draft.entryImage ? <img src={draft.entryImage} alt="Entry example"/> : <span><ImagePlus size={21}/>Entry examples</span>}</figure></div></section>
          <div className="tj-playbook-reference-bottom"><section className="tj-playbook-reference-card"><h3>Trade management rules</h3><p>{draft.management || 'No trade-management rules added yet.'}</p></section><section className="tj-playbook-reference-card"><h3>Exit criteria</h3>{exitItems.length ? <ul className="tj-playbook-checkboxes">{exitItems.map((item,index) => <li key={`${item}-${index}`}><span aria-hidden="true"/>{item}</li>)}</ul> : <p className="tj-playbook-empty-copy">Add your exit rules so you don't freestyle.</p>}</section><section className="tj-playbook-reference-card"><h3>Trading notes</h3><p>{draft.notes || 'No notes added yet.'}</p></section></div>
        </div></main><aside className="tj-playbook-review-rail"><p className="tj-playbook-plan-type"><span>Plan type</span>{draft.summary ? <b>{draft.summary}</b> : <em>Not set</em>}</p>{selectedIsActive && <section className="tj-playbook-plan-stats"><header><small>Plan stats</small></header><dl>{control('Trades taken','0')}{control('Win rate','0.00%')}{control('Net PnL','$0.00')}{control('Compliance','0.00%')}</dl></section>}</aside></div>
      </article>}
    </div>
    {deleteTarget && <Modal title="Delete this plan?" onClose={() => setDeleteTarget(null)} className="tj-playbook-switch-modal" centered><p className="tj-playbook-switch-copy">Delete <b>{deleteTarget.name || 'this plan'}</b>? This removes the plan and its rules from Management. {deleteTarget.active ? 'Another available plan will become active.' : ''}</p><div className="tj-modal-actions"><button type="button" className="tj-btn-outline" onClick={() => setDeleteTarget(null)}>Cancel</button><button type="button" className="tj-btn-danger" onClick={remove}><Trash2 size={14}/>Delete plan</button></div></Modal>}
    {switchTarget && <Modal title="Switch active plan?" onClose={() => setSwitchTarget(null)} className="tj-playbook-switch-modal" centered><p className="tj-playbook-switch-copy">Activating <b>{switchTarget.name || 'this plan'}</b> will deactivate <b>{activePlan?.name || 'the current plan'}</b>. Continue?</p><div className="tj-playbook-switch-map"><div><i aria-hidden="true"/>{activePlan?.name || 'Current plan'}<small>ACTIVE NOW</small></div><span>↓</span><div><i aria-hidden="true"/>{switchTarget.name || 'New plan'}<small>WILL BE ACTIVE</small></div></div><div className="tj-modal-actions"><button type="button" className="tj-btn-outline" onClick={() => setSwitchTarget(null)}>Cancel</button><button type="button" className="tj-btn-primary" onClick={confirmActivation}>Switch plan</button></div></Modal>}
  </section>;
}


// Grows a writing box to fit its text. Kept outside the component so React calls it once when the box mounts,
// not on every re-render (each call forces the browser to lay the page out again).
const growWriting = (node) => { if (!node) return; node.style.height = "auto"; node.style.height = `${Math.max(node.classList.contains("is-tall") ? 120 : 76, node.scrollHeight)}px`; };
function MarkupModal({ onClose, onSave, editing, draft, onDraftChange, onModeChange, onRequestCloseChange, onDiscardCheckChange, instruments = [], markups = [], embedded = false, phoneDialogActive = true }) {
  const confirm=useConfirmation();
  const {phone,summary}=usePhoneTradeDialog(onClose,phoneDialogActive);
  // A new markup starts with the last markup's pair and bias (never when editing).
  const [markupMemory] = useState(() => !editing && !draft ? lastMarkupMemory(markups) : { instrument: "", bias: "", recent: [] });
  const [markupFromMemory, setMarkupFromMemory] = useState(() => !!markupMemory.instrument);
  const [f,setF]=useState(() => {
    const base = { id: persistentEntryId(), date:todayISO(), time:nowTime(), market:"", instrument:markupMemory.instrument || "", bias:markupMemory.instrument ? markupMemory.bias : "", status:"Planned", levels:"", structure:"", notes:"", sessionReview:{marketOutcome:"",waitedForConditions:"",outsidePlanReason:""}, screenshots:{preHTF:[],preH4:[],preM15:[],postH4:[],postM15:[]} };
    const source = editing || draft;
    if (!source) return base;
    return { ...base, ...source, status: markupStatus(source.status), market: normalizeSession(source.market || ""), time: source.time || nowTime(), sessionReview:{...base.sessionReview,...(source.sessionReview||{})}, screenshots: { ...base.screenshots, ...(source.screenshots && !Array.isArray(source.screenshots) ? source.screenshots : {}) } };
  });
  useEffect(() => { onDraftChange?.(f); }, [f, onDraftChange]);
  const initialForm = useRef(null);
  useEffect(() => { if (initialForm.current === null) initialForm.current = JSON.stringify(f); }, []);
  const confirmDiscard = useCallback(async () => {
    return initialForm.current === null || JSON.stringify(f) === initialForm.current || await confirm({title:'Discard unsaved changes?',description:'You have unsaved trade plan changes. Closing now will discard them.',confirmLabel:'Discard Changes',cancelLabel:'Keep Editing'});
  }, [f, confirm]);
  const requestClose = useCallback(async () => {
    if (!await confirmDiscard()) return;
    onClose();
  }, [confirmDiscard, onClose]);
  useEffect(() => {
    onRequestCloseChange?.(requestClose);
    return () => onRequestCloseChange?.(null);
  }, [onRequestCloseChange, requestClose]);
  useEffect(() => {
    onDiscardCheckChange?.(confirmDiscard);
    return () => onDiscardCheckChange?.(null);
  }, [confirmDiscard, onDiscardCheckChange]);
  const [sessionReviewOpen,setSessionReviewOpen]=useState(true);
  const [saving,setSaving]=useState(false);
  const [deskTab,setDeskTab]=useState(0);
  const [deskTried,setDeskTried]=useState(false);
  const saveInFlight=useRef(false);
  const set=(k,v)=>setF(x=>({...x,[k]:v}));
  const rememberedMarkup = markupFromMemory && f.instrument === markupMemory.instrument && f.bias === markupMemory.bias;
  const markupPairMemory = !editing ? <PairMemory recent={markupMemory.recent} value={f.instrument} remembered={rememberedMarkup} from="markup" onPick={(value) => set("instrument", value)} onBlank={() => { setMarkupFromMemory(false); setF((x) => ({ ...x, instrument: "", bias: "" })); }}/> : null;
  const setReview=(k,v)=>setF(x=>({...x,mediaEdited:true,sessionReview:{...(x.sessionReview||{}),[k]:v}}));
  const setShots=(slot)=>(updater)=>setF(x=>({...x,mediaEdited:true,screenshots:{...x.screenshots,[slot]:updater(x.screenshots[slot])}}));
  const markupSession = entrySessionFromOpenTime(f.time, f.date);
  const save = async () => {
    if (!f.time || saving || saveInFlight.current) return;
    saveInFlight.current=true;
    setSaving(true);
    try { await onSave({...f, market:markupSession}); }
    finally { saveInFlight.current=false; setSaving(false); }
  };
  if(phone && !embedded)return <Modal title={editing ? "Edit Trade Plan" : "New premarket trade plan"} onClose={requestClose} centered wide className="tj-entry-composer-modal tj-markup-composer-modal" headerNote="Fields marked * are required"><MobileMarkupForm form={f} pairMemory={markupPairMemory} session={markupSession} summaryRef={summary} Field={Field} onChange={set} onReview={setReview} renderUpload={slot=><ScreenshotUploader max={2} screenshots={f.screenshots[slot]} onChange={setShots(slot)} emptyLabel="+ Add image"/>} instruments={[...new Set([...DEFAULT_INSTRUMENTS,...instruments])]} reviewOpen={sessionReviewOpen} onToggleReview={()=>setSessionReviewOpen(open=>!open)} onClose={requestClose} onSave={save} editing={editing} saving={saving}/></Modal>;
  // Desktop side panel layout (sidePanelForm.css). Same form, field names and save as the
  // layout below; only the markup differs. Time is the only required field.
  const desk = embedded && !phone;
  const writing = (key, label, placeholder, value, onChange, tall = false) => <div className="tj-field sp-writing-field"><label className="tj-field-label" htmlFor={`sp-markup-${key}`}>{label}</label><textarea id={`sp-markup-${key}`} ref={growWriting} className={`sp-writing ${tall ? "is-tall" : ""}`} placeholder={placeholder} value={value || ""} onChange={(event) => { onChange(event.target.value); growWriting(event.target); }} /></div>;
  const reviewAnswers = ["marketOutcome", "waitedForConditions", "outsidePlanReason"].filter((key) => String(f.sessionReview?.[key] || "").trim()).length;
  const deskSave = () => {
    setDeskTried(true);
    if (!f.time) { setDeskTab(0); requestAnimationFrame(() => document.querySelector(".sp-markup #markup-field-time :is(button,input)")?.focus()); return; }
    save();
  };
  const markupCard = (Icon, title, subtitle, aside = null) => <header className="sp-card-head"><i aria-hidden="true"><Icon size={16} strokeWidth={2.2}/></i><div><h3>{title}</h3>{subtitle && <small>{subtitle}</small>}</div>{aside && <div className="sp-card-aside">{aside}</div>}</header>;
  const chart = (slot, label) => <div><div className="tj-field-label">{label}</div><ScreenshotUploader max={2} screenshots={f.screenshots[slot]} onChange={setShots(slot)} emptyLabel="Add image"/></div>;
  // Desktop side panel (redesign): session card with a bias compass, a before/after switch, key levels,
  // conditions and "did it play out?" (MarkupPanelParts.jsx). The new values live in sessionReview as text.
  const mkExtra = f.sessionReview || {};
  const mkLevels = Array.isArray(mkExtra.keyLevels) ? mkExtra.keyLevels : [];
  const mkConditions = Array.isArray(mkExtra.conditions) ? mkExtra.conditions : [];
  const setExtra = (key, value) => setF((x) => ({ ...x, mediaEdited:true, sessionReview:{ ...(x.sessionReview || {}), [key]:value } }));
  const mkFilm = (slots) => <div className={`mk-film ${slots.length === 2 ? "is-two" : ""} sp-shots`}>{slots.map(([slot, label]) => <div key={slot}>{chart(slot, label)}</div>)}</div>;
  const deskContent = <div className="sp-form sp-markup mk">
    <header className="mk-top"><div><h2>{editing ? "Edit trade plan" : "New trade plan"}</h2><p>Fields marked <b>*</b> are required</p></div><button type="button" className="tj-modal-close sp-close" aria-label={editing ? "Close edit trade plan" : "Close new trade plan"} title="Close (Esc)" onClick={requestClose}><X size={16} strokeWidth={2.4}/></button></header>
    <div className="sp-scroll">
      <section className="mk-sess" data-bias={f.bias || ""}>
        <h3 className={f.instrument ? "" : "is-empty"}>{f.instrument || "New trade plan"}{markupSession ? ` · ${markupSession}` : ""}</h3>
        <p>{f.date ? formatDate(f.date) : "No date"}{f.time ? ` · ${f.time}` : ""} · {f.status}</p>
        <BiasCompass value={f.bias} options={MARKUP_BIASES} onChange={(value) => set("bias", value)}/>
      </section>
      <PhaseSwitch value={deskTab} onChange={setDeskTab} afterNote={`${reviewAnswers}/3`}/>
      <div hidden={deskTab !== 0}>
        <div className="mk-blk"><div className="sp-grid sp-c4">
          <Field label="Date"><input type="date" className="tj-input" value={f.date} onChange={e=>set("date",e.target.value)}/></Field>
          <Field label="Time" required id="markup-field-time" error={deskTried && !f.time ? "Choose a time." : ""}><input type="time" required className="tj-input" value={f.time} onChange={e=>set("time",e.target.value)}/></Field>
          <Field label="Session"><div className="tj-input sp-readonly sp-auto" aria-label="Automatic trade plan session">{markupSession || "Set a time"}<span>Auto</span></div></Field>
          <Field label="Status"><ThemeSelect className={`tj-input tj-markup-status-trigger tj-markup-status-${f.status.toLowerCase().replace(/\s+/g, '-')}`} variant="markup-status" value={f.status} onChange={e=>set("status",e.target.value)}>{MARKUP_STATUSES.map((status)=><option key={status} value={status} className={`tj-markup-status-option tj-markup-status-${status.toLowerCase().replace(/\s+/g, '-')}`}>{status}</option>)}</ThemeSelect></Field>
        </div><div className="sp-grid sp-c2" style={{marginTop:12}}><Field label="Instrument"><InstrumentPicker value={f.instrument} onChange={(value) => set("instrument", value)} options={instruments} />{markupPairMemory}</Field></div></div>
        <div className="mk-blk"><h4>Key levels, liquidity &amp; zones<small>Optional</small></h4>
          <KeyLevels levels={mkLevels} onChange={(value) => setExtra("keyLevels", value)}/>
          {String(f.levels || "").trim() && writing("levels", "Earlier notes on levels", "", f.levels, (value) => set("levels", value))}
        </div>
        <div className="mk-blk">{writing("structure", "Market structure / narrative", "HTF context, structure and key areas…", f.structure, (value) => set("structure", value))}</div>
        <div className="mk-blk"><h4>Charts</h4>{mkFilm([["preHTF", "HTF chart"], ["preH4", "MTF chart"], ["preM15", "LTF chart"]])}</div>
        <div className="mk-blk"><h4>Expectations<small>{mkConditions.length ? `${mkConditions.filter((item) => item.met).length} of ${mkConditions.length} met` : "what has to happen for the idea to be valid?"}</small></h4>
          {writing("notes", "Core narrative: what am I expecting?", "Include entry conditions and invalidation.", f.notes, (value) => set("notes", value), true)}
          <Conditions items={mkConditions} onChange={(value) => setExtra("conditions", value)}/>
        </div>
      </div>
      <div hidden={deskTab !== 1}>
        <div className="mk-blk"><h4>Did it play out?</h4><PlayedOut value={mkExtra.outcome || ""} onChange={(value) => setExtra("outcome", value)}/></div>
        <div className="mk-blk"><h4>Post-session charts<small>mark up what actually happened</small></h4>{mkFilm([["postH4", "MTF chart"], ["postM15", "LTF chart"]])}</div>
        <div className="mk-blk"><h4>Session review<small>{reviewAnswers} of 3 answered</small></h4><div className="sp-writings sp-questions">
          {writing("marketOutcome", "Did the market play out as expected? If not, how did it differ?", "Write freely…", f.sessionReview?.marketOutcome, (value) => setReview("marketOutcome", value), true)}
          {writing("waitedForConditions", "Did I wait for my key conditions before entering?", "Write freely…", f.sessionReview?.waitedForConditions, (value) => setReview("waitedForConditions", value), true)}
          {writing("outsidePlanReason", "If I took trades outside the plan, what drove that decision?", "Write freely…", f.sessionReview?.outsidePlanReason, (value) => setReview("outsidePlanReason", value), true)}
        </div></div>
      </div>
    </div>
    <footer className="sp-foot">
      <span className={`sp-foot-msg ${deskTried && !f.time ? "is-error" : ""}`} role={deskTried && !f.time ? "alert" : undefined}>{deskTried && !f.time ? "1 required field is missing" : !f.time ? "1 required field to go" : "Ready to save"}</span>
      <button type="button" className="sp-btn" disabled={saving} onClick={requestClose}>Cancel</button>
      <button type="button" className="sp-btn is-primary" disabled={saving} onClick={deskSave}>{saving ? "Saving…" : editing ? "Save changes" : "Save trade plan"}</button>
    </footer>
  </div>;
  const content = <>
    <div className="tj-entry-identity" ref={summary}><div><small>INSTRUMENT</small><strong>{f.instrument || "New trade plan"}</strong></div><div><small>SESSION</small><strong>{markupSession || "Set a time"}</strong></div><div><small>BIAS</small><strong>{f.bias || "Not set"}</strong></div></div>
    <div className="tj-entry-composer tj-markup-continuous-form">
    <div className="tj-entry-composer-scroll">
    <section className="tj-markup-continuous-section" aria-labelledby="markup-setup-heading">
    <header className="tj-markup-continuous-heading"><h3 id="markup-setup-heading">Setup &amp; analysis</h3><p>Plan the session before execution.</p></header>
    <div className="tj-markup-reference-meta">
    <div className="tj-markup-meta-row"><Field label="Date"><input type="date" className="tj-input" value={f.date} onChange={e=>set("date",e.target.value)}/></Field><Field label="Time *"><input type="time" required className="tj-input" value={f.time} onChange={e=>set("time",e.target.value)}/></Field><Field label="Session"><input className="tj-input" aria-label="Automatic trade plan session" readOnly value={markupSession} placeholder="Set a time"/></Field></div>
    <div className="tj-markup-pair-row"><Field label="Status"><ThemeSelect className={`tj-input tj-markup-status-trigger tj-markup-status-${f.status.toLowerCase().replace(/\s+/g, '-')}`} variant="markup-status" value={f.status} onChange={e=>set("status",e.target.value)}>{MARKUP_STATUSES.map((status)=><option key={status} value={status} className={`tj-markup-status-option tj-markup-status-${status.toLowerCase().replace(/\s+/g, '-')}`}>{status}</option>)}</ThemeSelect></Field><Field label="Instrument"><InstrumentPicker value={f.instrument} onChange={(value) => set("instrument", value)} options={instruments} />{markupPairMemory}</Field></div>
    </div>
    <div className="tj-markup-section tj-markup-reference-analysis"><h4>Pre-session analysis</h4><div className="tj-markup-pair-row"><Field label="Bias"><div className="tj-markup-bias-toggle">{MARKUP_BIASES.map(bias => <button key={bias} type="button" aria-pressed={f.bias === bias} onClick={() => set("bias",bias)}>{bias}</button>)}</div></Field><Field label="Key levels, liquidity & zones"><input className="tj-input" value={f.levels} onChange={e=>set("levels",e.target.value)}/></Field></div><Field label="Market structure / narrative"><textarea className="tj-input tj-textarea" placeholder="HTF context, structure and key areas..." value={f.structure} onChange={e=>set("structure",e.target.value)}/></Field><div className="tj-grid3"><div><div className="tj-field-label">HTF chart</div><ScreenshotUploader max={2} screenshots={f.screenshots.preHTF} onChange={setShots("preHTF")} emptyLabel="+ Add image"/></div><div><div className="tj-field-label">MTF chart</div><ScreenshotUploader max={2} screenshots={f.screenshots.preH4} onChange={setShots("preH4")} emptyLabel="+ Add image"/></div><div><div className="tj-field-label">LTF chart</div><ScreenshotUploader max={2} screenshots={f.screenshots.preM15} onChange={setShots("preM15")} emptyLabel="+ Add image"/></div></div></div>
    <div className="tj-markup-section tj-markup-reference-expectations"><h4>Expectations</h4><Field label="Core narrative: what am I expecting?"><textarea className="tj-input tj-textarea" value={f.notes} onChange={e=>set("notes",e.target.value)} placeholder="What needs to happen for the idea to be valid? Include entry conditions and invalidation."/></Field></div>
    </section>
    <section className="tj-markup-continuous-section tj-markup-continuous-review" aria-labelledby="markup-review-heading">
    <header className="tj-markup-continuous-heading"><h3 id="markup-review-heading">Review</h3><p>Capture the outcome and the session review.</p></header>
    <div className="tj-markup-section"><h4>Post-session trade plan</h4><div className="tj-grid2"><div><div className="tj-field-label">MTF chart</div><ScreenshotUploader max={2} screenshots={f.screenshots.postH4} onChange={setShots("postH4")} emptyLabel="+ Add image"/></div><div><div className="tj-field-label">LTF chart</div><ScreenshotUploader max={2} screenshots={f.screenshots.postM15} onChange={setShots("postM15")} emptyLabel="+ Add image"/></div></div></div>
    <div className="tj-markup-session-review"><button type="button" className="tj-markup-session-review-toggle" aria-expanded={sessionReviewOpen} aria-controls="markup-session-review-fields" onClick={()=>setSessionReviewOpen(open=>!open)}><strong>Session review</strong><span><ChevronDown size={12} style={{transform:sessionReviewOpen?"rotate(0deg)":"rotate(-90deg)"}}/>{sessionReviewOpen ? "Collapse" : "Expand"}</span></button>{sessionReviewOpen&&<div id="markup-session-review-fields" className="tj-markup-session-review-body"><Field label="Did the market play out as expected? If not, how did it differ?"><textarea className="tj-input tj-textarea" value={f.sessionReview?.marketOutcome||""} onChange={e=>setReview("marketOutcome",e.target.value)}/></Field><Field label="Did I wait for my key conditions before entering?"><textarea className="tj-input tj-textarea" value={f.sessionReview?.waitedForConditions||""} onChange={e=>setReview("waitedForConditions",e.target.value)}/></Field><Field label="If I took trades outside the plan, what drove that decision?"><textarea className="tj-input tj-textarea" value={f.sessionReview?.outsidePlanReason||""} onChange={e=>setReview("outsidePlanReason",e.target.value)}/></Field></div>}</div>
    </section>
    </div>
    </div>
    <div className="tj-modal-actions tj-entry-composer-footer"><button className="tj-btn-outline" disabled={saving} onClick={requestClose}>Cancel</button><button className="tj-btn-primary" disabled={saving || !f.time} onClick={save}>{saving ? "Saving…" : editing ? "Save changes" : "Save trade plan"}</button></div>
  </>;
  // Phone markup: one page, no tabs. Plain lines for writing, the same "Add image" tile for every chart.
  const mkWrite = (label, value, onChange, placeholder) => <label className="pt-write"><span>{label}</span><textarea rows={1} value={value || ""} placeholder={placeholder} onChange={(event) => { onChange(event.target.value); event.target.style.height = "auto"; event.target.style.height = `${Math.max(40, event.target.scrollHeight)}px`; }}/></label>;
  const mkShots = (slot, label) => <div className="pt-shot"><p className="pt-sub">{label}</p><ScreenshotUploader max={2} screenshots={f.screenshots[slot]} onChange={setShots(slot)} emptyLabel="Add image"/></div>;
  const phoneMarkup = <div className="pt pt-v2 pt-mk">
    <div className="pt-mk-top"><button type="button" className="pt-x" aria-label={editing ? "Close edit trade plan" : "Close new trade plan"} onClick={requestClose}><X size={18}/></button><div><b>{editing ? "Edit trade plan" : "New trade plan"}</b><small>{[f.instrument || "No pair", markupSession, f.bias].filter(Boolean).join(" · ")}</small></div></div>
    <div className="pt-list">
      <PtSection title="When">
        <label className="pt-row pt-in"><span className="pt-lb">Date</span><input type="date" value={f.date} onChange={(event) => set("date", event.target.value)}/></label>
        <label className="pt-row pt-in"><span className="pt-lb">Time<sup aria-hidden="true">*</sup></span><input type="time" required value={f.time} onChange={(event) => set("time", event.target.value)}/></label>
        <div className="pt-row"><span className="pt-lb">Session</span><em className="is-v">{markupSession || "Set a time"}</em></div>
        <p className="pt-sub">Status</p>
        <div className="pt-seg is-four" role="group" aria-label="Status">{MARKUP_STATUSES.map((status) => <button key={status} type="button" aria-pressed={f.status === status} className={f.status === status ? "is-on" : ""} onClick={() => set("status", status)}>{status === "Not Executed" ? "Not executed" : status}</button>)}</div>
      </PtSection>
      <PtSection title="Market">
        <div className="pt-pick-pair"><InstrumentPicker value={f.instrument} onChange={(value) => set("instrument", value)} options={instruments}/></div>
        {!editing && markupMemory.recent?.length > 0 && <div className="pt-recent" role="group" aria-label="Recent pairs"><small>Recent</small>{markupMemory.recent.map((pair) => <button key={pair} type="button" aria-pressed={f.instrument === pair} className={f.instrument === pair ? "is-on" : ""} onClick={() => set("instrument", pair)}>{pair}</button>)}</div>}
        <p className="pt-sub">Bias</p>
        <div className="pt-seg" role="group" aria-label="Bias">{MARKUP_BIASES.map((bias) => <button key={bias} type="button" aria-pressed={f.bias === bias} className={f.bias === bias ? (bias === "Bearish" ? "is-bear" : "is-on") : ""} onClick={() => set("bias", f.bias === bias ? "" : bias)}>{bias}</button>)}</div>
      </PtSection>
      <PtSection title="Analysis">
        {mkWrite("Key levels, liquidity & zones", f.levels, (value) => set("levels", value), "Zones, highs and lows, liquidity…")}
        {mkWrite("Market structure / narrative", f.structure, (value) => set("structure", value), "HTF context, structure and key areas…")}
        {mkWrite("What do you expect?", f.notes, (value) => set("notes", value), "Entry conditions and what would cancel the idea…")}
      </PtSection>
      <PtSection title="Charts">{mkShots("preHTF", "HTF chart")}{mkShots("preH4", "MTF chart")}{mkShots("preM15", "LTF chart")}</PtSection>
      {f.status !== "Planned" && <PtSection title="After the session">
        {mkWrite("Did the market play out as expected?", f.sessionReview?.marketOutcome, (value) => setReview("marketOutcome", value), "Write freely…")}
        {mkWrite("Did you wait for your key conditions?", f.sessionReview?.waitedForConditions, (value) => setReview("waitedForConditions", value), "Write freely…")}
        {mkWrite("If you traded outside the plan, why?", f.sessionReview?.outsidePlanReason, (value) => setReview("outsidePlanReason", value), "Write freely…")}
        {mkShots("postH4", "Post-session MTF chart")}{mkShots("postM15", "Post-session LTF chart")}
      </PtSection>}
    </div>
    <div className="pt-ft">
      {!f.time && <p className="pt-missing">Add a time to save.</p>}
      <div className="pt-ft-row"><button type="button" className="pt-save pt-cancel" disabled={saving} onClick={requestClose}>Cancel</button><button type="button" className="pt-save" disabled={saving || !f.time} onClick={save}>{saving ? "Saving…" : editing ? "Save changes" : "Save trade plan"}</button></div>
    </div>
  </div>;
  if (embedded) return desk ? deskContent : phone ? phoneMarkup : content;
  return <Modal title={editing ? "Edit Trade Plan" : "New premarket trade plan"} onClose={requestClose} centered wide entryPanel={!phone} entryMode="markup" onEntryModeChange={onModeChange} className="tj-entry-composer-modal tj-markup-composer-modal" headerNote="Fields marked * are required">{content}</Modal>;
}

// A select or read-only value that ends in "..." shows its whole text on hover (Log trade, Execution tab).
const showClippedValue = (event) => {
  const field = event.target.closest?.('.tj-entry-composer-scroll>:first-child :is(.tj-picker-trigger,input[readonly])');
  if (!field) return;
  if (field.scrollWidth > field.clientWidth) field.title = field.value || field.firstChild?.textContent || '';
  else field.removeAttribute('title');
};

function PersistentEntryPanel({ mode, open, closing, position = 'right', behavior = 'push', userId = null, tradeProps, markupProps }) {
  const closeHandlers = useRef({ trade: null, markup: null });
  const phoneDialogActive = Boolean(open && !closing);
  const showingTrade = mode === 'trade';
  const title = showingTrade
    ? (tradeProps.editing ? 'Edit Trade' : 'Log trade')
    : (markupProps.editing ? 'Edit Trade Plan' : 'New premarket trade plan');
  const close = useCallback(() => {
    const fallback = mode === 'trade' ? tradeProps.onClose : markupProps.onClose;
    (closeHandlers.current[mode] || fallback)();
  }, [mode, tradeProps.onClose, markupProps.onClose]);
  return <Modal title={title} onClose={close} centered wide entryPanel entryPanelOpen={open && !closing} entryPanelPosition={position} entryPanelBehavior={behavior} entryPanelUserId={userId} entryMode={mode} className={`tj-entry-composer-modal ${showingTrade ? 'tj-trade-composer-modal' : 'tj-markup-composer-modal'}`} headerNote="Fields marked * are required">
    <div className={`tj-entry-panel-form tj-trade-composer-modal ${tradeProps.editing ? '' : 'tj-panel-fit'}`} hidden={!showingTrade} aria-hidden={!showingTrade} onPointerOver={tradeProps.editing ? undefined : showClippedValue}>
      <NewTradeModal key={`trade-editor-${tradeProps.formSession}`} {...tradeProps} embedded phoneDialogActive={phoneDialogActive} onRequestCloseChange={(handler) => { closeHandlers.current.trade = handler; }} />
    </div>
    <div className="tj-entry-panel-form tj-markup-composer-modal" hidden={showingTrade} aria-hidden={showingTrade}>
      <MarkupModal key={`markup-editor-${markupProps.formSession}`} {...markupProps} embedded phoneDialogActive={phoneDialogActive} onRequestCloseChange={(handler) => { closeHandlers.current.markup = handler; }} />
    </div>
  </Modal>;
}


function ListPagination({ total, page, showAll, onPageChange, onShowAll, label, hideArrows = false, alwaysVisible = false }) {
  const pageCount = Math.max(1, Math.ceil(total / 10));
  const currentPage = Math.min(page, pageCount);
  const first = total ? showAll ? 1 : (currentPage - 1) * 10 + 1 : 0;
  const last = showAll ? total : Math.min(currentPage * 10, total);
  if (total <= 10 && !alwaysVisible) return null;
  return <nav className="tj-list-pagination" aria-label={`${label} pagination`}>
    <span>{showAll ? `All ${total}` : `${first}–${last} of ${total}`}</span>
    <button type="button" className="tj-btn-outline tj-btn-small" onClick={() => onShowAll(!showAll)}>{showAll ? "Show 10 per page" : "Show all"}</button>
    {!showAll && !hideArrows && <div className="tj-pagination-arrows"><button type="button" className="tj-icon-btn" aria-label={`Previous ${label} page`} title="Previous page" disabled={currentPage === 1} onClick={() => onPageChange(currentPage - 1)}><ChevronLeft size={16}/></button><span>{currentPage} / {pageCount}</span><button type="button" className="tj-icon-btn" aria-label={`Next ${label} page`} title="Next page" disabled={currentPage === pageCount} onClick={() => onPageChange(currentPage + 1)}><ChevronRight size={16}/></button></div>}
  </nav>;
}


// Shared by the active Dashboard and Analytics charts. It was previously
// colocated with a removed dashboard implementation, but the current views
// still render it as their Recharts tooltip content.
function CompactChartTooltip({ active, payload, label, metric, neutral = false }) {
  if (!active || !payload?.length) return null;
  const value = Number(payload[0].value) || 0;
  return <div className="tj-compact-chart-tooltip"><header><small>{metric}</small><span>Chart point</span></header><div><strong>{label}</strong><b className={neutral ? "" : value >= 0 ? "tj-green" : "tj-red"}>{neutral ? fmtBalance(value) : fmtMoney(value)}</b></div></div>;
}

// Per-account challenge progress remains part of the active dashboard even
// though the former dashboard shell that originally housed this renderer was
// removed.
// One Dashboard challenge row: the account with its mode tag, a progress line for levels passed,
// the level it is on and the next trade's risk. The row opens the Challenge page.
function DashboardChallengeRow({ name, mode, complete, loading, passed, total, level, nextRisk, onOpen }) {
  const body = <><div className="tj-dashboard-account-challenge-top"><span>{name}</span><ChallengeTag tag={{ mode, level: null }} showLevel={false}/></div>
    <i><em data-chart-fill="horizontal" style={{ width: `${loading || !total ? 0 : passed / total * 100}%` }}/></i>
    <div className="tj-dac-foot">{loading ? <span>Challenge progress is loading.</span> : complete ? <span>All {total} levels complete</span> : <><span>Level {level} of {total} · {passed} passed</span>{nextRisk != null && <span>Next risk <b>{nextRisk}</b></span>}</>}</div></>;
  return onOpen
    ? <button type="button" className={`tj-dashboard-account-challenge tj-dac ${complete ? "tj-dashboard-account-challenge-complete" : ""}`} onClick={onOpen} aria-label={`Open the ${name} challenge`}>{body}</button>
    : <section className={`tj-dashboard-account-challenge tj-dac ${complete ? "tj-dashboard-account-challenge-complete" : ""}`}>{body}</section>;
}

function AccountChallengeDashboardPanel({ balance, trades, userId, workspace, onOpen }) {
  const challenge = useBalanceChallenge({ ...balance, trades, balances: workspace.balances, financeMovements: workspace.financeMovements }, userId);
  const passed = !challenge.loading ? Object.values(challenge.state.statuses || {}).filter((status) => status === "Pass").length : 0;
  const scoped = scopeChallengeAccount(workspace, balance);
  const {automation} = challenge.state;
  const plan = buildChallengePlan(challengeStartingBalance(challenge.state, scoped), automation?.mode || balance.challengeMode || "risk",
    automation?.levelCount || balance.challengeLevelCount, automation?.rewardRatio ?? balance.challengeReward,
    automation || {adaptiveRiskPct: balance.challengeAdaptiveRiskPct});
  const totalLevels = plan.length;
  const complete = passed === totalLevels;
  const level = clamp(Number(challenge.state.activeLevel) || 1, 1, totalLevels);
  const nextRisk = complete ? null : challenge.state.currentRisk ?? plan[level - 1]?.risk;
  const mode = automation?.mode || balance.challengeMode || "risk";
  return <DashboardChallengeRow name={balance.name} mode={mode} complete={complete} loading={challenge.loading} passed={passed} total={totalLevels} level={level} nextRisk={nextRisk == null ? null : fmtMoney(nextRisk, balance.baseCurrency)} onOpen={onOpen}/>;
}

function AccountGuardrailsPanel({ account, guardrails, stats, periodDate = new Date() }) {
  // The card itself (desktop and phone) lives in GuardrailsCard.jsx.
  if (!guardrails?.enabled) return null;
  return <GuardrailsCard view={guardrailsView(guardrails, { trades: closedTrades(account.trades || []), todayKey: localDateKey() })} currency={account.baseCurrency}/>;
}


export function AddAccountModal({ onClose, onCreate, userId = null, tradePanelPosition = 'right', tradePanelBehavior = 'push', allowImport = true, page = false, welcome = false, displayName = '', takenNames = [], limitReached = false, liveSyncAllowed = false }) {
  const [name, setName] = useState("");
  const [balance, setBalance] = useState(0);
  const [baseCurrency, setBaseCurrency] = useState("");
  const [breakevenCap, setBreakevenCap] = useState(0);
  const [defaultCommission, setDefaultCommission] = useState(0);
  const [monthlyGoalPct, setMonthlyGoalPct] = useState("");
  const [yearlyGoalPct, setYearlyGoalPct] = useState("");
  const [monthlyGoalAmount, setMonthlyGoalAmount] = useState("");
  const [yearlyGoalAmount, setYearlyGoalAmount] = useState("");
  const [monthlyGoalSource, setMonthlyGoalSource] = useState("percentage");
  const [yearlyGoalSource, setYearlyGoalSource] = useState("percentage");
  const [dailyLossLimitPct, setDailyLossLimitPct] = useState("");
  const [monthlyLossLimitPct, setMonthlyLossLimitPct] = useState("");
  const [positionSizeEnabled, setPositionSizeEnabled] = useState(false);
  const [defaultRiskPct, setDefaultRiskPct] = useState(1);
  const [defaultStopLossPips, setDefaultStopLossPips] = useState("");
  const [importFile, setImportFile] = useState(null);
  const [importPreview, setImportPreview] = useState([]);
  const [importError, setImportError] = useState("");
  const [importingTrades, setImportingTrades] = useState(false);
  const [importProgress, setImportProgress] = useState(0);
  const [creating, setCreating] = useState(false);
  const [panelOpen, setPanelOpen] = useState(true);
  const [workspaceKind, setWorkspaceKind] = useState(WORKSPACE_TYPES.STANDARD);
  const [confirmingType, setConfirmingType] = useState(false);
  useEffect(() => {
    if (!confirmingType) return undefined;
    const onKey = (event) => { if (event.key === "Escape") { event.stopPropagation(); event.preventDefault(); setConfirmingType(false); } };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [confirmingType]);
  const accountId = useRef(uuid()).current;
  const accountBase = Number(balance) || 0;
  const moneyFromPercentage = (percentage, base) => Number(percentage) > 0 && base > 0 ? Number((Number(percentage) * base / 100).toFixed(2)) : "";
  const percentageFromMoney = (amount, base) => Number(amount) > 0 && base > 0 ? Number((Number(amount) / base * 100).toFixed(4)) : "";
  const dailyLimit = accountBase * (Number(dailyLossLimitPct) || 0) / 100;
  const monthlyLimit = accountBase * (Number(monthlyLossLimitPct) || 0) / 100;
  const setMonthlyGoalPercentage = (value) => { setMonthlyGoalPct(value); setMonthlyGoalAmount(moneyFromPercentage(value, accountBase)); setMonthlyGoalSource("percentage"); };
  const setYearlyGoalPercentage = (value) => { setYearlyGoalPct(value); setYearlyGoalAmount(moneyFromPercentage(value, accountBase)); setYearlyGoalSource("percentage"); };
  const setMonthlyGoalMoney = (value) => { setMonthlyGoalAmount(value); setMonthlyGoalPct(percentageFromMoney(value, accountBase)); setMonthlyGoalSource("amount"); };
  const setYearlyGoalMoney = (value) => { setYearlyGoalAmount(value); setYearlyGoalPct(percentageFromMoney(value, accountBase)); setYearlyGoalSource("amount"); };
  const setDailyLossMoney = (value) => setDailyLossLimitPct(percentageFromMoney(value, accountBase));
  const setMonthlyLossMoney = (value) => setMonthlyLossLimitPct(percentageFromMoney(value, accountBase));
  const setStartingBalance = (value) => {
    const nextBase = Number(value) || 0;
    setBalance(value);
    if (monthlyGoalSource === "amount") setMonthlyGoalPct(percentageFromMoney(monthlyGoalAmount, nextBase)); else setMonthlyGoalAmount(moneyFromPercentage(monthlyGoalPct, nextBase));
    if (yearlyGoalSource === "amount") setYearlyGoalPct(percentageFromMoney(yearlyGoalAmount, nextBase)); else setYearlyGoalAmount(moneyFromPercentage(yearlyGoalPct, nextBase));
  };
  // Bring your history: a file, or Live sync (MT5 sets the starting balance; MT5 wins unless they already match).
  const [historySource, setHistorySource] = useState('file');
  const live = useNewAccountLiveSync(allowImport && liveSyncAllowed && historySource === 'live');
  useEffect(() => {
    const snap = live.snapshot;
    if (!snap) return;
    const next = startingAfterLink(balance, snap);
    if (next.changed) setStartingBalance(String(next.value));
    if (snap.currency && snap.currency !== baseCurrency && ACCOUNT_CURRENCIES.some(item => item.code === snap.currency)) setBaseCurrency(snap.currency);
  }, [live.snapshot?.starting, live.snapshot?.currency]); // eslint-disable-line react-hooks/exhaustive-deps
  const liveSync = allowImport && liveSyncAllowed ? { source: historySource, setSource: (value) => { setHistorySource(value); if (value === 'live') { setImportFile(null); setImportPreview([]); setImportError(""); } }, live } : null;
  const pickImportFile = async (file) => { if (!allowImport) return; setImportFile(file); setImportPreview([]); setImportError(""); setImportProgress(0); if (!file) return; const parsed = await parseBrokerFile(file); if (!parsed.trades.length) setImportError("No completed BUY or SELL trades were found in this file."); else setImportPreview(parsed); };
  const create = async () => {
    if (!name.trim() || !baseCurrency || creating || importError) return;
    setCreating(true);
    setImportProgress(0); setImportingTrades(!!importPreview.trades?.length);
    const created = await onCreate({ challengeEnabled: false, challengeStartingBalance: 0, id: accountId, name: name.trim(), icon: baseCurrency, profileImage: "", platform: "Manual", workspaceType: workspaceKind, balances: [{ id: "primary", name: workspaceKind === WORKSPACE_TYPES.MULTI_BALANCE ? name.trim() : "Primary account", startingBalance: Number(balance) || 0, baseCurrency, challengeStartingBalance: 0, riskSettings: { defaultRiskPct: parseFloat(defaultRiskPct) || 0, defaultStopLossPips: parseFloat(defaultStopLossPips) || 0 }, goals: { monthlyGoalPct: parseFloat(monthlyGoalPct) || 0, yearlyGoalPct: parseFloat(yearlyGoalPct) || 0 }, guardrails: { dailyLossLimitPct: parseFloat(dailyLossLimitPct) || 0, monthlyLossLimitPct: parseFloat(monthlyLossLimitPct) || 0 } }], balance: accountBase, breakevenCap: parseFloat(breakevenCap) || 0, ratingStyle: "stars", theme: "dark", defaultCommission: parseFloat(defaultCommission) || 0, monthlyGoalPct: parseFloat(monthlyGoalPct) || 0, yearlyGoalPct: parseFloat(yearlyGoalPct) || 0, monthlyGoalAmount: parseFloat(monthlyGoalAmount) || 0, yearlyGoalAmount: parseFloat(yearlyGoalAmount) || 0, monthlyGoalSource, yearlyGoalSource, dailyLossLimitPct: parseFloat(dailyLossLimitPct) || 0, monthlyLossLimitPct: parseFloat(monthlyLossLimitPct) || 0, positionSizeEnabled, baseCurrency, defaultRiskPct: parseFloat(defaultRiskPct) || 0, defaultStopLossPips: parseFloat(defaultStopLossPips) || 0, trades: [], rules: [], checkins: {} }, historySource === 'live' ? { trades: [], cashMovements: [] } : importPreview, setImportProgress, { liveLinkId: historySource === 'live' && live.snapshot ? live.link?.id : null });
    if (!created) { setCreating(false); setImportingTrades(false); }
  };
  // Desktop page (shell v2): the create form as a full page; the type can be switched later in Settings, so no type confirm.
  if (page) return <CreateAccountPage welcome={welcome} displayName={displayName} takenNames={takenNames} limitReached={limitReached} currencies={ACCOUNT_CURRENCIES} moneyShort={fmtMoneyShort} symbol={currencySymbol} allowImport={allowImport} creating={creating}
    canCreate={!creating && !!name.trim() && !!baseCurrency && !importError} onCreate={create} onCancel={welcome ? null : onClose} onImportFile={pickImportFile} liveSync={liveSync}
    importState={{fileName:importFile?.name || "", summary:importPreview.trades?.length ? `${importPreview.trades.length} trades${importPreview.cashMovements?.length ? ` and ${importPreview.cashMovements.length} cash movements` : ""} will import` : "", error:importError, progress:importingTrades ? importProgress : null}}
    draft={{type:workspaceKind === WORKSPACE_TYPES.MULTI_BALANCE ? 'multi' : 'single', setType:(value) => setWorkspaceKind(value === 'multi' ? WORKSPACE_TYPES.MULTI_BALANCE : WORKSPACE_TYPES.STANDARD), name, setName, baseCurrency, setBaseCurrency, base:accountBase, balance, setBalance:setStartingBalance, breakevenCap, setBreakevenCap, commission:defaultCommission, setCommission:setDefaultCommission, positionOn:positionSizeEnabled, setPositionOn:setPositionSizeEnabled, risk:defaultRiskPct, setRisk:setDefaultRiskPct, stopLoss:defaultStopLossPips, setStopLoss:setDefaultStopLossPips}}/>;
  const [isPhone] = useState(() => window.matchMedia(MOBILE_MEDIA).matches);
  const phone = isPhone && window.matchMedia(MOBILE_MEDIA).matches;
  if (phone) return (
    <Modal navKey="new-workspace" title="New account" className="tj-nw-modal" centered wide onClose={onClose}>
      <MobileNewWorkspace currencies={ACCOUNT_CURRENCIES} allowImport={allowImport} moneyShort={fmtMoneyShort} symbol={currencySymbol} onClose={onClose} onCreate={create} onImportFile={pickImportFile} liveSync={liveSync}
        importState={{fileName:importFile?.name || "", summary:importPreview.trades?.length ? `${importPreview.trades.length} trades${importPreview.cashMovements?.length ? ` and ${importPreview.cashMovements.length} cash movements` : ""} will import` : "", error:importError, progress:importingTrades ? importProgress : null}}
        draft={{type:workspaceKind, setType:setWorkspaceKind, name, setName, baseCurrency, setBaseCurrency, base:accountBase, balance, setBalance:setStartingBalance, breakevenCap, setBreakevenCap, commission:defaultCommission, setCommission:setDefaultCommission, positionOn:positionSizeEnabled, setPositionOn:setPositionSizeEnabled, risk:defaultRiskPct, setRisk:setDefaultRiskPct, stopLoss:defaultStopLossPips, setStopLoss:setDefaultStopLossPips, monthlyGoal:monthlyGoalPct, setMonthlyGoal:setMonthlyGoalPercentage, yearlyGoal:yearlyGoalPct, setYearlyGoal:setYearlyGoalPercentage, dailyLoss:dailyLossLimitPct, setDailyLoss:setDailyLossLimitPct, monthlyLoss:monthlyLossLimitPct, setMonthlyLoss:setMonthlyLossLimitPct, creating, touched:!!(name.trim() || baseCurrency || Number(balance) || Number(breakevenCap) || Number(defaultCommission) || importFile)}}
      />
    </Modal>
  );
  const closePanel = () => { if (!panelOpen) return; setPanelOpen(false); window.setTimeout(onClose, 420); };
  const canCreate = !creating && !!name.trim() && !!baseCurrency && !importError;
  return (
    <Modal title={<span className="tj-symbol-title"><Briefcase size={18}/>Create new account</span>} onClose={closePanel} className="tj-new-workspace-panel tj-account-settings-hub-modal tj-account-panel-modal" entryPanel entryPanelOpen={panelOpen} entryPanelPosition={tradePanelPosition} entryPanelBehavior={tradePanelBehavior} entryPanelUserId={userId ? `${userId}:workspace` : 'workspace'} entryPanelWidth={640}>
      <div className="tj-nwp-hero">
        <div className="tj-nwp-hero-row">
          <span className="tj-nwp-logo"><Briefcase size={22}/></span>
          <div className="tj-nwp-hero-copy"><span>New account</span><h2>Create new account</h2></div>
          <button type="button" className="tj-modal-close sp-close" aria-label="Close" title="Close (Esc)" onClick={closePanel} disabled={creating}><X size={16} strokeWidth={2.4}/></button>
        </div>
        <div className="tj-nwp-live" aria-live="polite">
          <div className="tj-nwp-live-top"><small>Preview</small><div className="tj-nwp-live-bal"><small>Starting balance</small><strong>{fmtMoneyShort(accountBase, baseCurrency)}</strong></div></div>
          <div className={`tj-nwp-live-name ${name.trim() ? "" : "is-empty"}`}>{name.trim() || "Your account name"}</div>
          <div className="tj-nwp-live-meta"><span className="is-accent"><ShieldCheck size={13}/>{workspaceKind === WORKSPACE_TYPES.MULTI_BALANCE ? "Multiple accounts" : "Single account"}</span><span>{baseCurrency || "Currency"}</span></div>
        </div>
      </div>
      <div className="tj-nwp-sections">
        <AccountSettingsSection title="Account type" icon={<Layers size={15}/>} description="Choose how this account works" tone="account">
          <div className="tj-nwp-types" role="radiogroup" aria-label="Account type">
            {[[WORKSPACE_TYPES.STANDARD, "Single", "One trading account with its own trades and settings.", <CreditCard size={18}/>], [WORKSPACE_TYPES.MULTI_BALANCE, "Multiple", "Several accounts managed side by side, each with its own balance.", <Layers size={18}/>]].map(([value, label, text, icon]) => <button type="button" key={value} role="radio" aria-checked={workspaceKind === value} className={`tj-nwp-type ${workspaceKind === value ? "is-on" : ""}`} disabled={creating} onClick={() => setWorkspaceKind(value)}><span className="tj-nwp-type-ck"><Check size={12} strokeWidth={3}/></span><span className="tj-nwp-type-ic">{icon}</span><b>{label}</b><small>{text}</small></button>)}
          </div>
          <div className="tj-nwp-warn" role="note"><AlertTriangle size={18}/><div><b>This can't be changed later</b><span>Once you save, the type is fixed. To switch, create a new account.</span></div></div>
        </AccountSettingsSection>
        <AccountSettingsSection title="Account" icon={<Banknote size={15}/>} tone="account" status={baseCurrency ? baseCurrency : "Currency required"} statusClass={baseCurrency ? 'tj-status-soft' : 'tj-status-warn'}>
          <Field label="Account name"><input className="tj-input" aria-label="Account name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Main account" autoFocus/></Field>
          <div className="tj-grid2">
            <Field label="Starting balance"><input className="tj-input" type="number" min="0" step="0.01" value={balance} onChange={(e) => setStartingBalance(e.target.value)} /></Field>
            <Field label="Currency"><ThemeSelect required className="tj-input" value={baseCurrency} onChange={(e) => setBaseCurrency(e.target.value)}><option value="" disabled>Select a currency</option>{ACCOUNT_CURRENCIES.map((c) => <option key={c.code} value={c.code}>{c.code} — {c.label} ({c.symbol})</option>)}</ThemeSelect></Field>
          </div>
          <div className="tj-nwp-import-zone"><label className="tj-nwp-import-label" aria-label="Import trades (optional)"><input type="file" accept=".html,.htm,.csv,.txt,.tsv" disabled={creating || !allowImport} onChange={async (e) => { await pickImportFile(e.target.files?.[0] || null); e.target.value = ''; }} style={{display:"none"}}/><span><b>Choose a file</b> or drop a CSV</span></label><p className="tj-settings-hint">Import trades (optional)</p></div>
          {importFile && <div className="tj-settings-hint">{importFile.name}{importPreview.trades?.length ? ` · ${importPreview.trades.length} trades${importPreview.cashMovements?.length ? ` and ${importPreview.cashMovements.length} cash movements` : ""} will import` : ""}</div>}
          {importingTrades && <div className="tj-settings-hint tj-import-live"><i className="tj-import-progress" style={{ "--progress": `${importProgress}%` }}>{importProgress}%</i>Importing trades…</div>}
          {importError && <div className="tj-import-error">{importError}</div>}
        </AccountSettingsSection>
        <AccountSettingsSection title="Trade defaults" icon={<BadgeDollarSign size={15}/>} status={`B/E ${fmtMoneyShort(Number(breakevenCap)||0,baseCurrency)} · Fee ${fmtMoneyShort(Number(defaultCommission)||0,baseCurrency)}`}>
          <div className="tj-grid2"><Field label={`Breakeven Cap (${baseCurrency||"Currency"})`}><input type="number" min="0" className="tj-input" value={breakevenCap} onChange={(e) => setBreakevenCap(e.target.value)} /><div className="tj-chip-row"><button type="button" className={`tj-chip ${Number(breakevenCap)===0?"tj-chip-active":""}`} onClick={() => setBreakevenCap(0)}>{fmtMoneyShort(0,baseCurrency)}</button></div></Field><Field label="Default Commission"><input type="number" min="0" className="tj-input" value={defaultCommission} onChange={(e) => setDefaultCommission(e.target.value)} /></Field></div>
        </AccountSettingsSection>
        <AccountSettingsSection title="Position Size Calculator" icon={<DollarSign size={15}/>} enabled={positionSizeEnabled} onEnabledChange={setPositionSizeEnabled}>
          <div className="tj-grid2"><Field label="Default Risk % Per Trade"><input type="number" min="0" step="0.1" className="tj-input" value={defaultRiskPct} onChange={(e) => setDefaultRiskPct(e.target.value)} /></Field><Field label="Default Stop Loss (Pips)"><input type="number" min="0" className="tj-input" value={defaultStopLossPips} placeholder="Optional" onChange={(e) => setDefaultStopLossPips(e.target.value)} /></Field></div>
        </AccountSettingsSection>
        <AccountSettingsSection title="Risk Guardrails" icon={<ShieldCheck size={15}/>} status={dailyLossLimitPct||monthlyLossLimitPct?"Active":"Optional"}>
          <div className="tj-grid4 tj-settings-linked-grid"><LinkedPercentageAmountCards label="Daily Loss Limit" currency={baseCurrency} percentage={dailyLossLimitPct} amount={dailyLimit?Number(dailyLimit.toFixed(2)):""} onPercentageChange={setDailyLossLimitPct} onAmountChange={setDailyLossMoney} /><LinkedPercentageAmountCards label="Monthly Loss Limit" currency={baseCurrency} percentage={monthlyLossLimitPct} amount={monthlyLimit?Number(monthlyLimit.toFixed(2)):""} onPercentageChange={setMonthlyLossLimitPct} onAmountChange={setMonthlyLossMoney} /></div>
        </AccountSettingsSection>
      </div>
      <div className="tj-modal-actions tj-settings-hub-footer">
        <span>{(!name.trim() || !baseCurrency) ? "Name and currency are required." : ""}</span>
        <button className="tj-btn-outline" onClick={closePanel} disabled={creating}>Cancel</button>
        <button className="tj-btn-primary" disabled={!canCreate} onClick={() => setConfirmingType(true)}>{creating?(importingTrades?<><i className="tj-import-progress" style={{"--progress":`${importProgress}%`}}>{importProgress}%</i>Importing trades</>:"Creating…"):importPreview.trades?.length?`Create & import ${importPreview.trades.length} trades`:<><Plus size={14}/>Create account</>}</button>
      </div>
      {confirmingType && createPortal(<div className="tj-nwp-veil" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setConfirmingType(false); }}><div className="tj-nwp-dialog" role="alertdialog" aria-modal="true" aria-labelledby="tj-nwp-dialog-title"><span className="tj-nwp-dialog-ic"><AlertTriangle size={22}/></span><h3 id="tj-nwp-dialog-title">{workspaceKind === WORKSPACE_TYPES.MULTI_BALANCE ? "Create a Multiple account?" : "Create a Single account?"}</h3><p>The account type can't be changed after saving. To switch later, you would create a new account.</p><div className="tj-nwp-dialog-acts"><button type="button" className="tj-btn-outline" autoFocus onClick={() => setConfirmingType(false)}>Go back</button><button type="button" className="tj-btn-primary" onClick={() => { setConfirmingType(false); create(); }}>Create account</button></div></div></div>, document.querySelector('.tj-root') || document.body)}
    </Modal>
  );
}

/* ============================ DAY TRADES MODAL =========================== */

function DayTradesModal({ date, trades, reviews = [], movements = [], account, onClose, onOpenTrade, tradingDays = [], onStepDay }) {
  const phoneSheet = window.matchMedia(MOBILE_MEDIA).matches, dayPosition = tradingDays.indexOf(date);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    const opener = document.activeElement;
    const dialog = document.querySelector('.tj-calendar-day-modal');
    const focusable = () => [...dialog.querySelectorAll('button,[href],input,select,[tabindex="0"]')].filter(element => !element.disabled && element.getClientRects().length);
    (dialog.querySelector('.tj-modal-close') || focusable()[0])?.focus();
    const keydown = event => {
      if(event.key==='Escape') {event.preventDefault();closeRef.current();}
      if(event.key==='Tab') {
        const targets=focusable(),first=targets[0],last=targets.at(-1);
        if(event.shiftKey && document.activeElement===first) {event.preventDefault();last?.focus();}
        else if(!event.shiftKey && document.activeElement===last) {event.preventDefault();first?.focus();}
      }
    };
    document.addEventListener('keydown',keydown);
    return () => {document.removeEventListener('keydown',keydown);requestAnimationFrame(()=>opener?.focus());};
  }, []);
  const dayPnl = trades.reduce((s, t) => s + (Number(t.pnl) || 0), 0);
  const dayR = trades.reduce((s, t) => s + (Number(t.rr) || 0), 0);
  const winningTrades = trades.filter((trade) => Number(trade.pnl) > 0).length;
  const losingTrades = trades.filter((trade) => Number(trade.pnl) < 0).length;
  const dayReturn = Number(account?.balance) ? dayPnl / Number(account.balance) * 100 : null;
  const netCash = netDayCashMovement(movements);
  const [selectedTradeId, setSelectedTradeId] = useState(() => trades[0]?.id || "");
  const [showAllTrades, setShowAllTrades] = useState(false);
  const selectedTrade = trades.find((trade) => trade.id === selectedTradeId) || trades[0];
  const displayedTrades = !phoneSheet && trades.length > 1 && selectedTrade ? [selectedTrade] : trades;
  const compactTradeChoices = trades.slice(0, 4);
  if (selectedTrade && !compactTradeChoices.some(trade => trade.id === selectedTrade.id)) compactTradeChoices[3] = selectedTrade;
  const datedRecords = reviews.map((review) => ({ id: review.id, time: review.time }))
    .sort((a, b) => String(a.time || "99:99").localeCompare(String(b.time || "99:99")));
  const navigation = onStepDay && tradingDays.length > 1 ? <><button type="button" className="tj-icon-btn tj-day-step" aria-label="Previous active day" title="Previous active day" disabled={dayPosition <= 0} onClick={() => onStepDay(tradingDays[dayPosition - 1])}><ChevronLeft size={16}/></button><button type="button" className="tj-icon-btn tj-day-step" aria-label="Next active day" title="Next active day" disabled={dayPosition < 0 || dayPosition >= tradingDays.length - 1} onClick={() => onStepDay(tradingDays[dayPosition + 1])}><ChevronRight size={16}/></button></> : null;
  return (
    <Modal title={<div className="tj-day-date"><small>{new Date(`${date}T12:00:00`).toLocaleDateString(undefined, { weekday: 'long' })}</small><strong>{formatDate(date)}</strong></div>} onClose={onClose} closeLabel="Close day details" className={`tj-calendar-day-modal ${dayPnl < 0 ? "is-day-loss" : "is-day-gain"}`} centered sheet headerActions={navigation}>
      <div className={`tj-daymodal-summary ${trades.length ? (dayPnl < 0 ? "is-loss" : "is-gain") : "is-empty"}`}>
        <div className="tj-day-summary-hero"><strong className={dayPnl >= 0 ? "tj-green" : "tj-red"}>{fmtMoney(dayPnl)}</strong><div><span className="tj-day-count">{trades.length} trade{trades.length !== 1 ? "s" : ""}</span>{movements.length > 0 && <span className="tj-day-count">{movements.length} cash movement{movements.length === 1 ? "" : "s"}</span>}</div></div>
        {trades.length > 0 && <div className="tj-day-stat-grid"><div><small>Return</small><b className={dayPnl >= 0 ? "tj-green" : "tj-red"}>{dayReturn == null ? "—" : `${dayReturn >= 0 ? "+" : ""}${dayReturn.toFixed(2)}%`}</b></div><div><small>Net R</small><b className={dayR >= 0 ? "tj-green" : "tj-red"}>{dayR >= 0 ? "+" : ""}{dayR.toFixed(2)}R</b></div><div><small>Win / loss</small><b><span className="tj-green">{winningTrades}</span> / <span className="tj-red">{losingTrades}</span></b></div></div>}
      </div>
      {movements.length > 0 && <><section className="tj-day-cash-list"><strong>CASH MOVEMENTS</strong>{movements.map((movement) => { const label = movement.type === "deposit" ? "Deposit" : movement.type === "transfer" ? "Transfer to savings" : `Withdrawal from ${movement.source === "savings" ? "savings" : "trading"}`; const tone = movement.type === "deposit" ? "tj-green" : movement.type === "withdrawal" ? "tj-red" : "tj-purple-txt"; return <div key={movement.id} className="tj-day-cash-item"><i className={`tj-day-cash-icon ${tone}`} aria-hidden="true">{movement.type === "deposit" ? <ArrowDownToLine size={18}/> : movement.type === "transfer" ? <Repeat2 size={18}/> : <ArrowUpFromLine size={18}/>}</i><span>{label}{movement.note ? ` · ${movement.note}` : ""}</span><b className={tone}>{movement.type === "deposit" ? "+" : "-"}{fmtMoney(Math.abs(movement.amount)).replace(/^\+/, "")}</b></div>; })}</section><div className="tj-day-net-cash"><span>Net cash movement</span><strong className={netCash>=0?'tj-green':'tj-red'}>{fmtMoney(netCash)}</strong></div></>}
      {datedRecords.length > 0 && <div className="tj-day-record-list">{datedRecords.map((record) => <div className="tj-day-record" key={record.id}><span>{formatTime(record.time)}</span><span>Trade Review</span></div>)}</div>}
      {trades.length > 1 && !phoneSheet && <section className="tj-day-trade-picker" aria-label="Trades for this day"><strong>TRADES · {trades.length}</strong><div className="tj-day-trade-chips" data-scroll-row="true">{(showAllTrades || window.matchMedia(MOBILE_MEDIA).matches ? trades : compactTradeChoices).map(trade => <button type="button" key={trade.id} aria-pressed={trade.id === selectedTrade.id} aria-label={`${formatTime(trade.time)} ${trade.asset} ${fmtMoney(trade.pnl)}`} onClick={() => setSelectedTradeId(trade.id)}><span>{formatTime(trade.time)}</span><b>{trade.asset}</b><b className={trade.pnl >= 0 ? 'tj-green' : 'tj-red'}>{fmtMoney(trade.pnl)}</b></button>)}{trades.length > 4 && !window.matchMedia(MOBILE_MEDIA).matches && <button type="button" className="tj-day-more" aria-expanded={showAllTrades} onClick={() => setShowAllTrades(value => !value)}>{showAllTrades ? 'Show less' : `+${trades.length - 4} more`}</button>}</div></section>}
      <div className="tj-day-trade-list">
        {(trades.length <= 1 || phoneSheet) && <strong className="tj-day-trades-label">TRADES · {trades.length}</strong>}
        {displayedTrades.map((t) => {
          const cls = classify(t.pnl, account.breakevenCap);
          const tags = confluenceLabels(t);
          return <div key={t.id} className={`tj-day-trade tj-day-trade-${cls}`}>
            <div className="tj-day-trade-head">
              <div className="tj-day-trade-identity">
                <strong>{t.asset}</strong>
                <div><span className={t.direction === "BUY" ? "tj-green" : "tj-red"}>{t.direction}</span><span>{t.entrySession || t.session}</span></div>
              </div>
              <div className="tj-day-trade-result">
                <strong className={cls === "be" ? "tj-blue" : t.pnl >= 0 ? "tj-green" : "tj-red"}>{fmtMoney(t.pnl)}</strong>
                {Number(t.rr) !== 0 && Number.isFinite(Number(t.rr)) && <small>{Number(t.rr).toFixed(2)}R</small>}
              </div>
            </div>
            {tags.length > 0 && <div className="tj-day-trade-tags" title={tags.join(" · ")}>{tags.slice(0, 2).join(" · ")}{tags.length > 2 ? ` +${tags.length - 2}` : ""}</div>}
            <div className="tj-day-trade-footer"><div className="tj-day-trade-shots" data-scroll-row="true">{tradeScreenshotItems(t.screenshots).map(({ screenshot, label, key }) => <ImagePreview key={key} src={screenshotSource(screenshot)} media={screenshot} alt={label} />)}{tradeScreenshotItems(t.screenshots).length === 0 && <span className="tj-day-no-shots">No screenshots attached</span>}</div></div>
            <button type="button" className="tj-day-open-log" onClick={()=>onOpenTrade(t)}>Open in Trade Logs <span aria-hidden="true">↗</span></button>
          </div>;
        })}
      </div>
    </Modal>
  );
}

/* ================================ DASHBOARD ============================= */

function FinancialDataCorrection({ issues = [] }) {
  const affected = [...new Set(issues.map(item => `${item.recordType} ${item.recordId}`))];
  return <section className="tj-load-error-card tj-financial-data-error" role="alert">
    <AlertTriangle size={24}/>
    <strong>Financial data needs correction</strong>
    <span>{financialValidationMessage(issues)}</span>
    {affected.length > 1 && <small>{affected.slice(0, 3).join(', ')}{affected.length > 3 ? ` and ${affected.length - 3} more` : ''}</small>}
    <span>Financial totals, savings transfers, risk decisions, and challenges are paused until the affected record is corrected.</span>
  </section>;
}

/* Desktop Dashboard v2 (desktopDashboard.css, dd- classes). Phones use
   MobileDashboardV6 without mounting the desktop chart tree in the background. */
const ddMoneyParts = (value, currency) => {
  const parts = new Intl.NumberFormat(undefined, { minimumFractionDigits:2, maximumFractionDigits:2 }).formatToParts(Math.abs(Number(value) || 0));
  const at = parts.findIndex((part) => part.type === "decimal");
  return { sign:Number(value) < 0 ? "−" : "", symbol:currencySymbol(currency), whole:parts.slice(0, at < 0 ? parts.length : at).map((part) => part.value).join(""), cents:at < 0 ? "" : parts.slice(at).map((part) => part.value).join("") };
};
// Mirrors the supplied desktop Dashboard mockup: 900ms, cubic ease-out, counting from zero.
function useDashboardBalanceCountUp(target, duration = 900) {
  const [shown, setShown] = useState(0);
  useEffect(() => {
    const finalValue = Number(target) || 0;
    let frame = 0;
    const started = performance.now();
    const tick = (now) => {
      const progress = Math.min(1, (now - started) / duration);
      setShown(finalValue * (1 - Math.pow(1 - progress, 3)));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    setShown(0);
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, duration]);
  return shown;
}
// The counting balance lives in its own small component, so each animation frame redraws only the number,
// not the whole page with its charts (that made pages stutter while they opened).
function DdMoneyCount({ value, currency }) {
  const parts = ddMoneyParts(useDashboardBalanceCountUp(value), currency);
  return <>{parts.sign}{parts.symbol}{parts.whole}<span>{parts.cents}</span></>;
}

const ddSigned = (value, currency) => `${Number(value) < 0 ? "−" : "+"}${currencySymbol(currency)}${Math.abs(Number(value) || 0).toLocaleString(undefined, { minimumFractionDigits:2, maximumFractionDigits:2 })}`;
const ddGroup = (trades, key) => Object.values(trades.reduce((groups, trade) => { const name = key(trade); if (!name) return groups; const group = groups[name] || (groups[name] = { name, count:0, wins:0, pnl:0 }); group.count += 1; group.pnl += Number(trade.pnl) || 0; if ((Number(trade.pnl) || 0) > 0) group.wins += 1; return groups; }, {})).sort((a, b) => b.pnl - a.pnl);

// Dashboard v2 calendar: the same day, cash-movement and week figures as AttachedPnlCalendar,
// drawn as the mockup's tiles (P&L along the bottom, week column on the right).
function DdCalendar({ account, monthCursor, setMonthCursor, onDayClick, balances = [], selectedBalanceId = "", onSelectBalance }) {
  const year = monthCursor.getFullYear(), month = monthCursor.getMonth();
  const monthKey = `${year}-${String(month + 1).padStart(2, "0")}`;
  const byDay = groupByDay(account.trades, account.breakevenCap);
  (account.financeMovements || []).forEach((movement) => {
    if (!movement.date) return;
    const item = byDay[movement.date] || { pnl:0, count:0, cls:"be" };
    item.cash = (item.cash || 0) + financeTradingImpact(movement);
    item.cashCount = (item.cashCount || 0) + 1;
    byDay[movement.date] = item;
  });
  const weeks = buildMonthGrid(year, month, byDay);
  const monthStats = computeStats(account.trades.filter((trade) => trade.date?.slice(0, 7) === monthKey), account.breakevenCap);
  const snapshots = computeWeeklyBreakdown(account.trades, year, month, account.breakevenCap);
  const monthMax = Math.max(1, ...weeks.flat().filter((cell) => cell?.count).map((cell) => Math.abs(cell.pnl)));
  const today = todayISO();
  const short = (value) => `${Number(value) < 0 ? "−" : "+"}${currencySymbol(account.baseCurrency)}${Math.abs(Math.round(Number(value) || 0)).toLocaleString()}`;
  return <>
    <div className="dd-cal-head">
      <div className="dd-cal-nav">
        <button type="button" className="dd-icon-btn" aria-label="Previous month" onClick={() => setMonthCursor(new Date(year, month - 1, 1))}><ChevronLeft size={14} strokeWidth={2.6}/></button>
        <h3>{MONTH_NAMES[month]} {year}</h3>
        <button type="button" className="dd-icon-btn" aria-label="Next month" onClick={() => setMonthCursor(new Date(year, month + 1, 1))}><ChevronRight size={14} strokeWidth={2.6}/></button>
        <button type="button" className="dd-chip-btn" onClick={() => setMonthCursor(new Date(new Date().getFullYear(), new Date().getMonth(), 1))}>This month</button>
        {balances.length > 1 && <ThemeSelect value={selectedBalanceId} onChange={(event) => onSelectBalance?.(event.target.value)} label="Calendar account" variant="calendar-account"><option value="">All accounts</option>{balances.map((balance) => <option key={balance.id} value={balance.id}>{balance.name}{challengeTagLabel(balance.id)}</option>)}</ThemeSelect>}
      </div>
      <div className="dd-cal-stats">
        <span className="dd-label">Month net<b className={`dd-num ${monthStats.netPnl > 0 ? "is-gain" : monthStats.netPnl < 0 ? "is-loss" : ""}`}>{ddSigned(monthStats.netPnl, account.baseCurrency)}</b></span>
        <span className="dd-label">Active days<b className="dd-num">{monthStats.dayClasses.length}</b></span>
        <div className="dd-wl"><div><b className="is-gain">{monthStats.wins}</b>Wins</div><div><b className="is-loss">{monthStats.losses}</b>Losses</div><div><b>{monthStats.be}</b>B/E</div></div>
      </div>
    </div>
    <div className="dd-cal" role="grid" aria-label={`${MONTH_NAMES[month]} ${year} calendar`}>
      {displayWeekdays().map((day) => <div className="dd-dow" key={day} role="columnheader">{day}</div>)}
      <div className="dd-dow" role="columnheader">Week</div>
      {weeks.map((week, weekIndex) => <React.Fragment key={`week-${weekIndex}`}>
        {week.map((cell, dayIndex) => {
          if (!cell) return <div className="dd-day is-empty" key={`empty-${weekIndex}-${dayIndex}`} aria-hidden="true"/>;
          const traded = cell.count > 0, cash = cell.cashCount > 0;
          const tone = traded ? (cell.cls === "win" ? "is-win" : cell.cls === "loss" ? "is-loss" : "is-be") : cash ? "is-cash" : "";
          const strength = traded ? Math.round((.13 + .37 * Math.abs(cell.pnl) / monthMax) * 100) : 0;
          return <button type="button" key={cell.iso} className={`dd-day ${tone} ${cell.iso === today ? "is-today" : ""}`} style={traded && cell.cls !== "be" ? {"--dd-tint":`${strength}%`} : undefined} disabled={!traded && !cash} onClick={() => (traded || cash) && onDayClick(cell.iso)} aria-label={`${cell.iso}${traded ? `, ${cell.count} trade${cell.count === 1 ? "" : "s"}, ${fmtMoney(cell.pnl)}` : ", no trades"}${cash ? `, ${cell.cashCount} cash movement${cell.cashCount === 1 ? "" : "s"}, ${fmtMoney(cell.cash)}` : ""}`}>
            {cell.day}
            {traded ? <span className="dd-day-value"><span className="dd-num">{short(cell.pnl)}</span><em>{cell.count}</em></span> : cash ? <span className="dd-day-value"><span className="dd-num">{short(cell.cash)}</span><em aria-label="Cash movement">↔</em></span> : null}
          </button>;
        })}
        {(() => { const snapshot = snapshots[weekIndex]; const percent = account.balance ? snapshot.pnl / account.balance * 100 : 0; const upcoming = !snapshot.count && week.every((cell) => !cell || cell.iso > today); const percentLabel = snapshot.count ? formatAccountBasePercent(percent) : upcoming ? "—" : "0.00%"; return <div key={`wk-${weekIndex}`} className={`dd-week ${snapshot.count ? snapshot.pnl >= 0 ? "is-win" : "is-loss" : ""}`}>Week {weekIndex + 1}<b className="dd-num" title={percentLabel}>{percentLabel}</b>{snapshot.count ? `${snapshot.count}d · ${snapshot.winRate.toFixed(0)}% win` : upcoming ? "Upcoming" : "Quiet week"}</div>; })()}
      </React.Fragment>)}
    </div>
  </>;
}

function DesktopDashboardV2({ onOpenChallenge, account, stats, monthCursor, setMonthCursor, onDayClick, guardrails, challenge, userId, balances = [], selectedBalanceId = "", onSelectBalance, onViewTrades }) {
  const [range, setRange] = useState("all");
  const [view, setView] = useState("recent");
  const currency = account.baseCurrency;
  const money = (value) => fmtMoney(value, currency);
  const signed = (value) => ddSigned(value, currency);
  const closed = closedTrades(account.trades);
  const liveBalance = financeTotals(account).tradingBalance;
  const allTimeReturn = account.balance ? (stats.netPnl / account.balance) * 100 : 0;
  // Balance from trades: the starting balance plus each day's closed P&L.
  const byDay = useMemo(() => { const days = {}; for (const trade of closed) { const date = trade.closeDate || trade.date; if (!date) continue; days[date] = (days[date] || 0) + (Number(trade.pnl) || 0); } return Object.keys(days).sort().map((date) => ({ date, pnl:days[date] })); }, [account.trades]);
  const curve = useMemo(() => { let running = Number(account.balance) || 0; return [{ date:null, label:"Start", balance:running }, ...byDay.map((day) => { running += day.pnl; return { date:day.date, label:new Date(`${day.date}T00:00:00`).toLocaleDateString(undefined, { month:"short", day:"numeric" }), balance:+running.toFixed(2) }; })]; }, [byDay, account.balance]);
  const rangedCurve = useMemo(() => {
    if (range === "all" || curve.length < 3) return curve;
    const last = new Date(`${curve.at(-1).date}T00:00:00`), cutoff = new Date(last); cutoff.setDate(cutoff.getDate() - (range === "1w" ? 7 : 30));
    const iso = cutoff.toISOString().slice(0, 10), start = curve.findIndex((point) => point.date && point.date >= iso);
    return start <= 0 ? curve : [{ ...curve[start - 1], label:"Start" }, ...curve.slice(start)];
  }, [curve, range]);
  // Challenges: per-account challenges, or the workspace challenge.
  const accountChallenges = activeBalances(account).filter((balance) => balance.challengeEnabled && Number(balance.startingBalance) > 0);
  const workspaceChallenge = !accountChallenges.length && isChallengeEnabled(account);
  const plan = workspaceChallenge ? buildChallengePlan(challengeStartingBalance(challenge?.state, account), challenge?.state?.automation?.mode || "risk", challenge?.state?.automation?.levelCount, challenge?.state?.automation?.rewardRatio, challenge?.state?.automation) : [];
  const levels = plan.length || 30;
  const passed = workspaceChallenge && !challenge?.loading ? Object.values(challenge?.state?.statuses || {}).filter((status) => status === "Pass").length : 0;
  const activeLevel = clamp(Number(challenge?.state?.activeLevel) || 1, 1, levels);
  const nextRisk = passed === levels ? null : plan[activeLevel - 1]?.risk;
  // KPIs
  const grossProfit = closed.reduce((sum, trade) => sum + Math.max(0, Number(trade.pnl) || 0), 0);
  const grossLoss = closed.reduce((sum, trade) => sum + Math.max(0, -(Number(trade.pnl) || 0)), 0);
  const days = stats.dayClasses || [];
  const recentDays = days.slice(-13);
  const dayMax = Math.max(1, ...recentDays.map((day) => Math.abs(day.pnl)));
  const greenDays = days.filter((day) => day.cls === "win").length, redDays = days.filter((day) => day.cls === "loss").length;
  const ring = 2 * Math.PI * 26;
  const scoreTone = stats.thunderScore >= 70 ? "is-gain" : stats.thunderScore >= 40 ? "is-warn" : "is-loss";
  const radarData = [{ metric:"Win rate", value:stats.winRate }, { metric:"PF", value:norm(stats.profitFactor, 5) }, { metric:"Avg W/L", value:norm(stats.avgWinLoss, 3) }, { metric:"Consistency", value:stats.consistency }, { metric:"Recovery", value:stats.recovery }];
  // Performance flow
  const recent = [...closed].sort((a, b) => `${b.closeDate || b.date} ${b.closeTime || b.time || ""}`.localeCompare(`${a.closeDate || a.date} ${a.closeTime || a.time || ""}`)).slice(0, 8);
  const recentNet = recent.reduce((sum, trade) => sum + (Number(trade.pnl) || 0), 0);
  const lastSix = recent.slice(0, 6), lastSixPnl = lastSix.reduce((sum, trade) => sum + (Number(trade.pnl) || 0), 0);
  const beforeLastSix = Number(account.balance) + stats.netPnl - lastSixPnl;
  const lastSixPct = beforeLastSix ? lastSixPnl / beforeLastSix * 100 : 0;
  const best = closed.reduce((top, trade) => !top || trade.pnl > top.pnl ? trade : top, null);
  const worst = closed.reduce((low, trade) => !low || trade.pnl < low.pnl ? trade : low, null);
  const shortDate = (trade) => trade ? new Date(`${trade.closeDate || trade.date}T00:00:00`).toLocaleDateString(undefined, { month:"short", day:"numeric" }) : "";
  // Daily bars: the last 30 trading days.
  const daily = days.slice(-30).map((day) => ({ date:new Date(`${day.date}T00:00:00`).toLocaleDateString(undefined, { month:"short", day:"numeric" }), pnl:+day.pnl.toFixed(2), cls:day.cls }));
  // Where the edge is: all closed trades by session and by side.
  const sessions = ddGroup(closed, (trade) => normalizeSession(trade.entrySession || trade.session) || null);
  const sides = ddGroup(closed, (trade) => trade.direction === "SELL" ? "SELL" : trade.direction === "BUY" ? "BUY" : null);
  const edgeMax = Math.max(1, ...[...sessions, ...sides].map((group) => Math.abs(group.pnl)));
  const allLosing = [...sides, ...sessions].find((group) => group.count >= 3 && group.wins === 0);
  const edgeRows = (groups) => groups.map((group) => <div className="dd-edge-row" key={group.name}><b>{group.name}<small>{group.count} trade{group.count === 1 ? "" : "s"}</small></b><div className="dd-edge-track"><span aria-hidden="true"/><i data-chart-fill="horizontal" className={group.pnl >= 0 ? "is-gain" : "is-loss"} style={{width:`${Math.abs(group.pnl) / edgeMax * 50}%`}}/></div><b className={`dd-num ${group.pnl >= 0 ? "is-gain" : "is-loss"}`}>{signed(group.pnl)}</b></div>);
  const chartTip = (metric) => <Tooltip isAnimationActive={false} content={<CompactChartTooltip metric={metric} neutral={metric === "Balance"}/>}/>;
  return <div className="tj-reference-dashboard dd-dashboard" onPointerMoveCapture={followAnalyticsPointer}>
    {guardrails?.tradeEntryLocked && <AccountGuardrailsPanel account={account} guardrails={guardrails} stats={stats} periodDate={monthCursor}/>}
    <div className="dd-grid dd-g2" style={{"--i":1}}>
      <section className="dd-card dd-hero">
        <div className="dd-row"><span className="dd-label">Live balance</span><div className="dd-seg" role="group" aria-label="Balance range">{[["1w","1W"],["1m","1M"],["all","All"]].map(([value, label]) => <button key={value} type="button" aria-pressed={range === value} onClick={() => setRange(value)}>{label}</button>)}</div></div>
        <div className="dd-big dd-num"><DdMoneyCount value={liveBalance} currency={currency}/></div>
        <div className="dd-row dd-row-start"><span className={`dd-pill ${stats.netPnl >= 0 ? "is-gain" : "is-loss"} dd-num`}><svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" style={stats.netPnl < 0 ? {transform:"rotate(180deg)"} : undefined}><path d="M12 5l8 12H4z"/></svg>{signed(stats.netPnl)} · {formatAccountBasePercent(allTimeReturn)} all-time</span><span className="dd-label">Started at {money(account.balance).replace(/^\+/, "")}</span></div>
        <div className="dd-chart dd-chart-hero">{rangedCurve.length > 1 ? <ResponsiveContainer width="100%" height="100%" minHeight={240} debounce={100}><AreaChart data={rangedCurve} margin={{ top:10, right:8, bottom:0, left:0 }}><defs><linearGradient id="ddBalance" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="var(--accent)" stopOpacity={.3}/><stop offset="100%" stopColor="var(--accent)" stopOpacity={0}/></linearGradient></defs><CartesianGrid stroke="var(--border)" strokeDasharray="3 5" vertical={false}/><XAxis dataKey="label" tick={{ fill:"var(--muted)", fontSize:12 }} minTickGap={40} interval="preserveStartEnd" axisLine={false} tickLine={false}/><YAxis width={56} tick={{ fill:"var(--muted)", fontSize:12 }} axisLine={false} tickLine={false} domain={["auto", "auto"]} tickFormatter={(value) => `${currencySymbol(currency)}${Math.round(value).toLocaleString()}`}/>{chartTip("Balance")}<Area {...getChartAnimation("line")} type="monotone" dataKey="balance" stroke="var(--accent)" fill="url(#ddBalance)" strokeWidth={2.6} dot={false} activeDot={{ r:5.5, fill:"var(--surface)", stroke:"var(--accent)", strokeWidth:2.6 }}/></AreaChart></ResponsiveContainer> : <p className="dd-empty">Your balance curve starts with your first closed trade.</p>}</div>
      </section>
      <div className="dd-col">
        <section className="dd-card dd-pad dd-challenges">
          <div className="dd-row"><h3>Challenges</h3><span className={`dd-pill ${accountChallenges.length || workspaceChallenge ? "is-gain" : "is-muted"}`}>{accountChallenges.length || workspaceChallenge ? "Active" : "Off"}</span></div>
          <div className="dd-challenge-list">
            {accountChallenges.map((balance) => <AccountChallengeDashboardPanel key={balance.id} balance={balance} trades={account.trades} userId={userId} workspace={account} onOpen={onOpenChallenge}/>)}
            {workspaceChallenge && <DashboardChallengeRow name={account.name} mode={challenge?.state?.automation?.mode || account.challengeMode || "risk"} complete={passed === levels} loading={challenge?.loading} passed={passed} total={levels} level={activeLevel} nextRisk={nextRisk == null ? null : money(nextRisk)} onOpen={onOpenChallenge}/>}
            {!accountChallenges.length && !workspaceChallenge && <div className="dd-empty dd-empty-start"><p>No active challenge.</p><button type="button" className="tj-btn-primary" onClick={() => window.dispatchEvent(new CustomEvent("aaicorefx:open-challenge"))}>Start a challenge</button></div>}
            {workspaceChallenge && !challenge?.loading && (() => { const money = challengeMoney(challenge?.state, account); return money && money.depositsAfterStart > 0 ? <p className="dd-challenge-deposit"><span>Total deposited</span><b>{fmtMoney(money.totalDeposited, currency).replace(/^\+/, "")}</b><em className={money.netProfit >= 0 ? "is-gain" : "is-loss"}>Net {money.netProfit >= 0 ? "+" : "−"}{fmtMoney(Math.abs(money.netProfit), currency).replace(/^\+/, "")}</em></p> : null; })()}
          </div>
        </section>
        <section className="dd-card dd-pad dd-score-card">
          <div className="dd-head"><div><h3>Core Score</h3><p>Consistency, recovery, payoff.</p></div><div className={`dd-score ${scoreTone}`}>{stats.thunderScore}</div></div>
          <div className="dd-radar-row">
            <div className="dd-radar"><ResponsiveContainer width="100%" height={190}><RadarChart data={radarData} outerRadius="78%"><PolarGrid stroke="var(--border)"/><PolarAngleAxis dataKey="metric" tick={false}/><Radar {...getChartAnimation("line")} dataKey="value" stroke="var(--accent)" fill="var(--accent)" fillOpacity={.2} strokeWidth={2.2} dot={{ r:3.5, fill:"var(--surface)", stroke:"var(--accent)", strokeWidth:2 }}/></RadarChart></ResponsiveContainer></div>
            <div className="dd-legend">
              <div>Win rate<b className="dd-num">{stats.winRate.toFixed(0)}%</b></div>
              <div>Profit factor<b className="dd-num">{formatRatio(stats.profitFactor)}</b></div>
              <div>Avg win/loss<b className="dd-num">{stats.avgLoss ? formatRatio(stats.avgWinLoss) : "—"}</b></div>
              <div>Consistency<b className="dd-num">{stats.consistency.toFixed(0)}</b></div>
              <div>Recovery<b className="dd-num">{stats.recovery.toFixed(0)}%</b></div>
            </div>
          </div>
        </section>
      </div>
    </div>
    <div className="dd-kpis" style={{"--i":2}}>
      <section className="dd-card dd-kpi">
        <div className="dd-kpi-top">Profit factor<span className={`dd-pill ${stats.profitFactor >= 1.5 ? "is-gain" : "is-warn"}`}>{stats.profitFactor >= 1.5 ? "Healthy" : "Needs work"}</span></div>
        <div className="dd-kpi-value dd-num">{formatRatio(stats.profitFactor)}</div>
        <div className="dd-split" aria-hidden="true"><i className="is-gain" style={{flex:grossProfit || 1}}/><i className="is-loss" style={{flex:grossLoss || (grossProfit ? 0 : 1)}}/></div>
        <div className="dd-kpi-foot"><span className="is-gain dd-num">{signed(grossProfit)}</span><span className="is-loss dd-num">{signed(-grossLoss)}</span></div>
        <div className="dd-kpi-foot dd-kpi-foot-tight"><span>Recovery <b>{stats.recovery.toFixed(0)}%</b></span><span>Core score <b>{stats.thunderScore}</b></span></div>
      </section>
      <section className="dd-card dd-kpi">
        <div className="dd-kpi-top">Day win %<span className="dd-pill is-muted">{days.length} day{days.length === 1 ? "" : "s"}</span></div>
        <div className={`dd-kpi-value dd-num ${stats.dayWinRate >= 50 ? "is-gain" : "is-warn"}`}>{stats.dayWinRate.toFixed(2)}%</div>
        <div className="dd-days" aria-hidden="true">{recentDays.length ? recentDays.map((day) => <i key={day.date} className={day.cls === "win" ? "is-gain" : day.cls === "loss" ? "is-loss" : "is-flat"} style={{height:`${Math.max(22, Math.min(100, Math.abs(day.pnl) / dayMax * 100))}%`}}/>) : null}</div>
        <div className="dd-kpi-foot"><span><b>{greenDays}</b> green</span><span><b>{redDays}</b> red days</span></div>
      </section>
      <section className="dd-card dd-kpi">
        <div className="dd-kpi-top">Win rate<span className="dd-pill is-muted">{stats.total} total</span></div>
        <div className="dd-donut-row"><svg data-chart-ring width="84" height="84" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="26" fill="none" className="dd-donut-track" strokeWidth="8"/>{stats.winRate > 0 && <circle cx="32" cy="32" r="26" fill="none" className="dd-donut-value" strokeWidth="8" strokeLinecap="round" strokeDasharray={`${Math.max(0, ring * stats.winRate / 100 - 3)} ${ring}`} transform="rotate(-90 32 32)"/>}</svg><div><div className="dd-kpi-value dd-num">{stats.winRate.toFixed(2)}%</div><div className="dd-label"><span className="is-gain">{stats.wins} wins</span> · <span className="is-loss">{stats.losses} losses</span></div></div></div>
      </section>
      <section className="dd-card dd-kpi">
        <div className="dd-kpi-top">Avg win / loss<span className={`dd-pill ${stats.avgWinLoss >= 1.5 ? "is-gain" : "is-muted"}`}>{stats.avgWinLoss >= 1.5 ? "Strong" : "Building"}</span></div>
        <div className="dd-kpi-value dd-num">{stats.avgLoss ? formatRatio(stats.avgWinLoss) : "—"}</div>
        <div className="dd-payoff">
          <div><div className="dd-bar"><i data-chart-fill="horizontal" className="is-gain" style={{width:`${stats.avgWin >= stats.avgLoss ? 100 : (stats.avgLoss ? stats.avgWin / stats.avgLoss * 100 : 0)}%`}}/></div><small className="is-gain dd-num">{signed(stats.avgWin)}</small></div>
          <div><div className="dd-bar"><i data-chart-fill="horizontal" className="is-loss" style={{width:`${stats.avgLoss >= stats.avgWin ? 100 : (stats.avgWin ? stats.avgLoss / stats.avgWin * 100 : 0)}%`}}/></div><small className="is-loss dd-num">{signed(-stats.avgLoss)}</small></div>
        </div>
        <div className="dd-kpi-foot"><span>Best run <b>{stats.bestWinStreak}W</b></span><span>Max loss run <b>{stats.bestLossStreak}L</b></span></div>
      </section>
    </div>
    <div className="dd-grid dd-g3" style={{"--i":3}}>
      <section className="dd-card dd-pad dd-calendar">
        <DdCalendar account={account} monthCursor={monthCursor} setMonthCursor={setMonthCursor} onDayClick={onDayClick} balances={balances} selectedBalanceId={selectedBalanceId} onSelectBalance={onSelectBalance}/>
      </section>
      <section className="dd-card dd-pad dd-flow">
        <div className="dd-row"><h3>Performance Flow</h3><div className="dd-seg" role="tablist" aria-label="Performance view"><button type="button" role="tab" aria-selected={view === "recent"} aria-pressed={view === "recent"} onClick={() => setView("recent")}>Recent Trades</button><button type="button" role="tab" aria-selected={view === "flow"} aria-pressed={view === "flow"} onClick={() => setView("flow")}>Performance Flow</button></div></div>
        {view === "recent" ? <>
          <div className="dd-table" role="table" aria-label="Recent closed trades">
            <div className="dd-th" role="row"><span role="columnheader">Close date</span><span role="columnheader">Instrument</span><span role="columnheader">Side</span><span role="columnheader">Session</span><span role="columnheader" className="dd-right">Net P&amp;L</span></div>
            {recent.length ? recent.map((trade) => <div className="dd-tr" role="row" key={trade.id}><span className="dd-num" role="cell">{formatDate(trade.closeDate || trade.date)}<small>{formatTime(trade.closeTime || trade.time)}</small></span><b role="cell">{trade.asset}</b><span role="cell"><span className={`dd-side ${trade.direction === "SELL" ? "is-sell" : "is-buy"}`}>{trade.direction}</span></span><span role="cell">{trade.entrySession || trade.session || "—"}</span><b role="cell" className={`dd-right dd-num ${trade.pnl >= 0 ? "is-gain" : "is-loss"}`}>{signed(trade.pnl)}</b></div>) : <p className="dd-empty">No closed trades yet. Your newest close will appear here.</p>}
          </div>
          <div className="dd-foot"><span>Last {recent.length} close{recent.length === 1 ? "" : "s"} · net <b className={`dd-num ${recentNet >= 0 ? "is-gain" : "is-loss"}`}>{signed(recentNet)}</b></span><button type="button" onClick={onViewTrades}>View all trades →</button></div>
        </> : <>
          <div className="dd-tiles">
            <div className="dd-tile"><small>Last {lastSix.length} closes</small><b className={`dd-num ${lastSixPct >= 0 ? "is-gain" : "is-loss"}`}>{lastSixPct >= 0 ? "+" : "−"}{Math.abs(lastSixPct).toFixed(2)}%</b><span className="dd-label dd-num">{signed(lastSixPnl)}</span></div>
            <div className="dd-tile"><small>Current streak</small><b className={stats.streakType === "loss" ? "is-loss" : "is-gain"}>{stats.streak ? `${stats.streakType === "loss" ? "−" : "+"}${stats.streak}` : "—"}</b><span className="dd-label">{recent.filter((trade) => trade.pnl > 0).length} of {recent.length} closes green</span></div>
            <div className="dd-tile"><small>Largest win</small><b className="is-gain dd-num">{best && best.pnl > 0 ? signed(best.pnl) : "—"}</b><span className="dd-label">{best && best.pnl > 0 ? `${best.asset} · ${shortDate(best)}` : "No wins yet"}</span></div>
            <div className="dd-tile"><small>Largest loss</small><b className="is-loss dd-num">{worst && worst.pnl < 0 ? signed(worst.pnl) : "—"}</b><span className="dd-label">{worst && worst.pnl < 0 ? `${worst.asset} · ${shortDate(worst)}` : "No losses yet"}</span></div>
          </div>
          <div className="dd-chart dd-chart-flow">{curve.length > 1 && <ResponsiveContainer width="100%" height={150} debounce={100}><AreaChart data={curve} margin={{ top:8, right:6, bottom:0, left:0 }}><defs><linearGradient id="ddFlow" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="var(--accent)" stopOpacity={.28}/><stop offset="100%" stopColor="var(--accent)" stopOpacity={0}/></linearGradient></defs><CartesianGrid stroke="var(--border)" strokeDasharray="3 5" vertical={false}/><XAxis dataKey="label" tick={{ fill:"var(--muted)", fontSize:12 }} minTickGap={50} interval="preserveStartEnd" axisLine={false} tickLine={false}/><YAxis hide domain={["auto", "auto"]}/>{chartTip("Balance")}<Area {...getChartAnimation("line")} type="monotone" dataKey="balance" stroke="var(--accent)" fill="url(#ddFlow)" strokeWidth={2.4} dot={false}/></AreaChart></ResponsiveContainer>}</div>
          <div>{recent.slice(0, 2).map((trade) => <div className="dd-tr2" key={trade.id}><span><b>{trade.asset}</b><small>{trade.direction} · {trade.entrySession || trade.session || "—"} · {shortDate(trade)}</small></span><b className={`dd-num ${trade.pnl >= 0 ? "is-gain" : "is-loss"}`}>{signed(trade.pnl)}</b></div>)}</div>
        </>}
      </section>
    </div>
    <div className="dd-grid dd-g5" style={{"--i":4}}>
      <section className="dd-card dd-pad">
        <div className="dd-head"><div><h3>Net Daily P&amp;L</h3><p>Green and red daily closes, day by day.</p></div><span className="dd-pill is-muted">{daily.length === days.length ? `${days.length} trading day${days.length === 1 ? "" : "s"}` : `Last ${daily.length} trading days`}</span></div>
        <div className="dd-chart dd-chart-daily">{daily.length ? <ResponsiveContainer width="100%" height={250} debounce={100}><BarChart data={daily} margin={{ top:12, right:0, bottom:0, left:0 }}><CartesianGrid stroke="var(--border)" strokeDasharray="3 5" vertical={false}/><XAxis dataKey="date" tick={{ fill:"var(--muted)", fontSize:12 }} minTickGap={24} interval="preserveStartEnd" axisLine={false} tickLine={false}/><YAxis width={56} tick={{ fill:"var(--muted)", fontSize:12 }} axisLine={false} tickLine={false} tickFormatter={(value) => `${value < 0 ? "−" : ""}${currencySymbol(currency)}${Math.abs(Math.round(value)).toLocaleString()}`}/>{chartTip("Net P&L")}<ReferenceLine y={0} stroke="var(--border)"/><Bar {...getChartAnimation("bar")} dataKey="pnl" radius={[7, 7, 7, 7]} maxBarSize={44}>{daily.map((day, index) => <Cell key={index} fill={day.cls === "loss" ? "var(--loss)" : day.cls === "be" ? "var(--muted)" : "var(--tj-green)"} fillOpacity={.88}/>)}</Bar></BarChart></ResponsiveContainer> : <p className="dd-empty">Daily results appear after your first closed trade.</p>}</div>
      </section>
      <section className="dd-card dd-pad">
        <div className="dd-head"><div><h3>Where the edge is</h3><p>Net P&amp;L by session and side.</p></div></div>
        {closed.length ? <div className="dd-edge"><h5>By session</h5>{edgeRows(sessions)}<h5>By side</h5>{edgeRows(sides)}{allLosing && <span className="dd-pill is-warn dd-edge-note">{allLosing.name} trades are {allLosing.count} of {allLosing.count} losers</span>}</div> : <p className="dd-empty">Your edge shows here once trades are closed.</p>}
      </section>
    </div>
  </div>;
}

// Keep the two dashboard compositions mutually exclusive. The desktop
// dashboard remains the established reference page, while phone widths use
// the dedicated V6 surface without mounting its chart tree in the background.
function DashboardSurface(props) {
  const [phone, setPhone] = useState(() => window.matchMedia(MOBILE_MEDIA).matches);
  useEffect(() => {
    const media = window.matchMedia(MOBILE_MEDIA);
    const update = () => setPhone(media.matches);
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);
  return phone ? <MobileDashboardV6 {...props}/> : <DesktopDashboardV2 {...props}/>;
}

/* ================================ TRADE LOG ============================= */

const importNumber = value => Number(String(value ?? "").replace(/[^0-9.-]/g, "")) || 0;
const importOptionalNumber = value => { const raw = String(value ?? "").replace(/[^0-9.-]/g, ""); if (!raw || raw === "-" || raw === ".") return ""; const number = Number(raw); return Number.isFinite(number) ? number : ""; };
const importDate = value => { const raw=String(value||"").trim(); if (!raw) return ""; const match=raw.match(/(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})|(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})/); if(!match)return ""; const [,y,m,d,a,b,c]=match; return y ? `${y}-${String(m).padStart(2,"0")}-${String(d).padStart(2,"0")}` : `${c}-${String(b).padStart(2,"0")}-${String(a).padStart(2,"0")}`; };
const importTime = value => { const match=String(value||"").match(/(\d{1,2}):(\d{2})/); if (!match) return ""; let hours=Number(match[1]); const suffix=String(value||"").match(/\b(am|pm)\b/i)?.[1]?.toLowerCase(); if (suffix === "pm" && hours < 12) hours += 12; if (suffix === "am" && hours === 12) hours = 0; return `${String(hours).padStart(2,"0")}:${match[2]}`; };
const splitImportLine = (line, delimiter) => { const cells = []; let value = ""; let quoted = false; for (let index = 0; index < line.length; index += 1) { const character = line[index]; if (character === '"') { if (quoted && line[index + 1] === '"') { value += '"'; index += 1; } else quoted = !quoted; } else if (character === delimiter && !quoted) { cells.push(value.trim()); value = ""; } else value += character; } cells.push(value.trim()); return cells; };
const parseBrokerTrades = (text) => {
  const lines = String(text || "").split(/\r?\n/).filter((line) => line.trim());
  if (lines.length < 2) return [];
  const delimiter = lines[0].includes("\t") ? "\t" : lines[0].includes(";") ? ";" : ",";
  const rows = lines.map((line) => splitImportLine(line, delimiter));
  const headerIndex = rows.findIndex((row) => {
    const labels = row.map((cell) => cell.toLowerCase().replace(/[^a-z0-9]/g, ""));
    return labels.some((label) => /(symbol|instrument|asset|market)/.test(label)) && labels.some((label) => /(type|side|direction)/.test(label));
  });
  if (headerIndex < 0) return [];
  const rawHeaders = rows.splice(0, headerIndex + 1).at(-1).map((header) => header.toLowerCase().replace(/[^a-z0-9]/g, ""));
  let timeColumns = 0;
  let priceColumns = 0;
  const headers = rawHeaders.map((header) => {
    if (header === "time") { timeColumns += 1; return timeColumns === 1 ? "opentime" : "closetime"; }
    if (header === "price") { priceColumns += 1; return priceColumns === 1 ? "openprice" : "closeprice"; }
    return header;
  });
  const valueAt = (row, ...keys) => { const index = headers.findIndex((header) => keys.some((key) => header === key || header.includes(key))); return index < 0 ? "" : row[index]; };
  const hasOpeningTimestamp = headers.some((header) => ["opentime", "openingtime", "entrytime", "opendate", "openingdate", "entrydate", "openingtimeutc", "opentimeutc"].some((key) => header === key || header.includes(key)));
  const isCTraderHistory = headers.some((header) => header === "openingdirection") && headers.some((header) => header === "closingtime" || header.includes("closingtime"));
  return rows.map((row) => {
    const side = String(valueAt(row, "type", "side", "tradetype", "direction")).toUpperCase();
    const entryMarker = String(valueAt(row, "entry", "direction")).trim().toUpperCase();
    if (!/(BUY|SELL)/.test(side)) return null; // skips broker balance, credit, and fee rows
    if (["IN", "OPEN"].includes(entryMarker)) return null; // MT5 deal reports list opening and closing legs separately
    // cTrader uses “Opening Time” and “Closing Time”, while exports from
    // other brokers commonly use “Open Time” and “Close Time”.
    // Some cTrader exports provide one timestamp column; others split the
    // date and time into two columns. Join either version before normalising.
    const timestampAt = (dateKeys, timeKeys) => {
      const date = valueAt(row, ...dateKeys);
      const time = valueAt(row, ...timeKeys);
      if (importDate(time)) return time;
      return [date, time].filter(Boolean).join(" ");
    };
    const opened = hasOpeningTimestamp ? timestampAt(["opendate", "openingdate", "entrydate", "openingdatetime"], ["opentime", "openingtime", "entrytime", "openingtimeutc", "opentimeutc", "time"]) : "";
    const closed = timestampAt(["closedate", "closingdate", "exitdate", "closingdatetime", "closedatetime"], ["closetime", "closingtime", "closedtime", "exittime", "closingtimeutc", "closetimeutc", "closetimestamp"]);
    const entryPrice = importOptionalNumber(valueAt(row, "entryprice", "openprice", "openingprice", "priceopen", "entryrate", "openrate"));
    const exitPrice = importOptionalNumber(valueAt(row, "exitprice", "closeprice", "closingprice", "priceclose", "exitrate", "closerate"));
    const rawCommission = importNumber(valueAt(row, "commission"));
    const rawSwap = importNumber(valueAt(row, "swap"));
    // cTrader's closed-position CSV names this column "Net $" (normalised to
    // "net"), while other brokers tend to use Net P&L/Net profit.
    const profitColumns = brokerProfitValues(headers, row);
    const netColumn = profitColumns.net;
    const rawProfit = importNumber(String(netColumn).trim() !== "" ? netColumn : profitColumns.gross);
    const hasNetColumn = String(netColumn).trim() !== "";
    const pnl = hasNetColumn ? rawProfit : rawProfit + rawCommission + rawSwap;
    const rawAsset = valueAt(row, "symbol", "instrument", "asset", "market");
    // Keep CSV imports resilient when this parser is used independently (for
    // example in an import preview). The application uses the full instrument
    // catalogue; the small fallback still preserves the common FX format.
    const asset = typeof normalizeInstrument === "function"
      ? normalizeInstrument(rawAsset)
      : String(rawAsset || "").trim().toUpperCase().replace(/[^A-Z0-9]/g, "").replace(/^([A-Z]{3})([A-Z]{3}).*$/, "$1/$2");
    const direction = side.includes("SELL") ? "SELL" : "BUY";
    // cTrader's standard CSV has no ticket field. Its symbol, direction,
    // closing timestamp and net result together identify a closed position well
    // enough to keep repeated uploads from creating duplicates.
    const importKey = `ctrader:${asset}:${direction}:${closed || opened}:${pnl}`;
    const legacyImportKey = `ctrader:${asset}:${direction}:${opened || closed}:${pnl}`;
    // This cTrader statement has Closing Time but no Opening Time column.
    // Use the closing day for journal grouping, but never pretend it was the
    // trade's entry time.
    const openingTimestampMissing = isCTraderHistory && !opened && !!closed;
    const openTime = importTime(opened);
    const entrySession = entrySessionFromOpenTime(openTime, importDate(opened || closed));
    return { id: `import-${uid()}`, importKey, legacyImportKey, date: importDate(opened || closed), time: openTime, closeDate: importDate(closed), closeTime: importTime(closed), openingTimestampMissing, asset, direction, entryPrice, exitPrice, grossPnl: hasNetColumn ? pnl + Math.abs(rawCommission) + Math.abs(rawSwap) : rawProfit, commission: Math.abs(rawCommission), swap: Math.abs(rawSwap), pnl, rr: pnl < 0 ? -1 : 0, session: entrySession, entrySession, rating: 0, types: [], confluence: [], mistakes: [], screenshots: [], context: `Imported cTrader position #${importKey}${openingTimestampMissing ? " [close-only]" : ""}` };
  }).filter((trade) => trade?.date && trade.asset && trade.asset.length <= 32 && /[a-z]/i.test(trade.asset));
};

const normaliseImportHeader = (value) => String(value || "").toLowerCase().replace(/[^a-z0-9]/g, "");
const importedValue = (headers, row, ...keys) => {
  const index = headers.findIndex((header) => keys.some((key) => header === key || header.includes(key)));
  return index < 0 ? "" : row[index] || "";
};
const parseMt5PositionRows = (rows) => {
  const positionHeading = rows.findIndex((row) => row.length && row.every((cell) => /^positions$/i.test(cell)));
  if (positionHeading < 0) return [];
  const headerIndex = rows.findIndex((row, index) => index > positionHeading && row.some((cell) => /symbol/i.test(cell)) && row.some((cell) => /^type$/i.test(cell.trim())));
  if (headerIndex < 0) return [];
  const headers = rows[headerIndex].map(normaliseImportHeader);
  const end = rows.findIndex((row, index) => index > headerIndex && row.length && row.every((cell) => /^(orders|deals|summary)$/i.test(cell)));
  return rows.slice(headerIndex + 1, end < 0 ? undefined : end).map((row) => {
    const direction = String(importedValue(headers, row, "type")).toUpperCase();
    const ticket = String(importedValue(headers, row, "position")).trim();
    const asset = normalizeInstrument(importedValue(headers, row, "symbol"));
    const opened = importedValue(headers, row, "opentime", "time");
    const timeIndexes = headers.map((header, index) => header === "time" ? index : -1).filter((index) => index >= 0);
    const closed = timeIndexes[1] === undefined ? "" : row[timeIndexes[1]] || "";
    const priceIndexes = headers.map((header, index) => /^(price|openprice|openingprice|entryprice|closeprice|closingprice|exitprice)$/.test(header) ? index : -1).filter((index) => index >= 0);
    const entryPrice = importOptionalNumber(importedValue(headers, row, "entryprice", "openprice", "openingprice") || row[priceIndexes[0]]);
    const exitPrice = importOptionalNumber(importedValue(headers, row, "exitprice", "closeprice", "closingprice") || row[priceIndexes[1]]);
    const rawCommission = importNumber(importedValue(headers, row, "commission"));
    const rawSwap = importNumber(importedValue(headers, row, "swap"));
    const grossPnl = importNumber(importedValue(headers, row, "profit"));
    const commission = Math.abs(rawCommission);
    const swap = Math.abs(rawSwap);
    // A journal trade's date/time are the opening timestamp. Keeping the close
    // timestamp separate is required for positions that span midnight.
    const openTime = importTime(opened || closed);
    const entrySession = entrySessionFromOpenTime(openTime, importDate(opened || closed));
    return /^(BUY|SELL)$/.test(direction) && ticket && asset && importDate(opened || closed) ? {
      id: `import-${uid()}`, importKey: `mt5-position:${ticket}`, date: importDate(opened || closed), time: openTime, closeDate: importDate(closed), closeTime: importTime(closed), asset, direction, entryPrice, exitPrice, grossPnl, commission, swap, pnl: grossPnl + rawCommission + rawSwap, rr: grossPnl + rawCommission + rawSwap < 0 ? -1 : 0, session: entrySession, entrySession, rating: 0, types: [], confluence: [], mistakes: [], screenshots: [], context: `Imported MetaTrader position #${ticket}`
    } : null;
  }).filter(Boolean);
};
const parseMt5CashMovements = (rows) => {
  const dealsHeading = rows.findIndex((row) => row.length && row.every((cell) => /^deals$/i.test(cell)));
  if (dealsHeading < 0) return [];
  const headerIndex = rows.findIndex((row, index) => index > dealsHeading && row.some((cell) => /^time$/i.test(cell.trim())) && row.some((cell) => /^balance$/i.test(cell.trim())));
  if (headerIndex < 0) return [];
  const headers = rows[headerIndex].map(normaliseImportHeader);
  return rows.slice(headerIndex + 1).map((row) => {
    const type = String(importedValue(headers, row, "type")).toLowerCase();
    if (!/^(balance|credit)$/.test(type)) return null;
    const signedAmount = importNumber(importedValue(headers, row, "profit"));
    const date = importDate(importedValue(headers, row, "time"));
    if (!date || !signedAmount) return null;
    const note = importedValue(headers, row, "comment") || "Imported MetaTrader cash movement";
    return { type: signedAmount > 0 ? "deposit" : "withdrawal", amount: Math.abs(signedAmount), date, note: signedAmount > 0 ? `${importedAccountBaseNote} ${note}` : note, source: "trading" };
  }).filter(Boolean);
};
const parseCTraderHtmlReport = (rows) => {
  // cTrader's statement has a closed-position History table and a separate
  // Transactions table. Unlike MT5, the History rows already provide Net USD.
  const historyHeader = rows.findIndex((row) => {
    const labels = row.map(normaliseImportHeader);
    return labels.includes("symbol") && labels.includes("openingdirection") && labels.some((label) => label === "netusd" || label === "net");
  });
  const trades = historyHeader < 0 ? [] : parseBrokerTrades(rows.slice(historyHeader).map((row) => row.join("\t")).join("\n"));
  const transactionHeader = rows.findIndex((row) => {
    const labels = row.map(normaliseImportHeader);
    return labels.includes("type") && labels.some((label) => label.startsWith("amount")) && labels.some((label) => label.startsWith("time"));
  });
  if (transactionHeader < 0) return { trades, cashMovements: [] };
  const headers = rows[transactionHeader].map(normaliseImportHeader);
  const cashMovements = rows.slice(transactionHeader + 1).map((row) => {
    const kind = String(importedValue(headers, row, "type")).toLowerCase();
    if (!/^(deposit|withdrawal)$/.test(kind)) return null;
    const amount = importNumber(importedValue(headers, row, "amount"));
    const date = importDate(importedValue(headers, row, "time"));
    if (!amount || !date) return null;
    const note = importedValue(headers, row, "note") || "Imported cTrader cash movement";
    return { type: kind === "deposit" ? "deposit" : "withdrawal", amount: Math.abs(amount), date, note: kind === "deposit" ? `${importedAccountBaseNote} ${note}` : note, source: "trading" };
  }).filter(Boolean);
  return { trades, cashMovements };
};
const parseBrokerFile = async (file) => {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const isUtf16 = (bytes[0] === 0xff && bytes[1] === 0xfe) || (bytes[1] === 0 && bytes[3] === 0);
  const text = new TextDecoder(isUtf16 ? "utf-16le" : "utf-8").decode(bytes);
  const isHtml = /\.html?$/i.test(file.name) || /^\s*<!doctype html|^\s*<html/i.test(text);
  if (!isHtml) return { trades: parseBrokerTrades(text), cashMovements: [] };
  const document = new DOMParser().parseFromString(text, "text/html");
  // MT5 writes responsive spacer cells (`class="hidden"`) into position rows.
  // They do not represent report columns, so retaining them shifts profit into the
  // wrong column and creates incorrect P&L.
  const directCells = (row) => [...row.children].filter((cell) => /^(TD|TH)$/.test(cell.tagName) && !cell.classList.contains("hidden")).flatMap((cell) => Array.from({ length: cell.colSpan || 1 }, () => cell.textContent.replace(/\s+/g, " ").trim()));
  const allRows = [...document.querySelectorAll("tr")].map(directCells).filter((row) => row.length);
  const cTraderReport = parseCTraderHtmlReport(allRows);
  if (cTraderReport.trades.length) return cTraderReport;
  const table = [...document.querySelectorAll("table")].find((candidate) => [...candidate.querySelectorAll("tr")].some((row) => {
    const labels = directCells(row).map((cell) => cell.toLowerCase());
    return labels.some((label) => /(symbol|instrument)/.test(label)) && labels.some((label) => /(type|side|direction)/.test(label));
  }));
  if (!table) return { trades: [], cashMovements: [] };
  const rows = [...table.querySelectorAll("tr")].map(directCells).filter((row) => row.length);
  const mt5Trades = parseMt5PositionRows(rows);
  if (mt5Trades.length) return { trades: mt5Trades, cashMovements: parseMt5CashMovements(rows) };
  const tsv = rows.map((row) => row.join("\t")).join("\n");
  return { trades: parseBrokerTrades(tsv), cashMovements: [] };
};
function ImportTradesModal({ account, onClose, onImport }) {
  const [preview, setPreview] = useState({ trades: [], cashMovements: [] });
  const importAccounts = targetableBalances(account);
  const multiAccountImport = isMultiBalanceWorkspace(account) && importAccounts.length > 1;
  const [importAccountId, setImportAccountId] = useState(() => importAccounts[0]?.id || "");
  const selectedImportAccount = importAccounts.find((item) => item.id === importAccountId) || importAccounts[0] || null;
  const [fileName, setFileName] = useState("");
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [fileError, setFileError] = useState("");
  const load = async (file) => {
    if (!file) return;
    setFileName(file.name);
    setPreview({ trades: [], cashMovements: [] });
    setFileError("");
    setProgress(0);
    const imported = await parseBrokerFile(file);
    setPreview(imported);
    if (!imported.trades.length) setFileError("No completed BUY or SELL trades were found. Export the account history as HTML, CSV, or a tab-separated file.");
  };
  const submit = async () => {
    if (!preview.trades.length || busy) return;
    setBusy(true);
    setProgress(0);
    const ok = await onImport(preview, setProgress, multiAccountImport ? selectedImportAccount?.id || null : null);
    setBusy(false);
    if (ok) onClose();
  };
  const cashCount = preview.cashMovements?.length || 0;
  return <Modal title="Import trades" onClose={() => !busy && onClose()} className="tj-import-modal" centered headerActions={<button className="tj-icon-btn tj-modal-save" title="Import Trades" aria-label="Import Trades" disabled={!preview.trades.length || busy} onClick={submit}><CheckCircle2 size={18}/></button>}>
    <div className="tj-import-account"><FileUp size={18}/><div><small>IMPORTING INTO</small><strong>{account.name}{selectedImportAccount ? ` · ${selectedImportAccount.name}` : ""}</strong></div></div>
    <p className="tj-muted-txt">Choose a MetaTrader or cTrader HTML, CSV, or tab-separated report. Trades are imported directly into the selected account.</p>
    {multiAccountImport && <Field label="Account"><ThemeSelect className="tj-input" value={importAccountId} disabled={busy} onChange={(event) => setImportAccountId(event.target.value)}>{importAccounts.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</ThemeSelect></Field>}
    <Field label="Trade history file"><input className="tj-input" type="file" accept=".html,.htm,.csv,.txt,.tsv" disabled={busy} onChange={event => load(event.target.files?.[0])}/></Field>
    {fileName && <div className="tj-settings-hint">{fileName}</div>}
    {fileError && <div className="tj-import-error">{fileError}</div>}
    {preview.trades.length > 0 ? <div className="tj-import-preview"><strong>{preview.trades.length} trades ready to import{cashCount ? ` · ${cashCount} cash movement${cashCount === 1 ? "" : "s"}` : ""}</strong>{preview.trades.slice(0, 5).map(trade => <div key={trade.id}><span>{trade.date} · {trade.asset} · {trade.direction}</span><b className={trade.pnl >= 0 ? "tj-green" : "tj-red"}>{fmtMoney(trade.pnl)}</b></div>)}{preview.trades.length > 5 && <small>Plus {preview.trades.length - 5} more trades.</small>}</div> : !fileError && <div className="tj-finance-empty">Choose an exported history file to preview its trades.</div>}
    {busy && <div className="tj-import-live"><i className="tj-import-progress" style={{ "--progress": `${progress}%` }}>{progress}%</i><div><strong>Importing trades…</strong><span>Saving directly to {selectedImportAccount?.name || account.name}</span></div></div>}
    <div className="tj-modal-actions"><button className="tj-btn-outline" disabled={busy} onClick={onClose}>Cancel</button><button className="tj-btn-primary" disabled={!preview.trades.length || busy} onClick={submit}>{busy ? "Importing…" : `Import ${preview.trades.length || ""} trades`}</button></div>
  </Modal>;
}


export function BacktestCenterPage({ trades = [], onAddTrade, onEditTrade, onDeleteTrade, onLoadExamples = () => {}, onOpenMedia = null, logOnly = false, currency = 'USD', startingBalance = 0 }) {
  const fmtMoney = value => new Intl.NumberFormat(undefined,{style:'currency',currency}).format(Number(value)||0);
  const signedMoney = value => `${Number(value)>=0?'+':''}${fmtMoney(value)}`;
  const [pair, setPair] = useState("All");
  const [timeframe, setTimeframe] = useState("All");
  const [result, setResult] = useState("All");
  const [listPage, setListPage] = useState(1);
  const [showAll, setShowAll] = useState(false);
  useEffect(() => { setListPage(1); }, [pair, timeframe, result]);
  const [expandedTradeId, setExpandedTradeId] = useState(null);
  const [closingTradeId, setClosingTradeId] = useState(null);
  const [selectedImage, setSelectedImage] = useState("");
  const [mediaError, setMediaError] = useState("");
  const closeTimer = useRef(null);
  useEffect(() => () => window.clearTimeout(closeTimer.current), []);
  const toggleTrade = async (id) => {
    if (expandedTradeId !== id) {
      if (onOpenMedia) {
        try { await onOpenMedia(trades.find(t => t.id === id)); }
        catch (error) { setMediaError(error.message || ""); return; }
      }
      window.clearTimeout(closeTimer.current);
      setClosingTradeId(null);
      setExpandedTradeId(id);
      return;
    }
    setClosingTradeId(id);
    closeTimer.current = window.setTimeout(() => {
      setExpandedTradeId(null);
      setClosingTradeId(null);
    }, 180);
  };
  const pairs = useMemo(() => ["All", ...Array.from(new Set(trades.map((trade) => trade.asset).filter(Boolean))).sort()], [trades]);
  const timeframes = useMemo(() => ["All", ...Array.from(new Set(trades.map((trade) => trade.timeframe).filter(Boolean))).sort()], [trades]);
  const filteredTrades = useMemo(() => [...trades].filter((trade) => {
    if (pair !== "All" && trade.asset !== pair) return false;
    if (timeframe !== "All" && trade.timeframe !== timeframe) return false;
    if (result !== "All" && classify(Number(trade.pnl) || 0) !== result) return false;
    return true;
  }).sort((left, right) => `${right.date || ""} ${right.time || ""}`.localeCompare(`${left.date || ""} ${left.time || ""}`)), [trades, pair, timeframe, result]);
  const closed = filteredTrades.filter((trade) => !isRunningTrade(trade));
  const pageCount = Math.max(1, Math.ceil(filteredTrades.length / 10));
  const activePage = Math.min(listPage, pageCount);
  const pageTrades = showAll ? filteredTrades : filteredTrades.slice((activePage - 1) * 10, activePage * 10);
  useEffect(() => { setListPage(page => Math.min(page, pageCount)); }, [pageCount]);
  useEffect(() => { window.clearTimeout(closeTimer.current); setExpandedTradeId(null); setClosingTradeId(null); }, [activePage, pair, timeframe, result]);
  const stats = computeStats(closed);
  const netR = closed.reduce((total, trade) => total + (Number(trade.rr) || 0), 0);
  const averageR = closed.length ? netR / closed.length : 0;
  const balances = useMemo(() => backtestLedger(trades, startingBalance), [trades, startingBalance]);
  const formatR = (value) => value === '' || value == null ? '—' : `${value > 0 ? "+" : ""}${Number(value || 0).toFixed(2)}R`;

  return <div className="tj-backtest-workspace">
    {mediaError && <div className="tj-import-error" role="alert">{mediaError}<button type="button" className="tj-icon-btn" aria-label="Dismiss" onClick={() => setMediaError("")}><X size={14}/></button></div>}
    {!logOnly && <section className="tj-backtest-hero">
      <div><h2>Test the process before you trade it.</h2><p>Keep historical results separate from your live journal.</p></div>
      {!trades.some((trade) => String(trade.id || "").startsWith("example-")) && <div className="tj-backtest-hero-actions"><button className="tj-btn-outline" onClick={onLoadExamples}>Preview 4 examples</button></div>}
    </section>}
    {!logOnly && <div className="tj-backtest-summary">
      <Card><span>BACKTEST TRADES</span><strong>{closed.length}</strong><small>{filteredTrades.length - closed.length ? `${filteredTrades.length - closed.length} running` : "Closed results"}</small></Card>
      <Card><span>WIN RATE</span><strong className={wrColorClass(stats.winRate)}>{stats.winRate.toFixed(0)}%</strong><small>{stats.wins}W · {stats.losses}L · {stats.be} B/E</small></Card>
      <Card><span>NET R</span><strong className={netR >= 0 ? "tj-green" : "tj-red"}>{formatR(netR)}</strong><small>Across closed tests</small></Card>
      <Card><span>AVERAGE R</span><strong className={averageR >= 0 ? "tj-green" : "tj-red"}>{formatR(averageR)}</strong><small>Per closed test</small></Card>
      <Card><span>PROFIT FACTOR</span><strong className={stats.profitFactor >= 1.5 ? "tj-green" : "tj-amber-txt"}>{formatRatio(stats.profitFactor)}</strong><small>Gross profit vs loss</small></Card>
    </div>}
    <Card className="tj-backtest-log-card">
      <header><div><span>BACKTEST LOG</span><strong>Historical trade results</strong></div><div className="bt-log-counts"><div><strong>{closed.length}</strong><small>trades</small></div><div className="tj-green"><strong>{stats.wins}</strong><small>wins</small></div><div className="tj-red"><strong>{stats.losses}</strong><small>losses</small></div></div><BacktestFilterRail><ThemeSelect value={pair} onChange={(event) => setPair(event.target.value)}>{pairs.map((item) => <option key={item} value={item}>{item === "All" ? "All pairs" : item}</option>)}</ThemeSelect><ThemeSelect value={timeframe} onChange={(event) => setTimeframe(event.target.value)}>{timeframes.map((item) => <option key={item} value={item}>{item === "All" ? "All timeframes" : item}</option>)}</ThemeSelect><ThemeSelect value={result} onChange={(event) => setResult(event.target.value)}><option value="All">All results</option><option value="win">Wins</option><option value="loss">Losses</option><option value="be">Breakeven</option></ThemeSelect></BacktestFilterRail></header>
      {!filteredTrades.length ? <div className="tj-backtest-empty"><FlaskConical size={22}/><strong>No backtest trades yet</strong><span>Add a historical trade to begin measuring the strategy.</span><div><button className="tj-btn-outline" onClick={onAddTrade}><Plus size={15}/> Add Trade</button><button className="tj-btn-outline" onClick={onLoadExamples}>Preview 4 examples</button></div></div> : <div className="bt-table-scroll"><div className="bt-table-head"><span>#</span><span>DATE</span><span>PAIR</span><span>SETUP</span><span>DIRECTION</span><span>RESULT</span><span>NET P&L</span><span>BALANCE</span><span/></div><div className="tj-backtest-list">{pageTrades.map((trade) => {
        const running = isRunningTrade(trade);
        const classification = running ? "be" : classify(Number(trade.pnl) || 0);
        const isExpanded = expandedTradeId === trade.id;
        const isClosing = closingTradeId === trade.id;
        const visible = isExpanded || isClosing;
        const toggle = () => toggleTrade(trade.id);
        const confluence = trade.confluence || trade.types || [];
        const tradeScreenshots = tradeScreenshotItems(trade.screenshots);
        const entryModel = trade.backtestModelSnapshot?.name || trade.strategy || trade.entryType || "No entry model";
        const checkedRules = (trade.backtestModelSnapshot?.rules || trade.ruleEvaluations || []).filter((rule) => rule.checked).length;
        const totalRules = (trade.backtestModelSnapshot?.rules || trade.ruleEvaluations || []).length;
        return <React.Fragment key={trade.id}>
          <article data-result={classification} className={visible ? "tj-backtest-row-open" : ""} role="button" tabIndex={0} aria-expanded={isExpanded} onClick={toggle} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); toggle(); } }}>
            <div className="bt-trade-number">{balances.get(trade.id)?.number}</div><div className="tj-backtest-date"><strong>{formatDate(trade.date)}</strong><small>{trade.time || "Time not set"}</small></div><div><small>PAIR</small><strong>{trade.asset || "—"}</strong></div><div><small>SETUP</small><strong>{entryModel}</strong><span>{trade.timeframe || "Timeframe not set"}</span></div><div><small>DIRECTION</small><strong className={trade.direction === "BUY" ? "tj-green" : "tj-red"}>{trade.direction || "—"}</strong></div><div><small>RESULT</small><strong className={classification === "win" ? "tj-green" : classification === "loss" ? "tj-red" : "tj-muted-txt"}>{running ? "Running" : classification === "be" ? "B/E" : formatR(trade.rr)}</strong></div><div><small>NET P&amp;L</small><strong className={Number(trade.pnl) >= 0 ? "tj-green" : "tj-red"}>{running ? "—" : signedMoney(trade.pnl)}</strong></div><div className="bt-trade-balance"><small>BALANCE</small><strong>{fmtMoney(balances.get(trade.id)?.balance)}</strong></div>
            <div className="tj-backtest-row-actions" onClick={(event) => event.stopPropagation()}>{isExpanded && <><button className="tj-markup-round-button" title="Edit backtest trade" aria-label="Edit backtest trade" onClick={() => onEditTrade(trade)}><Pencil size={15}/></button><ConfirmDeleteButton className="tj-markup-round-button tj-reference-delete" title="Delete backtest trade" aria-label="Delete backtest trade" onClick={() => onDeleteTrade(trade.id)}><Trash2 size={14}/></ConfirmDeleteButton></>}<button className="tj-markup-round-button" title={isExpanded ? "Collapse backtest trade" : "Expand backtest trade"} aria-label={isExpanded ? "Collapse backtest trade" : "Expand backtest trade"} onClick={toggle}>{isExpanded ? <ChevronUp size={16}/> : <ChevronDown size={16}/>}</button></div>
          </article>
          <div className={`tj-reference-trade-detail tj-backtest-detail-shell ${visible ? "tj-reference-trade-detail-open" : ""} ${isClosing ? "tj-reference-detail-closing" : ""}`} aria-hidden={!visible}>
            <div className="tj-reference-trade-detail-inner tj-backtest-detail">
              <div className="tj-reference-trade-detail-summary"><div><span>NET P&amp;L</span><strong className={running ? "tj-amber" : Number(trade.pnl) >= 0 ? "tj-green" : "tj-red"}>{running ? "P&amp;L pending" : signedMoney(trade.pnl)}</strong></div><div><span>RESULT</span><strong className={Number(trade.rr) >= 0 ? "tj-green" : "tj-red"}>{running ? "Running" : formatR(trade.rr)}</strong></div><div><span>SESSION</span><strong>{trade.entrySession || trade.session || "Not set"}</strong></div><div><span>RULES CHECKED</span><strong>{checkedRules}/{totalRules}</strong></div></div>
              <div className="tj-reference-trade-main-grid">
                <section className="tj-reference-trade-brief"><div className="tj-reference-trade-section-head"><span>Trade brief</span><div><em className={trade.direction === "BUY" ? "tj-green" : "tj-red"}>{trade.direction || "—"}</em><em>{trade.entrySession || trade.session || "—"}</em><em className={running ? "tj-amber" : Number(trade.pnl) >= 0 ? "tj-green" : "tj-red"}>{running ? "Open trade" : formatR(trade.rr)}</em></div></div><div className="tj-reference-trade-brief-rows"><div><span>RESULT</span><strong>{running ? "Running · P&L pending" : `${classification === "win" ? "Win" : classification === "loss" ? "Loss" : "B/E"} · ${signedMoney(trade.pnl)} · ${formatR(trade.rr)}`}</strong></div><div><span>ENTRY MODEL</span><strong>{entryModel}</strong></div><div><span>ENTRY PRICE</span><strong>{trade.entryPrice === "" || trade.entryPrice == null ? "—" : Number(trade.entryPrice).toLocaleString(undefined,{maximumFractionDigits:8})}</strong></div><div><span>EXIT PRICE</span><strong>{trade.exitPrice === "" || trade.exitPrice == null ? "—" : Number(trade.exitPrice).toLocaleString(undefined,{maximumFractionDigits:8})}</strong></div><div><span>MOOD SHIFT</span><strong>{trade.moodBefore || "—"} → {trade.moodAfter || "—"}</strong></div><div><span>RATING</span><strong><RatingDisplay value={trade.rating} noRules={!totalRules && !trade.rating}/></strong></div><div><span>CONFLUENCES</span><div className="tj-backtest-brief-tags">{confluence.length ? confluence.map((item) => <span key={item} className="tj-tag tj-tag-purple tj-tag-active tj-tag-xs">{item}</span>) : <span className="tj-muted-txt">No confluences logged.</span>}</div></div><div><span>MISTAKES</span><div className="tj-backtest-brief-tags">{trade.mistakes?.length ? trade.mistakes.map((mistake) => <span key={mistake} className="tj-tag tj-tag-red tj-tag-active tj-tag-xs">{mistake}</span>) : <span className="tj-muted-txt">No mistakes logged.</span>}</div></div></div><div className="tj-reference-trade-note">{tradeNote(trade) || "No trade note added."}</div></section>
                <section className="tj-reference-trade-markup"><div className="tj-reference-trade-section-head"><span>Trade Screenshots</span><small>{tradeScreenshots.length} shot{tradeScreenshots.length === 1 ? "" : "s"}</small></div>{tradeScreenshots.length ? <div className="tj-reference-markup-shots">{tradeScreenshots.map(({ screenshot, label, key }) => <ImagePreview key={key} src={screenshotSource(screenshot)} media={screenshot} alt={label} selected={selectedImage === screenshotSource(screenshot)} onSelect={setSelectedImage}/>)}</div> : <div className="tj-reference-trade-empty"><strong>No screenshots added</strong><span>Screenshots stay with this backtest trade only.</span><button type="button" className="tj-btn-outline tj-btn-small" onClick={()=>onEditTrade(trade)}>+ Add screenshot</button></div>}</section>
              </div>
            </div>
          </div>
        </React.Fragment>;
      })}</div></div>}
    </Card>
    {filteredTrades.length > 0 && <div className="bt-log-footer"><ListPagination total={filteredTrades.length} page={activePage} showAll={showAll} onPageChange={setListPage} onShowAll={(next) => { setShowAll(next); if (!next) setListPage(1); }} label="Backtest trades" hideArrows={pageCount <= 1} alwaysVisible/><div><span>TOTAL</span><strong className={netR>=0?'tj-green':'tj-red'}>{formatR(netR)}</strong><strong className={stats.netPnl>=0?'tj-green':'tj-red'}>{signedMoney(closed.reduce((sum,t)=>sum+Number(t.pnl||0),0))}</strong><strong>{fmtMoney(balances.get(filteredTrades[0]?.id)?.balance ?? startingBalance)}</strong></div></div>}
    <button type="button" className="tj-fab" onClick={onAddTrade}><Plus size={16}/> New Trade</button>
  </div>;
}


export function FinanceReminderModal({ account, savingsPlans, onClose, onOpenFinance }) {
  const soundEnabled = useSavingsSoundEnabled();
  const [soundBlocked, setSoundBlocked] = useState(false);
  const playback = useRef(null);
  // Shell v2: desktop shows the redesigned reminder, which plays its own chosen sound.
  const [desk] = useState(() => SHELL_V2 && !window.matchMedia(MOBILE_MEDIA).matches);
  const [soundChoice, setSoundChoice] = useState(() => readSavingsSoundChoice());
  const dismiss = () => { stopAlertSound('savings'); onClose(); };
  useEffect(() => {
    if (desk) return undefined;
    const escape = event => { if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); stopAlertSound('savings'); onClose(); } };
    document.addEventListener('keydown', escape);
    return () => document.removeEventListener('keydown', escape);
  }, [onClose]);
  useEffect(() => {
    if (desk) return undefined;
    if (!soundEnabled) { playback.current = null; setSoundBlocked(false); return; }
    let active = true;
    playback.current ||= playAlertSound('savings');
    playback.current.then(played => { if (active) setSoundBlocked(!played); });
    return () => { active = false; stopAlertSound('savings'); };
  }, [soundEnabled]);
  const rows = savingsPlans.map(saving => ({
    saving,
    owner: activeBalances(account).find(item => item.id === savingsOwner(account, saving))?.name || account.name,
    amount: savingsAllocation(account, saving).remaining,
  }));
  const total = rows.reduce((sum, row) => sum + row.amount, 0);
  if (desk) {
    // Profit since the last cash movement, counted once per owning account.
    const profitByOwner = new Map();
    savingsPlans.forEach(saving => { const owner = savingsOwner(account, saving) || account.id, profit = Number(savingsAllocation(account, saving).profit) || 0; profitByOwner.set(owner, Math.max(profitByOwner.get(owner) ?? 0, profit)); });
    const profit = [...profitByOwner.values()].reduce((sum, value) => sum + value, 0);
    const chooseSound = id => {
      if (id === 'off') saveSavingsSound(false); else { saveSavingsSound(true); saveSavingsSoundChoice(id); }
      window.dispatchEvent(new Event(SAVINGS_SOUND_EVENT));
      setSoundChoice(id === 'off' ? soundChoice : id);
    };
    return <SavingsReminderPopup rows={rows.map(({saving, owner, amount}) => ({id:saving.id, name:saving.name, owner, pct:saving.allocationPct, amount}))} profit={profit} total={total} money={fmtMoney} sound={soundEnabled ? soundChoice : 'off'} onSound={chooseSound} onLater={dismiss} onOpenFinance={() => { onOpenFinance(); dismiss(); }}/>;
  }
  return <Modal title="Savings transfer reminder" onClose={dismiss} closeLabel="Close savings reminder" centered className="tj-finance-reminder">
    <div className="tj-finance-reminder-copy">
      <span className="tj-finance-reminder-icon" aria-hidden="true"><Landmark size={22}/></span>
      <strong>Your savings allocation is ready.</strong>
      <p>Profit since your last cash movement is ready to move.</p>
      {soundEnabled && soundBlocked && <button type="button" className="tj-btn-outline tj-btn-small" onClick={async () => { const ready = await unlockAlertSounds(); const played = ready && await playAlertSound('savings'); setSoundBlocked(!played); }}>Play sound</button>}
    </div>
    <div className="tj-finance-reminder-list">{rows.map(({saving, owner, amount}) => <div className="tj-finance-reminder-plan" key={saving.id}>
      <div className="tj-finance-reminder-identity"><b>{saving.name}</b><span>{owner}</span></div>
      <div className="tj-finance-reminder-allocation"><span className="tj-finance-reminder-percent">{saving.allocationPct}%</span><strong>{fmtMoney(amount)}</strong></div>
    </div>)}</div>
    <div className="tj-finance-reminder-total"><span>TOTAL TO TRANSFER</span><strong>{fmtMoney(total)}</strong></div>
    <div className="tj-modal-actions"><button type="button" className="tj-btn-outline" onClick={dismiss}>Later</button><button type="button" className="tj-btn-primary" onClick={() => { onOpenFinance(); dismiss(); }}>Open Finance</button></div>
  </Modal>;
}


/* ================================ CALENDAR =============================== */

function computeMonthlyPerformance(trades, cap, balance) {
  return calendarMonthlyPerformance(trades, cap, balance).map((row) => ({...row, label: formatMonthYear(row.key)}));
}

function computeWeeklyPerformanceAll(trades, cap, balance) {
  return calendarWeeklyPerformance(trades, cap, balance).map((row) => ({...row, label: `${formatDate(row.key)} – ${formatDate(row.endKey)}`}));
}

function computeDayOfWeekPerformance(trades, cap) {
  return calendarDayOfWeekPerformance(trades, cap).map((row) => ({...row, label: DOW[(row.dow + 6) % 7]}));
}


function CalendarPerformanceNarrative({ view, trades, cap = 0, balance, phone = false }) {
  const rows = view === "daily"
    ? computeDayOfWeekPerformance(trades, cap)
    : view === "weekly"
      ? computeWeeklyPerformanceAll(trades, cap, balance)
      : computeMonthlyPerformance(trades, cap, balance);
  if (!trades.length || !rows.length) return null;

  const totalPnl = trades.reduce((sum, trade) => sum + trade.pnl, 0);
  const wins = trades.filter((trade) => classify(trade.pnl, cap) === "win").length;
  const losses = trades.filter((trade) => classify(trade.pnl, cap) === "loss").length;
  const winRate = trades.length ? (wins / trades.length) * 100 : 0;
  const best = rows.reduce((a, b) => b.pnl > a.pnl ? b : a);
  const worst = rows.reduce((a, b) => b.pnl < a.pnl ? b : a);
  const average = rows.reduce((sum, row) => sum + row.pnl, 0) / rows.length;
  const profitablePeriods = rows.filter((row) => row.pnl > cap).length;
  const contribution = totalPnl > 0 && best.pnl > 0 ? (best.pnl / totalPnl) * 100 : 0;
  const instrumentMap = trades.reduce((map, trade) => {
    const asset = trade.asset || "Unspecified instrument";
    if (!map[asset]) map[asset] = { asset, pnl: 0, count: 0 };
    map[asset].pnl += trade.pnl; map[asset].count += 1;
    return map;
  }, {});
  const bestInstrument = Object.values(instrumentMap).sort((a, b) => b.pnl - a.pnl)[0];
  const outcomes = [...trades].sort((a, b) => `${a.date}${a.time || ""}`.localeCompare(`${b.date}${b.time || ""}`))
    .map((trade) => classify(trade.pnl, cap)).filter((outcome) => outcome !== "be");
  let currentRun = 0; let longestLossRun = 0; let longestWinRun = 0; let lastOutcome = "";
  outcomes.forEach((outcome) => {
    currentRun = outcome === lastOutcome ? currentRun + 1 : 1;
    if (outcome === "loss") longestLossRun = Math.max(longestLossRun, currentRun);
    if (outcome === "win") longestWinRun = Math.max(longestWinRun, currentRun);
    lastOutcome = outcome;
  });
  const periodName = view === "daily" ? "trading days" : view === "weekly" ? "weeks" : "months";
  const current = view === "daily" ? null : rows[rows.length - 1];
  const previous = view === "daily" ? null : rows[rows.length - 2];
  const change = current && previous ? current.pnl - previous.pnl : 0;
  const trendText = !current || !previous
    ? `Your ${best.label} result is the strongest point in this view.`
    : change >= 0
      ? `${current.label} improved by ${fmtMoney(change)} versus the prior ${view === "weekly" ? "week" : "month"}.`
      : `${current.label} is ${fmtMoney(Math.abs(change))} below the prior ${view === "weekly" ? "week" : "month"}.`;
  const concentrationText = contribution >= 50
    ? `${contribution.toFixed(0)}% of net profit comes from ${best.label}, so results are concentrated rather than evenly distributed.`
    : `Results are spread more evenly: ${best.label} contributes ${Math.max(0, contribution).toFixed(0)}% of net profit.`;
  const focusText = longestLossRun >= 2
    ? `Protect the next ${periodName === "trading days" ? "session" : "period"} after a loss: the journal has reached a ${longestLossRun}-trade losing run.`
    : `Keep the current risk process: no losing sequence has extended beyond one trade in this sample.`;

  if (phone) return <section className="tj-mcal-readout" aria-live="polite">
    <h2>{view[0].toUpperCase() + view.slice(1)} performance readout</h2>
    <b className={`tj-mcal-readout-net ${totalPnl >= 0 ? "pos" : "neg"}`}>{fmtMoney(totalPnl)}</b>
    <div className="tj-mcal-readout-sub">Net result · {winRate.toFixed(0)}% win rate</div>
    <div className="tj-mcal-stats"><div><small>Active {periodName}</small><b>{profitablePeriods} / {rows.length}</b></div><div><small>Average {view}</small><b className={average >= 0 ? "pos" : "neg"}>{fmtMoney(average)}</b></div><div><small>Trade mix</small><b>{wins}W / {losses}L</b></div><div><small>Best run</small><b>{longestWinRun} wins</b></div></div>
    <CalendarReadoutNotes>
      <article className="tj-mcal-note"><span><Sparkles size={16}/></span><h3>What the data says</h3><p><b className={totalPnl >= 0 ? "pos" : "neg"}>{totalPnl >= 0 ? "The journal is positive." : "The journal is negative."}</b> Across {rows.length} {periodName}, the average result is <b className={average >= 0 ? "pos" : "neg"}>{fmtMoney(average)}</b>. {trendText}</p></article>
      <article className="tj-mcal-note is-purple"><span><LineChartIcon size={16}/></span><h3>Edge &amp; consistency</h3><p><b>{best.label}</b> is the strongest {view === "daily" ? "day" : view === "weekly" ? "week" : "month"} at <b className={best.pnl >= 0 ? "pos" : "neg"}>{fmtMoney(best.pnl)}</b>, while <b>{worst.label}</b> is weakest at <b className={worst.pnl >= 0 ? "pos" : "neg"}>{fmtMoney(worst.pnl)}</b>. {concentrationText}</p></article>
      <article className="tj-mcal-note is-amber"><span><Target size={16}/></span><h3>Next focus</h3><p>{bestInstrument?.asset ? <><b>{bestInstrument.asset}</b> is the leading instrument with <b className={bestInstrument.pnl >= 0 ? "pos" : "neg"}>{fmtMoney(bestInstrument.pnl)}</b> across {bestInstrument.count} trade{bestInstrument.count === 1 ? "" : "s"}. </> : null}{focusText}</p></article>
    </CalendarReadoutNotes>
  </section>;
  return (
    <Card className="tj-calendar-narrative" aria-live="polite">
      <div className="tj-calendar-narrative-head">
        <div><h2>{view[0].toUpperCase() + view.slice(1)} performance readout</h2></div>
        <div className={`tj-calendar-narrative-result ${totalPnl >= 0 ? "tj-green" : "tj-red"}`}><span>NET RESULT</span><strong>{fmtMoney(totalPnl)}</strong><small>{winRate.toFixed(0)}% win rate</small></div>
      </div>
      <div className="tj-calendar-narrative-metrics">
        <span><small>ACTIVE {periodName.toUpperCase()}</small><b>{profitablePeriods} / {rows.length}</b></span>
        <span><small>AVERAGE {view.toUpperCase()}</small><b className={average >= 0 ? "tj-green" : "tj-red"}>{fmtMoney(average)}</b></span>
        <span><small>TRADE MIX</small><b>{wins}W <i>/</i> {losses}L</b></span>
        <span><small>BEST RUN</small><b>{longestWinRun} wins</b></span>
      </div>
      <div className="tj-calendar-narrative-grid">
        <section><span>WHAT THE DATA SAYS</span><p><b className={totalPnl >= 0 ? "tj-green" : "tj-red"}>{totalPnl >= 0 ? "The journal is positive." : "The journal is negative."}</b> Across {rows.length} {periodName}, the average result is <b className={average >= 0 ? "tj-green" : "tj-red"}>{fmtMoney(average)}</b>. {trendText}</p></section>
        <section><span>EDGE &amp; CONSISTENCY</span><p><b>{best.label}</b> is the strongest {view === "daily" ? "day" : view === "weekly" ? "week" : "month"} at <b className={best.pnl >= 0 ? "tj-green" : "tj-red"}>{fmtMoney(best.pnl)}</b>, while <b>{worst.label}</b> is weakest at <b className={worst.pnl >= 0 ? "tj-green" : "tj-red"}>{fmtMoney(worst.pnl)}</b>. {concentrationText}</p></section>
        <section><span>NEXT FOCUS</span><p>{bestInstrument?.asset ? <><b>{bestInstrument.asset}</b> is the leading instrument with <b className={bestInstrument.pnl >= 0 ? "tj-green" : "tj-red"}>{fmtMoney(bestInstrument.pnl)}</b> across {bestInstrument.count} trade{bestInstrument.count === 1 ? "" : "s"}. </> : null}{focusText}</p></section>
      </div>
    </Card>
  );
}


/* ================================== NEWS ================================= */

const MOCK_EVENTS = [
  { dow: 1, time: "08:30", currency: "USD", impact: "high", title: "Non-Farm Payrolls", forecast: "185K", previous: "206K" },
  { dow: 1, time: "10:00", currency: "EUR", impact: "medium", title: "ZEW Economic Sentiment", forecast: "12.4", previous: "10.1" },
  { dow: 2, time: "02:00", currency: "GBP", impact: "low", title: "BRC Retail Sales Monitor", forecast: "0.9%", previous: "0.7%" },
  { dow: 2, time: "12:30", currency: "USD", impact: "medium", title: "Core CPI m/m", forecast: "0.3%", previous: "0.2%" },
  { dow: 3, time: "14:00", currency: "USD", impact: "high", title: "FOMC Statement", forecast: "—", previous: "—" },
  { dow: 3, time: "09:00", currency: "EUR", impact: "medium", title: "Industrial Production m/m", forecast: "-0.2%", previous: "0.1%" },
  { dow: 4, time: "08:30", currency: "USD", impact: "high", title: "Unemployment Claims", forecast: "224K", previous: "231K" },
  { dow: 4, time: "04:30", currency: "JPY", impact: "low", title: "Tertiary Industry Activity", forecast: "0.1%", previous: "-0.3%" },
  { dow: 5, time: "10:00", currency: "USD", impact: "medium", title: "Michigan Consumer Sentiment", forecast: "68.5", previous: "67.2" },
  { dow: 5, time: "05:00", currency: "AUD", impact: "low", title: "Retail Sales m/m", forecast: "0.2%", previous: "0.1%" },
];

function getWeekRangeFromEvents(offset) {
  // Fallback range (used before real data loads / if unavailable): the
  // calendar week (Sun–Sat) containing "today + offset weeks".
  const now = new Date();
  const sunday = new Date(now);
  sunday.setDate(now.getDate() - now.getDay() + offset * 7);
  sunday.setHours(0, 0, 0, 0);
  const saturday = new Date(sunday);
  saturday.setDate(sunday.getDate() + 6);
  return { sunday, saturday };
}

function sampleWeekEvents(offset) {
  if (offset !== 0) return [];
  const { sunday } = getWeekRangeFromEvents(0);
  return MOCK_EVENTS.map((e) => {
    const d = new Date(sunday);
    d.setDate(sunday.getDate() + e.dow);
    const [h, m] = e.time.split(":").map(Number);
    d.setHours(h, m, 0, 0);
    return {
      dateKey: d.toDateString(),
      time: (() => { const { hour, minute } = regionalNowParts(d); return formatTime(`${hour}:${minute}`); })(),
      currency: e.currency, impact: e.impact, title: e.title,
      forecast: e.forecast, previous: e.previous,
    };
  });
}


/* =============================== MAIN APP ============================== */

/* =============================== MAIN APP ============================== */

const LEGACY_STORAGE_PREFIX = "tj:trading-journal:state:v2:";

function getLegacyLocalData(email) {
  try {
    const raw = window.localStorage.getItem(LEGACY_STORAGE_PREFIX + email);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && Array.isArray(parsed.accounts) && parsed.accounts.length ? parsed.accounts : null;
  } catch (e) {
    return null;
  }
}

function MigrationPromptModal({ count, onImport, onSkip, busy }) {
  return (
    <Modal title="Import your previous local data?" onClose={onSkip}>
      <p style={{ fontSize: 15.5, lineHeight: 1.5, marginBottom: 16 }}>
        We found {count} trading account{count !== 1 ? "s" : ""} saved locally in this browser from before
        cloud sync was added. Would you like to import {count !== 1 ? "them" : "it"} into your account so
        it's backed up and available on any device?
      </p>
      <div className="tj-modal-actions">
        <button className="tj-btn-outline" disabled={busy} onClick={onSkip}>Skip</button>
        <button className="tj-btn-primary" disabled={busy} onClick={onImport}>{busy ? "Importing…" : "Import my data"}</button>
      </div>
    </Modal>
  );
}

export function EmptyJournalOnboarding({ onCreate }) {
  return <section className="tj-load-error-card tj-empty-journal-onboarding" aria-labelledby="empty-journal-title">
    <WalletCards size={28} aria-hidden="true" />
    <strong id="empty-journal-title">Start your trading journal</strong>
    <span>Your journal is empty. Create your first account to begin logging your own trades, plans, and reviews.</span>
    <button className="tj-btn-primary" type="button" onClick={onCreate}><Plus size={16} />Create your first journal</button>
  </section>;
}

function NoWorkspaceState({ onAdd, importLink }) {
  return (
    <div className="tj-no-workspace-state">
      <Sparkles size={36} strokeWidth={1.4} aria-hidden="true"/>
      <strong>No account yet</strong>
      <p>Add your first account to start tracking your trades, plans, and performance.</p>
      <button type="button" className="tj-btn-primary" onClick={onAdd}><Plus size={15}/>Add your first account</button>
      {importLink && <button type="button" className="tj-btn-outline" onClick={importLink}>Import trades instead</button>}
    </div>
  );
}

export function TradingJournalApp({ user, membership, memberAccess, onRefreshMemberAccess, onMarkDeleting, onLogout }) {
  const tradeLogsReadOnly = featureOff(memberAccess, 'trade_logs')
    || (memberAccessUiEnabled && memberAccess?.available && memberAccess.status !== 'active');
  const tradeLogsReadOnlyRef = useRef(tradeLogsReadOnly);
  tradeLogsReadOnlyRef.current = tradeLogsReadOnly;
  const confirm = useConfirmation();
  const [membershipAdmin, setMembershipAdmin] = useState(false);
  const revokeMembershipAdmin = useCallback(() => setMembershipAdmin(false), []);
  useEffect(() => {
    if (!membershipAdminUiEnabled) return undefined;
    let live = true;
    let sequence = 0;
    let lastRun = 0;
    const refresh = async (event) => {
      // Focus returns inside five minutes reuse the last answer; the first run always goes.
      if (event && Date.now() - lastRun < 5 * 60 * 1000) return;
      lastRun = Date.now();
      const request = ++sequence;
      // Only a real answer from the server changes the tab. A busy or failed check keeps it as it was.
      const authorized = await readMembershipAdmin().catch(() => null);
      if (live && request === sequence && authorized !== null) setMembershipAdmin(authorized);
    };
    void refresh();
    window.addEventListener('focus', refresh);
    return () => { live = false; window.removeEventListener('focus', refresh); };
  }, [user.id]);
  const onLogoutRef = useRef(onLogout);
  useEffect(() => { onLogoutRef.current = onLogout; });
  useEffect(() => {
    // No timer. The session is confirmed when the person returns after a long
    // absence, and whenever the server rejects a request as unauthorised.
    const RETURN_AFTER_MS = 5 * 60 * 1000;
    const REJECTION_GAP_MS = 30 * 1000;
    let lastCheck = Date.now();
    let running = false;
    const runCheck = async () => {
      if (document.visibilityState !== 'visible' || running) return;
      running = true;
      lastCheck = Date.now();
      try {
        const result = await checkSession();
        if (result.authError) onLogoutRef.current?.();
      } finally { running = false; }
    };
    // A rejection that arrives while the tab is hidden is remembered and checked on return.
    let rejectedWhileHidden = false;
    const onReturn = () => {
      if (document.visibilityState !== 'visible') return;
      if (rejectedWhileHidden || Date.now() - lastCheck >= RETURN_AFTER_MS) { rejectedWhileHidden = false; void runCheck(); }
    };
    let lastRejection = 0;
    const onRejected = () => {
      if (document.visibilityState !== 'visible') { rejectedWhileHidden = true; return; }
      if (Date.now() - lastRejection < REJECTION_GAP_MS) return;
      lastRejection = Date.now();
      void runCheck();
    };
    document.addEventListener('visibilitychange', onReturn);
    window.addEventListener('focus', onReturn);
    window.addEventListener('aaicorefx:auth-rejected', onRejected);
    return () => {
      document.removeEventListener('visibilitychange', onReturn);
      window.removeEventListener('focus', onReturn);
      window.removeEventListener('aaicorefx:auth-rejected', onRejected);
    };
  }, []);
  const [showMembershipsOnEmpty, setShowMembershipsOnEmpty] = useState(false);
  // Keep native chart animations aligned with preference changes, not just reloads.
  const [, refreshChartMotion] = useState(0);
  useEffect(() => {
    const preference = window.matchMedia(CHART_MOTION_QUERY);
    const refresh = () => refreshChartMotion(value => value + 1);
    preference.addEventListener?.('change', refresh);
    return () => preference.removeEventListener?.('change', refresh);
  }, []);
  const [introFinished, setIntroFinished] = useState(false);
  useEffect(() => {
    // Keep the splash only long enough to prevent a flash while the account
    // loads. A two-second artificial pause made ordinary reloads feel slow.
    const timer = window.setTimeout(() => setIntroFinished(true), 350);
    return () => window.clearTimeout(timer);
  }, []);
  useEffect(() => {
    // Desktop only: on phone widths this glow reads as a stray outline on every button.
    const enabled = window.matchMedia('(min-width:768px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
    let active = null, frame = 0;
    const clear = () => {
      cancelAnimationFrame(frame);
      if (active) {
        active.classList.remove('tj-pointer-lit');
        active.style.removeProperty('--pointer-x');
        active.style.removeProperty('--pointer-y');
      }
      active = null;
    };
    const move = event => {
      if (!enabled.matches || event.pointerType === 'touch') return clear();
      let target = event.target instanceof Element ? event.target : null;
      if (target?.closest('.tj-theme-nav')) return clear();
      // Recharts owns pointer feedback inside charts. Avoid repainting its
      // focusable SVG wrapper with the general moving button glow as well.
      if (target?.closest('.recharts-wrapper, .recharts-tooltip-wrapper')) return clear();
      // The side-panel resize handle is focusable ([tabindex]) but draws its own grip; the glow would outline the whole 14px strip.
      if (target?.closest('.sp-handle')) return clear();
      // Keep a single stable hover target across the row and its nested controls.
      const challengeTable = target?.closest('.tj-challenge-scroll');
      const journalRow = target?.closest('.tj-tlog-row, .tj-reference-markup-row, .tj-challenge-scroll tbody tr');
      // Empty table spacing and headings must not light up the entire scroll region.
      if (challengeTable && !journalRow) return clear();
      if (journalRow) target = journalRow;
      // Do not read computed styles while the pointer moves. On the dashboard
      // that forces repeated style/layout work across a large chart tree and
      // makes an otherwise composited sidebar transition hitch. The journal
      // rows above cover the only non-semantic clickable surfaces we need.
      if (!journalRow) target = target?.closest('button, a, [role="button"], [role="tab"], tr, [tabindex], .tj-settings-section-head') || null;
      // The routine popup is focusable for keyboard access, but the glow would tint the whole window.
      if (target?.classList.contains('tj-routine-popup')) return clear();
      if (!target || target.classList.contains('tj-root') || !target.closest('.tj-root') || target.closest(':disabled, [aria-disabled="true"]')) return clear();
      if (target !== active) { clear(); active = target; }
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        if (!active?.isConnected) return clear();
        const rect = active.getBoundingClientRect();
        active.style.setProperty('--pointer-x', `${event.clientX - rect.left}px`);
        active.style.setProperty('--pointer-y', `${event.clientY - rect.top}px`);
        active.classList.add('tj-pointer-lit');
      });
    };
    document.addEventListener('pointermove', move, {passive:true});
    document.addEventListener('pointerleave', clear);
    window.addEventListener('blur', clear);
    enabled.addEventListener('change', clear);
    return () => {
      clear(); document.removeEventListener('pointermove', move);
      document.removeEventListener('pointerleave', clear);
      window.removeEventListener('blur', clear); enabled.removeEventListener('change', clear);
    };
  }, []);
  const [profileDetails, setProfileDetails] = useState(() => ({
    fullName: user.user_metadata?.full_name || user.user_metadata?.display_name || "",
    displayName: user.user_metadata?.display_name || user.user_metadata?.full_name || (user.email ? user.email.split("@")[0] : "Trader"),
    avatarUrl: user.user_metadata?.avatar_url || user.user_metadata?.picture || "",
    timezone: user.user_metadata?.timezone || "Africa/Accra", dateFormat: user.user_metadata?.date_format || "DD/MM/YYYY", timeFormat: user.user_metadata?.time_format || "12",
  }));
  setActiveRegionalPreferences(profileDetails);
  const [localSnapshots,setLocalSnapshots]=useState([]);
  const [persistentStorage,setPersistentStorage]=useState(null);
  const [riskPresets, setRiskPresets] = useDeviceManagementList(user.id, 'risk-presets', [{name:'Conservative',risk:'0.5',rr:'2'}, {name:'Standard',risk:'1',rr:'2'}, {name:'Aggressive',risk:'2',rr:'3'}]);
  const [routinePrompt, setRoutinePrompt] = useState(false);
  const [routineEntryKind, setRoutineEntryKind] = useState('markup');
  const [routineContinueOnly, setRoutineContinueOnly] = useState(false);
  const [routineOpenMarkupAfterSave, setRoutineOpenMarkupAfterSave] = useState(false);
  const routineGateActions = useRef(null);
  const routineGate = useRef(null);
  if (!routineGate.current) routineGate.current = createRoutineEntryGate(() => routineGateActions.current);
  useEffect(() => () => routineGate.current.cancel(), []);
  const [mobileSheet, setMobileSheet] = useState(null);
  const [managementRulesRequest, setManagementRulesRequest] = useState(0);
  const [phoneCalendar, setPhoneCalendar] = useState(() => window.matchMedia(MOBILE_MEDIA).matches);
  useEffect(() => {
    const media = window.matchMedia(MOBILE_MEDIA);
    const update = () => setPhoneCalendar(media.matches);
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);
  const [routineTriggerBusy, setRoutineTriggerBusy] = useState(false);
  const [routineRequest, setRoutineRequest] = useState(0);
  const [displaySettings, setDisplaySettings] = useState(() => normaliseDisplayPreferences(user.user_metadata));
  const [entryPanelPosition, setEntryPanelPosition] = useState(() => normaliseEntryPanelPosition(user.user_metadata?.trade_panel_position));
  useEffect(() => {setDisplaySettings(normaliseDisplayPreferences(user.user_metadata));}, [user.user_metadata?.week_start, user.user_metadata?.start_page, user.user_metadata?.hide_balances, user.user_metadata?.trade_entry_layout]);
  useEffect(() => { setEntryPanelPosition(normaliseEntryPanelPosition(user.user_metadata?.trade_panel_position)); }, [user.user_metadata?.trade_panel_position]);
  const [entryPanelBehavior, setEntryPanelBehavior] = useState(() => normaliseEntryPanelBehavior(user.user_metadata?.trade_panel_behavior));
  useEffect(() => { setEntryPanelBehavior(normaliseEntryPanelBehavior(user.user_metadata?.trade_panel_behavior)); }, [user.user_metadata?.trade_panel_behavior]);
  setDisplayPreferences(displaySettings);
  const moneyPrivacyRoot = useRef(null);
  const [amountsHidden, toggleAmounts] = useAmountVisibility(user.id, displaySettings.hideBalances);
  // AAI, the journal coach: on by default; a member hides it in Profile, an Owner can switch it off per member.
  const [aaiShow, setAaiShow] = useState(() => showAAIFrom(user.user_metadata));
  const [aaiCardStyle, setAaiCardStyle] = useState(() => cardStyleFrom(user.user_metadata));
  useEffect(() => onCardStyleChange(setAaiCardStyle), []);
  const [aaiCoach, setAaiCoach] = useState(() => coachFrom(user.user_metadata));
  useEffect(() => onCoachChange(setAaiCoach), []);
  const [aaiSound, setAaiSound] = useState(() => soundFrom(user.user_metadata));
  useEffect(() => onAAISoundChange(setAaiSound), []);
  useEffect(() => { setAAISoundPrefs(aaiSound); }, [aaiSound]);
  // MT5 live sync: running trades shown on Trade Logs; closed ones are saved through the broker import.
  const [mt5Running, setMt5Running] = useState([]);
  const mt5SyncRef = useRef(null);
  const mt5State = useRef({ busy: false, linked: null, stuck: new Set() });
  useEffect(() => {
    const run = (force) => { void mt5SyncRef.current?.(force); };
    const first = setTimeout(() => run(true), 4000);
    const timer = setInterval(() => run(false), 120000);
    const onVisible = () => { if (!document.hidden) run(false); };
    const onLinks = () => run(true);
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('tj:mt5-links', onLinks);
    return () => { clearTimeout(first); clearInterval(timer); document.removeEventListener('visibilitychange', onVisible); window.removeEventListener('tj:mt5-links', onLinks); };
  }, []);
  const aaiCtxRef = useRef({});
  const [aaiAdminIntent, setAaiAdminIntent] = useState(null);
  const aaiHandlersRef = useRef({});
  useEffect(() => onShowAAIChange(setAaiShow), []);
  useEffect(() => { setAaiShow(showAAIFrom(user.user_metadata)); }, [user.user_metadata?.show_aai]); // eslint-disable-line react-hooks/exhaustive-deps
  const aaiGetContext = useCallback(() => aaiCtxRef.current, []);
  const aaiHandlers = useMemo(() => ({
    get themes() { return aaiHandlersRef.current.themes || []; },
    setMode: mode => aaiHandlersRef.current.setMode?.(mode),
    setTheme: id => aaiHandlersRef.current.setTheme?.(id),
    setHidden: hidden => aaiHandlersRef.current.setHidden?.(hidden),
    openPage: page => aaiHandlersRef.current.openPage?.(page),
    switchWorkspace: id => aaiHandlersRef.current.switchWorkspace?.(id),
    adminIntent: intent => aaiHandlersRef.current.adminIntent?.(intent) ?? false,
    openTrade: draft => aaiHandlersRef.current.openTrade?.(draft),
    openMarkup: draft => aaiHandlersRef.current.openMarkup?.(draft),
    instruments: () => aaiHandlersRef.current.instruments?.() || [],
    routine: {
      items: () => aaiHandlersRef.current.routineItems?.() || [],
      status: () => aaiHandlersRef.current.routineStatus?.() || null,
      tick: ids => aaiHandlersRef.current.routineTick?.(ids) ?? false,
    },
  }), []);
  useBalancePrivacy(amountsHidden, moneyPrivacyRoot);
  const displayName = profileDetails.displayName;
  const panelPrefs = useMemo(() => ({ position: entryPanelPosition, behavior: entryPanelBehavior, userId: user?.id || null }), [entryPanelPosition, entryPanelBehavior, user?.id]);
  const loginQuote = useMemo(() => getLoginQuote(user), [user.id, user.last_sign_in_at]);
  const personalProfileImage = useProfileImage(profileDetails.avatarUrl,user.id,user.user_metadata?.avatar_cloud_ref,user.user_metadata?.avatar_local_only);
  const personalInitials = displayName.split(/\s+/).map((part) => part[0]).join("").slice(0, 2).toUpperCase() || "T";
  const [profileTheme, setProfileTheme, profileThemePreference] = useSiteTheme();
  const [profilePalettes, setProfilePalettes, mountThemeRoot] = useProfilePalettes(undefined, profileTheme);
  const mountJournalRoot = useCallback(node => {mountThemeRoot(node); moneyPrivacyRoot.current = node;}, [mountThemeRoot]);
  const [privacySettings, setPrivacySettings] = useState(() => {
    const timeout = Number(user.user_metadata?.privacy_screen_timeout_minutes);
    return { enabled: !!user.user_metadata?.privacy_screen_enabled, timeoutMinutes: [5, 15, 60].includes(timeout) ? timeout : 15 };
  });
  const [privacyLocked, setPrivacyLocked] = useState(false);
  const [accounts, setAccounts] = useState(null);
  useEffect(() => {
    let cancelled = false;
    void pendingTradeSaves(user.id).then((pending) => {
      if (!cancelled && pending.length) setAccounts(current => mergePendingTradeSaves(current, pending));
    }).catch(error=>showWarning('Pending trade recovery could not be read. Existing data is retained.'));
    return () => { cancelled = true; };
  }, [user.id]);
  const [challengeProgress, setChallengeProgress] = useState(null);
  const challengeProgressMutation = useRef(0);
  const [backtestSnapshot, setBacktestSnapshot] = useState(null);
  const [challengeProgressReady, setChallengeProgressReady] = useState(false);
  const [backtestSnapshotReady, setBacktestSnapshotReady] = useState(false);
  const [profileCaseStudyWorkspace, setProfileCaseStudyWorkspace] = useState(null);
  const profileCaseStudyWorkspaceRef = useRef(null);
  // Bumped when a Case Study save starts and when it finishes. A refresh read that overlaps a save
  // may return the older library, so its result is dropped (the in-memory copy is already newer).
  const caseStudySaveSeqRef = useRef(0);
  const profileCaseStudyWorkspaceOwnerRef = useRef(null);
  const [profileCaseStudyState, setProfileCaseStudyState] = useState({ status:'loading', message:'Loading Case Study Library…' });
  const [profileCaseStudyRetry, setProfileCaseStudyRetry] = useState(0);
  const [temporaryCaseStudyWorkspace, setTemporaryCaseStudyWorkspace] = useState(null);
  const temporaryCaseStudyWorkspaceOwnerRef = useRef(null);
  const [profileCaseStudyRevision, setProfileCaseStudyRevision] = useState(null);
  const profileCaseStudyRevisionRef = useRef(null);
  const [profileCaseStudySyncStatus, setProfileCaseStudySyncStatus] = useState('Loading…');
  const [profileCaseStudyConflict, setProfileCaseStudyConflict] = useState(null);
  const profileCaseStudyConflictRef = useRef(null);
  const profileCaseStudyCloudUnavailable = useRef(false);
  const caseStudySyncOutboxRef = useRef(null);
  const caseStudySaveQueue = useRef(Promise.resolve());
  const cloudModeTransition = useRef(false);
  const sessionRepairQueue = useRef(new Set());
  const [activeId, setActiveId] = useState(() => readActiveAccount(user.id));
  useEffect(() => { routineGate.current.cancel(); }, [activeId]);
  const [page, setPage] = useState(() => {
    const pageFromPath = JOURNAL_PAGES_BY_PATH[window.location.pathname];
    if (pageFromPath) return pageFromPath;
    return resolveStartPage(user.user_metadata, readActivePage(user.id));
  });
  // A page that was nudged sideways (a stray swipe while something stuck out past the edge) is put back on every page change and when the app returns.
  useEffect(() => { const reset = () => { if (window.scrollX) window.scrollTo(0, window.scrollY); }; reset(); window.addEventListener('pageshow', reset); document.addEventListener('visibilitychange', reset); return () => { window.removeEventListener('pageshow', reset); document.removeEventListener('visibilitychange', reset); }; }, [page]);
  const [showAccountMenu, setShowAccountMenu] = useState(false);
  const [settingsJump, setSettingsJump] = useState({section:'accounts', n:0});
  const settingsNavRef = useRef(null);
  // Settings → "Bring in trades": Live sync opens the import page on its Live sync tab; anything else opens File import.
  const [importStartMode, setImportStartMode] = useState('file');
  useEffect(() => { if (page !== 'import-trades') setImportStartMode('file'); }, [page]);
  const [manageJournals, setManageJournals] = useState(false);
  useEffect(() => { if (!showAccountMenu) setManageJournals(false); }, [showAccountMenu]);
  const [phoneViewport, setPhoneViewport] = useState(() => window.matchMedia(MOBILE_MEDIA).matches);
  useEffect(() => { const media = window.matchMedia(MOBILE_MEDIA), change = () => setPhoneViewport(media.matches); media.addEventListener('change', change); return () => media.removeEventListener('change', change); }, []);
  const accountMenuRef = useRef(null);
  const sessionTimeoutValue = Number(user.user_metadata?.session_timeout_minutes);
  const sessionTimeoutMinutes = Number.isFinite(sessionTimeoutValue) ? sessionTimeoutValue : 90;
  useEffect(() => {
    if (sessionTimeoutMinutes <= 0) return undefined;
    let timerId;
    const resetTimer = () => {
      window.clearTimeout(timerId);
      timerId = window.setTimeout(() => onLogout(), sessionTimeoutMinutes * 60 * 1000);
    };
    const activityEvents = ["pointerdown", "keydown", "scroll", "touchstart"];
    activityEvents.forEach((eventName) => window.addEventListener(eventName, resetTimer, { passive: true }));
    resetTimer();
    return () => {
      window.clearTimeout(timerId);
      activityEvents.forEach((eventName) => window.removeEventListener(eventName, resetTimer));
    };
  }, [onLogout, sessionTimeoutMinutes]);
  useEffect(() => {
    if (!privacySettings.enabled || privacyLocked) return undefined;
    let timerId;
    const resetTimer = () => {
      window.clearTimeout(timerId);
      timerId = window.setTimeout(() => setPrivacyLocked(true), privacySettings.timeoutMinutes * 60 * 1000);
    };
    const activityEvents = ["pointerdown", "keydown", "scroll", "touchstart"];
    activityEvents.forEach((eventName) => window.addEventListener(eventName, resetTimer, { passive: true }));
    resetTimer();
    return () => {
      window.clearTimeout(timerId);
      activityEvents.forEach((eventName) => window.removeEventListener(eventName, resetTimer));
    };
  }, [privacySettings.enabled, privacySettings.timeoutMinutes, privacyLocked]);
  useEffect(() => {
    if (!showAccountMenu) return;
    const onDocClick = (e) => { if (accountMenuRef.current && !accountMenuRef.current.contains(e.target) && !e.target.closest?.('.tj-ma-layer') && !e.target.closest?.('.tj-wm-layer')) setShowAccountMenu(false); };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, [showAccountMenu]);
  const [modal, setModalState] = useState(null);
  const [entryPanelMode, setEntryPanelMode] = useState(null);
  const [entryPanelClosing, setEntryPanelClosing] = useState(false);
  const entryDiscardChecks = useRef({ trade: null, markup: null });
  const [accountSettingsPane, setAccountSettingsPane] = useState("account");
  const modalCloseTimer = useRef(null);
  const entryPanelCloseTimer = useRef(null);
  const setModal = useCallback((nextModal) => {
    window.clearTimeout(modalCloseTimer.current);
    window.clearTimeout(entryPanelCloseTimer.current);
    if (nextModal === 'newtrade' || nextModal === 'markup') {
      setEntryPanelClosing(false);
      setEntryPanelMode(nextModal === 'newtrade' ? 'trade' : 'markup');
      return;
    }
    if (nextModal === null && entryPanelMode) {
      const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      if (reduceMotion) {
        setEntryPanelMode(null);
      } else {
        setEntryPanelClosing(true);
        entryPanelCloseTimer.current = window.setTimeout(() => {
          setEntryPanelMode(null);
          setEntryPanelClosing(false);
        }, 260);
      }
      return;
    }
    if (entryPanelMode) {
      setEntryPanelMode(null);
      setEntryPanelClosing(false);
    }
    if (nextModal === null) {
      const overlay = document.querySelector(".tj-modal-overlay:not(.tj-modal-closing)");
      const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
      if (overlay && !reduceMotion) {
        overlay.classList.add("tj-modal-closing");
        // Phone screens on top (Account, Profile) slide out over the page move's duration.
        const phoneSlide = overlay.querySelector(":scope>.tj-ma-modal") ? pageMoveDuration("pop") : 0;
        modalCloseTimer.current = window.setTimeout(() => setModalState(null), phoneSlide || 230);
        return;
      }
    }
    setModalState(nextModal);
  }, [entryPanelMode]);
  useEffect(() => () => {
    window.clearTimeout(modalCloseTimer.current);
    window.clearTimeout(entryPanelCloseTimer.current);
  }, []);
  const [dayModalDate, setDayModalDate] = useState(null);
  const [financeReminder, setFinanceReminder] = useState([]);
  const financeReminderTimes = useRef(new Map());
  const financeReminderOpen = useRef(new Set());
  useEffect(() => { financeReminderOpen.current = new Set(financeReminder.map(saving => saving.id)); }, [financeReminder]);
  const [tradeEditor, setTradeEditor] = useState(() => ({ version: 0, editing: null, draft: null }));
  const editingTrade = tradeEditor.editing;
  const newTradeDraft = tradeEditor.draft;
  const setEditingTrade = useCallback((next) => setTradeEditor((current) => ({ ...current, editing: typeof next === 'function' ? next(current.editing) : next })), []);
  const setNewTradeDraft = useCallback((next) => setTradeEditor((current) => ({ ...current, draft: typeof next === 'function' ? next(current.draft) : next })), []);
  const [editingBacktestTrade, setEditingBacktestTrade] = useState(null);
  const [tradePanelStep, setTradePanelStep] = useState(0);
  const [backtestTrades, setBacktestTrades] = useState([]);
  const [markupEditor, setMarkupEditor] = useState(() => ({ version: 0, editing: null, draft: null }));
  const editingMarkup = markupEditor.editing;
  const newMarkupDraft = markupEditor.draft;
  const setEditingMarkup = useCallback((next) => setMarkupEditor((current) => ({ ...current, editing: typeof next === 'function' ? next(current.editing) : next })), []);
  const setNewMarkupDraft = useCallback((next) => setMarkupEditor((current) => ({ ...current, draft: typeof next === 'function' ? next(current.draft) : next })), []);
  const [imageViewerSrc, setImageViewerSrc] = useState(null);
  const [monthCursor, setMonthCursor] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [typeTags, setTypeTags] = useState([]);
  const [mistakeTags, setMistakeTags] = useState([]);
  const [confluenceSessions, setConfluenceSessions] = useState([]);
  const [customInstruments, setCustomInstruments] = useState([]);
  const [markups, setMarkups] = useState([]);
  const markupsRef = useRef(markups);
  const accountsRef = useRef(accounts);
  const markupMutationQueues = useRef(new Map());
  useEffect(() => { markupsRef.current = markups; }, [markups]);
  useEffect(() => { accountsRef.current = accounts; }, [accounts]);
  // Status changes can be requested by the expiry sweep and a trade save at
  // nearly the same time. Serialize them per markup so an older expiry write
  // cannot win after a trade has linked the markup.
  const enqueueMarkupMutation = useCallback((markupId, operation) => {
    const previous = markupMutationQueues.current.get(markupId) || Promise.resolve();
    const next = previous.catch(() => undefined).then(operation);
    markupMutationQueues.current.set(markupId, next);
    void next.finally(() => {
      if (markupMutationQueues.current.get(markupId) === next) markupMutationQueues.current.delete(markupId);
    }).catch(() => undefined);
    return next;
  }, []);
  const replaceMarkupInState = useCallback((savedMarkup) => {
    setMarkups((items) => {
      const next = items.map((item) => item.id === savedMarkup.id ? savedMarkup : item);
      markupsRef.current = next;
      return next;
    });
  }, []);
  const [reviews, setReviews] = useState([]);
  // A bell alert that opens one trade (trade log) or the review window: { page, id, n }.
  const [noticeFocus, setNoticeFocus] = useState(null);
  // AAI's filled-in deposit or withdrawal; Finance shows it in its form for the member to save.
  const [financeDraft, setFinanceDraft] = useState(null);
  const [periodReviews, setPeriodReviews] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [balanceStorageReady, setBalanceStorageReady] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState("");
  const [syncSignature, setSyncSignature] = useState("");
  const [syncing, setSyncing] = useState(false);
  const [cloudSyncAccess, setCloudSyncAccess] = useState(null);
  const [cloudSyncEntitled, setCloudSyncEntitled] = useState(false);
  const [storageReady, setStorageReady] = useState(false);
  const journalSafety = useJournalDataSafety({userId:user.id,mode:storageReady?(localJournal.isLocalJournal()?'local':'cloud'):'unresolved'});
  const [cloudRecoveryBusy, setCloudRecoveryBusy] = useState(false);
  const localBacktestApi = useMemo(() => createLocalBacktestApi(user.id), [user.id]);
  const localBacktests = membershipPreviewEnabled && cloudSyncAccess === false;
  const routineStore = useDailyRoutine(user, {
    localMode: localBacktests,
    isLocal: () => membershipPreviewEnabled && localJournal.isLocalJournal(),
  });
  const previousStorageMode = useRef(null);
  const caseStudyStorageMode = useRef(null);
  const journalLoadSequence = useRef(0);
  const [journalClock, setJournalClock] = useState(() => Date.now());
  const [sidebarOpen, setSidebarOpen] = useState(() => window.matchMedia('(min-width: 901px)').matches ? readSidebarExpanded(user.id) : true);
  const updateSidebarOpen = useCallback((next) => {
    pauseChartMotion(1500);
    setSidebarOpen((current) => {
      const resolved = typeof next === 'function' ? next(current) : next;
      if (window.matchMedia('(min-width: 901px)').matches) writeSidebarExpanded(user.id, resolved);
      return resolved;
    });
  }, [user.id]);
  // The desktop side panel follows the sidebar (open or collapsed) rather than collapsing it.
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  useEffect(() => {
    const desktop = window.matchMedia('(min-width: 901px)');
    const sync = () => setSidebarOpen(desktop.matches ? readSidebarExpanded(user.id) : true);
    sync();
    desktop.addEventListener('change', sync);
    return () => desktop.removeEventListener('change', sync);
  }, [user.id]);
  useEffect(() => {
    const toggleSidebar = (event) => {
      if (event.key !== '[' || event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target;
      if (target instanceof HTMLElement && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))) return;
      event.preventDefault();
      updateSidebarOpen(open => !open);
    };
    window.addEventListener('keydown', toggleSidebar);
    return () => window.removeEventListener('keydown', toggleSidebar);
  }, [updateSidebarOpen]);
  useEffect(() => {
    let cancelled = false;
    const prepareStorage = async () => {
      try {
        // A slow or unavailable profile request used to leave the loading
        // screen up forever. The journal can still safely open in local mode
        // for a free account while that service is unavailable.
        const accessResult = await Promise.race([
          membershipPreviewEnabled
            ? resolveJournalMembership({ authenticated: true }).then(result => ({ access: result.cloudWritesAllowed === true }))
            : readCloudSyncAccess(user.id),
          new Promise((resolve) => window.setTimeout(() => resolve({ access: null, timedOut: true }), 8000)),
        ]);
        if (cancelled) return;
        const entitlement = accessResult?.access === true;
        const disabledHere = entitlement && window.localStorage.getItem(`aaicorefx-cloud-sync-disabled:${user.id}`) === "true";
        const access = entitlement && !disabledHere;
        setCloudSyncEntitled(entitlement);
        setCloudSyncAccess(access);
        localJournal.configureLocalJournal(user.id, !access);
        if (!access) await localJournal.recoverPendingLocalJournal(user.id).catch(() => {});
        if (!membershipPreviewEnabled && !access && !(await localJournal.hasLocalJournal(user.id))) {
          const cached = readJournalCache(user.id);
          if (cached?.data) {
            const hydrated = await hydrateJournalImages(user.id, cached.data);
            if (!cancelled) await localJournal.importLocalJournal(user.id, { version:1, data:hydrated.data });
          }
        }
      } catch (error) {
        // Do not strand someone on the preloader if device storage is blocked.
        // loadFromServer will show a retryable, human-readable error instead.
        localJournal.configureLocalJournal(user.id, true);
        await localJournal.recoverPendingLocalJournal(user.id).catch(() => {});
        if (!cancelled) setLoadError("Your device storage could not be opened. Check your browser's site-data permissions, then try again.");
      } finally {
        if (!cancelled) setStorageReady(true);
      }
    };
    void prepareStorage();
    return () => { cancelled = true; localJournal.configureLocalJournal(null, false); };
  }, [user.id]);
  useEffect(() => {
    if (!modal || !sidebarOpen || modal === 'newtrade' || modal === 'markup') return undefined;

    const frame = window.requestAnimationFrame(() => {
      const sidebar = document.querySelector(".tj-sidebar.tj-sidebar-shown");
      const popup = document.querySelector(".tj-modal-overlay:not(.tj-modal-closing) .tj-modal");
      if (!sidebar || !popup) return;

      const sidebarBounds = sidebar.getBoundingClientRect();
      const popupBounds = popup.getBoundingClientRect();
      const overlapsPopup = sidebarBounds.right > popupBounds.left
        && sidebarBounds.left < popupBounds.right
        && sidebarBounds.bottom > popupBounds.top
        && sidebarBounds.top < popupBounds.bottom;

      // This is a temporary layout safeguard, not an intentional preference
      // change. Keep the user's stored expanded/collapsed choice intact.
      if (overlapsPopup) setSidebarOpen(false);
    });

    return () => window.cancelAnimationFrame(frame);
  }, [modal, sidebarOpen]);
  const [toast, setToast] = useState(null); // { type: 'success'|'error'|'warning'|'info'|'challenge', text }
  const [challengeSetupPrompt, setChallengeSetupPrompt] = useState(null);
  const [migration, setMigration] = useState({ checked: false, pending: null, busy: false });

  const showError = useCallback((text) => {
    setToast({ type: "error", text });
    setTimeout(() => setToast((t) => (t && t.text === text ? null : t)), 6000);
  }, []);
  const rejectTradeLogsChange = () => {
    if (!tradeLogsReadOnlyRef.current) return false;
    showInfo('Trade Logs is read-only for this account.');
    return true;
  };
  const showInfo = useCallback((text) => {
    setToast({ type: "info", text });
    setTimeout(() => setToast((t) => (t && t.text === text ? null : t)), 4500);
  }, []);
  const showSuccess = useCallback((text) => {
    setToast({ type: "success", text });
    setTimeout(() => setToast((t) => (t && t.text === text ? null : t)), 3500);
  }, []);
  const showWarning = useCallback((text) => {
    setToast({ type: "warning", text });
    setTimeout(() => setToast((t) => (t && t.text === text ? null : t)), 6000);
  }, []);
  const showChallengeSetupAttention = useCallback((issue, context) => {
    const recommendation = issue?.recommendations?.[0] || null;
    const next = {
      type: 'challenge',
      kicker: 'CHALLENGE SETUP NEEDS ATTENTION',
      text: issue?.message || 'This challenge setup needs attention before it can be saved.',
      recommendation,
      context,
    };
    setToast(next);
    setTimeout(() => setToast((current) => current === next ? null : current), 9000);
  }, []);

  useEffect(() => {
    const updateClock = () => setJournalClock(Date.now());
    const timer = window.setInterval(updateClock, 60 * 1000);
    window.addEventListener("focus", updateClock);
    window.addEventListener("online", updateClock);
    document.addEventListener("visibilitychange", updateClock);
    return () => { window.clearInterval(timer); window.removeEventListener("focus", updateClock); window.removeEventListener("online", updateClock); document.removeEventListener("visibilitychange", updateClock); };
  }, []);

  const toggleSidebarFromEmptySpace = useCallback((event) => {
    if (window.innerWidth <= 900 || event.target.closest('button, a, input, select, textarea, [role="button"]')) return;
    updateSidebarOpen((open) => !open);
  }, [updateSidebarOpen]);

  const applyJournalData = useCallback((data) => {
    setAccounts(data.accounts);
    if (!(membershipPreviewEnabled && localJournal.isLocalJournal())) {
      const request = journalLoadSequence.current;
      void pendingTradeSaves(user.id).then((pending) => {
        if (membershipPreviewEnabled && (request !== journalLoadSequence.current || localJournal.isLocalJournal())) return;
        if (pending.length) setAccounts(current => mergePendingTradeSaves(current, pending));
      }).catch(error=>showWarning('Pending trade recovery could not be read. Existing data is retained.'));
    }
    setTypeTags(data.typeTags || []);
    setMistakeTags(data.mistakeTags || []);
    setConfluenceSessions(data.confluenceSessions || []);
    setCustomInstruments(normalizedCustomInstruments(data.customInstruments));
    setMarkups(data.markups || []);
    setReviews(data.reviews || []);
    setPeriodReviews(data.periodReviews || []);
    setBalanceStorageReady(data.balancesReady === true);
    const savedAccountId = readActiveAccount(user.id);
    setActiveId(currentId => resolveActiveAccount(data.accounts, currentId, savedAccountId));
  }, [user.id]);

  useEffect(() => {
    if (!membershipPreviewEnabled || !storageReady || !['ready', 'error'].includes(membership?.status)) return;
    const permitted = membership.cloudWritesAllowed === true;
    setCloudSyncEntitled(permitted);
    if (!permitted && cloudSyncAccess) {
      setLoaded(false);
      localJournal.configureLocalJournal(user.id, true);
      setCloudSyncAccess(false);
      setLastSyncedAt('');
    }
  }, [membership, storageReady, cloudSyncAccess, user.id]);

  const loadFromServer = useCallback(async () => {
    const request = ++journalLoadSequence.current;
    const localMode = localJournal.isLocalJournal();
    const current = () => request === journalLoadSequence.current && localMode === localJournal.isLocalJournal();
    const preloadPageData = () => {
      // These are independent. Backtest sync can be slow on a large journal;
      // it must never hold Challenge progress (or the main journal) hostage.
      const progressMutation = challengeProgressMutation.current;
      const progressCurrent = () => current() && progressMutation === challengeProgressMutation.current;
      void challengeDb.snapshot(user.id)
        .then(next => { if (progressCurrent()) { setChallengeProgress(next); setChallengeProgressReady(true); } })
        .catch(() => { if (progressCurrent()) setChallengeProgressReady(false); });
      const readBacktests = membershipPreviewEnabled && localJournal.isLocalJournal()
        ? localJournal.readBacktestWorkspace : backtestCloud.preloadBacktests;
      void readBacktests(user.id)
        .then(next => { if (current()) { setBacktestSnapshot(next); setBacktestSnapshotReady(true); } })
        .catch(() => { /* Preserve cached runs; a failed read is not an empty workspace. */ });
    };
    if (localJournal.isLocalJournal()) {
      setLoadError("");
      const result = await fetchAllUserData(user.id);
      if (!current()) return false;
      if (result.error) { setLoadError(result.error); setLoaded(true); return false; }
      applyJournalData(result.data);
      setLastSyncedAt("");
      setSyncSignature("local-v1");
      if (!membershipPreviewEnabled) writeJournalCache(user.id, { ...result.data, imageReferences: true }, "local-v1");
      setLoaded(true);
      void preloadPageData();
      return true;
    }
    let requestTicket = privateCache.token();
    setLoadError("");
    const isSessionFailure = error => /jwt|token|session|unauthori[sz]ed|401|403/i.test(String(error?.message || error || ""));
    requestTicket = privateCache.token();
    const pause = milliseconds => new Promise(resolve => window.setTimeout(resolve, milliseconds));
    // Safari can resume a stored session after the first data request starts.
    // Do not race that request against a short timer: retry transient failures
    // in the background and keep the normal preloader on screen instead.
    const loadJournal = async () => {
      let lastFailure;
      for (let attempt = 0; attempt < 6; attempt += 1) {
        try {
          if (!current()) throw new Error('Journal load superseded.');
          let result = await fetchAllUserData(user.id);
          if (!result.error) return result;
          lastFailure = result.error;
          if (/superseded|Session changed/.test(result.error)) throw new Error(result.error);
          if (/journal_low_egress_migration/.test(result.error)) throw new Error(result.error);
          if (isSessionFailure(result.error)) {
            const refreshed = await supabase.auth.refreshSession();
            if (!refreshed?.data?.session) throw new Error("Your saved session could not be refreshed. Please sign in again.");
            result = await fetchAllUserData(user.id);
            if (!result.error) return result;
            lastFailure = result.error;
          }
        } catch (error) {
          lastFailure = error;
          if (/superseded|Session changed/.test(error.message || "")) throw error;
          if (/journal_low_egress_migration/.test(error.message || "")) throw error;
          if (isSessionFailure(error)) {
            const refreshed = await supabase.auth.refreshSession();
            if (!refreshed?.data?.session) throw new Error("Your saved session could not be refreshed. Please sign in again.");
          }
        }
        await pause(Math.min(1000 * 2 ** attempt, 12000));
      }
      throw new Error(lastFailure?.message || lastFailure || "The journal could not be loaded. Check your connection and try again.");
    };
    let result;
    try {
      result = await loadJournal();
    } catch (error) {
      if (!current() || !privateCache.valid(requestTicket)) return false;
      const message = error?.message || "The journal could not be loaded.";
      setLoadError(message);
      setLoaded(true);
      return false;
    }
    if (result.error) {
      setLoadError(result.error);
      setLoaded(true);
      return false;
    }
    if (!current() || !privateCache.valid(requestTicket)) return false;
    applyJournalData(result.data);
    const signature = "delta-v1";
    writeJournalCache(user.id, { ...result.data, imageReferences: true }, signature);
    setSyncSignature(signature);
    setLastSyncedAt(new Date().toISOString());
    setLoaded(true);
    void preloadPageData();
    return true;
  }, [user, applyJournalData]);

  // Initial load: fetch cloud data, and separately check for pre-Supabase
  // local data worth offering to migrate (requirement: migration strategy).
  useEffect(() => {
    if (!storageReady) return;
    (async () => {
      const cached = readJournalCache(user.id);
      if (!(membershipPreviewEnabled && localJournal.isLocalJournal()) && Array.isArray(cached?.data?.accounts)) {
        applyJournalData(cached.data);
        setChallengeProgress(cached.data.challengeProgress ?? null);
        setBacktestSnapshot(cached.data.backtestSnapshot ?? null);
        setChallengeProgressReady(false);
        setBacktestSnapshotReady(cached.data.backtestSnapshot != null);
        const ticket=privateCache.token(),mode=localJournal.isLocalJournal();
        void hydrateJournalImages(user.id,cached.data).then(hydrated=>{
          if(!privateCache.valid(ticket)||mode!==localJournal.isLocalJournal())return;
          setAccounts(items=>mergeHydratedMedia(items,cached.data.accounts,hydrated.data.accounts,true));
          setMarkups(items=>mergeHydratedMedia(items,cached.data.markups,hydrated.data.markups));
          setReviews(items=>mergeHydratedMedia(items,cached.data.reviews,hydrated.data.reviews));
        }).catch(()=>{});
        setLastSyncedAt(cached.cachedAt || "");
        setSyncSignature(cached.syncSignature || "");
        setLoaded(true);
        setMigration({ checked: true, pending: null, busy: false });
        // Render the cached copy immediately, then reconcile only cloud changes.
        // A missing image cache must never cause a full screenshot download.
        void loadFromServer();
        return;
      }
      await loadFromServer();
      try {
        const already = await hasMigratedLocalData(user.id);
        if (!already) {
          const legacy = getLegacyLocalData(user.email);
          if (legacy && legacy.length) setMigration({ checked: true, pending: legacy, busy: false });
          else { setMigration({ checked: true, pending: null, busy: false }); await markLocalDataMigrated(user.id); }
        } else {
          setMigration({ checked: true, pending: null, busy: false });
        }
      } catch (e) {
        setMigration({ checked: true, pending: null, busy: false });
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storageReady]);

  useEffect(() => {
    if (!loaded || !accounts || privateCache.token().owner !== user.id
      || (membershipPreviewEnabled && localJournal.isLocalJournal())) return;
    const journalData = { accounts, typeTags, mistakeTags, confluenceSessions, customInstruments, markups, reviews, periodReviews, challengeProgress, backtestSnapshot, balancesReady: balanceStorageReady, imageReferences: syncSignature === "delta-v1" };
    writeJournalCache(user.id, journalData, syncSignature);
    void writeJournalImageCache(user.id, journalData);
  }, [user.id, loaded, accounts, typeTags, mistakeTags, confluenceSessions, customInstruments, markups, reviews, periodReviews, challengeProgress, backtestSnapshot, syncSignature, balanceStorageReady]);

  const syncJournal = async () => {
    if (syncing) return;
    if (localJournal.isLocalJournal()) { showInfo("This journal is stored on this device. Export a backup from Journal Setup."); return; }
    setSyncing(true);
    const success = await loadFromServer();
    setSyncing(false);
    if (success) showInfo("Journal synced and local cache updated.");
  };

  const toggleCloudSync = async () => {
    if (cloudModeTransition.current) return;
    cloudModeTransition.current = true;
    try {
    if (!cloudSyncEntitled) return window.location.assign('/pricing');
    if (membershipPreviewEnabled && !cloudSyncAccess) {
      const current = await resolveJournalMembership({ authenticated: true });
      if (!current.cloudWritesAllowed) return showError('Cloud write access could not be confirmed.');
      if (!await confirm({title:'Switch to cloud journal?',description:'Switch this device to your cloud journal? Your local journal stays saved separately.',confirmLabel:'Switch to cloud journal',variant:'default'})) return;
    }
    const preferenceKey = `aaicorefx-cloud-sync-disabled:${user.id}`;
    if (cloudSyncAccess === true && membershipPreviewEnabled) {
      setLoaded(false);
      window.localStorage.setItem(preferenceKey, 'true');
      localJournal.configureLocalJournal(user.id, true);
      setCloudSyncAccess(false);
      setLastSyncedAt('');
      return;
    }
    if (cloudSyncAccess === true) {
      // Read the authoritative profile row and inspect any old device copy
      // before changing modes. Neither a failed cloud read nor a divergent
      // local copy may be replaced implicitly.
      const [challengeResult, profileResult, localProfileResult] = await Promise.all([
        challengeDb.snapshot(user.id).then(data => ({data})).catch(error => ({error})),
        loadProfileCaseStudyLibrary(user.id),
        localJournal.peekProfileCaseStudyLibrary(user.id),
      ]);
      if (challengeResult.error) return showError(challengeResult.error?.message || 'Could not copy challenge progress. Cloud Sync remains enabled.');
      if (profileResult.error) return showError(`Could not copy your Case Study Library. ${profileResult.error}`);
      if (localProfileResult.error) return showError(localProfileResult.error || 'Could not inspect the device Case Study Library. Cloud Sync remains enabled.');
      const profileCopy = prepareProfileLibraryDeviceCopy({ cloudLibrary:profileResult.data, localLibrary:localProfileResult.data, visibleLibrary:profileCaseStudyWorkspace });
      if (profileCopy.error) return showError(profileCopy.error);
      const data = { accounts, typeTags, mistakeTags, confluenceSessions, customInstruments, markups, reviews, periodReviews, profileCaseStudyLibrary:profileCopy.data, challengeProgress:challengeResult.data, balancesReady: balanceStorageReady, financeReady: true };
      const saved = await localJournal.importLocalJournal(user.id, { version: 1, data });
      if (saved.error) return showError(saved.error);
      window.localStorage.setItem(preferenceKey, 'true');
      localJournal.configureLocalJournal(user.id, true);
      setCloudSyncAccess(false);
      setLastSyncedAt('');
      setProfileCaseStudyWorkspace(profileCopy.data);
      showInfo('Cloud Sync is off on this device. Your cloud journal remains unchanged.');
      return;
    }
    if (membershipPreviewEnabled) setLoaded(false);
    window.localStorage.removeItem(preferenceKey);
    localJournal.configureLocalJournal(user.id, false);
    setCloudSyncAccess(true);
    if (!membershipPreviewEnabled) await loadFromServer();
    showInfo('Cloud Sync is enabled on this device.');
    } catch (error) {
      showError(error?.message || 'Cloud Sync mode could not be changed. Your existing storage was left unchanged.');
    } finally {
      cloudModeTransition.current = false;
    }
  };

  useEffect(() => {
    if (!membershipPreviewEnabled || !storageReady) return;
    const previous = previousStorageMode.current;
    previousStorageMode.current = cloudSyncAccess;
    if (previous === null || previous === cloudSyncAccess) return;
    setLoaded(false);
    setBacktestSnapshotReady(false);
    void loadFromServer();
  }, [cloudSyncAccess, storageReady, loadFromServer]);

  const deviceRecoveryOptions = () => ({projectId:new URL(import.meta.env.VITE_SUPABASE_URL).host,email:user.email,
    assertOwner:async()=>{const {data}=await supabase.auth.getSession();if(data.session?.user?.id!==user.id)throw new Error('Account changed during recovery. Keep the source copy.');}});
  const exportCloudRecovery = async () => {
    if (cloudRecoveryBusy) return;
    setCloudRecoveryBusy(true);
    try {
      const backup = await withDurableDeviceRecovery(await readCloudJournalRecovery(user.id, user.user_metadata?.dailyRoutine),user.id,deviceRecoveryOptions());
      const url = URL.createObjectURL(new Blob([JSON.stringify(backup)], { type: 'application/json' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = `aaicorefx-cloud-recovery-${backup.exportedAt.slice(0, 10)}.json`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      showInfo(backup.unavailableImages
        ? `Recovery copy exported with ${backup.unavailableImages} unresolved image references. Keep the source device and cloud copy.`
        : 'Cloud recovery copy exported.');
    } catch (error) { showError(error?.message || 'Cloud recovery export failed.'); }
    finally { setCloudRecoveryBusy(false); }
  };

  const exportBackup = async () => {
    try {
      const deviceBackup = localJournal.isLocalJournal() ? await localJournal.exportLocalJournal(user.id) : null;
      const journalBackup = deviceBackup
        ? await readCloudJournalRecovery(user.id, deviceBackup.routine, { deviceBackup })
        : await readCloudJournalRecovery(user.id, user.user_metadata?.dailyRoutine);
      const backup = await withDurableDeviceRecovery(journalBackup,user.id,deviceRecoveryOptions());
      const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `aaicorefx-backup-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      showInfo(backup.unavailableImages
        ? `Backup downloaded with ${backup.unavailableImages} unresolved image references. Keep the source device and cloud copy.`
        : 'Backup downloaded. Keep it somewhere safe.');
    } catch (error) { showError(error?.message || 'The backup could not be created.'); }
  };

  const importBackup = async (file) => {
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (parsed.recoveryOwnerId && parsed.recoveryOwnerId !== user.id) return showError('This recovery copy belongs to another account.');
      const draftReceipt = await restorePortableDraftRecovery(parsed,user.id,deviceRecoveryOptions());
      if (draftReceipt) {
        showInfo('Draft recovery saved separately on this device. Your journal and cloud settings are unchanged; no pending writes were replayed.');
        return;
      }
      if(parsed.durableRecoveryArchive)await verifyDeviceRecovery(parsed.durableRecoveryArchive,user.id,{expectedProjectId:deviceRecoveryOptions().projectId});
      try { assertClassificationRecovery(parsed.data?.accounts); } catch (error) { return showError(error.message); }
      if (localJournal.isLocalJournal() || ((membershipPreviewEnabled || parsed.recoveryOwnerId) && await localJournal.hasLocalJournal(user.id))) {
        if (parsed.recoveryOwnerId && !await confirm({title:'Restore recovery file?',description:'Replace the journal on this device with this recovery file? A safety snapshot will be saved first.',confirmLabel:'Restore recovery file'})) return;
        const safety=await localJournal.createSafetySnapshot(user.id,!membershipPreviewEnabled || localBacktests ? routineStore.routine : undefined);
        if(safety.error)return showError(safety.error);
      }
      const durableReceipt = await preservePortableDurableRecovery(parsed,user.id,deviceRecoveryOptions());
      const result = await localJournal.importLocalJournal(user.id, parsed);
      if (result.error) return showError(result.error);
      // Restore into device storage, never silently upload/overwrite a cloud
      // journal. Eligible users can re-enable Sync to return to their cloud copy.
      if (cloudSyncEntitled) window.localStorage.setItem(`aaicorefx-cloud-sync-disabled:${user.id}`, 'true');
      localJournal.configureLocalJournal(user.id, true);
      setCloudSyncAccess(false);
      setLastSyncedAt('');
      applyJournalData(result.data);
      if (membershipPreviewEnabled) {
        setBacktestSnapshot(result.data.backtestWorkspace || null);
        setBacktestSnapshotReady(true);
        setProfileCaseStudyRetry(value => value + 1);
      }
      if (result.routine) { try { await routineStore.restore(result.routine); } catch(error) { showError(error.message); } }
      if (!membershipPreviewEnabled) {
        await writeJournalImageCache(user.id, result.data);
        writeJournalCache(user.id, result.data, 'local-v1');
      }
      window.dispatchEvent(new CustomEvent('aaicorefx:backup-restored'));
      await refreshLocalSnapshots();
      showInfo(durableReceipt.copies?'Backup restored on this device. Pending drafts were preserved separately in device recovery; no pending writes were replayed.':'Backup restored on this device.');
    } catch (error) { showError('That file could not be restored. Choose an AAICOREFX backup file.'); }
  };

  const restoreLocalSnapshot = async snapshotId => {
    const safety=await localJournal.createSafetySnapshot(user.id,routineStore.routine);
    if(safety.error)return showError(safety.error);
    const snapshot=await localJournal.readLocalJournalSnapshot(user.id,snapshotId);
    if(snapshot.error)return showError(snapshot.error);
    const result=await localJournal.importLocalJournal(user.id,snapshot.data);
    if(result.error)return showError(result.error);
    applyJournalData(result.data);
    if (membershipPreviewEnabled) {
      setBacktestSnapshot(result.data.backtestWorkspace || null);
      setBacktestSnapshotReady(true);
      setProfileCaseStudyRetry(value => value + 1);
    }
    if(snapshot.data.routine) { try { await routineStore.restore(snapshot.data.routine); } catch(error) { showError(error.message); } }
    await refreshLocalSnapshots();
    showInfo('Device snapshot restored.');
  };

  useEffect(() => {
    let timer;
    // A change that arrives while the tab is hidden is remembered, never dropped:
    // it refreshes as soon as the tab is shown again.
    let missedWhileHidden = false;
    const changed = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        if (document.visibilityState === 'visible') { missedWhileHidden = false; void loadFromServer(); }
        else missedWhileHidden = true;
      }, 750);
    };
    // Coming back to the tab only re-reads the cloud after a real absence (5+ minutes
    // hidden) or when a change was missed. Saves and cross-tab changes refresh straight away.
    let hiddenAt = 0;
    const focused = () => {
      if (document.visibilityState === 'hidden') { hiddenAt = Date.now(); return; }
      if (missedWhileHidden || (hiddenAt && Date.now() - hiddenAt >= 5 * 60 * 1000)) { hiddenAt = 0; changed(); }
    };
    window.addEventListener('tj:journal-changed', changed);
    document.addEventListener('visibilitychange', focused);
    return () => { window.clearTimeout(timer); window.removeEventListener('tj:journal-changed',changed); document.removeEventListener('visibilitychange',focused); };
  }, [loadFromServer]);

  useEffect(() => {
    if (!storageReady || !localJournal.isLocalJournal()) return undefined;
    return localJournal.subscribeToLocalJournalChanges(user.id, () => {
      // A different browser tab has committed a full local journal snapshot.
      // Reload only after IndexedDB confirms that commit; do not merge stale
      // React state over it.
      if (document.visibilityState === 'visible') void loadFromServer();
    });
  }, [user.id, storageReady, cloudSyncAccess, loadFromServer]);

  useEffect(() => {
    if (!storageReady || !localJournal.isLocalJournal()) return undefined;
    const flush = () => { void localJournal.flushLocalJournal(user.id); };
    const warnBeforeLeaving = (event) => {
      if (!localJournal.hasPendingLocalJournalSave(user.id)) return;
      event.preventDefault();
      event.returnValue = '';
      return '';
    };
    const flushWhenHidden = () => { if (document.visibilityState === 'hidden') flush(); };
    window.addEventListener('beforeunload', warnBeforeLeaving);
    window.addEventListener('pagehide', flush);
    document.addEventListener('visibilitychange', flushWhenHidden);
    return () => {
      window.removeEventListener('beforeunload', warnBeforeLeaving);
      window.removeEventListener('pagehide', flush);
      document.removeEventListener('visibilitychange', flushWhenHidden);
    };
  }, [user.id, storageReady, cloudSyncAccess]);

  const refreshLocalSnapshots = useCallback(async () => {
    if (!localJournal.isLocalJournal()) return setLocalSnapshots([]);
    const result=await localJournal.listLocalJournalSnapshots(user.id);
    if (result.error) showError(result.error); else setLocalSnapshots(result.data);
  }, [user.id, showError]);
  useEffect(() => {
    if (!storageReady || !localJournal.isLocalJournal()) { setPersistentStorage(null); setLocalSnapshots([]); return; }
    let cancelled=false;
    const prepare=async()=>{
      try { let protectedNow=await navigator.storage?.persisted?.(); if(!protectedNow) { await navigator.storage?.persist?.(); protectedNow=await navigator.storage?.persisted?.(); } if(!cancelled)setPersistentStorage(!!protectedNow); }
      catch { if(!cancelled)setPersistentStorage(false); }
      await refreshLocalSnapshots();
    };
    void prepare();
    const failed=event=>showError(event.detail?.message || 'A device snapshot could not be saved. Export a manual backup.');
    window.addEventListener('aaicorefx:local-snapshot-error',failed);
    return()=>{cancelled=true;window.removeEventListener('aaicorefx:local-snapshot-error',failed);};
  },[storageReady,user.id,cloudSyncAccess,refreshLocalSnapshots,showError]);

  // Imported MT5/cTrader accounts may already contain deposits saved by an
  // earlier import. Treat their sum as the journal base automatically, rather
  // than making the trader enter the same funding amount again by hand.
  useEffect(() => {
    if (!loaded || !accounts?.length) return;
    const importedAccounts = accounts.filter((item) => item.platform !== "Manual" && !(Number(item.balance) > 0) && (item.financeMovements || []).some((movement) => movement.type === "deposit"));
    if (!importedAccounts.length) return;
    (async () => {
      const updates = [];
      for (const item of importedAccounts) {
        const deposits = (item.financeMovements || []).filter((movement) => movement.type === "deposit");
        const base = deposits.reduce((sum, movement) => sum + Number(movement.amount || 0), 0);
        if (!(base > 0)) continue;
        const relabelled = [];
        for (const movement of deposits) {
          if (movement.note?.startsWith(importedAccountBaseNote)) { relabelled.push(movement); continue; }
          const result = await updateFinanceMovement(movement.id, { note: `${importedAccountBaseNote} ${movement.note || "Imported broker deposit"}` });
          if (result.error) { showError(result.error); continue; }
          relabelled.push(result.data);
        }
        const next = { ...item, balance: base, financeMovements: [...relabelled, ...(item.financeMovements || []).filter((movement) => movement.type !== "deposit")] };
        const saved = await updateAccount(item.id, { balance:base });
        if (saved.error) { showError(saved.error); continue; }
        updates.push(next);
      }
      if (updates.length) setAccounts((current) => current.map((item) => {
        const update = updates.find((candidate) => candidate.id === item.id);
        return update ? { ...item, balance:update.balance, financeMovements:update.financeMovements } : item;
      }));
    })();
  }, [loaded, accounts, showError]);

  const runMigration = async () => {
    if (rejectTradeLogsChange()) return false;
    setMigration(m=>({...m,busy:true}));
    try {
      const checkpoint=journalSafety.forWorkspace('legacy').draft('import',user.id,{state:'new'});
      await checkpoint.ready();
      if(checkpoint.getSnapshot().dirty){showError('An earlier import needs verification. Original data is retained; retry is paused.');return false;}
      checkpoint.edit({state:'started',accounts:migration.pending});await checkpoint.flush();
      const results=[];
      for(const legacyAccount of migration.pending){
        const res=await importLegacyAccount(user.id,legacyAccount);
        results.push(res);checkpoint.edit({state:'needs-verification',accounts:migration.pending,results});await checkpoint.flush();
        if(res.error){showError(res.error);return false;}
      }
      // Existing import helpers cannot prove every nested write. Keep originals and
      // never mark verified completion or replay this attempt automatically.
      setMigration({checked:true,pending:null,busy:false});
      await loadFromServer();return false;
    } catch(error){showError(error.message);return false;}
    finally{setMigration(m=>({...m,busy:false}));}
  };
  const skipMigration = async () => {
    await markLocalDataMigrated(user.id);
    setMigration({ checked: true, pending: null, busy: false });
  };

  const sourceAccount = useMemo(() => {
    if (!accounts) return null;
    if (!accounts.length) return PLACEHOLDER_ACCOUNT;
    return accounts.find((a) => a.id === activeId) || accounts[0] || null;
  }, [accounts, activeId]);
  const financialValidation = useMemo(() => validateAccountFinancialData(sourceAccount), [sourceAccount]);
  const account = useMemo(() => accountWithCurrentTradeTotals(sourceAccount), [sourceAccount]);
  useEffect(() => {
    if (!accounts?.length) return;
    let cancelled=false;
    const deviceOnly = membershipPreviewEnabled && localJournal.isLocalJournal();
    const storageChanged = caseStudyStorageMode.current !== deviceOnly;
    caseStudyStorageMode.current = deviceOnly;
    if (storageChanged && membershipPreviewEnabled) {
      profileCaseStudyWorkspaceRef.current = null;
      profileCaseStudyWorkspaceOwnerRef.current = null;
    }
    if (profileCaseStudyWorkspaceOwnerRef.current !== user.id) {
      profileCaseStudyConflictRef.current=null;
      caseStudySyncOutboxRef.current=null;
      profileCaseStudyRevisionRef.current=null;
      setProfileCaseStudyConflict(null);
    }
    // The Case Study Library is profile-level. Once this user has a confirmed
    // in-memory copy, refresh it in place so account/workspace updates cannot
    // remount the library or editor through a transient recovery-style state.
    setProfileCaseStudyState(current => current.status === 'ready' && profileCaseStudyWorkspaceOwnerRef.current === user.id
      ? current
      : { ...current, status:'loading', message:'Loading Case Study Library…' });
    const saveSeqAtStart=caseStudySaveSeqRef.current;
    (async()=>{
      const loaded = localJournal.isLocalJournal() ? await localJournal.readProfileCaseStudyLibrary(user.id) : await loadProfileCaseStudyLibrary(user.id);
      if (cancelled) return;
      if (caseStudySaveSeqRef.current !== saveSeqAtStart && profileCaseStudyWorkspaceOwnerRef.current === user.id && profileCaseStudyWorkspaceRef.current) return;
      const outbox = deviceOnly ? {data:null} : readCaseStudySyncOutbox(user.id);
      if (deviceOnly) {
        profileCaseStudyConflictRef.current = null;
        setProfileCaseStudyConflict(null);
      }
      if (!outbox.error) caseStudySyncOutboxRef.current=outbox.data;
      const lastValidWorkspace=profileCaseStudyWorkspaceOwnerRef.current === user.id ? profileCaseStudyWorkspaceRef.current : null;
      let resolved=resolveProfileCaseStudyVisibility({ loaded, accounts, lastValidWorkspace });
      profileCaseStudyCloudUnavailable.current=!!loaded.error;
      if (outbox.error) setProfileCaseStudySyncStatus('Local save failed');
      // An unresolved conflict or pending snapshot is a recovery record, not a
      // second library. Prefer it over a fresh cloud read until the user takes
      // an explicit sync/reconciliation action.
      if (!outbox.error && outbox.data?.conflict) {
        const conflict=outbox.data.conflict;
        resolved={status:'ready',workspace:conflict.local,message:''};
        profileCaseStudyConflictRef.current=conflict;
        setProfileCaseStudyConflict(conflict);
        profileCaseStudyRevisionRef.current=conflict.cloudRevision;
        setProfileCaseStudyRevision(conflict.cloudRevision);
        profileCaseStudyCloudUnavailable.current=false;
        setProfileCaseStudySyncStatus('Sync conflict');
      } else if (!outbox.error && outbox.data?.pending) {
        const pending=outbox.data.pending;
        if (loaded.error) {
          resolved={status:'ready',workspace:pending.workspace,message:''};
          setProfileCaseStudySyncStatus('Sync unavailable');
        } else {
          const plan=planPendingLibraryRecovery({pending,cloudLibrary:loaded.data,cloudRevision:loaded.revision});
          if (plan.kind==='confirmed') {
            const cleared=clearCaseStudySyncOutbox(user.id);
            if (cleared.error) setProfileCaseStudySyncStatus('Local save failed');
            else setProfileCaseStudySyncStatus('Synced');
          } else {
            // Do not replay the write automatically, even if its base revision
            // still matches. The user must explicitly retry a recovered save.
            resolved={status:'ready',workspace:pending.workspace,message:''};
            if (plan.kind==='reconciliation-required') {
              const conflict=persistCaseStudyConflict(plan.local,plan.cloud || {},plan.cloudRevision);
              resolved={status:'ready',workspace:conflict.local,message:''};
            } else setProfileCaseStudySyncStatus('Saved locally');
          }
        }
      }
      // A failed/unavailable read is never normalized into an empty writable
      // library. Recovery previews are intentionally not persisted here.
      if (resolved.workspace) {
        setProfileCaseStudyWorkspace(resolved.workspace);
        if (resolved.status === 'ready') { profileCaseStudyWorkspaceRef.current=resolved.workspace; profileCaseStudyWorkspaceOwnerRef.current=user.id; }
      }
      const temporary=readTemporaryCaseStudyLibrary(user.id);
      if (!temporary.error) { setTemporaryCaseStudyWorkspace(temporary.data); temporaryCaseStudyWorkspaceOwnerRef.current=user.id; }
      if (resolved.status === 'recovery') {
        setProfileCaseStudySyncStatus(cloudSyncState({temporary:!!temporary.data, error:!!loaded.error}));
      } else if (resolved.status === 'ready') {
        if (!outbox.data?.conflict) {
          profileCaseStudyRevisionRef.current=loaded.revision ?? null;
          setProfileCaseStudyRevision(loaded.revision ?? null);
        }
        if (!outbox.error && !outbox.data?.pending && !outbox.data?.conflict) setProfileCaseStudySyncStatus(localJournal.isLocalJournal() ? 'Saved locally' : 'Synced');
      } else {
        setProfileCaseStudySyncStatus(cloudSyncState({temporary:!!temporary.data, error:!!loaded.error}));
      }
      setProfileCaseStudyState(resolved);
    })();
    return()=>{cancelled=true;};
  },[user.id,accounts,profileCaseStudyRetry,membershipPreviewEnabled && cloudSyncAccess]);
  useEffect(() => {
    if (!accounts?.length) return;
    const storedBacktestTrades = readBacktestTrades(user.id, accounts);
    const normalizedBacktestTrades = storedBacktestTrades.map((trade) => {
      const entrySession = entrySessionFromOpenTime(trade.time, trade.date);
      return entrySession ? { ...trade, entrySession, session: entrySession } : trade;
    });
    if (normalizedBacktestTrades.some((trade, index) => trade.entrySession !== storedBacktestTrades[index]?.entrySession || trade.session !== storedBacktestTrades[index]?.session)) {
      try { window.localStorage.setItem(backtestStorageKey(user.id), JSON.stringify(normalizedBacktestTrades)); } catch {}
    }
    setBacktestTrades(normalizedBacktestTrades);
  }, [user.id, accounts]);
  useEffect(() => {
    if (!loaded || !accounts?.length) return;
    const repairs = accounts.flatMap((journalAccount) => (journalAccount.trades || []).flatMap((trade) => {
      const entrySession = entrySessionFromOpenTime(trade.time, trade.date);
      const key = `${journalAccount.id}:${trade.id}`;
      if (!entrySession || (trade.entrySession === entrySession && trade.session === entrySession) || sessionRepairQueue.current.has(key)) return [];
      sessionRepairQueue.current.add(key);
      return [{ key, accountId: journalAccount.id, trade, entrySession }];
    }));
    if (!repairs.length) return;

    let cancelled = false;
    (async () => {
      const results = await Promise.all(repairs.map(async (repair) => ({
        repair,
        result: await updateTrade(repair.trade.id, {
          ...repair.trade,
          userId: user.id,
          accountId: repair.accountId,
          entrySession: repair.entrySession,
          session: repair.entrySession,
        }),
      })));
      repairs.forEach(({ key }) => sessionRepairQueue.current.delete(key));
      if (cancelled) return;
      if (results.some(({result}) => !result.error && result.data)) setAccounts(current => applySessionRepairs(current, results));
      if (results.some(({ result }) => result.error)) showError("Some existing trade sessions could not be updated. They will retry when you reopen the journal.");
    })();
    return () => { cancelled = true; };
  }, [loaded, accounts, user.id, showError, showInfo]);
  useEffect(() => {
    if (account && account.id !== activeId) setActiveId(account.id);
  }, [account, activeId]);
  useEffect(() => {
    if (!account || tradeLogsReadOnly) return;
    const markupsToPass = expiredUnlinkedMarkups(markups, account, new Date(journalClock));
    if (!markupsToPass.length) return;

    let cancelled = false;
    (async () => {
      const candidates = markupsToPass.filter((markup) => {
        const latest = markupsRef.current.find((item) => item.id === markup.id);
        const latestAccount = accountsRef.current?.find((item) => item.id === account.id);
        return latest && ['Planned', 'Watching'].includes(latest.status || 'Planned')
          && !latestAccount?.trades?.some((trade) => trade.premarketMarkupId === markup.id);
      });
      if (!candidates.length) return;
      const results = await Promise.all(candidates.map((markup) => enqueueMarkupMutation(markup.id, async () => {
        const latest = markupsRef.current.find((item) => item.id === markup.id);
        const latestAccount = accountsRef.current?.find((item) => item.id === account.id);
        // A trade may have linked this markup while this expiry pass was
        // waiting its turn. Never replace that newer Executed state.
        if (tradeLogsReadOnlyRef.current || !latest || !['Planned', 'Watching'].includes(latest.status || 'Planned')
          || latestAccount?.trades?.some((trade) => trade.premarketMarkupId === markup.id)) return { skipped: true };
        const result = await updateMarkup(latest.id, { ...latest, status: "Not Executed" });
        if (!result.error && result.data) replaceMarkupInState(result.data);
        return result;
      })));
      if (cancelled) return;
      if (results.some((result) => result.error)) showWarning("Some expired trade plans could not be updated. Existing Executed trade plans were left unchanged and the remaining updates will retry safely.");
    })();
    return () => { cancelled = true; };
  }, [account, markups, journalClock, showWarning, enqueueMarkupMutation, replaceMarkupInState, tradeLogsReadOnly]);
  useEffect(() => {
    setTypeTags(account?.typeTags || []);
    setMistakeTags(account?.mistakeTags || []);
    setConfluenceSessions(account?.confluenceSessions || []);
  }, [account?.id, account?.typeTags, account?.mistakeTags, account?.confluenceSessions]);
  useEffect(() => {
    if (account && account.id === activeId) rememberActiveAccount(user.id, account.id);
  }, [user.id, account?.id, activeId]);
  useEffect(() => { rememberActivePage(user.id, page); }, [user.id, page]);
  // Phones share one back stack; it starts here so pages can add their steps to it as they mount.
  useState(() => { if (window.matchMedia(MOBILE_MEDIA).matches) getBackNavigation(JOURNAL_PATHS.dashboard).start({topLevel:isTopLevelPage(page), path:JOURNAL_PATHS[page] || JOURNAL_PATHS.dashboard}); return true; });
  useNavStep(OVERLAY_STEP, !!mobileSheet, () => setMobileSheet(null));
  useEffect(() => installPhoneViewport(), []);
  useEffect(() => installSheetDrag(), []);
  const [phoneListTitle, setPhoneListTitle] = useState('');
  const modalVia = useRef('page');
  const pendingWorkspaceAction = useRef(null);
  useEffect(() => { if (!modal) modalVia.current = 'page'; }, [modal]);
  const [headerHidden, setHeaderHidden] = useState(false);
  const [maHidden, setMaHidden] = useState(false);
  const headerScroll = useRef({hidden:false, anchorY:0});
  useEffect(() => {
    const isBrowserDocument = () => document.documentElement.dataset.tjDisplayMode !== 'standalone';
    // Scroll events can arrive faster than the screen draws. Keep only the latest reading and
    // act on it once per frame, so the header check never piles up layout work while scrolling.
    let pendingReading = null, headerFrame = 0;
    const applyHeader = () => {
      headerFrame = 0;
      if (!pendingReading) return;
      const {y, viewport, height} = pendingReading;
      pendingReading = null;
      const header = document.querySelector('.tj-topbar');
      headerScroll.current = nextHeaderState({...headerScroll.current, y, headerHeight:header?.offsetHeight || 0, atBottom:y + viewport >= height - 2});
      setHeaderHidden(headerScroll.current.hidden);
    };
    const updateHeader = reading => {
      pendingReading = reading;
      if (!headerFrame) headerFrame = requestAnimationFrame(applyHeader);
    };
    const onScroll = (event) => {
      const content = event.target;
      if (content?.classList?.contains('tj-ma-scroll') && window.matchMedia(MOBILE_MEDIA).matches) { setMaHidden(nextHeaderState({hidden:false, anchorY:0, y:content.scrollTop, headerHeight:0, atBottom:false}).hidden); return; }
      if (!content?.classList?.contains('tj-content') || !window.matchMedia(MOBILE_MEDIA).matches) return;
      updateHeader({y:content.scrollTop, viewport:content.clientHeight, height:content.scrollHeight});
    };
    const onDocumentScroll = () => {
      if (!window.matchMedia(MOBILE_MEDIA).matches || !isBrowserDocument()) return;
      const root = document.documentElement;
      updateHeader({y:window.scrollY, viewport:window.innerHeight, height:root.scrollHeight});
    };
    document.addEventListener('scroll', onScroll, {capture:true, passive:true});
    window.addEventListener('scroll', onDocumentScroll, {passive:true});
    return () => { if (headerFrame) cancelAnimationFrame(headerFrame); document.removeEventListener('scroll', onScroll, {capture:true}); window.removeEventListener('scroll', onDocumentScroll); };
  }, []);
  useEffect(() => { headerScroll.current = {hidden:false, anchorY:0}; setHeaderHidden(false); }, [page, activeId]);
  // Full-screen pages (Account, Profile, Daily routine) start with the header and dock showing.
  useEffect(() => { if (maHidden && !document.querySelector('.tj-ma-modal')) setMaHidden(false); });
  useEffect(() => {
    const nav = getBackNavigation(JOURNAL_PATHS.dashboard), media = window.matchMedia(MOBILE_MEDIA);
    nav.configure({onPath:(path) => { const nextPage = JOURNAL_PAGES_BY_PATH[path]; if (nextPage) setPage(nextPage); }, onOpenMore:() => setMobileSheet('more')});
    const onPop = () => { if (nav.enabled) nav.handlePop(); };
    const onResize = () => { if (media.matches) nav.start({topLevel:isTopLevelPage(JOURNAL_PAGES_BY_PATH[window.location.pathname] || 'dashboard')}); else nav.stop(); };
    window.addEventListener("popstate", onPop);
    media.addEventListener("change", onResize);
    return () => { window.removeEventListener("popstate", onPop); media.removeEventListener("change", onResize); };
  }, []);
  useEffect(() => {
    const expectedPath = JOURNAL_PATHS[page] || JOURNAL_PATHS.dashboard;
    if (window.location.pathname !== expectedPath) window.history.replaceState(window.history.state, "", expectedPath);
  }, [page]);
  useEffect(() => {
    const syncPageFromHistory = () => {
      if (getBackNavigation().enabled) return;
      const nextPage = JOURNAL_PAGES_BY_PATH[window.location.pathname];
      if (nextPage) setPage(nextPage);
    };
    window.addEventListener("popstate", syncPageFromHistory);
    return () => window.removeEventListener("popstate", syncPageFromHistory);
  }, []);
    useEffect(() => { const open = () => { setModal(null); setPage('finance'); }; window.addEventListener('aaicorefx:open-finance', open); return () => window.removeEventListener('aaicorefx:open-finance', open); }, []);
    useEffect(() => { const open = () => { setModal(null); setPage('challenge'); }; window.addEventListener('aaicorefx:open-challenge', open); return () => window.removeEventListener('aaicorefx:open-challenge', open); }, []);
  const dashboardBalances = useMemo(() => account ? activeBalances(account) : [], [account]);
  const [dashboardBalanceId, setDashboardBalanceId] = useState("");
  useEffect(() => {
    if (dashboardBalanceId && !dashboardBalances.some((balance) => balance.id === dashboardBalanceId)) setDashboardBalanceId("");
  }, [dashboardBalanceId, dashboardBalances]);
  const dashboardAccount = useMemo(() => scopeAccountToBalance(account, dashboardBalances, dashboardBalanceId), [account, dashboardBalanceId, dashboardBalances]);
  // Each trading account's own balance, for the phone's account picker tiles.
  const dashboardBalanceAmounts = useMemo(() => {
    if (!account || dashboardBalances.length < 1) return {};
    return Object.fromEntries(dashboardBalances.map((balance) => {
      try { const value = financeTotals(account, balance.id).tradingBalance; return [balance.id, Number.isFinite(value) ? fmtMoneyShort(value, balance.baseCurrency || account.baseCurrency) : null]; }
      catch { return [balance.id, null]; }
    }));
  }, [account, dashboardBalances]);
  const stats = useMemo(() => (account ? computeStats(account.trades, account.breakevenCap) : null), [account]);
  const dashboardStats = useMemo(() => (dashboardAccount ? computeStats(dashboardAccount.trades, dashboardAccount.breakevenCap) : null), [dashboardAccount]);
  const challengeAccount = account;
  const challenge = useChallenge(challengeAccount, user.id, challengeProgress?.account?.[account?.id], challengeProgressReady);
  const challengeProgressCache = useChallengeProgressCache('challenge-progress');
  const challengeStateFor = useCallback((balanceId) => challengeProgressCache.read(`${localJournal.isLocalJournal() ? 'local' : 'cloud'}:${user.id}:${balanceId}`) ?? challengeProgress?.balance?.[balanceId] ?? null, [challengeProgressCache, challengeProgress, user.id]);
  // Every account that runs a challenge shows its mode and level wherever the account appears.
  const challengeTagFor = useCallback((id) => {
    if (!id || !Array.isArray(accounts)) return null;
    for (const workspace of accounts) {
      const balance = (workspace.balances || []).find((item) => item.id === id);
      if (balance) {
        const scoped = scopeChallengeAccount(workspace, balance);
        const state = challengeStateFor(balance.id) ?? (!isMultiBalanceWorkspace(workspace) ? challengeProgress?.account?.[workspace.id] : null);
        return challengeTagData(scoped, state, { enabled: isChallengeEnabled(scoped), paused: isChallengePaused(state?.automation) });
      }
      if (workspace.id === id) {
        if (isMultiBalanceWorkspace(workspace)) return null;
        const state = challengeProgress?.account?.[workspace.id];
        return challengeTagData(workspace, state, { enabled: isChallengeEnabled(workspace), paused: isChallengePaused(state?.automation) });
      }
    }
    return null;
  }, [accounts, challengeStateFor, challengeProgress]);
  const tradeChallengeIds = entryPanelMode === 'trade' && isMultiBalanceWorkspace(account)
    ? JSON.stringify(activeBalances(account).filter(balance => balance.challengeEnabled).map(balance => balance.id))
    : '';
  const [tradeChallengeReads, setTradeChallengeReads] = useState(null);
  const tradeChallengeKey = tradeChallengeIds ? JSON.stringify([user.id, account.id, tradeChallengeIds]) : '';
  useEffect(() => {
    if (!tradeChallengeKey) {
      setTradeChallengeReads(null);
      return;
    }
    let current = true;
    for (const id of JSON.parse(tradeChallengeIds)) {
      void Promise.resolve(challengeDb.read('balance', id, user.id)).then(({data, error}) => {
        if (!current || error) return;
        setTradeChallengeReads(previous => ({
          key: tradeChallengeKey,
          records: {...(previous?.key === tradeChallengeKey ? previous.records : {}), [id]:data},
        }));
      }).catch(() => { /* The save path verifies progress again before writing. */ });
    }
    return () => { current = false; };
  }, [tradeChallengeKey, tradeChallengeIds, user.id]);
  const routineBalance = dashboardBalances.find(item => item.id === dashboardBalanceId) || dashboardBalances[0];
  const routineChallengeBalance = useMemo(() => routineBalance ? {...routineBalance, trades:account.trades, financeMovements:account.financeMovements, balances:account.balances} : null, [routineBalance, account]);
  const routineChallenge = useBalanceChallenge(routineChallengeBalance, user.id, challengeProgress?.balance?.[routineBalance?.id], challengeProgressReady);
  // Weekly challenge progress for the Daily Routine: read-only, worked out from each challenge's own saved progress and trades.
  const routineOff = normalizeRoutine(routineStore.routine).enabled === false;
  const routineWeekly = useMemo(() => {
    if (!routinePrompt && !routineOff) return null;
    const now = new Date(), weekStart = displayPreferences().weekStart;
    const entries = [];
    // Same scope as the Challenge page: the open workspace, whose trades are fully loaded.
    for (const workspace of account && !account.isPlaceholder ? [account] : []) {
      if (isMultiBalanceWorkspace(workspace)) {
        for (const balance of activeBalances(workspace)) if (balance.challengeEnabled) entries.push({ id: balance.id, name: balance.name || workspace.name, progress: challengeStateFor(balance.id), scoped: scopeChallengeAccount(workspace, balance) });
      } else if (workspace.challengeEnabled) entries.push({ id: workspace.id, name: workspace.name, progress: challengeProgress?.account?.[workspace.id] ?? null, scoped: workspace });
    }
    const rows = weeklyChallengeRows(entries, now, weekStart);
    const monday = new Date(weekStartMs(now, weekStart) + (weekStart === 'sunday' ? 86400000 : 0)), friday = new Date(monday.getTime() + 4 * 86400000);
    const short = date => date.toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short' });
    return { rows, lastTotal: lastWeekTotal(rows), money: value => fmtMoney(value).replace(/^[+-]/, ''), firstOfWeek: firstRoutineOfWeek(routineStore.routine, now, weekStart), label: `${short(monday)} – ${short(friday)}` };
  }, [routinePrompt, routineOff, account, challengeProgress, challengeStateFor, routineStore.routine]);
  // Desktop shows Start Day as its own page; going to another page closes it, the same as closing the old panel.
  const routinePage = routinePrompt && SHELL_V2 && !phoneViewport && isRoutineTradingDay();
  const routinePageFrom = useRef(page);
  useEffect(() => {
    if (routinePageFrom.current === page) return;
    routinePageFrom.current = page;
    if (routinePrompt && SHELL_V2 && !phoneViewport) { setRoutineContinueOnly(false); routineGate.current.cancel(); setRoutineOpenMarkupAfterSave(false); }
  }, [page]);
  // Routine off but a challenge running: one quiet bell note on the first day of the week, never a popup.
  useEffect(() => {
    if (!routineOff || !routineWeekly?.rows?.length || !account || account.isPlaceholder) return;
    const now = new Date(), weekStart = displayPreferences().weekStart;
    if (now.getDay() !== (weekStart === 'sunday' ? 0 : 1)) return;
    const first = routineWeekly.rows[0], more = routineWeekly.rows.length - 1;
    const last = routineWeekly.lastTotal;
    const lead = routineWeekly.rows.some(row => row.last != null) ? `Last week you moved ${last > 0 ? '+' : ''}${last} ${Math.abs(last) === 1 ? 'level' : 'levels'}. ` : 'A new week begins. ';
    postNotice({ key: `week:${account.id}:${new Date(weekStartMs(now, weekStart)).toLocaleDateString('en-CA')}`, kind: 'week', quiet: true, title: 'New week, new levels', text: `${lead}${first.name} starts at L${first.start}${more > 0 ? ` and ${more} more` : ''}.`, to: 'challenge', label: 'Open' });
  }, [routineOff, routineWeekly, account]);
  const dashboardGuardrails = useMemo(()=>dashboardAccount?accountGuardrails(dashboardAccount,dashboardAccount.trades):null,[dashboardAccount]);
  const guardrails = useMemo(() => {
    if(!account)return null;
    if(!isMultiBalanceWorkspace(account))return accountGuardrails(account,account.trades);
    const selected=dashboardBalances.find(item=>item.id===dashboardBalanceId) || dashboardBalances[0];
    const scoped=selected?scopeChallengeAccount(account,selected):account;
    return {...accountGuardrails(scoped,scoped.trades),tradeEntryLocked:dashboardBalances.length>0 && dashboardBalances.every(balance=>accountLossGuardrails(scopeChallengeAccount(account,balance)).tradeEntryLocked)};
  }, [account,dashboardBalances,dashboardBalanceId]);
  // Guard and goals speak through the bell. One notice per event: the key carries the account and the period it belongs to.
  useEffect(() => {
    if (!account || account.isPlaceholder || !guardrails) return;
    const today = new Date().toLocaleDateString('en-CA');
    const month = today.slice(0, 7);
    if (guardrails.tradeEntryLocked) {
      const daily = guardrails.dailyLossHit || !guardrails.monthlyLossHit;
      postNotice({ key: `guard:${account.id}:${daily ? `d:${today}` : `m:${month}`}`, kind: 'guard', urgent: true, to: 'analytics', label: 'Review',
        title: daily ? 'Daily loss limit reached' : 'Monthly loss limit reached',
        text: daily ? 'Trade logs are read-only until the next trading day.' : 'Trade logs are read-only until the monthly limit resets.' });
    }
    if (guardrails.monthlyGoal > 0 && guardrails.monthlyPnl >= guardrails.monthlyGoal) postNotice({ key: `goal:${account.id}:m:${month}`, kind: 'goal', title: 'Monthly goal reached', text: 'You hit this month\'s target. Well earned.' });
    if (guardrails.yearlyGoal > 0 && guardrails.yearlyPnl >= guardrails.yearlyGoal) postNotice({ key: `goal:${account.id}:y:${today.slice(0, 4)}`, kind: 'goal', title: 'Yearly goal reached', text: 'You hit this year\'s target. Well earned.' });
  }, [account, guardrails?.tradeEntryLocked, guardrails?.dailyLossHit, guardrails?.monthlyLossHit, guardrails?.monthlyGoal, guardrails?.monthlyPnl, guardrails?.yearlyGoal, guardrails?.yearlyPnl]);
  // From the next trading day: a trade still running, a trade waiting for its review, and one overdue-review summary.
  // Waits for the journal to finish loading so an empty review list never raises false alerts.
  useEffect(() => {
    if (!loaded || loadError || !account || account.isPlaceholder) return undefined;
    const mine = reviews.filter(review => review.accountId === account.id);
    const post = () => { if (document.visibilityState === 'hidden') return; tradeNotices({ workspaceId: account.id, trades: account.trades || [], reviews: mine, isRunning: isRunningTrade }).forEach(postNotice); };
    post();
    const timer = window.setInterval(post, 5 * 60 * 1000);
    document.addEventListener('visibilitychange', post);
    return () => { window.clearInterval(timer); document.removeEventListener('visibilitychange', post); };
  }, [loaded, loadError, account, reviews]);
  useEffect(() => {
    if (!account) { setFinanceReminder([]); return; }
    const check = () => {
      if (document.visibilityState === 'hidden') return;
      const now = new Date();
      const windowKey = londonSavingsWindow(now).toISOString();
      const eligible = (account.savingsAccounts || []).filter(saving => savingsAllocation(account, saving).remaining > 0 && savingsReminderDue(saving, now));
      const ready = eligible.filter(saving => {
        if (financeReminderOpen.current.has(saving.id)) return false;
        return claimSavingsReminder({ key: `${user.id}:${account.id}:${saving.id}`, windowKey, saving, now, fallback: financeReminderTimes.current });
      });
      // The reminder window already opens by itself; the bell keeps a quiet record of it.
      ready.forEach(saving => postNotice({ key: `savings:${account.id}:${saving.id}:${windowKey}`, kind: 'savings', quiet: true, urgent: true, to: 'finance', label: 'Open', title: `Save ${fmtMoney(savingsAllocation(account, saving).remaining)} to ${saving.name}`, text: 'Your profit allocation is waiting in Finance.' }));
      setFinanceReminder(current => {
        const stillDue = eligible.filter(saving => current.some(item => item.id === saving.id));
        const ids = new Set(stillDue.map(saving => saving.id));
        return [...stillDue, ...ready.filter(saving => !ids.has(saving.id))];
      });
    };
    check();
    const timer = window.setInterval(check, 15000);
    const resume = () => { if (document.visibilityState === 'visible') check(); };
    document.addEventListener('visibilitychange', resume);
    window.addEventListener('focus', check);
    return () => { window.clearInterval(timer); document.removeEventListener('visibilitychange', resume); window.removeEventListener('focus', check); };
  }, [account]);

  // Keep this hook above the loading return. The journal renders its preloader
  // before an account is available, so calling it below that return would
  // change the hook order once startup data arrives.
  const startupBacktestData = useMemo(
    () => backtestSnapshotReady ? scopeBacktests(backtestSnapshot || {runs:[],trades:[]}) : null,
    [backtestSnapshot, backtestSnapshotReady]
  );

  const createFirstAccount = async (fields) => {
    const result = await createAccount(user.id, fields);
    if (result.error) { showError(result.error); return false; }
    const drafts = fields.balances?.length
      ? fields.balances
      : [{ name:"Primary account", startingBalance:fields.balance, baseCurrency:fields.baseCurrency }];
    const balances = [];
    for (const draft of drafts) {
      const saved = await createWorkspaceBalance(user.id, result.data.id, normaliseBalance(draft, result.data));
      if (saved.error) { showError(saved.error); return false; }
      balances.push(saved.data);
    }
    const workspace = { ...result.data, workspaceType:fields.workspaceType || WORKSPACE_TYPES.STANDARD, balances };
    setAccounts((current) => [...(current || []), workspace]);
    setActiveId(workspace.id);
    setModal(null);
    return true;
  };

  const membershipGate = useCallback(value => applyMemberAccess(value, memberAccess), [memberAccess]);
  const atAccountLimit = accountsFull(memberAccess, (accounts || []).filter(item => !item.isPlaceholder).reduce((total, item) => total + Math.max(1, activeBalances(item).length), 0));
  const accountRoom = accountSlots(memberAccess, (accounts || []).filter(item => !item.isPlaceholder).reduce((total, item) => total + Math.max(1, activeBalances(item).length), 0));
  const writesPaused = writesAreExplicitlyPaused(memberAccess);
  const imagesPaused = imageUploadsAreExplicitlyPaused(memberAccess);
  useEffect(() => { setImageUploadsPaused(imagesPaused); return () => setImageUploadsPaused(false); }, [imagesPaused]);
  useEffect(() => { setCloudWritesPaused(writesPaused); return () => setCloudWritesPaused(false); }, [writesPaused]);
  useEffect(() => { document.documentElement.classList.toggle('tj-accounts-full', atAccountLimit); return () => document.documentElement.classList.remove('tj-accounts-full'); }, [atAccountLimit]);
  // Desktop: Account and Profile are one Settings page, not side panels. Any request for either opens it.
  useEffect(() => {
    if (!SHELL_V2 || phoneViewport) return;
    if (modal === 'addaccount') { setModal(null); if (page !== 'new-account') settingsNavRef.current?.('new-account'); return; }
    if (modal !== 'account' && modal !== 'profile') return;
    setSettingsJump(jump => ({section: modal === 'profile' ? 'you' : 'accounts', n: jump.n + 1}));
    setModal(null);
    if (page !== 'settings') settingsNavRef.current?.('settings');
  }, [modal, phoneViewport]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if ((page === 'settings' || page === 'new-account' || page === 'import-trades') && phoneViewport) setPage('dashboard'); }, [page, phoneViewport]);
  // Live sync has its own page on the phone; on desktop it lives in Import trades.
  useEffect(() => { if (page === 'live-sync' && !phoneViewport) setPage('import-trades'); }, [page, phoneViewport]);
  if (loaded && loadError && !account) {
    return (
      <div className={`tj-root tj-loading ${profileTheme === "light" ? "tj-theme-light" : "tj-theme-dark"}`}>
        <style>{CSS}</style>
        <div className="tj-load-error-card" role="alert">
          <AlertTriangle size={24} />
          <strong>Your journal did not finish loading</strong>
          <span>{loadError}</span>
          <button className="tj-btn-primary" type="button" onClick={loadFromServer}>Try again</button>
        </div>
      </div>
    );
  }

  if (!introFinished || !loaded || !stats) {
    return (
      <JournalPreloader theme={profileTheme} waiting={introFinished} />
    );
  }

  setActiveMoneyCurrency(account.baseCurrency);

  const knownInstruments = Array.from(new Set([
    ...DEFAULT_INSTRUMENTS,
    ...customInstruments.map(customInstrumentSymbol),
    ...account.trades.map((trade) => trade.asset),
    ...markups.filter((markup) => markup.accountId === account.id).map((markup) => markup.instrument),
  ].map(normalizeInstrument).filter(Boolean)));
  const backtestFormAccount = { ...account, workspaceType: WORKSPACE_TYPES.STANDARD, balances: [], trades: [], positionSizeEnabled: false };
  const lockedBalanceReasons = {};
  const verifiedTradeProgress = tradeChallengeReads?.key === tradeChallengeKey ? tradeChallengeReads.records : {};
  const tradeChallengeStateFor = id => Object.hasOwn(verifiedTradeProgress, id)
    ? verifiedTradeProgress[id] : challengeStateFor(id);
  if (entryPanelMode === 'trade') {
    for (const balance of activeBalances(account)) {
      const progress = tradeChallengeStateFor(balance.id);
      const reason = tradeEntryLockReason(scopeChallengeAccount(account, balance), progress);
      if (reason) lockedBalanceReasons[balance.id] = reason;
    }
  }
  const tradeFormAccount={...account, lockedBalanceIds:Object.keys(lockedBalanceReasons), lockedBalanceReasons};

  const synchronizeMarkupLinkStatus = async (markupId, currentTrades) => {
    if (!markupId || tradeLogsReadOnlyRef.current) return true;
    return enqueueMarkupMutation(markupId, async () => {
      if (tradeLogsReadOnlyRef.current) return true;
      const markup = markupsRef.current.find((item) => item.id === markupId && item.accountId === account.id);
      if (!markup) return true;
      const hasLinkedTrade = (currentTrades || []).some((trade) => trade.premarketMarkupId === markupId);
      // A link is the source of truth for Executed. If the final linked trade
      // is removed, restore the normal unlinked lifecycle: active markups are
      // Planned again, while an already-expired markup is Not Executed.
      const nextStatus = hasLinkedTrade
        ? "Executed"
        : markup.status === "Executed" && expiredUnlinkedMarkups([markup], { ...account, trades: currentTrades || [] }, new Date(journalClock)).length
          ? "Not Executed"
          : markup.status === "Executed" ? "Planned" : markup.status;
      if (nextStatus === markup.status) return true;
      const result = await updateMarkup(markup.id, { ...markup, status: nextStatus });
      if (result.error) return false;
      replaceMarkupInState(result.data);
      return true;
    });
  };

  const saveTrade = async (trade) => {
    trade = rawTradeClassification(trade);
    if (rejectTradeLogsChange()) return false;
    if (!account?.id) return false;
    const tradeValidation = validateTradeFinancialData(trade);
    if (!tradeValidation.valid) { showError(financialValidationMessage(tradeValidation.issues)); return false; }
    if (!financialValidation.valid && !account.trades.some(item => item.id === trade.id)) {
      showError(financialValidationMessage(financialValidation.issues));
      return false;
    }
    const previousTrade = account.trades.find(item => item.id === trade.id);
    const exists = account.trades.some((t) => t.id === trade.id);
    const correctingInvalidRecord = exists && !financialValidation.valid;
    const targets=isMultiBalanceWorkspace(account)?(trade.balanceResults || []).map(result=>account.balances.find(balance=>balance.id===result.balanceId)).filter(Boolean):[null];
    for(const target of targets) {
      const scoped=target?scopeChallengeAccount(account,target):account;
      let lockReason;
      if (target) {
        const saved = await challengeDb.read('balance', target.id, user.id);
        if (saved.error) { showError(saved.error.message); return; }
        lockReason = tradeEntryLockReason(scoped, saved.data);
      } else {
        lockReason = accountLossGuardrails(scoped).tradeEntryLocked
          ? "Account loss limit reached" : challenge.state.failed ? "Challenge failed" : null;
      }
      if (!correctingInvalidRecord && lockReason) {
        showInfo(`${target?.name || account.name} is locked. ${lockReason}.`);
        return;
      }
    }
    if (!correctingInvalidRecord && guardrails.tradeEntryLocked) {
      showInfo("This account is locked by its loss limit. Trade changes resume after the applicable reset period.");
      return;
    }
    // Keep the completed entry visible immediately, then let the cloud write
    // finish in the background. If it cannot finish, its full form remains in
    // the encrypted browser cache and can be reopened or retried unchanged.
    const retryingCreate = !!trade._pendingCreate;
    const writesExistingTrade = exists && !retryingCreate;
    const optimisticTrade = {
      ...trade,
      _syncState: 'saving',
      _pendingSaveToken: globalThis.crypto.randomUUID(),
      ...(writesExistingTrade ? {} : { _pendingCreate:true }),
    };
    setAccounts((items) => items.map((item) => {
      if (item.id !== account.id) return item;
      const present = item.trades.some(row => row.id === optimisticTrade.id);
      return { ...item, trades:present ? item.trades.map(row => row.id === optimisticTrade.id ? optimisticTrade : row) : [...item.trades, optimisticTrade] };
    }));
    // Queue before the request starts, not after it fails. A tab refresh or a
    // connection drop during the request therefore still leaves a retryable,
    // fully populated trade on this device.
    let stagedTrade;
    try {
      stagedTrade=await queueTradeSave(user.id,account.id,optimisticTrade,writesExistingTrade?'update':'create');
      if(localJournal.isLocalJournal()!==(stagedTrade.receipt.mode==='local'))throw new Error('Storage mode changed. Your trade draft is retained.');
    }catch(error){setAccounts(items=>items.map(item=>item.id!==account.id?item:{...item,trades:item.trades.map(row=>row._pendingSaveToken===optimisticTrade._pendingSaveToken?{...row,_syncState:'failed'}:row)}));showError(error.message);return false;}
    setModal(null); setTradeEditor(clearEntryEditor); setTradePanelStep(0);
    showInfo('Saving trade…');
    void (async () => {
      let persistedTrade = optimisticTrade;
      try {
        if (writesExistingTrade) {
          const res = await updateTrade(trade.id, { ...trade, userId: user.id, accountId: account.id, mediaMembership: membership, mediaGetMembership: () => resolveJournalMembership({ authenticated: true }) });
          if (res.error) throw new Error(res.error);
          persistedTrade = res.data || trade;
        } else {
          const res = await createTrade(user.id, account.id, { ...trade, mediaMembership: membership, mediaGetMembership: () => resolveJournalMembership({ authenticated: true }) });
          if (res.error) throw new Error(res.error);
          persistedTrade = res.data || trade;
        }
        persistedTrade = { ...persistedTrade, balanceResults: trade.balanceResults || previousTrade?.balanceResults || [] };
        setAccounts((items) => items.map((item) => item.id !== account.id ? item : { ...item, trades:item.trades.map(row => row.id === trade.id && row._pendingSaveToken===optimisticTrade._pendingSaveToken ? persistedTrade : row) }));

      } catch (error) {
        const failedTrade = { ...optimisticTrade, _syncState:'failed', ...(writesExistingTrade ? { _pendingUpdate:true, _pendingCreate:false } : { _pendingCreate:true }) };
        setAccounts((items) => items.map((item) => item.id !== account.id ? item : { ...item, trades:item.trades.map(row => row.id === trade.id && row._pendingSaveToken===optimisticTrade._pendingSaveToken ? failedTrade : row) }));
        // The complete operation is already durable. Do not overwrite a newer retry draft.
        showWarning('Trade is saved on this device but could not reach cloud. Retry save or edit it without re-entering anything.');
        return;
      }
    if (isMultiBalanceWorkspace(account)) {
      const resultSave = await saveTradeBalanceResults(user.id, persistedTrade.id, trade.balanceResults || []);
      if (resultSave.error) { showWarning(`Trade saved, but account-result synchronization needs attention: ${resultSave.error}`); return; }
      const deleteUnselected = await deleteTradeBalanceResultsNotIn(user.id, persistedTrade.id, (trade.balanceResults || []).map((result) => result.balanceId));
      if (deleteUnselected.error) { showWarning(`Trade saved, but removed account results could not be synchronized: ${deleteUnselected.error}`); return; }
      // The parent trade mirrors only the accounts currently checked in the
      // editor. Unchecking Account 2 therefore removes its P&L from the log.
      const selectedResults = resultSave.error ? (trade.balanceResults || []) : (resultSave.data || []);
      const grossPnl = selectedResults.reduce((sum, result) => sum + (Number(result.grossPnl) || 0), 0);
      const commission = selectedResults.reduce((sum, result) => sum + (Number(result.commission) || 0), 0);
      const swap = selectedResults.reduce((sum, result) => sum + (Number(result.swap) || 0), 0);
      const pnl = selectedResults.reduce((sum, result) => sum + Number(result.netPnl ?? ((Number(result.grossPnl) || 0) - (Number(result.commission) || 0) - (Number(result.swap) || 0))), 0);
      // Totals only: screenshots were already written when the trade was created, so leave them out of this update.
      const { screenshots:_alreadySavedMedia, ...totalsOnlyTrade } = persistedTrade;
      const parentSave = await updateTrade(persistedTrade.id, { ...totalsOnlyTrade, userId:user.id, accountId:account.id, grossPnl, commission, swap, pnl });
      if (parentSave.error) { showWarning(`Trade saved, but its summary totals could not be synchronized: ${parentSave.error}`); return; }
      persistedTrade = parentSave.error ? { ...persistedTrade, grossPnl, commission, swap, pnl } : { ...persistedTrade, ...(parentSave.data || {}), screenshots:persistedTrade.screenshots, grossPnl, commission, swap, pnl };
      setAccounts((accs) => accs.map((item) => item.id !== account.id ? item : { ...item, trades: item.trades.map((itemTrade) => itemTrade.id === persistedTrade.id && (!itemTrade._pendingSaveToken || itemTrade._pendingSaveToken===optimisticTrade._pendingSaveToken) ? { ...persistedTrade, balanceResults:selectedResults } : itemTrade) }));
    }
    if(stagedTrade.receipt.mode==='cloud'&&!cloudMediaComplete(persistedTrade.screenshots)){
      showWarning('Trade metadata saved; original images remain on this device and their synchronization is pending.');return;
    }
    try{if(!await clearPendingTradeSave(user.id,account.id,trade.id,stagedTrade.receipt)){showWarning('A newer trade draft remains pending on this device.');return;}}
    catch(error){showWarning('Trade saved, but its pending recovery copy could not be confirmed. It remains on this device.');return;}
    const rewardPreset = Number(trade.rr);
    if (Number.isFinite(rewardPreset) && rewardPreset > 0) {
      const existingPresets = (account.rewardPresets || []).map(Number).filter((value) => Number.isFinite(value) && value > 0);
      if (!existingPresets.some((value) => Math.abs(value - rewardPreset) < 1e-9)) {
        const rewardPresets = [...existingPresets, rewardPreset].sort((left, right) => left - right);
        // This must be a field-level mutation. Passing the pre-edit account
        // snapshot here used to put its old trades array back into IndexedDB.
        const presetResult = await addRewardPreset(account.id, rewardPreset);
        if (presetResult.error) {
          showWarning(`Trade saved, but the reward preset could not be remembered: ${presetResult.error}`);
        } else {
          const committed = presetResult.data?.account || presetResult.data;
          const committedPresets = committed?.rewardPresets || rewardPresets;
          setAccounts((accs) => accs.map((item) => item.id === account.id ? mergeAccountPatch(item, { rewardPresets:committedPresets }) : item));
        }
      }
    }
    const tradesAfterSave = exists
      ? account.trades.map((item) => item.id === persistedTrade.id ? persistedTrade : item)
      : [...account.trades, persistedTrade];
    const markupIdsToSynchronize = [...new Set([previousTrade?.premarketMarkupId, persistedTrade.premarketMarkupId].filter(Boolean))];
    const markupResults = await Promise.all(markupIdsToSynchronize.map((markupId) => synchronizeMarkupLinkStatus(markupId, tradesAfterSave)));
    if (markupResults.some((saved) => !saved)) showWarning('Trade saved, but its linked trade plan status could not yet be synchronized. The trade link remains saved and can be retried safely.');
    await persistCustomInstrument(trade.asset);
    showSuccess(exists ? 'Trade updated.' : 'Trade saved.');
    })();
    return true;
  };

  const authorizeBrokerImport = async (plan) => {
    const trades = Array.isArray(plan) ? plan : plan?.trades;
    const cashMovements = Array.isArray(plan) ? [] : plan?.cashMovements;
    if (!memberAccessUiEnabled || (!trades?.length && !cashMovements?.length)) return true;
    const access = await onRefreshMemberAccess?.(true);
    const error = brokerImportAccessError(plan, access);
    if (error) { showError(error); return false; }
    return true;
  };

  const commitCloudBrokerImport = async (workspaceId, sourcePlan, onProgress, balanceId, newAccount = null, options = {}) => {
    const trades = Array.isArray(sourcePlan) ? sourcePlan : sourcePlan?.trades || [];
    const cash = Array.isArray(sourcePlan) ? [] : sourcePlan?.cashMovements || [];
    let snapshot = null;
    let target = newAccount;
    let newBalances = [];
    if (newAccount) {
      const drafts = newAccount.balances?.length ? newAccount.balances : [{
        name:'Primary account', startingBalance:newAccount.balance, baseCurrency:newAccount.baseCurrency,
      }];
      newBalances = drafts.map(draft => normaliseBalance({...draft, id:uuid()}, newAccount));
      target = {...newAccount, id:workspaceId, balances:newBalances, trades:[]};
    } else {
      const result = await readBrokerImportSnapshot(workspaceId, user.id);
      if (result.error) { showError(result.error); return false; }
      snapshot = result.data;
      target = reconcileImportedBases(snapshot.account);
    }
    const targetBalance = balanceId
      ? targetableBalances(target).find(balance => balance.id === balanceId)
      : targetableBalances(target)[0];
    if (balanceId && !targetBalance) { showError('Choose an account first'); return false; }
    const scope = isMultiBalanceWorkspace(target) && targetBalance ? scopeChallengeAccount(target,targetBalance) : target;
    if (accountLossGuardrails(scope).tradeEntryLocked || challengeLifecycle({},scope).failed) {
      showInfo('This account is locked. Restore the failed challenge through Finance or wait for the guardrail reset before importing.');
      return false;
    }
    const automation = workspaceId === account.id ? snapshot?.automation : null;
    const {unique, importedTradeUpdates, duplicates, challengeExistingTradeIds} =
      matchBrokerTrades(target.trades || [], trades, automation, trade => trade.importHasEvidence);
    if (!newAccount && !unique.length && !cash.length && !importedTradeUpdates.length && !duplicates.length) {
      if (!options.quiet) showInfo('Those trades are already in this account.');
      return options.quiet ? true : false;
    }
    const inserts = unique.map(trade => ({...toTrade(user.id,workspaceId,trade),id:uuid()}));
    const challengeIds = ['risk','streak','adaptive'].includes(automation?.mode)
      ? [...new Set([...inserts.map(row => row.id), ...challengeExistingTradeIds])] : [];
    const instruments = [...new Set(unique.map(trade => normalizeInstrument(trade.asset)).filter(instrument =>
      instrument && !DEFAULT_INSTRUMENTS.some(preset => sameInstrument(preset,instrument))))];
    const accountRow = newAccount ? accountInsertRows(user.id,newAccount).modern : null;
    if (accountRow) {
      // The import form creates a journal, with no feature activation.
      // Serializing inactive feature defaults would look like an edit to
      // Office's account guards and block a permitted trades-only import.
      const preferences = JSON.parse(accountRow.rating_style);
      accountRow.rating_style = JSON.stringify(Object.fromEntries(
        Object.entries(preferences).filter(([key]) => !/challenge|^caseStudy|finance/i.test(key)),
      ));
    }
    const response = await saveBrokerImport(user.id, workspaceId, snapshot?.version ?? null, {
      account:accountRow,
      balances:newBalances.map(balance => ({
        ...balanceRow(user.id,workspaceId,balance), id:balance.id,
        challenge_mode:null, risk_settings:balance.riskSettings,
      })),
      balance_id:targetBalance?.id ?? null,
      requires_trade_logs:trades.length>0,
      inserts,
      repairs:importedTradeUpdates.map(trade => ({
        id:trade.id, trade_time:trade.time || null, close_date:trade.closeDate || null,
        close_time:trade.closeTime || null, entry_price:trade.entryPrice === '' ? null : trade.entryPrice,
        exit_price:trade.exitPrice === '' ? null : trade.exitPrice,
      })),
      duplicates:duplicates.map(trade => ({id:trade.id,keep_id:trade.keepId})),
      cash:cash.map(({type,amount,date,note}) => ({type,amount,date,note})),
      challenge_ids:challengeIds,
      instruments:instruments.map(symbol => ({symbol, group:instrumentGroup(symbol)})),
    });
    if (response.error) { showError(response.error); return false; }
    onProgress?.(100);
    try {
      const refreshed = await loadFromServer();
      if (!refreshed) showWarning('The import committed. Refresh the journal to see the saved records.');
      if (response.data.challenge_linked) await challenge.reload();
    } catch {
      showWarning('The import committed. Refresh the journal to see the saved records.');
    }
    const {trade_count, cash_count, repaired_count, removed_count} = response.data;
    showInfo(options.source === 'mt5' ? `${trade_count} trade${trade_count === 1 ? '' : 's'} synced from MT5.` : `${trade_count} trade${trade_count === 1 ? '' : 's'}${cash_count ? ` and ${cash_count} cash movement${cash_count === 1 ? '' : 's'}` : ''} imported${repaired_count ? `; ${repaired_count} existing trades repaired` : ''}${removed_count ? `; ${removed_count} duplicate copies removed` : ''}.`);
    return true;
  };

  // MT5 wins: when a linked MT5 account reports its money in (deposits − withdrawals), the journal's starting
  // balance takes that figure unless they already match. Trades are never touched. Once per key and figure.
  const applyMt5Balances = async (workspace) => {
    const st = mt5State.current;
    st.applied = st.applied || new Set();
    const { data: rows } = await readMt5LinkAccounts(workspace.id);
    for (const row of rows) {
      const snap = mt5Snapshot(row);
      if (!snap || snap.starting == null) continue;
      const balances = workspace.balances || [];
      const target = row.balance_id ? balances.find((item) => item.id === row.balance_id) : (balances.length === 1 ? balances[0] : null);
      const mark = `${row.id}:${snap.starting}`;
      if (!target || st.applied.has(mark)) continue;
      st.applied.add(mark);
      const next = startingAfterLink(target.startingBalance, snap);
      if (!next.changed) continue;
      const saved = await updateWorkspaceBalance(user.id, workspace.id, { ...target, startingBalance: next.value });
      if (saved.error) { st.applied.delete(mark); continue; }
      setAccounts((items) => items.map((item) => item.id === workspace.id ? { ...item, balances: (item.balances || []).map((b) => b.id === target.id ? { ...b, ...(saved.data || {}), startingBalance: next.value } : b) } : item));
      showInfo(`Starting balance set from MT5: ${fmtMoney(next.value, workspace.baseCurrency)}.`);
    }
  };
  // MT5 live sync, run every 2 minutes while the journal is open and visible (and when it comes back).
  // One small read of the inbox; closed trades are saved through the broker import, then cleared.
  mt5SyncRef.current = async (force = false) => {
    const st = mt5State.current;
    const liveSyncAllowed = membership?.membership === 'owner' || memberAccess?.liveSyncAllowed === true;
    if (!liveSyncAllowed) { setMt5Running([]); return; }
    if (st.busy || localJournal.isLocalJournal() || !account?.id || account.isPlaceholder || (!force && document.hidden)) return;
    st.busy = true;
    try {
      if (force || st.linked === null || st.linked.workspace !== account.id) {
        const links = await listMt5Links(account.id);
        st.linked = { workspace: account.id, count: links.error ? 0 : links.data.length, links: links.error ? [] : links.data };
        if (st.linked.count) await applyMt5Balances(account);
      }
      if (!st.linked.count) { setMt5Running([]); return; }
      // Trade panel rules (EA 1.12): each linked account's challenge level risk and target, loss limits and lock,
      // saved on its sync link when they change and every 10 minutes (so the EA knows they're current).
      try {
        st.rulesSent = st.rulesSent || {};
        const many = isMultiBalanceWorkspace(account);
        for (const link of st.linked.links || []) {
          const target = many ? (link.balance_id ? targetableBalances(account).find((balance) => balance.id === link.balance_id) : targetableBalances(account)[0]) : null;
          if (many && !target) continue;
          const rules = target
            ? mt5EaRules({ scope: scopeChallengeAccount(account, target), progress: challengeStateFor(target.id) })
            : mt5EaRules({ scope: account, resolved: challenge.state });
          if (!rules) continue;
          const key = mt5EaRulesKey(rules), sent = st.rulesSent[link.id];
          if (sent && sent.key === key && Date.now() - sent.at < 10 * 60 * 1000) continue;
          const saved = await saveMt5Rules(link.id, rules);
          if (!saved.error) st.rulesSent[link.id] = { key, at: Date.now() };
        }
      } catch { /* rules are a convenience for the EA; the sync carries on without them */ }
      const inbox = await readMt5Inbox(account.id, { history: false });
      if (inbox.error) return;
      const { running, live } = sortInbox(inbox.data);
      setMt5Running(running.map(runningRow));
      // Open positions are running trades in Trade Logs, the same row a hand-logged trade with no exit uses.
      // When MT5 closes one, that same row is filled in. The ticket is the link, so nothing is added twice,
      // and nothing written in the journal (notes, rating, tags, mistakes, mood, screenshots, rule checks) is sent.
      const multi = isMultiBalanceWorkspace(account);
      const mt5Target = (balanceId) => !multi ? null : (balanceId ? targetableBalances(account).find((balance) => balance.id === balanceId) : targetableBalances(account)[0]) || null;
      const mt5Writable = (target) => {
        if (tradeLogsReadOnly || (multi && !target)) return false;
        const scope = target ? scopeChallengeAccount(account, target) : account;
        return !(accountLossGuardrails(scope).tradeEntryLocked || challengeLifecycle({}, scope).failed);
      };
      const mt5Known = async (ticket) => {
        const id = await mt5TradeId(account.id, ticket);
        const local = (account.trades || []).find((trade) => trade.id === id || mt5TicketOf(trade) === ticket);
        if (local) return { id, trade: local };
        const found = await findMt5Trade(account.id, ticket);
        return { id, trade: found.data || null };
      };
      const putTrade = (saved) => setAccounts((items) => items.map((item) => item.id !== account.id ? item : { ...item, trades: item.trades.some((trade) => trade.id === saved.id) ? item.trades.map((trade) => trade.id === saved.id ? { ...trade, ...saved } : trade) : [...item.trades, saved] }));
      for (const row of running) {
        const target = mt5Target(row.balance_id);
        if (!mt5Writable(target)) continue;
        const { id, trade: known } = await mt5Known(row.ticket);
        if (known) {
          // A stop or target set after the trade opened: copy it in, only where the journal has none.
          const missing = known.stopLossPrice === "" || known.stopLossPrice == null || known.takeProfitPrice === "" || known.takeProfitPrice == null;
          const sl = Number(row.state?.sl) || Number(row.state?.sl0) || null, tp = Number(row.state?.tp) || Number(row.state?.tp0) || null;
          if (missing && (sl || tp) && isRunningTrade(known)) { const filled = await fillMt5Levels(known.id, { stopLossPrice: sl, takeProfitPrice: tp }); if (filled.data) putTrade({ ...filled.data, balanceResults: known.balanceResults || [] }); }
          continue;
        }
        const draft = runningPositionToTrade(row.state, { sessionOf: entrySessionFromOpenTime });
        if (!draft) continue;
        const created = await createMt5RunningTrade(user.id, account.id, id, draft);
        if (created.error || created.exists || !created.data) continue;
        let saved = created.data;
        if (target) {
          const result = await saveTradeBalanceResults(user.id, saved.id, [{ balanceId: target.id, status: 'open', positionSize: Number(row.state?.volume) || '', entryPrice: draft.entryPrice, exitPrice: '', grossPnl: 0, commission: 0, swap: 0, netPnl: 0, closeDate: null, closeTime: null }]);
          if (!result.error) saved = { ...saved, balanceResults: result.data || [] };
        }
        putTrade(saved);
      }
      // Close a running trade from MT5's closed position: the real exit, money, fees and swap, and its account result.
      const closeRunning = async (row, known) => {
          const target = mt5Target(row.balance_id);
          const fields = closingFields(row.state);
          if (!fields || !mt5Writable(target)) return false;
          const closed = await closeMt5Trade(known.id, fields, MT5_RUNNING_MARKER);
          if (closed.error || !closed.data) return false;
          let saved = { ...closed.data, balanceResults: known.balanceResults || [] };
          if (target) {
            const prior = (known.balanceResults || []).find((result) => result.balanceId === target.id) || {};
            const result = await saveTradeBalanceResults(user.id, known.id, [{ ...prior, balanceId: target.id, status: 'closed', entryPrice: prior.entryPrice ?? known.entryPrice, exitPrice: fields.exitPrice, closeDate: fields.closeDate, closeTime: fields.closeTime, grossPnl: fields.grossPnl, commission: fields.commission, swap: fields.swap, netPnl: fields.pnl }]);
            if (result.error) return false;
            saved = { ...saved, balanceResults: [...(known.balanceResults || []).filter((item) => item.balanceId !== target.id), ...(result.data || [])] };
          }
          putTrade(saved);
          await clearMt5Inbox(row.link_id, [row.ticket]);
          return true;
      };
      const toImport = [];
      for (const row of live) {
        const { trade: known } = await mt5Known(row.ticket);
        if (!known || !isRunningTrade(known)) { toImport.push(row); continue; }
        await closeRunning(row, known);
      }
      // Past closed positions the EA sends (or sends again): any that are still running here are closed the same way.
      // The rest stay for Live sync's import, which shows them before anything is added.
      const past = await readMt5Inbox(account.id, { history: true });
      if (!past.error) for (const row of past.data || []) {
        if (!row?.state) continue;
        const { trade: known } = await mt5Known(row.ticket);
        if (known && isRunningTrade(known)) { await closeRunning(row, known); continue; }
        // Already closed here but missing its entry, stop or target: fill just those from MT5.
        if (known && String(mt5TicketOf(known)) === String(row.ticket) && (known.entryPrice === "" || known.entryPrice == null || known.stopLossPrice === "" || known.stopLossPrice == null || known.takeProfitPrice === "" || known.takeProfitPrice == null)) {
          const fields = closingFields(row.state);
          if (!fields || !mt5Writable(mt5Target(row.balance_id))) continue;
          const filled = await fillMt5Levels(known.id, fields);
          if (filled.error) continue;
          if (filled.data) putTrade({ ...filled.data, balanceResults: known.balanceResults || [] });
          await clearMt5Inbox(row.link_id, [row.ticket]);
        }
      }
      const byLink = new Map();
      toImport.forEach((row) => { if (!st.stuck.has(`${row.link_id}:${row.ticket}:${row.updated_at}`)) byLink.set(row.link_id, [...(byLink.get(row.link_id) || []), row]); });
      for (const [linkId, rows] of byLink) {
        const trades = rows.map((row) => positionToTrade(row.state, { sessionOf: entrySessionFromOpenTime })).filter(Boolean);
        const ok = trades.length ? await commitCloudBrokerImport(account.id, { trades }, null, rows[0].balance_id || null, null, { quiet: true, source: 'mt5' }) : true;
        if (ok) await clearMt5Inbox(linkId, rows.map((row) => row.ticket));
        else rows.forEach((row) => st.stuck.add(`${row.link_id}:${row.ticket}:${row.updated_at}`));
      }
    } finally { st.busy = false; }
  };
  const mt5LiveSyncProps = {
    available: !localJournal.isLocalJournal(), sessionOf: entrySessionFromOpenTime,
    locked: !(membership?.membership === 'owner' || memberAccess?.liveSyncAllowed === true),
    contact: memberAccess?.supportEmail,
    api: { list: listMt5Links, create: createMt5Link, revoke: revokeMt5Link, readInbox: (id) => readMt5Inbox(id, { history: null }), clear: clearMt5Inbox },
    onAddTrades: (trades, balanceId) => commitCloudBrokerImport(account.id, { trades }, null, balanceId, null, { quiet: true, source: 'mt5' }),
  };

  const importTradesToAccount = async (targetAccount, plan, onProgress, targetBalanceId = null) => {
    if (!await authorizeBrokerImport(plan)) return false;
    return persistBrokerImport(targetAccount, plan, onProgress, targetBalanceId);
  };

  // Called only after the whole plan passes the access check, including when
  // account creation is the first write in the import workflow.
  const persistBrokerImport = async (targetAccount, plan, onProgress, targetBalanceId = null) => {
    if (!localJournal.isLocalJournal()) {
      return commitCloudBrokerImport(targetAccount.id, plan, onProgress, targetBalanceId);
    }
    targetAccount = reconcileImportedBases(targetAccount);
    const trades = Array.isArray(plan) ? plan : plan?.trades || [];
    const cashMovements = Array.isArray(plan) ? [] : plan?.cashMovements || [];
    const targetBalance = targetBalanceId ? targetableBalances(targetAccount).find((balance) => balance.id === targetBalanceId) || null : targetableBalances(targetAccount)[0] || null;
    if (targetBalanceId && !targetBalance) { showError('Choose an account first'); return false; }
    const importScope=isMultiBalanceWorkspace(targetAccount)?scopeChallengeAccount(targetAccount,targetBalance || activeBalances(targetAccount)[0]):targetAccount;
    if(accountLossGuardrails(importScope).tradeEntryLocked || challengeLifecycle({},importScope).failed){showInfo('This account is locked. Restore the failed challenge through Finance or wait for the guardrail reset before importing.');return false;}
    const {unique, importedTradeUpdates, duplicates:duplicateImportedTrades, challengeExistingTradeIds} =
      matchBrokerTrades(targetAccount.trades || [], trades,
        targetAccount.id === account.id ? challenge.state.automation : null,
        trade => tradeScreenshotItems(trade.screenshots).length > 0);
    if (!unique.length && !cashMovements.length && !importedTradeUpdates.length && !duplicateImportedTrades.length) { showInfo("Those trades are already in this account."); return false; }
    const imported = [];
    const total = unique.length + cashMovements.length + importedTradeUpdates.length + duplicateImportedTrades.length;
    let completed = 0;
    for (const trade of duplicateImportedTrades) {
      const result = await deleteTrade(trade.id);
      if (result.error) { showError(result.error); return false; }
      completed += 1; onProgress?.(Math.round(completed / total * 100));
    }
    for (const trade of importedTradeUpdates) {
      const result = await updateTrade(trade.id, { ...trade, userId: user.id, accountId: targetAccount.id });
      if (result.error) { showError(result.error); return false; }
      completed += 1; onProgress?.(Math.round(completed / total * 100));
    }
    for (const trade of unique) {
      const result = await createTrade(user.id, targetAccount.id, { ...trade });
      if (result.error) { showError(result.error); return false; }
      let importedTrade = result.data;
      if (targetBalance) {
        const balanceResult = await saveTradeBalanceResults(user.id, result.data.id, [{
          balanceId: targetBalance.id,
          grossPnl: trade.grossPnl ?? trade.pnl,
          commission: trade.commission ?? 0,
          swap: trade.swap ?? 0,
          netPnl: trade.pnl,
          entryPrice: trade.entryPrice,
          exitPrice: trade.exitPrice,
          closeDate: trade.closeDate,
          closeTime: trade.closeTime,
          status: "closed",
        }]);
        if (balanceResult.error) { showError(`${balanceResult.error} The trade could not be assigned to ${targetBalance.name}.`); return false; }
        importedTrade = { ...result.data, balanceResults: balanceResult.data };
      }
      imported.push(importedTrade);
      completed += 1; onProgress?.(Math.round(completed / total * 100));
    }
    const existingCash = targetAccount.financeMovements || [];
    const movementKey = (movement) => [movement.type, Number(movement.amount).toFixed(2), movement.date, movement.source || "trading"].join("|");
    const knownCash = new Map(existingCash.map((movement) => [movementKey(movement), movement]));
    const importedCash = [];
    const relabelledCash = [];
    let importedDepositBase = 0;
    for (const movement of cashMovements) {
      const key = movementKey(movement);
      const existing = knownCash.get(key);
      if (existing) {
        // Upgrade deposits made by the earlier importer so they become account base
        // rather than being counted a second time as a new cash event.
        const originalNote = movement.note?.replace(importedAccountBaseNote, "").trim();
        if (movement.type === "deposit" && !existing.note?.startsWith(importedAccountBaseNote) && existing.note === originalNote) {
          const result = await updateFinanceMovement(existing.id, { note: movement.note });
          if (result.error) { showError(result.error); return false; }
          relabelledCash.push(result.data); importedDepositBase += movement.amount;
        }
        completed += 1; onProgress?.(Math.round(completed / total * 100)); continue;
      }
      const result = await createFinanceMovement(user.id, targetAccount.id, { ...movement, balanceId: targetBalance?.id || null });
      if (result.error) { showError(`${result.error} Apply supabase/finance_migration.sql if this is a new database.`); return false; }
      knownCash.set(key, result.data); importedCash.push(result.data);
      if (movement.type === "deposit") importedDepositBase += movement.amount;
      completed += 1; onProgress?.(Math.round(completed / total * 100));
    }
    const nextAccount = { ...targetAccount, balance: Number((Number(targetAccount.balance || 0) + importedDepositBase).toFixed(2)) };
    if (importedDepositBase > 0) {
      if (targetBalance) {
        const fundedBalance = { ...targetBalance, startingBalance: Number((Number(targetBalance.startingBalance || 0) + importedDepositBase).toFixed(2)) };
        const savedBalance = await updateWorkspaceBalance(user.id, targetAccount.id, fundedBalance);
        if (savedBalance.error) { showError(savedBalance.error); return false; }
        nextAccount.balances = (targetAccount.balances || []).map(balance => balance.id === targetBalance.id ? savedBalance.data : balance);
      }
      const result = await updateAccount(targetAccount.id, { balance:nextAccount.balance });
      if (result.error) { showError(result.error); return false; }
    }
    setAccounts((items) => items.map((item) => item.id === targetAccount.id ? { ...nextAccount, trades: [...(item.trades || []).filter((trade) => !duplicateImportedTrades.some((duplicate) => duplicate.id === trade.id)).map((trade) => importedTradeUpdates.find((updated) => updated.id === trade.id) || trade), ...imported], financeMovements: [...importedCash, ...relabelledCash, ...(item.financeMovements || []).filter((movement) => !relabelledCash.some((updated) => updated.id === movement.id))] } : item));
    const challengeTradeIds = [...new Set([...imported.map((trade) => trade.id), ...challengeExistingTradeIds])];
    if (targetAccount.id === account.id && challengeTradeIds.length && challenge.state.automation?.mode) {
      const challengeSaved = await challenge.includeImportedTrades(challengeTradeIds);
      if (!challengeSaved) showError("Trades were imported, but challenge progress could not be updated. Open Challenge and retry after checking its connection.");
    }
    for (const instrument of [...new Set(imported.map((trade) => trade.asset))]) await persistCustomInstrument(instrument);
    showInfo(`${imported.length} trade${imported.length === 1 ? "" : "s"}${importedCash.length ? ` and ${importedCash.length} cash movement${importedCash.length === 1 ? "" : "s"}` : ""}${duplicateImportedTrades.length ? `; ${duplicateImportedTrades.length} duplicate broker import${duplicateImportedTrades.length === 1 ? "" : "s"} removed` : ""}${importedTradeUpdates.length ? `; import details repaired on ${importedTradeUpdates.length} existing trade${importedTradeUpdates.length === 1 ? "" : "s"}` : ""}${importedDepositBase ? `; ${fmtMoney(importedDepositBase)} added to the account base` : ""}${unique.length !== trades.length ? `; ${trades.length - unique.length} duplicate${trades.length - unique.length === 1 ? " was" : "s were"} skipped` : ""}.`);
    return true;
  };

  const handleDeleteTrade = async (id) => {
    if (rejectTradeLogsChange()) return false;
    if (guardrails.tradeEntryLocked) { showInfo("This account is locked by its loss limit. Trade changes resume after the applicable reset period."); return; }
    const deletedTrade = account.trades.find((trade) => trade.id === id);
    const res = await deleteTrade(id);
    if (res.error) { showError(res.error); return; }
    setAccounts((accs) => accs.map((a) => (a.id !== account.id ? a : { ...a, trades: a.trades.filter((t) => t.id !== id) })));
    if (deletedTrade?.premarketMarkupId) {
      const remainingTrades = account.trades.filter((trade) => trade.id !== id);
      if (!await synchronizeMarkupLinkStatus(deletedTrade.premarketMarkupId, remainingTrades)) {
        showWarning('Trade deleted, but its trade plan status could not yet be synchronized. The status will retry safely.');
      }
    }
  };

  const persistCustomInstrument = async (value) => {
    const instrument = normalizeInstrument(value);
    if (!instrument || DEFAULT_INSTRUMENTS.some((preset) => sameInstrument(preset, instrument)) || customInstruments.some((item) => sameInstrument(customInstrumentSymbol(item), instrument))) return;
    const next = [...customInstruments, {symbol: instrument, group: instrumentGroup(instrument)}];
    const res = await saveManagedLists(user.id, { instruments: next });
    if (res.error) return showError(res.error);
    setCustomInstruments(next);
  };
  const handleClassificationSave = async (section,value,workspace) => {
    if (!classificationWritingEnabled || !workspace?.id || workspace.id !== account?.id || tradeLogsReadOnly) {
      throw new Error('Journal Setup is read-only for this workspace.');
    }
    const localMode=localJournal.isLocalJournal();
    const request=classificationSaveRequest(workspace,section,value);
    const result=await saveWorkspaceClassification(request);
    if (result.error || !result.data?.[section]) throw new Error(result.error || 'Could not confirm Journal Setup was saved.');
    if (localMode !== localJournal.isLocalJournal()) return;
    const confirmed=result.data[section];
    // An in-flight journal read may have started before this confirmed save.
    // Abandon its snapshot and revalidate through the existing journal event.
    journalLoadSequence.current++;
    setAccounts(items=>items.map(item => item.id!==workspace.id || (item.classification?.[section]?.revision ?? 0)>confirmed.revision
      ? item : {...item,classification:{...item.classification,[section]:confirmed}}));
    window.dispatchEvent(new CustomEvent('tj:journal-changed'));
  };
  const saveList = async (kind, next) => {
    if (kind === "instruments") {
      const normalized = normalizedCustomInstruments(next);
      const res = await saveManagedLists(user.id, { instruments: normalized });
      if (res.error) return showError(res.error);
      setCustomInstruments(normalized);
      return;
    }
    const field = kind === "types" ? "typeTags" : kind === "mistakes" ? "mistakeTags" : kind === "hiddenMistakes" ? "hiddenMistakeTags" : "confluenceSessions";
    const patch = { [field]: next };
    const res = await updateAccount(account.id, patch);
    if (res.error) return showError(res.error);
    const committed = res.data || patch;
    setAccounts((items) => items.map((item) => item.id === account.id ? mergeAccountPatch(item, committed) : item));
  };
  // Goals page: a target set there is saved to the same Account Settings goal the Settings page edits.
  const saveGoalsFromGoals = async (workspaceId, balanceId, patch) => {
    if (goalsAreReadOnly(memberAccess)) return { error: 'Goals is read-only for this account.' };
    const workspace = (accounts || []).find((item) => item.id === workspaceId);
    if (!workspace) return { error: 'Account not found.' };
    if (balanceId) {
      const balance = (workspace.balances || []).find((item) => item.id === balanceId);
      if (!balance) return { error: 'Trading account not found.' };
      const updatedBalance = { ...balance, goals: { ...(balance.goals || {}), ...(patch.monthlyGoalPct !== undefined ? { monthlyGoalPct: Number(patch.monthlyGoalPct) || 0 } : {}), ...(patch.yearlyGoalPct !== undefined ? { yearlyGoalPct: Number(patch.yearlyGoalPct) || 0 } : {}) } , ...(patch.dailyLossLimitPct !== undefined || patch.monthlyLossLimitPct !== undefined ? { guardrails: { ...(balance.guardrails || {}), ...(patch.dailyLossLimitPct !== undefined ? { dailyLossLimitPct: Number(patch.dailyLossLimitPct) || 0 } : {}), ...(patch.monthlyLossLimitPct !== undefined ? { monthlyLossLimitPct: Number(patch.monthlyLossLimitPct) || 0 } : {}) } } : {}) };
      const saved = await updateWorkspaceBalance(user.id, workspace.id, updatedBalance);
      if (saved.error) { showError(saved.error); return { error: saved.error }; }
      setAccounts((items) => items.map((item) => item.id === workspace.id ? { ...item, balances: (item.balances || []).map((target) => target.id === balance.id ? { ...target, ...saved.data } : target) } : item));
      return {};
    }
    const accountFields = createAccountPatch(patch);
    const res = await updateAccount(workspace.id, accountFields);
    if (res.error) { showError(res.error); return { error: res.error }; }
    setAccounts((items) => items.map((item) => item.id === workspace.id ? mergeAccountPatch(item, res.data || accountFields) : item));
    return {};
  };
  // Analytics: loss caps set from the empty Guardrail card are saved to the same loss limits as Account Settings.
  const saveLossCapsFromAnalytics = async (caps, balanceId) => {
    const workspace = (accounts || []).find((item) => item.id === account.id);
    if (!workspace) return { error: 'Account not found.' };
    const next = { dailyLossLimitPct: Number(caps.dailyLossLimitPct) || 0, monthlyLossLimitPct: Number(caps.monthlyLossLimitPct) || 0 };
    if (balanceId) {
      const balance = (workspace.balances || []).find((item) => item.id === balanceId);
      if (!balance) return { error: 'Trading account not found.' };
      const saved = await updateWorkspaceBalance(user.id, workspace.id, { ...balance, guardrails: { ...(balance.guardrails || {}), ...next } });
      if (saved.error) { showError(saved.error); return { error: saved.error }; }
      setAccounts((items) => items.map((item) => item.id === workspace.id ? { ...item, balances: (item.balances || []).map((target) => target.id === balance.id ? { ...target, ...saved.data } : target) } : item));
      return {};
    }
    const fields = createAccountPatch(next);
    const res = await updateAccount(workspace.id, fields);
    if (res.error) { showError(res.error); return { error: res.error }; }
    setAccounts((items) => items.map((item) => item.id === workspace.id ? mergeAccountPatch(item, res.data || fields) : item));
    return {};
  };
  const persistPendingCaseStudySnapshot = (workspace, baseRevision=profileCaseStudyRevisionRef.current) => {
    const saved=saveCaseStudySyncOutbox(user.id,pendingCaseStudySnapshot(workspace,baseRevision));
    if (saved.error) { setProfileCaseStudySyncStatus('Local save failed'); throw new Error(saved.error); }
    caseStudySyncOutboxRef.current=saved.data;
    return saved.data;
  };
  const persistCaseStudyConflict = (local, cloud, cloudRevision) => {
    const saved=saveCaseStudySyncOutbox(user.id,conflictCaseStudySnapshot(local,cloud,cloudRevision));
    if (saved.error) { setProfileCaseStudySyncStatus('Local save failed'); throw new Error(saved.error); }
    caseStudySyncOutboxRef.current=saved.data;
    profileCaseStudyConflictRef.current=saved.data.conflict;
    setProfileCaseStudyConflict(saved.data.conflict);
    setProfileCaseStudySyncStatus('Sync conflict');
    return saved.data.conflict;
  };
  const clearConfirmedCaseStudySnapshot = workspace => {
    const pending=caseStudySyncOutboxRef.current?.pending;
    // A later edit may already have replaced this request's durable snapshot.
    // Never clear that newer recovery record on an older response.
    if (!pending || !sameProfileCaseStudyLibrary(pending.workspace,workspace)) return true;
    const confirmed=confirmCaseStudySyncOutbox(user.id);
    if (confirmed.error) { setProfileCaseStudySyncStatus('Local save failed'); return false; }
    caseStudySyncOutboxRef.current=confirmed.data || null;
    return true;
  };
  const confirmAmbiguousCaseStudySave = async (workspace, originalError) => {
    const cloud=await loadProfileCaseStudyLibrary(user.id);
    if (cloud.error) {
      setProfileCaseStudySyncStatus(/^(network|unavailable)$/.test(cloud.failure?.kind || '') ? 'Sync unavailable' : 'Sync failed');
      throw new Error(originalError || cloud.error);
    }
    if (cloud.data != null && sameProfileCaseStudyLibrary(workspace,cloud.data)) {
      profileCaseStudyWorkspaceRef.current=cloud.data; profileCaseStudyWorkspaceOwnerRef.current=user.id;
      profileCaseStudyRevisionRef.current=cloud.revision ?? null; setProfileCaseStudyRevision(cloud.revision ?? null);
      if (clearConfirmedCaseStudySnapshot(workspace)) setProfileCaseStudySyncStatus('Synced');
      return cloud.data;
    }
    const local=caseStudySyncOutboxRef.current?.pending?.workspace || workspace;
    persistCaseStudyConflict(local,cloud.data || {},cloud.revision ?? null);
    throw new Error('Sync conflict: the cloud response could not confirm this save. Both versions are stored on this device until reconciliation.');
  };
  const commitCaseStudyCloudSave = async caseStudyWorkspace => {
    if (membershipPreviewEnabled && localJournal.isLocalJournal()) {
      throw new Error('Cloud sync was paused. Your pending Case Study changes are preserved.');
    }
    const existingConflict=profileCaseStudyConflictRef.current;
    if (existingConflict) {
      persistCaseStudyConflict(caseStudyWorkspace,existingConflict.cloud,existingConflict.cloudRevision);
      throw new Error('Sync conflict: local changes are stored on this device. Reconcile the two versions before saving to cloud.');
    }
    // Re-record immediately before the request with the latest confirmed
    // revision. A queued newer edit remains protected by its own snapshot.
    const newest=caseStudySyncOutboxRef.current?.pending;
    // A later edit may have already stored a newer snapshot while this request
    // waited in the queue. Do not replace that newer recovery point.
    if (!newest || sameProfileCaseStudyLibrary(newest.workspace,caseStudyWorkspace)) {
      persistPendingCaseStudySnapshot(caseStudyWorkspace,profileCaseStudyRevisionRef.current);
    }
    if (profileCaseStudyCloudUnavailable.current) {
      setProfileCaseStudySyncStatus('Sync unavailable');
      return caseStudyWorkspace;
    }
    setProfileCaseStudySyncStatus('Syncing');
    const res=await saveProfileCaseStudyLibrary(user.id,caseStudyWorkspace,profileCaseStudyRevisionRef.current);
    if (res.conflict) {
      const local=caseStudySyncOutboxRef.current?.pending?.workspace || caseStudyWorkspace;
      persistCaseStudyConflict(local,res.data || {},res.revision ?? null);
      throw new Error('Sync conflict: this library changed on another device. Both versions are stored on this device until reconciliation.');
    }
    if (res.error) return confirmAmbiguousCaseStudySave(caseStudyWorkspace,res.error);
    profileCaseStudyWorkspaceRef.current=res.data; profileCaseStudyWorkspaceOwnerRef.current=user.id;
    profileCaseStudyRevisionRef.current=res.revision; setProfileCaseStudyRevision(res.revision);
    if (clearConfirmedCaseStudySnapshot(caseStudyWorkspace)) setProfileCaseStudySyncStatus('Synced');
    return res.data;
  };
  const handleSaveMobileCaseStudyPatch = async request => {
    const mode=localJournal.isLocalJournal();
    const commit=async()=>{
      caseStudySaveSeqRef.current++;
      try {
        if(mode!==localJournal.isLocalJournal())throw new Error('Storage mode changed; mobile edits are retained.');
        if(membershipPreviewEnabled&&!mode&&membership?.cloudWritesAllowed!==true)throw new Error('Cloud write access could not be confirmed.');
        if(profileCaseStudyState.status!=='ready')throw new Error('Case Study Library must load before changes can be saved.');
        let workspace,revision;
        if(mode){
          const saved=await localJournal.saveProfileCaseStudyLibrary(user.id,request.workspace);
          if(saved.error)throw new Error(saved.error);workspace=saved.data;revision=null;setProfileCaseStudySyncStatus('Saved locally');
        }else{
          if(profileCaseStudyConflictRef.current)throw new Error('Reconcile the existing Case Study conflict before saving.');
          if(profileCaseStudyRevisionRef.current!==request.baseRevision){
            persistCaseStudyConflict(request.workspace,profileCaseStudyWorkspaceRef.current||{},profileCaseStudyRevisionRef.current);
            return {outcome:conflictOutcome('The library changed. Both versions are retained.')};
          }
          persistPendingCaseStudySnapshot(request.workspace,request.baseRevision);
          const saved=await saveProfileCaseStudyLibrary(user.id,request.workspace,request.baseRevision);
          if(saved.conflict){persistCaseStudyConflict(request.workspace,saved.data||{},saved.revision);return {outcome:conflictOutcome()};}
          if(saved.error){workspace=await confirmAmbiguousCaseStudySave(request.workspace,saved.error);revision=profileCaseStudyRevisionRef.current;}
          else {workspace=saved.data;revision=saved.revision;}
          if(!workspace||!Number.isInteger(revision))throw new Error('The Case Study save returned no verified revision. Your edits are retained.');
          profileCaseStudyRevisionRef.current=revision;setProfileCaseStudyRevision(revision);
          if(clearConfirmedCaseStudySnapshot(workspace))setProfileCaseStudySyncStatus('Synced');
        }
        profileCaseStudyWorkspaceRef.current=workspace;profileCaseStudyWorkspaceOwnerRef.current=user.id;
        setProfileCaseStudyWorkspace(workspace);setProfileCaseStudyState({status:'ready',workspace,message:''});
        return {workspace,revision,outcome:savedOutcome({target:mode?'local':'cloud',operationId:request.operationId,revision:mode?Math.max(1,request.draftRevision):String(revision)})};
      }catch(error){showError(error.message);return {outcome:unknownOutcome(error.message)};}
      finally{caseStudySaveSeqRef.current++;}
    };
    caseStudySaveQueue.current=caseStudySaveQueue.current.then(commit,commit);return caseStudySaveQueue.current;
  };
  const handleSaveCaseStudyWorkspace = async (caseStudyWorkspace) => {
    caseStudySaveSeqRef.current+=1;
    try { return await saveCaseStudyWorkspaceNow(caseStudyWorkspace); }
    finally { caseStudySaveSeqRef.current+=1; }
  };
  const saveCaseStudyWorkspaceNow = async (caseStudyWorkspace) => {
    if (membershipPreviewEnabled && !localJournal.isLocalJournal() && membership?.cloudWritesAllowed !== true) {
      throw new Error('Cloud write access could not be confirmed.');
    }
    if (profileCaseStudyState.status !== 'ready') throw new Error('Case Study Library is read-only until its authoritative profile library loads successfully.');
    if (localJournal.isLocalJournal()) { const saved=await localJournal.saveProfileCaseStudyLibrary(user.id,caseStudyWorkspace); if(saved.error) { setProfileCaseStudySyncStatus('Local save failed'); throw new Error(saved.error); } profileCaseStudyWorkspaceRef.current=saved.data; profileCaseStudyWorkspaceOwnerRef.current=user.id; setProfileCaseStudySyncStatus('Saved locally'); return saved.data; }
    // Persist before queuing. Closing the tab while another request is active
    // therefore still leaves the newest edit recoverable on this device.
    persistPendingCaseStudySnapshot(caseStudyWorkspace,profileCaseStudyRevisionRef.current);
    const commit=()=>commitCaseStudyCloudSave(caseStudyWorkspace);
    caseStudySaveQueue.current=caseStudySaveQueue.current.then(commit,commit);
    return caseStudySaveQueue.current;
  };
  const handleSaveTemporaryCaseStudyWorkspace = async (caseStudyWorkspace) => {
    const saved=saveTemporaryCaseStudyLibrary(user.id, caseStudyWorkspace);
    if (saved.error) throw new Error(saved.error);
    // The editor already owns this in-memory value. Avoid remounting it after
    // every local write, while refreshes still reload this isolated snapshot.
    temporaryCaseStudyWorkspaceOwnerRef.current=user.id;
    setProfileCaseStudySyncStatus('Saved locally');
    return saved.data;
  };
  const prepareCaseStudyLibraryUpload = async (workspace) => {
    const temporary=workspace || (temporaryCaseStudyWorkspaceOwnerRef.current === user.id ? temporaryCaseStudyWorkspace : null);
    if (!temporary || (membershipPreviewEnabled && localJournal.isLocalJournal())) return {kind:'nothing-to-upload'};
    const loaded=await loadProfileCaseStudyLibrary(user.id);
    if (loaded.error) { setProfileCaseStudySyncStatus(loaded.failure?.kind==='network' ? 'Sync failed' : 'Cloud unavailable'); showError(loaded.error); return null; }
    const plan=planTemporaryLibraryUpload({temporaryLibrary:temporary,cloudLibrary:loaded.data,cloudRevision:loaded.revision});
    if (plan.kind === 'nothing-to-upload' || plan.kind === 'already-synced') { setProfileCaseStudySyncStatus('Synced'); showInfo('Your device-only Case Study Library already matches cloud storage.'); return plan; }
    return {...plan,local:temporary,cloud:loaded.data,upload:async()=>{
      caseStudySaveSeqRef.current+=1;
      try {
        persistPendingCaseStudySnapshot(temporary, plan.expectedRevision);
        setProfileCaseStudySyncStatus('Uploading');
        const saved=await saveProfileCaseStudyLibrary(user.id, temporary, plan.expectedRevision);
        if (saved.conflict) {
          persistCaseStudyConflict(temporary,saved.data || {},saved.revision);
          showError('Cloud storage changed before the upload completed. Both copies remain protected; choose a version again before retrying.');
          return {kind:'conflict'};
        }
        if (saved.error) { setProfileCaseStudySyncStatus('Sync failed'); showError(saved.error); return {kind:'failed'}; }
        setProfileCaseStudyWorkspace(saved.data); profileCaseStudyWorkspaceRef.current=saved.data; profileCaseStudyWorkspaceOwnerRef.current=user.id;
        profileCaseStudyRevisionRef.current=saved.revision; setProfileCaseStudyRevision(saved.revision);
        setProfileCaseStudyState({status:'ready',workspace:saved.data,message:''});
        profileCaseStudyConflictRef.current=null; setProfileCaseStudyConflict(null);
        clearConfirmedCaseStudySnapshot(temporary);
        setProfileCaseStudySyncStatus('Synced');
        showInfo('Case Study Library uploaded and confirmed in cloud storage. The device copy remains protected.');
        return {kind:'synced'};
      } finally { caseStudySaveSeqRef.current+=1; }
    }};
  };
  const retryPendingCaseStudyLibrarySync = async () => {
    const pending=caseStudySyncOutboxRef.current?.pending;
    if (!pending) return;
    if (profileCaseStudyConflictRef.current) return showError('This Case Study Library has a sync conflict. Both copies are protected on this device; reconciliation is required before retrying cloud sync.');
    const cloud=await loadProfileCaseStudyLibrary(user.id);
    if (cloud.error) { setProfileCaseStudySyncStatus(/^(network|unavailable)$/.test(cloud.failure?.kind || '') ? 'Sync unavailable' : 'Sync failed'); return showError(cloud.error); }
    const plan=planPendingLibraryRecovery({pending,cloudLibrary:cloud.data,cloudRevision:cloud.revision});
    if (plan.kind==='confirmed') {
      profileCaseStudyRevisionRef.current=plan.revision; setProfileCaseStudyRevision(plan.revision);
      if (clearConfirmedCaseStudySnapshot(pending.workspace)) setProfileCaseStudySyncStatus('Synced');
      return showInfo('Your Case Study Library is confirmed in cloud storage.');
    }
    if (plan.kind==='reconciliation-required') {
      persistCaseStudyConflict(plan.local,plan.cloud || {},plan.cloudRevision);
      return showError('Cloud storage contains a different Case Study Library. Both versions are stored on this device; reconciliation is required.');
    }
    profileCaseStudyCloudUnavailable.current=false;
    profileCaseStudyRevisionRef.current=plan.expectedRevision; setProfileCaseStudyRevision(plan.expectedRevision);
    try { await handleSaveCaseStudyWorkspace(pending.workspace); }
    catch (error) { showError(error?.message || 'The Case Study Library could not be synchronized.'); }
  };
  const reconcileCaseStudyLibrary = async (selections = {}) => {
    const conflict=profileCaseStudyConflictRef.current;
    if (!conflict) throw new Error('There is no Case Study conflict to reconcile. Refresh the library comparison.');
    if (localJournal.isLocalJournal()) throw new Error('Cloud reconciliation is unavailable while this journal is in local-only mode. Both copies remain preserved.');
    const latest=await loadProfileCaseStudyLibrary(user.id);
    if (latest.error) throw new Error(latest.error);
    // Never apply a proposal to a cloud revision we did not compare. Preserve
    // the device snapshot, replace only its cloud comparison copy, and let the
    // UI retain any choices whose record keys still exist.
    if (latest.revision !== conflict.cloudRevision || !sameProfileCaseStudyLibrary(latest.data || {}, conflict.cloud || {})) {
      persistCaseStudyConflict(conflict.local, latest.data || {}, latest.revision ?? null);
      return {kind:'refreshed'};
    }
    const proposal=createCaseStudyReconciliationProposal({local:conflict.local,cloud:conflict.cloud,selections});
    if (!proposal.canSave) {
      if (proposal.unresolved.length) throw new Error('Choose a device or cloud version for every changed record before saving.');
      throw new Error('Review the missing or orphaned Case Study relationships before saving. Both source copies remain protected.');
    }
    persistPendingCaseStudySnapshot(proposal.workspace, latest.revision ?? null);
    setProfileCaseStudySyncStatus('Saving reviewed merge');
    const saved=await saveProfileCaseStudyLibrary(user.id,proposal.workspace,latest.revision ?? null);
    if (saved.conflict) {
      persistCaseStudyConflict(conflict.local,saved.data || {},saved.revision ?? null);
      return {kind:'refreshed'};
    }
    if (saved.error) {
      // The original pair is retained rather than turning a failed request
      // into a replacement attempt or losing the browser recovery snapshot.
      persistCaseStudyConflict(conflict.local,conflict.cloud,conflict.cloudRevision);
      throw new Error(saved.error);
    }
    profileCaseStudyWorkspaceRef.current=saved.data;
    profileCaseStudyWorkspaceOwnerRef.current=user.id;
    profileCaseStudyRevisionRef.current=saved.revision;
    setProfileCaseStudyRevision(saved.revision);
    setProfileCaseStudyWorkspace(saved.data);
    setProfileCaseStudyState({status:'ready',workspace:saved.data,message:''});
    profileCaseStudyConflictRef.current=null;
    setProfileCaseStudyConflict(null);
    if (!clearConfirmedCaseStudySnapshot(proposal.workspace)) throw new Error('The cloud merge succeeded, but the protected device snapshot could not be cleared.');
    setProfileCaseStudySyncStatus('Synced');
    return {kind:'saved'};
  };
  const closeDailyRoutine = () => { setRoutineContinueOnly(false); routineGate.current.cancel(); setRoutineOpenMarkupAfterSave(false); };
  const openRoutineManagement = () => { closeDailyRoutine(); setModal(null); setRoutineRequest(value => value + 1); if (getBackNavigation().enabled) navigateMobile("management"); else setPage("management"); };
  const beginTradeEntry = async ({ editing = null, draft = null } = {}) => {
    if (rejectTradeLogsChange()) return false;
    const confirmDiscard = entryPanelMode ? entryDiscardChecks.current[entryPanelMode] : null;
    if (confirmDiscard && !await confirmDiscard()) return false;
    if (tradeLogsReadOnlyRef.current) return false;
    setTradeEditor((current) => beginEntryEditor(current, { editing, draft }));
    setTradePanelStep(0);
    setModal("newtrade");
    return true;
  };
  const beginMarkupEntry = async ({ editing = null, draft = null } = {}) => {
    if (rejectTradeLogsChange()) return false;
    const confirmDiscard = entryPanelMode ? entryDiscardChecks.current[entryPanelMode] : null;
    if (confirmDiscard && !await confirmDiscard()) return false;
    if (tradeLogsReadOnlyRef.current) return false;
    setMarkupEditor((current) => beginEntryEditor(current, { editing, draft }));
    setModal("markup");
    return true;
  };
  const openMarkupEntry = () => beginMarkupEntry();
  const updateJournalRoutine = async (update) => {
    if (rejectTradeLogsChange()) return false;
    return routineStore.update(update);
  };
  routineGateActions.current = {
    context: () => ({userId:user.id,workspaceId:account?.id,tradeLocked:tradeLogsReadOnlyRef.current || !!guardrails?.tradeEntryLocked}),
    loadRoutine: () => routineStore.refresh(),
    saveRoutine: tickedIds => updateJournalRoutine(latest => completeRoutine(latest, tickedIds, new Date())),
    onBusy: setRoutineTriggerBusy,
    onPrompt: kind => { if (tradeLogsReadOnlyRef.current) { routineGate.current.cancel(); return; } setRoutineContinueOnly(false); setRoutineOpenMarkupAfterSave(false); setRoutineEntryKind(kind); setRoutinePrompt(true); },
    onDismiss: () => setRoutinePrompt(false),
    onError: error => showError(error.message),
    onLocked: () => showInfo("Trade entry is paused by your account loss cap. Adjust the guardrail or wait for its reset period."),
    onOpen: entry => {
      if (entry.kind === 'trade') void beginTradeEntry({draft:entry.draft});
      else void beginMarkupEntry({ draft: entry.draft || null });
    },
  };
  const openNewMarkup = () => {
    if (rejectTradeLogsChange()) return false;
    if (entryPanelMode) { setModal('markup'); return; }
    routineGate.current.request('markup');
  };
  const saveDailyRoutine = tickedIds => {
    if (rejectTradeLogsChange()) return false;
    if (!routineContinueOnly) return routineGate.current.complete(tickedIds);
    return routineStore.update(latest => completeRoutine(latest, tickedIds, new Date())).then(async saved => {
      const openMarkupAfterSave=routineOpenMarkupAfterSave;
      setRoutineContinueOnly(false); setRoutineOpenMarkupAfterSave(false); setRoutinePrompt(false);
      if (openMarkupAfterSave) await routineGate.current.request('markup');
      return saved;
    });
  };
  const routineToday = routineProgress(routineStore.routine);
  const continueDailyRoutine = () => {
    if (rejectTradeLogsChange()) return false;
    if (routineToday.completed || routineTriggerBusy) return;
    setRoutineContinueOnly(true); setRoutinePrompt(true);
  };
  const openDailyRoutineFromHub = () => {
    if (rejectTradeLogsChange()) return false;
    if (routineTriggerBusy || !isRoutineTradingDay()) return;
    setRoutineContinueOnly(true); setRoutineOpenMarkupAfterSave(true); setRoutineEntryKind('markup'); setRoutinePrompt(true);
  };
  const handleSaveMarkup = async (markup) => {
    if (rejectTradeLogsChange()) return false;
    if (!account?.id) return false;
    const exists = markups.some((item) => item.id === markup.id);
    const mediaMarkup = {...markup,userId:user.id,mediaMembership:membership,mediaGetMembership:()=>resolveJournalMembership({authenticated:true})};
    const res = exists ? await updateMarkup(markup.id, mediaMarkup) : await createMarkup(user.id, account.id, mediaMarkup);
    if (res.error) { showError(res.error); return false; }
    setMarkups((items) => exists ? items.map((item) => item.id === markup.id ? res.data : item) : [res.data, ...items]);
    await persistCustomInstrument(markup.instrument);
    setModal(null); setMarkupEditor(clearEntryEditor);
    showSuccess(exists ? 'Trade plan updated.' : 'Trade plan saved.');
    return true;
  };
  const handleDeleteMarkup = async (id) => { if (rejectTradeLogsChange()) return false; const res=await deleteMarkup(id); if(res.error)return showError(res.error); setMarkups(x=>x.filter(m=>m.id!==id)); };
  // Mistake tags picked in Trade review live on the trade's own Mistakes list. Only that list is written.
  const saveTradeTags = async (tradeId, mistakes) => {
    const current = (account?.trades || []).find((item) => item.id === tradeId);
    if (!current || sameTags(tradeTags(current), mistakes)) return true;
    const res = await updateTradeMistakes(tradeId, { ...current, userId: user.id, accountId: account.id, mistakes });
    if (res.error) { showError(res.error); return false; }
    setAccounts((items) => items.map((item) => item.id !== account.id ? item : { ...item, trades: (item.trades || []).map((row) => row.id === tradeId ? { ...row, mistakes: res.data?.mistakes || mistakes, updatedAt: res.data?.updatedAt || row.updatedAt } : row) }));
    return true;
  };
  const handleSaveReview = async (input) => { if (rejectTradeLogsChange() || !account?.id) return false; const { mistakes: pickedMistakes, ...r } = input || {}; if (Array.isArray(pickedMistakes) && await saveTradeTags(r.tradeId, pickedMistakes) === false) return false; const res=await saveTradeReview(user.id,account.id,{ ...r, mediaMembership: membership, mediaGetMembership: () => resolveJournalMembership({ authenticated: true }) }); if(res.error){showError(res.error);return false;}setReviews(x=>{const i=x.findIndex(v=>v.id===res.data.id);return i<0?[res.data,...x]:x.map(v=>v.id===res.data.id?res.data:v);}); signalMoment('review', { review: res.data }); return true; };
  const handleSavePeriodReview = async (review,attempt) => {
    if (rejectTradeLogsChange()) return false;
    if (!account?.id) return false;
    const res=await savePeriodReview(user.id,account.id,review);
    if(res.error){showError(res.error);return {outcome:failedOutcome({error:res.error})};}
    setPeriodReviews(items=>{const index=items.findIndex(item=>item.id===res.data.id||(item.accountId===account.id&&item.type===res.data.type&&item.key===res.data.key));return index<0?[res.data,...items]:items.map((item,i)=>i===index?res.data:item);});
    const local=localJournal.isLocalJournal();
    if(!attempt?.operationId||(!local&&!res.data.updatedAt))return {outcome:unknownOutcome('The review write returned no complete confirmation.'),record:res.data};
    return {outcome:savedOutcome({target:local?'local':'cloud',operationId:attempt.operationId,revision:local?Math.max(1,attempt.revision):res.data.updatedAt}),record:res.data};
  };
  // Shared by the Add funds form (live warning) and the save step (hard block).
  const checkDepositFunding = async (movement) => {
    if (movement.type !== 'deposit' || !(Number(movement.amount) > 0)) return { allowed: true };
    const targetBalance = movement.balanceId ? (account.balances || []).find(item => item.id === movement.balanceId) : null;
    const scoped = targetBalance ? scopeChallengeAccount(account, targetBalance) : account;
    if (!scoped.challengeEnabled) return { allowed: true };
    const record = await challengeDb.read(targetBalance ? 'balance' : 'account', targetBalance?.id || account.id, user.id);
    if (record.error) return { allowed: false, error: record.error.message };
    const baseState = record.data ? { activeLevel: record.data.active_level, statuses: record.data.statuses || {}, notes: record.data.notes || {}, automation: record.data.automation || null } : null;
    if (!baseState?.automation?.startedAt) return { allowed: true };
    const replayed = replayChallenge(baseState, scoped);
    const currentBalance = Number(liveChallengeBalance(scoped));
    const resultingBalance = Math.round((currentBalance + Number(movement.amount)) * 100) / 100;
    const config = replayed.automation;
    const linked = linkedChallengeTrades(baseState, scoped).length > 0;
    const rule = challengeDepositFundingRule({ mode: config.mode, reward: config.rewardRatio ?? scoped.challengeReward, balance: resultingBalance, levelCount: config.levelCount, activeLevel: replayed.activeLevel, failed: replayed.failed, linked, startingBalance: config.startingBalance });
    if (rule.allowed) return { allowed: true };
    const maximum = Math.max(0, Math.floor(((rule.firstProhibitedStart ?? 0) - currentBalance - 0.01) * 100) / 100);
    return { allowed: false, reason: rule.reason, maxLevel: rule.maxLevel, totalLevels: rule.totalLevels, fundedLevel: rule.fundedLevel, maximum: Number.isFinite(maximum) ? maximum : 0 };
  };
  // Loss guardrails restrict trade entry, not bookkeeping or funding the account.
  const handleRecordFinanceMovement = async (movement) => {
    if (!account?.id) return false;
    const movementValidation = validateFinanceMovement(movement);
    if (!movementValidation.valid || !financialValidation.valid) { showError(financialValidationMessage(movementValidation.valid ? financialValidation.issues : movementValidation.issues)); return false; }
    // Enforce the challenge funding limit at the persistence boundary. A
    // warning in Finance is useful, but this check is what prevents an
    // invalid deposit from ever being written to the ledger.
    const funding = await checkDepositFunding(movement);
    if (funding.error) { showError(funding.error); return false; }
    if (!funding.allowed) {
      if (funding.reason === 'active-cap') showError(`Deposits are unavailable after Level ${funding.maxLevel} in this ${funding.totalLevels}-level challenge. Continue through trading to progress further.`);
      else showError(`Deposit exceeds challenge funding limit. This deposit would fund Level ${funding.fundedLevel}, but your ${funding.totalLevels}-level challenge only allows deposit-funded progression up to Level ${funding.maxLevel}. Reduce the deposit to ${fmtMoney(funding.maximum)} or less to continue.`);
      return false;
    }
    const result = await createFinanceMovement(user.id, account.id, movement);
    if (result.error) { showError(`${result.error} Apply supabase/finance_migration.sql if this is a new database.`); return false; }
    setAccounts((items) => items.map((item) => item.id === account.id ? {...item, financeMovements:[result.data, ...(item.financeMovements || [])]} : item));
    return true;
  };
  const recordChallengeDeposit = async (balanceId, amount) => {
    if (featureOff(memberAccess, 'finance') || featureOff(memberAccess, 'challenge')) return false;
    if (isMultiBalanceWorkspace(account) ? !activeBalances(account).some(b=>b.id===balanceId && b.challengeEnabled) : balanceId!==null) return false;
    const saved=await handleRecordFinanceMovement({type:'deposit',source:'trading',balanceId,savingsAccountId:null,
      amount,date:todayISO(),note:'Adaptive challenge deposit'});
    if (saved) showInfo('Deposit recorded in Finance.');
    return saved;
  };
  const handleDeleteFinanceMovement = async (id) => { const result = await deleteFinanceMovement(id); if (result.error) return showError(result.error); setAccounts((items) => items.map((item) => item.id === account.id ? {...item, financeMovements:(item.financeMovements || []).filter((movement) => movement.id !== id)} : item)); };

  const handleSaveSavings = async (list) => {
    if (!account?.id) return false;
    const bad = list.find(item => !String(item.name || "").trim() || !Number.isInteger(Number(item.reminderMinutes ?? 30)) || Number(item.reminderMinutes ?? 30) < 1 || Number(item.reminderMinutes ?? 30) > 10080);
    if (bad) { showError("Check each savings account: a name and a reminder of 1 to 10,080 whole minutes."); return false; }
    const result = await replaceSavingsAccounts(user.id,account.id,list,account.savingsAccounts||[]);
    if(result.error){showError(result.error);return false;}
    const saved=result.data;
    setAccounts((items) => items.map((item) => item.id === account.id ? { ...item, savingsAccounts: saved } : item));
    showInfo("Savings accounts saved.");
    return true;
  };

  const handleSaveChallengeSetup = async (balanceId, state, patch) => {
    if (!account?.id) return false;
    const balance=balanceId ? account.balances.find(item=>item.id===balanceId) : null;
    if (balanceId && !balance) { showError('This account is no longer available.'); return false; }
    const scoped=balance ? scopeChallengeAccount(account,balance) : account;
    // Pause / Resume: only the challenge's own progress record changes. Levels freeze and
    // trades logged while paused stay in the journal without counting (challengeLifecycle.js).
    if(patch.pauseAction==='pause' || patch.pauseAction==='resume'){
      if(!state.automation?.startedAt){showError('Start the challenge before pausing it.');return false;}
      let pauseBaseline;
      try { pauseBaseline = await readChallengeSetupBaseline(challengeDb, balance ? 'balance' : 'account', balance?.id ?? account.id, user.id, state.baseRevision); }
      catch (error) { showError(error.message); return false; }
      const {progress:pauseProgress, revision:pauseRevision} = pauseBaseline;
      if(!pauseProgress?.automation){showError('The saved challenge is missing. Reload the challenge first.');return false;}
      const pauses=challengePauses(pauseProgress.automation);
      const open=pauses.some(item=>!item.to);
      if((patch.pauseAction==='pause')===open){showInfo(open?'This challenge is already paused.':'This challenge is already running.');return true;}
      const at=new Date().toISOString();
      const nextPauses=patch.pauseAction==='pause' ? [...pauses,{from:at,to:null}] : pauses.map(item=>item.to ? item : {...item,to:at});
      const pausedState={activeLevel:pauseProgress.active_level,statuses:pauseProgress.statuses || {},notes:pauseProgress.notes || {},automation:{...pauseProgress.automation,pauses:nextPauses}};
      const row={user_id:user.id,active_level:pausedState.activeLevel,statuses:pausedState.statuses,notes:pausedState.notes,automation:pausedState.automation,...(balance?{balance_id:balance.id}:{account_id:account.id})};
      const persisted=await challengeDb.save(balance ? 'balance' : 'account',row,pauseRevision);
      if(persisted.error){showError(persisted.error.message || persisted.error);return false;}
      pausedState.baseRevision=persisted.data?.updated_at ?? pauseRevision;
      challengeProgressMutation.current++;
      setChallengeProgress(snapshot => withChallengeProgress(snapshot, balance ? 'balance' : 'account', balance?.id ?? account.id, pausedState));
      window.dispatchEvent(new CustomEvent(balance ? 'aaicorefx:balance-challenge-updated' : 'aaicorefx:account-challenge-updated',{detail:balance?{balanceId:balance.id,state:pausedState}:{accountId:account.id,state:pausedState}}));
      showInfo(patch.pauseAction==='pause' ? 'Challenge paused. New trades won\'t count until you resume.' : 'Challenge resumed.');
      return true;
    }
    if(!['risk','streak','adaptive'].includes(patch.mode)){showError('Choose a challenge mode before saving.');return false;}
    const nextMode=patch.mode;
    const rawReward=patch.reward === '' || patch.reward == null ? null : Number(patch.reward);
    const nextReward=rawReward===null ? (nextMode==='adaptive' ? null : defaultChallengeReward(nextMode)) : (Number.isFinite(rawReward) && rawReward>0 ? snapChallengeReward(nextMode,rawReward) : rawReward);
    const nextStepBack=nextMode==='adaptive' ? normaliseAdaptiveStepBack(patch.adaptiveStepBack ?? state.automation?.adaptiveStepBack) : undefined;
    const nextCount=[10,15,20,30].includes(Number(patch.levelCount)) ? Number(patch.levelCount) : 30;
    // A challenge begins from the actual trading capital available at its
    // checkpoint. The account's saved starting balance is its deposit/base,
    // not a challenge reset value.
    // Keep an existing Adaptive checkpoint even if a deposit came before the first trade.
    const editingAdaptive = nextMode==='adaptive' && state.automation?.mode==='adaptive' && !!state.automation.startedAt;
    // Reset: the same challenge starts again at Level 1 from today's live balance; past trades stop counting.
    const resetRun = patch.resetRun === true;
    const continuingLocked = (state.settingsLocked || editingAdaptive) && patch.restartCompleted !== true && !resetRun;
    const nextBalance=Number(continuingLocked ? challengeStartingBalance(state,scoped) : liveChallengeBalance(scoped));
    const adaptiveRiskPct=Number(patch.adaptiveRiskPct);
    const adaptiveDrawdownPct=Number(patch.adaptiveDrawdownPct);
    if(!patch.name?.trim() || !Number.isFinite(nextBalance) || nextBalance<=0 || (nextReward!==null && (!Number.isFinite(nextReward) || nextReward<=0))){showError('Enter a name, positive starting balance, and positive reward ratio.');return false;}
    if(nextMode==='adaptive' && (!Number.isFinite(adaptiveRiskPct) || adaptiveRiskPct<=0 || adaptiveRiskPct>100 || !Number.isFinite(adaptiveDrawdownPct) || adaptiveDrawdownPct<0 || adaptiveDrawdownPct>=100)){showError('Adaptive Risk needs a risk between 0 and 100%, and a drawdown from 0 to 99.99%.');return false;}
    const activationIssue=continuingLocked ? null : challengeModeActivationRule({mode:nextMode,reward:nextReward,balance:nextBalance,levelCount:nextCount});
    if(activationIssue){showChallengeSetupAttention(activationIssue,{balanceId,state,patch});return false;}
    const goals={monthlyGoalPct:Number(patch.monthlyGoalPct ?? scoped.monthlyGoalPct ?? 0),yearlyGoalPct:Number(patch.yearlyGoalPct ?? scoped.yearlyGoalPct ?? 0)};
    const guardrails={dailyLossLimitPct:Number(patch.dailyLossLimitPct ?? scoped.dailyLossLimitPct ?? 0),monthlyLossLimitPct:Number(patch.monthlyLossLimitPct ?? scoped.monthlyLossLimitPct ?? 0)};
    if(Object.values(goals).some(value=>!Number.isFinite(value)||value<0) || Object.values(guardrails).some(value=>!Number.isFinite(value)||value<0||value>100)){showError('Goals must be non-negative. Loss limits must be between 0 and 100%.');return false;}
        // A challenge that never received a start checkpoint must be started by saving it,
        // otherwise it is saved empty and ignores every trade.
        const neverStarted=!state.automation?.startedAt;
        const protectedChanged=neverStarted || (state.automation?.mode || scoped.challengeMode || 'risk')!==nextMode || Number(state.automation?.levelCount || scoped.challengeLevelCount || 30)!==nextCount || Number(state.automation?.rewardRatio ?? scoped.challengeReward ?? (nextMode==='adaptive'?0:defaultChallengeReward(nextMode)))!==Number(nextReward) || (nextMode==='adaptive' && normaliseAdaptiveStepBack(state.automation?.adaptiveStepBack)!==nextStepBack) || (nextMode==='adaptive' && (Number(state.automation?.adaptiveRiskPct ?? 1)!==adaptiveRiskPct || Number(state.automation?.adaptiveDrawdownPct ?? 10)!==adaptiveDrawdownPct));
    // Completing a challenge closes that run. Starting Adaptive afterwards is
    // intentionally a fresh run at Level 1, so its historical linked trades
    // remain in the journal but cannot lock the new setup or reopen the old
    // completion ceremony.
    const restartCompleted=patch.restartCompleted===true;
    if (restartCompleted && (nextMode !== 'adaptive' || state.activeLevel <= Number(state.automation?.levelCount || scoped.challengeLevelCount || 30))) {
      showError('Finish this challenge before starting a new Adaptive run.');
      return false;
    }
    if (continuingLocked && state.automation?.mode !== nextMode) {
      showError('The challenge mode is locked because trades are linked.');
      return false;
    }
    let setupBaseline;
    try {
      setupBaseline = await readChallengeSetupBaseline(
        challengeDb, balance ? 'balance' : 'account', balance?.id ?? account.id, user.id, state.baseRevision,
      );
    } catch (error) {
      showError(error.message);
      return false;
    }
    const {progress, revision} = setupBaseline;
    let savedBaseline = state;
    if (continuingLocked) {
      if (!progress) {
        showError('The saved challenge is missing. Reload the challenge before editing the plan.');
        return false;
      }
      savedBaseline = {activeLevel:progress.active_level, statuses:progress.statuses || {},
        notes:progress.notes || {}, automation:progress.automation, baseRevision:revision};
      if (protectedChanged) {
        try { savedBaseline=reviseChallengePlan(savedBaseline,scoped,{rewardRatio:nextReward ?? defaultChallengeReward(nextMode),levelCount:nextCount,adaptiveRiskPct,adaptiveDrawdownPct,adaptiveStepBack:nextStepBack}); }
        catch (error) { showError(error.message); return false; }
      }
    }
    const freshStart = restartCompleted || resetRun;
    const nextState=continuingLocked ? savedBaseline : (protectedChanged || freshStart) ? resetAutomation({...state,statuses:freshStart?{}:state.statuses,notes:freshStart?{}:state.notes,stepBacks:freshStart?0:state.stepBacks,lossStreak:freshStart?0:state.lossStreak,failed:false,automation:{...(state.automation || {}),rewardRatio:nextReward,adaptiveRiskPct:nextMode==='adaptive'?adaptiveRiskPct:undefined,adaptiveDrawdownPct:nextMode==='adaptive'?adaptiveDrawdownPct:undefined,adaptiveStepBack:nextStepBack}},scoped.trades || [],nextMode,freshStart?1:Math.min(state.activeLevel || 1,nextCount),new Date(),nextCount,nextBalance) : state;
    // The pace the challenge makes its goals from: at least N levels a week and a month. A reset keeps it.
    const nextPace=patch.pacePerWeek!==undefined||patch.pacePerMonth!==undefined ? paceFromSetup(patch) : state.automation?.pace;
    if(nextPace) nextState.automation={...(nextState.automation || {}),pace:nextPace};
    if(balance) {
      // Keep the complete adaptive challenge configuration on the balance row.
      // The database mapper stores these values in risk_settings, so omitting
      // them here silently reset an edited adaptive challenge on the next load.
      const updatedBalance={...balance,name:patch.name.trim(),challengeEnabled:true,challengeStartingBalance:nextBalance,...(!continuingLocked&&{challengeMode:nextMode,challengeReward:nextReward,challengeLevelCount:nextCount,challengeAdaptiveRiskPct:adaptiveRiskPct,challengeAdaptiveDrawdownPct:adaptiveDrawdownPct}),goals:{...balance.goals,...goals},guardrails:{...balance.guardrails,...guardrails}};
      const saved=await updateWorkspaceBalance(user.id,account.id,updatedBalance);
      if(saved.error){showError(saved.error);return false;}
      const persisted=await challengeDb.save('balance',{balance_id:balance.id,user_id:user.id,active_level:nextState.activeLevel,statuses:nextState.statuses || {},notes:nextState.notes || {},automation:nextState.automation},revision);
      nextState.baseRevision = persisted.data?.updated_at ?? revision;
      if(persisted.error){showError(persisted.error.message);return false;}
      challengeProgressMutation.current++;
      setChallengeProgress(snapshot => withChallengeProgress(snapshot, balance ? 'balance' : 'account', balance?.id ?? account.id, nextState));
      setAccounts(items=>items.map(item=>item.id===account.id?{...item,balances:item.balances.map(target=>target.id===balance.id?{...target,...saved.data}:target)}:item));
      window.dispatchEvent(new CustomEvent('aaicorefx:balance-challenge-updated',{detail:{balanceId:balance.id,state:nextState}}));
    } else {
      const updatedAccount={...account,name:patch.name.trim(),challengeEnabled:true,challengeStartingBalance:nextBalance,...(!continuingLocked&&{challengeMode:nextMode,challengeReward:nextReward,challengeLevelCount:nextCount,challengeAdaptiveRiskPct:adaptiveRiskPct,challengeAdaptiveDrawdownPct:adaptiveDrawdownPct}),...goals,...guardrails,monthlyGoalSource:patch.monthlyGoalPctAmount!==undefined?'amount':'percentage',yearlyGoalSource:patch.yearlyGoalPctAmount!==undefined?'amount':'percentage',monthlyGoalAmount:patch.monthlyGoalPctAmount!==undefined?Number(patch.monthlyGoalPctAmount):Math.round(nextBalance*goals.monthlyGoalPct)/100,yearlyGoalAmount:patch.yearlyGoalPctAmount!==undefined?Number(patch.yearlyGoalPctAmount):Math.round(nextBalance*goals.yearlyGoalPct)/100};
      const settingsPatch=createAccountPatch(updatedAccount);
      const saved=await updateAccount(account.id,settingsPatch);
      if(saved.error){showError(saved.error);return false;}
      const persisted=await challengeDb.save('account',{account_id:account.id,user_id:user.id,active_level:nextState.activeLevel,statuses:nextState.statuses || {},notes:nextState.notes || {},automation:nextState.automation},revision);
      nextState.baseRevision = persisted.data?.updated_at ?? revision;
      if(persisted.error){showError(persisted.error.message);return false;}
      challengeProgressMutation.current++;
      setChallengeProgress(snapshot => withChallengeProgress(snapshot, balance ? 'balance' : 'account', balance?.id ?? account.id, nextState));
      setAccounts(items=>items.map(item=>item.id===account.id?mergeAccountPatch(item,saved.data || settingsPatch):item));
      window.dispatchEvent(new CustomEvent('aaicorefx:account-challenge-updated',{detail:{accountId:account.id,state:nextState}}));
    }
    showInfo(resetRun ? 'Challenge reset. Level 1 starts from today\'s balance.' : restartCompleted ? 'Adaptive challenge started at Level 1.' : 'Challenge settings saved.');
    return true;
  };

  const applyChallengeSetupRecommendation = async (recommendation) => {
    const pending = challengeSetupPrompt;
    if (!pending?.context || !recommendation) return;
    setChallengeSetupPrompt(null);
    const patch = {
      ...pending.context.patch,
      mode: recommendation.mode,
      levelCount: recommendation.levelCount,
      ...(recommendation.reward != null ? {reward:recommendation.reward} : {}),
    };
    await handleSaveChallengeSetup(pending.context.balanceId, pending.context.state, patch);
  };

  const handleDeleteChallenge = async (balanceId, state) => {
    const balance = balanceId ? account.balances.find(item => item.id === balanceId) : null;
    if (balanceId && !balance) { showError('This account is no longer available.'); return false; }
    const scope = balance ? 'balance' : 'account';
    const target = balance?.id ?? account.id;
    const local = localJournal.isLocalJournal();

    try {
      if (!local && journalWriteSafetyEnabled) {
        await removeCloudChallenge(supabase, challengeDb, scope, target, user.id, state.baseRevision);
      } else {
        if (!local) {
          const saved = balance
            ? await updateWorkspaceBalance(user.id, account.id, {...balance, challengeEnabled:false})
            : await updateAccount(account.id, {challengeEnabled:false});
          if (saved.error) throw new Error(saved.error.message || saved.error);
        }
        const removed = await challengeDb.remove(scope, target, user.id);
        if (removed.error) throw new Error(removed.error.message || removed.error);
        if (!local) await verifyCloudChallengeDeletion(supabase, challengeDb, scope, target, user.id);
      }
      if (!local) {
        // Drop stale delta snapshots and supersede any journal load that
        // started before the deletion was confirmed.
        journalLoadSequence.current++;
        await privateCache.invalidate(key => key === `journal:${user.id}`);
      }
    } catch (error) {
      showError(`Could not confirm challenge deletion: ${error.message}`);
      return false;
    }

    challengeProgressMutation.current++;
    setChallengeProgress(snapshot => withoutChallengeProgress(snapshot, scope, target));
    const empty = {activeLevel:1, statuses:{}, notes:{}, automation:null, baseRevision:null};
    window.dispatchEvent(new CustomEvent(
      balance ? 'aaicorefx:balance-challenge-updated' : 'aaicorefx:account-challenge-updated',
      {detail:{...(balance ? {balanceId:target} : {accountId:target}), state:empty}},
    ));
    setAccounts(items => items.map(item => item.id !== account.id ? item : balance
      ? {...item, balances:item.balances.map(row => row.id === target ? {...row, challengeEnabled:false} : row)}
      : {...item, challengeEnabled:false}));
    showInfo('Challenge deleted. Your account and trade history were kept.');
    return true;
  };

  const handleCompleteChallenge = async (balanceId, scopedChallenge, facts) => {
    if (!account?.id) return false;
    const certificate = { ...facts, id:`${facts.certificateId}-${facts.completedAt}`, archivedAt:new Date().toISOString() };
    if (balanceId) {
      const balance = account.balances.find(item => item.id === balanceId);
      if (!balance) return false;
      const next = { ...balance, challengeCertificates:[...(balance.challengeCertificates || []).filter(item => item.id !== certificate.id), certificate] };
      const saved = await updateWorkspaceBalance(user.id, account.id, next);
      if (saved.error) { showError(saved.error); return false; }
      setAccounts(items => items.map(item => item.id === account.id ? { ...item, balances:item.balances.map(row => row.id === balanceId ? { ...row, ...saved.data } : row) } : item));
    } else {
      const next = { ...account, challengeCertificates:[...(account.challengeCertificates || []).filter(item => item.id !== certificate.id), certificate] };
      const saved = await updateAccount(account.id, createAccountPatch(next));
      if (saved.error) { showError(saved.error); return false; }
      setAccounts(items => items.map(item => item.id === account.id ? mergeAccountPatch(item, saved.data || createAccountPatch(next)) : item));
    }
    // Persist the acknowledgement only after the certificate metadata is
    // confirmed. A failed archive write must leave the completion dialog retryable.
    if (!await scopedChallenge.acknowledgeCompletion?.(facts)) return false;
    showInfo('Challenge completed and certificate saved in Journal Setup.');
    return true;
  };

  const handleResetData = async () => {
    if (rejectTradeLogsChange()) return false;
    if (guardrails.tradeEntryLocked) { showInfo("Reset Data is locked while this account is paused by its loss limit."); return false; }
    if (localJournal.isLocalJournal()) { const safety=await localJournal.createSafetySnapshot(user.id,routineStore.routine); if(safety.error){showError(safety.error);return false;} }
    const res = await resetAccountData(account.id);
    if (res.error) { showError(res.error); return false; }
    setAccounts((accs) => accs.map((a) => (a.id === account.id ? { ...a, trades: [], checkins: {} } : a)));
    return true;
  };

  const handleDeleteAccount = async (a) => {
    if (a.id === account.id && guardrails.tradeEntryLocked) { showInfo("Account settings are locked while this account is paused by its loss limit."); return false; }
    if (localJournal.isLocalJournal()) { const safety=await localJournal.createSafetySnapshot(user.id,routineStore.routine); if(safety.error){showError(safety.error);return false;} }
    const res = await deleteAccount(a.id);
    if (res.error) { showError(res.error); return false; }
    setAccounts((accs) => {
      const remaining = accs.filter((acc) => acc.id !== a.id);
      if (a.id === activeId) setActiveId(remaining[0]?.id || null);
      return remaining;
    });
    setModal(null);
    return true;
  };

  const handleRenameWorkspace = async (workspace, name) => {
    if (workspace.id === account.id && guardrails.tradeEntryLocked) { showInfo("Account settings are locked while this account is paused by its loss limit."); return false; }
    const res = await updateAccount(workspace.id, { name });
    if (res.error) { showError(res.error); return false; }
    setAccounts((items) => items.map((item) => item.id === workspace.id ? { ...item, name } : item));
    return true;
  };

  const handleCreateAccount = async (fields, importedPlan = { trades: [], cashMovements: [] }, onProgress, { liveLinkId = null } = {}) => {
    if (atAccountLimit || !await authorizeBrokerImport(importedPlan)) return false;
    if (!localJournal.isLocalJournal() && brokerImportHasRows(importedPlan)) {
      const workspaceId = fields.id || uuid();
      if (!await commitCloudBrokerImport(workspaceId,importedPlan,onProgress,null,{...fields,id:workspaceId})) return false;
      setActiveId(workspaceId);
      setModal(null);
      const pending = pendingWorkspaceAction.current;
      pendingWorkspaceAction.current = null;
      if (pending) pending();
      return true;
    }
    const res = await createAccount(user.id, fields);
    if (res.error) { showError(res.error); return false; }
    const requestedBalances = fields.balances?.length ? fields.balances : [{ name:"Primary account", startingBalance:fields.balance, baseCurrency:fields.baseCurrency }];
    const savedBalances = [];
    for (const draft of requestedBalances) {
      const balanceResult = await createWorkspaceBalance(user.id, res.data.id, normaliseBalance(draft, res.data));
      if (balanceResult.error) {
        showError(`${balanceResult.error} Apply supabase/multi_balance_workspaces_migration.sql before creating a multi-balance workspace.`);
        return false;
      }
      savedBalances.push(balanceResult.data);
    }
    const nextWorkspace = { ...res.data, workspaceType: fields.workspaceType || WORKSPACE_TYPES.STANDARD, balances: savedBalances };
    setAccounts((accs) => accs.some((item) => item.id === nextWorkspace.id) ? accs.map((item) => item.id === nextWorkspace.id ? nextWorkspace : item) : [...accs, nextWorkspace]);
    setActiveId(nextWorkspace.id);
    // Live sync picked while creating: the waiting MT5 key now belongs to this account; past trades follow from MT5.
    if (liveLinkId) { const linked = await attachMt5Link(liveLinkId, nextWorkspace.id); if (linked.error) showError(`Account created, but Live sync couldn't be linked: ${linked.error}`); }
    if ((importedPlan.trades || importedPlan).length || importedPlan.cashMovements?.length) {
      const imported = await persistBrokerImport(nextWorkspace, importedPlan, onProgress);
      if (!imported) {
        setModal(null);
        pendingWorkspaceAction.current = null;
        return false;
      }
    }
    setModal(null);
    const pending = pendingWorkspaceAction.current;
    pendingWorkspaceAction.current = null;
    if (pending) pending();
    return true;
  };

  const handleSaveAccountSettings = async (updated, draft, financeDraft, importedTrades = [], balanceDrafts, editedBalanceId = null) => {
    if (!account?.id) return false;
    if (brokerImportHasRows(importedTrades)) {
      showError('Use Currency & Import to import trades separately from account settings.');
      return false;
    }
    const settingsValidation = validateAccountFinancialData({ ...updated, balances:balanceDrafts || updated.balances || [], trades:[], financeMovements:[] });
    if (!settingsValidation.valid) { showError(financialValidationMessage(settingsValidation.issues)); return false; }
    const removingAccounts = isMultiBalanceWorkspace(account) && (!isMultiBalanceWorkspace(updated)
      || (balanceDrafts && (account.balances || []).some(balance => !balanceDrafts.some(item => item.id === balance.id))));
    if (removingAccounts && rejectTradeLogsChange()) return false;
    const financeReadOnly = featureOff(memberAccess, 'finance');
    if (financeReadOnly) {
      const savingsChanged = financeDraft?.savingsAccounts &&
        JSON.stringify(financeDraft.savingsAccounts) !== JSON.stringify(account.savingsAccounts || []);
      const baseOrGoalsChanged = ['balance', 'monthlyGoalPct', 'yearlyGoalPct'].some(
        key => Number((updated[key] ?? account[key]) || 0) !== Number(account[key] || 0)
      );
      const balanceFinanceChanged = balanceDrafts?.some(draftBalance => {
        const saved = (account.balances || []).find(balance => balance.id === draftBalance.id);
        return saved && (Number(saved.startingBalance || 0) !== Number(draftBalance.startingBalance || 0) ||
          ['monthlyGoalPct', 'yearlyGoalPct'].some(
            key => Number(saved.goals?.[key] || 0) !== Number(draftBalance.goals?.[key] || 0)
          ));
      });
      if (removingAccounts || savingsChanged || baseOrGoalsChanged || balanceFinanceChanged) {
        showError('Finance is read-only. Revert the Finance changes before saving these settings.');
        return false;
      }
    }
    if (removingAccounts) {
      const fresh = await fetchAllUserData(user.id);
      if (fresh.error) { showError(fresh.error); return false; }
      const freshAccount = fresh.data.accounts.find(item => item.id === account.id);
      if (!accountRemovalSnapshotMatches(account, freshAccount)) {
        applyJournalData(fresh.data);
        setModal(null);
        showError(STALE_ACCOUNT_MESSAGE);
        return false;
      }
    }
    const stopPartialSettings = async error => {
      // Refresh what actually survived; never automatically repeat a deletion.
      const fresh = await fetchAllUserData(user.id);
      if (!fresh.error) applyJournalData(fresh.data);
      setModal(null);
      showError(`${error} ${PARTIAL_SETTINGS_MESSAGE}`);
      return false;
    };
    if ((financeDraft?.savingsAccounts || []).some(saving => {
      const minutes = Number(saving.reminderMinutes ?? 30);
      return !Number.isInteger(minutes) || minutes < 1 || minutes > 10080;
    })) { showError("Enter a savings reminder interval from 1 to 10,080 whole minutes."); return false; }
    if (financialValidation.valid && guardrails.tradeEntryLocked) { showInfo("Account settings are locked while this account is paused by its loss limit."); return false; }
    // In a multi-account workspace, settings are edited one account at a time.
    // Another balance's existing challenge must not prevent the selected balance
    // from being saved or make its warning appear in this editor.
    const balancesToValidate=isMultiBalanceWorkspace(updated)
      ? (account.balances || []).filter(item=>item.id===editedBalanceId)
      : (account.balances || []);
    // Validate challenge locks before any local or database settings changes.
    for (const oldBalance of balancesToValidate) {
      if (!oldBalance.challengeEnabled) continue;
      const prior=await challengeDb.read('balance',oldBalance.id,user.id);
      if(prior.error){showError(prior.error.message);return false;}
      const scope=scopeChallengeAccount(account,oldBalance);
      if(!linkedChallengeTrades({automation:prior.data?.automation},scope).length)continue;
      const next=(balanceDrafts || []).find(item=>item.id===oldBalance.id);
      if(!next || !isMultiBalanceWorkspace(updated) || (next.challengeActiveLevel!=null && Number(next.challengeActiveLevel)!==Number(prior.data?.active_level || 1)) || ['startingBalance','challengeEnabled','challengeMode','challengeReward','challengeLevelCount'].some(key=>String(next[key] ?? '')!==String(oldBalance[key] ?? ''))){showError(`${oldBalance.name}: challenge settings are locked by linked trades. Delete its challenge first to remove it.`);return false;}
    }
    const enabled = isChallengeEnabled(updated);
    const nextMode = enabled ? (draft?.mode || challenge.state.automation?.mode || 'risk') : null;
    const nextLevel = draft?.level ?? challenge.state.activeLevel;
    const nextLevelCount = draft?.levelCount ?? challenge.state.automation?.levelCount ?? 30;
    const nextReward = draft?.rewardRatio ?? challenge.state.automation?.rewardRatio;
    const nextAdaptiveRisk = Number(draft?.adaptiveRiskPct ?? challenge.state.automation?.adaptiveRiskPct ?? 1);
    const nextAdaptiveDrawdown = Number(draft?.adaptiveDrawdownPct ?? challenge.state.automation?.adaptiveDrawdownPct ?? 10);
    const rewardChanged = nextReward !== challenge.state.automation?.rewardRatio;
    const adaptiveChanged = nextMode === 'adaptive' && (nextAdaptiveRisk !== Number(challenge.state.automation?.adaptiveRiskPct ?? 1) || nextAdaptiveDrawdown !== Number(challenge.state.automation?.adaptiveDrawdownPct ?? 10));
    const changed = rewardChanged || adaptiveChanged || nextMode !== (challenge.state.automation?.mode ?? null) || nextLevel !== challenge.state.activeLevel || nextLevelCount !== (challenge.state.automation?.levelCount ?? 30);
    if(challenge.state.settingsLocked && (changed || Number(updated.balance)!==Number(account.balance) || updated.challengeEnabled!==account.challengeEnabled)) {showError('This challenge has linked trades. Its starting balance, reward, mode and level settings are locked.');return false;}
    const settingsPatch = createAccountPatch(updated);
    const res = await updateAccount(updated.id, settingsPatch);
    if (res.error) { showError(res.error); return false; }
    let savedBalances = account.balances || [];
    const savedBalanceIds = new Map();
    let convertedToSingleTrades = null;
    let prunedMultiTrades = null;
    const removedFinanceMovementIds = new Set();
    const removeFinanceForAccounts = async (balanceIds) => {
      for (const movement of (account.financeMovements || []).filter((item) => balanceIds.has(item.balanceId))) {
        const deleted = await deleteFinanceMovement(movement.id);
        if (deleted.error) return stopPartialSettings(deleted.error);
        removedFinanceMovementIds.add(movement.id);
      }
      return true;
    };
    if (isMultiBalanceWorkspace(updated) && balanceDrafts) {
      const existingById = new Map((account.balances || []).map((item) => [item.id, item]));
      const desiredIds = new Set(balanceDrafts.filter((item) => !String(item.id).startsWith("draft-")).map((item) => item.id));
      const removedBalanceIds = new Set((account.balances || []).filter((item) => !desiredIds.has(item.id)).map((item) => item.id));
      if (removedBalanceIds.size) {
        const nextTrades = [];
        for (const trade of account.trades || []) {
          const results = trade.balanceResults || [];
          const retainedResults = results.filter((result) => !removedBalanceIds.has(result.balanceId));
          if (results.length && !retainedResults.length) {
            const deleted = await deleteTrade(trade.id);
            if (deleted.error) return stopPartialSettings(deleted.error);
            continue;
          }
          if (results.length) {
            const grossPnl = retainedResults.reduce((sum, result) => sum + (Number(result.grossPnl) || 0), 0);
            const commission = retainedResults.reduce((sum, result) => sum + (Number(result.commission) || 0), 0);
            const swap = retainedResults.reduce((sum, result) => sum + (Number(result.swap) || 0), 0);
            const pnl = retainedResults.reduce((sum, result) => sum + Number(result.netPnl ?? ((Number(result.grossPnl) || 0) - (Number(result.commission) || 0) - (Number(result.swap) || 0))), 0);
            const savedTrade = await updateTrade(trade.id, { ...trade, userId:user.id, accountId:updated.id, grossPnl, commission, swap, pnl });
            if (savedTrade.error) return stopPartialSettings(savedTrade.error);
            const removed = await deleteTradeBalanceResultsNotIn(user.id, trade.id, retainedResults.map((result) => result.balanceId));
            if (removed.error) return stopPartialSettings(removed.error);
            nextTrades.push({ ...(savedTrade.data || trade), balanceResults:retainedResults });
          } else nextTrades.push(trade);
        }
        prunedMultiTrades = nextTrades;
        if (!(await removeFinanceForAccounts(removedBalanceIds))) return false;
      }
      for (const oldBalance of (account.balances || []).filter((item) => !desiredIds.has(item.id))) {
        const deleted = await deleteWorkspaceBalance(oldBalance.id);
        if (deleted.error) return stopPartialSettings(deleted.error);
      }
      savedBalances = [];
      for (const draftBalance of balanceDrafts) {
        const normalized = normaliseBalance(draftBalance, updated);
        const result = existingById.has(normalized.id)
          ? await updateWorkspaceBalance(user.id, updated.id, normalized)
          : await createWorkspaceBalance(user.id, updated.id, normalized);
        if (result.error) { showError(`${result.error} Apply supabase/multi_balance_workspaces_migration.sql, then try again.`); return false; }
        savedBalances.push(result.data);
        savedBalanceIds.set(draftBalance.id, result.data.id);
        if(result.data.challengeEnabled) {
          const prior=await challengeDb.read('balance',result.data.id,user.id);
          if(prior.error){showError(prior.error.message);return false;}
          const priorState=prior.data?{activeLevel:prior.data.active_level,statuses:prior.data.statuses || {},notes:prior.data.notes || {},automation:prior.data.automation}:null;
          const scoped=scopeChallengeAccount(account,result.data);
          const newlyEnabled=!existingById.get(result.data.id)?.challengeEnabled;
          // Re-enabling starts a fresh challenge. Its checkpoint excludes all
          // earlier journal rows, so only trades saved after this point link.
          const next=!newlyEnabled && priorState?.automation?.startedAt
            ? {...priorState,automation:{...priorState.automation,mode:result.data.challengeMode,levelCount:result.data.challengeLevelCount,rewardRatio:result.data.challengeReward ?? priorState.automation.rewardRatio,adaptiveRiskPct:result.data.challengeAdaptiveRiskPct ?? priorState.automation.adaptiveRiskPct,adaptiveDrawdownPct:result.data.challengeAdaptiveDrawdownPct ?? priorState.automation.adaptiveDrawdownPct}}
            : resetAutomation({activeLevel:1,statuses:{},notes:{},automation:{rewardRatio:result.data.challengeReward,adaptiveRiskPct:result.data.challengeAdaptiveRiskPct,adaptiveDrawdownPct:result.data.challengeAdaptiveDrawdownPct}},scoped.trades,result.data.challengeMode,1,new Date(),result.data.challengeLevelCount,liveChallengeBalance(scoped));
          if(draftBalance.challengeActiveLevel!=null) {
            next.activeLevel=Math.min(Math.max(Number(draftBalance.challengeActiveLevel)||1,1),result.data.challengeLevelCount || 30);
            Object.keys(next.statuses).forEach(key=>{if(next.statuses[key]==='In progress')next.statuses[key]='';});
            next.statuses[next.activeLevel]='In progress';
          }
          const persisted=await challengeDb.save('balance',{balance_id:result.data.id,user_id:user.id,active_level:next.activeLevel,statuses:next.statuses,notes:next.notes,automation:next.automation},prior.data?.updated_at??null);
          if(persisted.data?.updated_at)next.baseRevision=persisted.data.updated_at;
          if(persisted.error){showError(persisted.error.message);return false;}
          window.dispatchEvent(new CustomEvent('aaicorefx:balance-challenge-updated',{detail:{balanceId:result.data.id,state:next}}));
        }
      }
    }
    if (!isMultiBalanceWorkspace(updated) && balanceDrafts?.length && (isMultiBalanceWorkspace(account) || !String(balanceDrafts[0]?.id || "").startsWith("legacy-"))) {
      const primary = normaliseBalance(balanceDrafts[0], updated);
      const existingPrimary = (account.balances || []).find((item) => item.id === primary.id);
      const primaryResult = existingPrimary
        ? await updateWorkspaceBalance(user.id, updated.id, primary)
        : await createWorkspaceBalance(user.id, updated.id, primary);
      if (primaryResult.error) { showError(primaryResult.error); return false; }
      // Downgrading is intentionally destructive: Account 2+ must disappear,
      // never be folded into Account 1. Shared trades retain only Account 1's
      // result; a trade belonging solely to a removed account is deleted.
      if (isMultiBalanceWorkspace(account)) {
        const primaryBalanceId = primaryResult.data.id;
        const removedBalanceIds = new Set((account.balances || []).filter((item) => item.id !== primaryBalanceId).map((item) => item.id));
        const nextTrades = [];
        for (const trade of account.trades || []) {
          const results = trade.balanceResults || [];
          const primaryTradeResult = results.find((result) => result.balanceId === primaryBalanceId);
          if (results.length && !primaryTradeResult) {
            const deleted = await deleteTrade(trade.id);
            if (deleted.error) return stopPartialSettings(deleted.error);
            continue;
          }
          if (!primaryTradeResult) { nextTrades.push(trade); continue; }
          const netPnl = Number(primaryTradeResult.netPnl ?? ((Number(primaryTradeResult.grossPnl) || 0) - (Number(primaryTradeResult.commission) || 0) - (Number(primaryTradeResult.swap) || 0)));
          const updatedTrade = { ...trade, userId:user.id, accountId:updated.id, grossPnl:Number(primaryTradeResult.grossPnl) || 0, commission:Number(primaryTradeResult.commission) || 0, swap:Number(primaryTradeResult.swap) || 0, pnl:netPnl, closeDate:primaryTradeResult.closeDate || trade.closeDate || null, closeTime:primaryTradeResult.closeTime || trade.closeTime || null };
          const tradeSave = await updateTrade(trade.id, updatedTrade);
          if (tradeSave.error) return stopPartialSettings(tradeSave.error);
          const removed = await deleteTradeBalanceResultsNotIn(user.id, trade.id, [primaryBalanceId]);
          if (removed.error) return stopPartialSettings(removed.error);
          nextTrades.push({ ...(tradeSave.data || updatedTrade), balanceResults:[primaryTradeResult] });
        }
        convertedToSingleTrades = nextTrades;
        if (!(await removeFinanceForAccounts(removedBalanceIds))) return false;
      }
      for (const oldBalance of (account.balances || []).filter((item) => item.id !== primary.id)) {
        const deleted = await deleteWorkspaceBalance(oldBalance.id);
        if (deleted.error) return stopPartialSettings(deleted.error);
      }
      savedBalances = [primaryResult.data];
    }
    // Converting a normal workspace does not create a second journal. Its
    // existing trades belong to the original account, which is now Account 1.
    // Persist that relationship before exposing the new multi-account state.
    let migratedTradeResults = null;
    if (!isMultiBalanceWorkspace(account) && isMultiBalanceWorkspace(updated) && savedBalances[0]) {
      const primaryBalance = savedBalances[0];
      const legacyTrades = (account.trades || []).filter((trade) => !(trade.balanceResults || []).length);
      const savedByTradeId = new Map();
      for (const trade of legacyTrades) {
        const result = await saveTradeBalanceResults(user.id, trade.id, [{
          balanceId: primaryBalance.id,
          riskPct: trade.riskPct ?? "",
          positionSize: trade.positionSize ?? "",
          entryPrice: trade.entryPrice,
          exitPrice: trade.exitPrice,
          grossPnl: trade.grossPnl ?? trade.pnl,
          commission: trade.commission ?? 0,
          swap: trade.swap ?? 0,
          netPnl: trade.pnl,
          closeDate: trade.closeDate,
          closeTime: trade.closeTime,
          status: trade.closeDate || trade.closeTime || trade.pnl !== "" ? "closed" : "open",
        }]);
        if (result.error) { showError(`${result.error} Your account was not changed locally; retry after the account-target tables are available.`); return false; }
        savedByTradeId.set(trade.id, result.data);
      }
      migratedTradeResults = savedByTradeId;
    }
    let savedSavings = account.savingsAccounts || [];
    let savedFinance = account.finance;
    if (!financeReadOnly) {
      const existingSavings = account.savingsAccounts || [];
      const desiredSavings = financeDraft?.savingsAccounts || existingSavings;
      const savingsResult = await replaceSavingsAccounts(user.id,updated.id,desiredSavings.map(item=>({...item,balanceId:savedBalanceIds.get(item.balanceId)||item.balanceId||null})),existingSavings,{finance:financeDraft||updated.finance||{enabled:false,tradingTarget:0},previousFinance:account.finance});
      if(savingsResult.error){showError(savingsResult.error);return false;}
      savedSavings=savingsResult.data;
      savedFinance=savingsResult.finance||savedFinance;
    }
    const nextAccount = { ...updated, balances:savedBalances, trades:convertedToSingleTrades || prunedMultiTrades || (account.trades || []).map((trade) => migratedTradeResults?.has(trade.id) ? { ...trade, balanceResults:migratedTradeResults.get(trade.id) } : trade), finance:financeReadOnly ? account.finance : savedFinance, savingsAccounts:savedSavings, financeMovements:(account.financeMovements || []).filter((movement) => !removedFinanceMovementIds.has(movement.id)) };
    const committedSettings = res.data || settingsPatch;
    setAccounts((accs) => accs.map((a) => (a.id === updated.id ? { ...a, ...mergeAccountPatch(a, committedSettings), balances:nextAccount.balances, trades:nextAccount.trades, finance:nextAccount.finance, savingsAccounts:nextAccount.savingsAccounts, financeMovements:nextAccount.financeMovements } : a)));
    const modeChanged = nextMode !== (challenge.state.automation?.mode ?? null);
    const levelChanged = nextLevel !== challenge.state.activeLevel;
    const levelCountChanged = nextLevelCount !== (challenge.state.automation?.levelCount ?? 30);
    if ((modeChanged || levelChanged || rewardChanged || adaptiveChanged) && !(await challenge.configure(nextMode, nextLevel, nextLevelCount,nextReward,nextAdaptiveRisk,nextAdaptiveDrawdown))) return false;
    if (!modeChanged && !levelChanged && !rewardChanged && levelCountChanged && !(await challenge.setLevelCount(nextLevelCount))) return false;
    setModal(null);
    return true;
  };

  const handleSaveProfileSettings = async ({ fullName, displayName: nextName, avatarUrl, themePreference, themePalettes, timezone, dateFormat, timeFormat, trade_panel_position, trade_panel_behavior, language, sessionTimeoutMinutes: nextTimeout, privacyScreenEnabled, privacyScreenTimeoutMinutes, week_start, start_page, hide_balances, trade_entry_layout }) => {
    const nextDisplay = normaliseDisplayPreferences({week_start,start_page,hide_balances,trade_entry_layout});
    const nextPanelPosition = normaliseEntryPanelPosition(trade_panel_position);
    const nextPanelBehavior = normaliseEntryPanelBehavior(trade_panel_behavior);
    const previous = { profileTheme, profilePalettes, profileDetails, privacySettings, displaySettings, entryPanelPosition, entryPanelBehavior };
    setProfileTheme(themePreference); setProfilePalettes(themePalettes);
    setDisplaySettings(nextDisplay);
    setEntryPanelPosition(nextPanelPosition);
    setEntryPanelBehavior(nextPanelBehavior);
    setProfileDetails({ fullName, displayName: nextName || fullName, avatarUrl, timezone, dateFormat, timeFormat });
    setPrivacySettings({ enabled: !!privacyScreenEnabled, timeoutMinutes: [5, 15, 60].includes(Number(privacyScreenTimeoutMinutes)) ? Number(privacyScreenTimeoutMinutes) : 15 });
    if (!privacyScreenEnabled) setPrivacyLocked(false);
    window.localStorage.setItem(`tj:profile-theme:${user.id}`, themePreference);
    setModal(null);
    const profileResult = await updateProfile({ fullName, displayName: nextName, avatarUrl, sessionTimeoutMinutes: nextTimeout, privacyScreenEnabled, privacyScreenTimeoutMinutes, theme: profileTheme, themePreference, themePalettes, timezone, dateFormat, timeFormat, trade_panel_position: nextPanelPosition, trade_panel_behavior: nextPanelBehavior, language, ...displayMetadata(nextDisplay) });
    if (profileResult.error) { setProfileTheme(previous.profileTheme); setProfilePalettes(previous.profilePalettes); setProfileDetails(previous.profileDetails); setPrivacySettings(previous.privacySettings); setDisplaySettings(previous.displaySettings); setEntryPanelPosition(previous.entryPanelPosition); setEntryPanelBehavior(previous.entryPanelBehavior); window.localStorage.setItem(`tj:profile-theme:${user.id}`, previous.profileTheme); showError(profileResult.error); return false; }
    return true;
  };
  const handleQuickThemeToggle = () => {
    // The look belongs to this device: switching it never touches the account.
    const next = profileTheme === "dark" ? "light" : "dark";
    setProfileTheme(next);
    window.localStorage.setItem(`tj:profile-theme:${user.id}`, next);
  };
  const handleDeleteProfile = async () => {
    const result = await requestProfileDeletion();
    if (result.error) return result;
    // Scheduling a countdown erases nothing: keep every local journal, draft, image and queued operation, and stay signed in.
    const when = new Date(result.deletionAt).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' });
    showInfo(`Deletion countdown started (ends ${when}). Your account is now read-only and you can still export your records.`);
    onMarkDeleting?.(result.deletionAt);
    onRefreshMemberAccess?.(true);
    return result;
  };

  const handleToggleCheckin = async (ruleId, date, checked) => {
    if (rejectTradeLogsChange()) return false;
    setAccounts((accs) => accs.map((a) => (a.id !== account.id ? a : { ...a, checkins: { ...a.checkins, [date]: { ...(a.checkins[date] || {}), [ruleId]: checked } } })));
    const res = await setCheckin(user.id, account.id, ruleId, date, checked);
    if (res.error) showError(res.error);
  };
  const handleAddRule = async (text) => {
    if (rejectTradeLogsChange()) return false;
    const res = await createRule(user.id, account.id, text);
    if (res.error) { showError(res.error); return; }
    setAccounts((accs) => accs.map((a) => (a.id !== account.id ? a : { ...a, rules: [...a.rules, res.data] })));
  };
  const handleRemoveRule = async (id) => {
    if (rejectTradeLogsChange()) return false;
    
    const res = await deleteRule(id);
    if (res.error) { showError(res.error); return; }
    setAccounts((accs) => accs.map((a) => (a.id !== account.id ? a : { ...a, rules: a.rules.filter((r) => r.id !== id) })));
  };
  const handleUpdateRule = async (id, text, autoCheck) => {
    if (rejectTradeLogsChange()) return false;
    const res = await updateRule(id, text, autoCheck);
    if (res.error) { showError(res.error); return false; }
    setAccounts((accs) => accs.map((a) => (a.id !== account.id ? a : { ...a, rules: a.rules.map((rule) => rule.id === id ? res.data : rule) })));
    return true;
  };

  const netTotal = financeTotals(account).tradingBalance;
  const netPct = account.balance ? (stats.netPnl / account.balance) * 100 : 0;
  const accountCenterSummary = (candidate) => {
    const accountTrades = candidate.trades || [];
    const pnl = accountTrades.reduce((sum, trade) => sum + (Number(trade.pnl) || 0), 0);
    const wins = accountTrades.filter((trade) => classify(Number(trade.pnl) || 0, candidate.breakevenCap || 0) === "win").length;
    const losses = accountTrades.filter((trade) => classify(Number(trade.pnl) || 0, candidate.breakevenCap || 0) === "loss").length;
    return { pnl, total: accountTrades.length, wins, losses, breakeven: accountTrades.length - wins - losses, pct: candidate.balance ? pnl / candidate.balance * 100 : 0 };
  };
  const activeAccountSummary = accountCenterSummary(account);
  const requireWorkspace = (next) => {
    if (!account?.isPlaceholder) { next(); return; }
    pendingWorkspaceAction.current = next;
    setModal('addaccount');
  };
  const openNewTrade = (draft = null) => {
    if (rejectTradeLogsChange()) return false;
    signalMoment('log-open');
    if (entryPanelMode) {
      if (draft) { void beginTradeEntry({draft}); return; }
      setModal('newtrade');
      return;
    }
    routineGate.current.request('trade', draft);
  };
  const openBacktestTrade = (trade = null) => {
    setEditingBacktestTrade(trade);
    setModal("backtesttrade");
  };
  const saveBacktestTrade = (trade) => {
    const nextTrade = { ...trade, id: trade.id || uid(), backtest: true, premarketMarkupId: null, backtestModelSnapshot: { name: trade.strategy || trade.entryType || "", rules: (trade.ruleEvaluations || []).map((rule) => ({ ruleId: rule.ruleId, name: rule.name, checked: !!rule.checked })) } };
    setBacktestTrades((current) => {
      const next = [nextTrade, ...current.filter((item) => item.id !== nextTrade.id)];
      try { window.localStorage.setItem(backtestStorageKey(user.id), JSON.stringify(next)); } catch {}
      return next;
    });
    setEditingBacktestTrade(null);
    setModal(null);
  };
  const deleteBacktestTrade = (id) => {
    setBacktestTrades((current) => {
      const next = current.filter((trade) => trade.id !== id);
      try { window.localStorage.setItem(backtestStorageKey(user.id), JSON.stringify(next)); } catch {}
      return next;
    });
  };
  const loadBacktestExamples = () => {
    const examples = [
      { asset: "EUR/USD", direction: "BUY", date: "2026-09-08", time: "08:15", closeDate: "2026-09-08", closeTime: "10:20", strategy: "London breakout", timeframe: "M15", rr: 2.2, grossPnl: 220, commission: 0, swap: 0, pnl: 220, entrySession: "London", session: "London", context: "Example only — clean break and retest.", confluence: [], types: [], mistakes: [], screenshots: { entry: [], exit: [] }, ruleEvaluations: [] },
      { asset: "XAU/USD", direction: "SELL", date: "2026-09-11", time: "13:30", closeDate: "2026-09-11", closeTime: "15:10", strategy: "NY reversal", timeframe: "M5", rr: -1, grossPnl: -100, commission: 0, swap: 0, pnl: -100, entrySession: "NYC AM", session: "NYC AM", context: "Example only — entry was valid, follow-through failed.", confluence: [], types: [], mistakes: [], screenshots: { entry: [], exit: [] }, ruleEvaluations: [] },
      { asset: "GBP/USD", direction: "BUY", date: "2026-09-16", time: "09:05", closeDate: "2026-09-16", closeTime: "11:40", strategy: "Trend continuation", timeframe: "H1", rr: 1.5, grossPnl: 150, commission: 0, swap: 0, pnl: 150, entrySession: "London", session: "London", context: "Example only — continuation after a pullback.", confluence: [], types: [], mistakes: [], screenshots: { entry: [], exit: [] }, ruleEvaluations: [] },
      { asset: "EUR/USD", direction: "SELL", date: "2026-09-22", time: "14:10", closeDate: "2026-09-22", closeTime: "15:35", strategy: "NY reversal", timeframe: "M15", rr: 0, grossPnl: 0, commission: 0, swap: 0, pnl: 0, entrySession: "NYC AM", session: "NYC AM", context: "Example only — closed at breakeven.", confluence: [], types: [], mistakes: [], screenshots: { entry: [], exit: [] }, ruleEvaluations: [] },
    ].map((trade) => ({ ...trade, id: `example-${uid()}`, backtest: true, moodBefore: "Neutral", moodAfter: "Neutral", premarketMarkupId: null }));
    setBacktestTrades((current) => {
      const next = [...examples, ...current];
      try { window.localStorage.setItem(backtestStorageKey(user.id), JSON.stringify(next)); } catch {}
      return next;
    });
  };
  const openDayDetails = (date) => {
    setDayModalDate(date);
  };
  const backNav = getBackNavigation(JOURNAL_PATHS.dashboard);
  const navigateMobile = async (nextPage, via = 'page') => {
    setShowAccountMenu(false); setMobileSheet(null);
    if (backNav.enabled) {
      if (!(await backNav.confirmLeave())) return;
      setModal(null);
      if (isTopLevelPage(nextPage)) { backNav.openTab(JOURNAL_PATHS[nextPage]).then(moved => { if (moved) setPage(nextPage); }); return; }
      backNav.open(JOURNAL_PATHS[nextPage], {via});
      setPage(nextPage);
      return;
    }
    if (window.location.pathname !== JOURNAL_PATHS[nextPage]) window.history.pushState({}, "", JOURNAL_PATHS[nextPage]);
    setPage(nextPage); setShowAccountMenu(false); setMobileSheet(null);
  };
  // Desktop: Account and Profile are one Settings page, not side panels. Any request for either opens it.
  settingsNavRef.current = navigateMobile;
  // Desktop create-account page; after sign-up (no account yet) it is the welcome page.
  const createAccountView = <AddAccountModal key={account.isPlaceholder ? 'first' : 'new'} liveSyncAllowed={membership?.membership === 'owner' || memberAccess?.liveSyncAllowed === true} page welcome={!!account.isPlaceholder} displayName={String(displayName || '').trim().split(/\s+/)[0] || ''} limitReached={atAccountLimit && !account.isPlaceholder} allowImport={!tradeLogsReadOnly}
    takenNames={(accounts || []).filter((item) => !item.isPlaceholder).flatMap((item) => [item.name, ...activeBalances(item).map((balance) => balance.name)])}
    onClose={() => navigateMobile('dashboard')} userId={user.id}
    onCreate={async (...args) => { const ok = await handleCreateAccount(...args); if (ok) navigateMobile('dashboard'); return ok; }}/>;
  const startDayNeeded = routineRequired(routineStore.routine);
  // AAI reads the journal as it is right now (read-only) and acts through the same controls the app already has.
  const aaiIsOwner = membership?.membership === 'owner';
  const aaiBlocked = aaiOff(memberAccess);
  const aaiVisible = aaiShow && !aaiBlocked && !account.isPlaceholder;
  const aaiTrades = (dashboardAccount || account)?.trades || [];
  // Each running challenge: the per-account challenges inside a workspace, or the workspace's own.
  // Worked out only when AAI is asked, the same way the dashboard's challenge rows do it.
  const aaiChallenges = (target = account) => {
    try {
      const describe = (name, state, scoped, fallback = {}) => {
        if (!state) return { name, state: null };
        const auto = state.automation || {};
        const plan = buildChallengePlan(challengeStartingBalance(state, scoped), auto.mode || fallback.mode || 'risk', auto.levelCount || fallback.levelCount, auto.rewardRatio ?? fallback.reward, auto);
        const level = Math.min(Math.max(Number(state.activeLevel) || 1, 1), plan.length || 1);
        const passed = Object.values(state.statuses || {}).filter(status => status === 'Pass').length;
        return { name, state, level, levels: plan.length, passed, complete: plan.length > 0 && passed >= plan.length, failed: !!state.failed,
          target: Number(state.currentBalanceTarget ?? plan[level - 1]?.end) || 0, winTarget: Number(state.currentProfitTarget ?? plan[level - 1]?.profit) || 0,
          risk: Number(state.currentRisk ?? plan[level - 1]?.risk) || 0, balance: Number(financeTotals(scoped)?.tradingBalance) || 0,
          start: state.currentBalanceTarget != null && state.currentProfitTarget != null ? Number(state.currentBalanceTarget) - Number(state.currentProfitTarget) : Number(plan[level - 1]?.start) };
      };
      const perAccount = activeBalances(target).filter(balance => balance.challengeEnabled && Number(balance.startingBalance) > 0);
      if (perAccount.length) return perAccount.map(balance => {
        const saved = challengeProgress?.balance?.[balance.id];
        if (!saved) return { name: balance.name, state: null };
        const baseline = { activeLevel: saved.activeLevel ?? saved.active_level, statuses: saved.statuses || {}, notes: saved.notes || {}, automation: saved.automation ? { ...saved.automation, rewardRatio: saved.automation.rewardRatio ?? balance.challengeReward } : null };
        const scoped = scopeChallengeAccount({ trades: target.trades || [], financeMovements: target.financeMovements || [], balances: target.balances || [balance] }, balance);
        return describe(balance.name, resolveChallengeProgress(baseline, scoped), scoped, { mode: balance.challengeMode, levelCount: balance.challengeLevelCount, reward: balance.challengeReward });
      });
      // A workspace-wide challenge is only worked out for the workspace that's open.
      return target === account && isChallengeEnabled(account) ? [describe(account.name, challenge?.state, account)] : [];
    } catch { return []; }
  };
  aaiCtxRef.current = {
    userId: user.id, firstName: String(displayName || '').trim().split(/\s+/)[0] || '', now: new Date(),
    account, accountName: (dashboardAccount || account)?.name || account.name, accountBalance: (() => { try { return Number(financeTotals(dashboardAccount || account)?.tradingBalance); } catch { return NaN; } })(), accounts: (accounts || []).filter(item => !item.isPlaceholder), financeTotals,
    trades: aaiTrades, isRunning: isRunningTrade,
    markups: markups.filter(item => item.accountId === account.id), reviews: reviews.filter(item => !item.accountId || item.accountId === account.id), periodReviews,
    guardrails, get challenges() { return aaiChallenges(); },
    // Every workspace on the member's own profile, for questions that name one (or say "all my workspaces").
    workspaces: (accounts || []).filter(item => !item.isPlaceholder), currentWorkspaceId: account.id, allMarkups: markups, allReviews: reviews,
    balanceOf: workspace => { try { return Number(financeTotals(workspace)?.tradingBalance); } catch { return NaN; } },
    challengesFor: workspace => aaiChallenges(workspace),
    routine: routineStore.routine, caseStudies: profileCaseStudyWorkspace?.studies || [],
    fmtMoney: value => fmtMoney(Number(value) || 0),
    // Sessions answer in the member's own clock (Region in Profile), sizing uses their instruments, actions can name accounts.
    timezone: activeRegionalPreferences.timezone, timeFormat: activeRegionalPreferences.timeFormat, instruments: knownInstruments,
    balances: dashboardBalances, routineStatus: () => routineProgress(routineStore.routine),
    // The bell's own notices on this device (reviews waiting, loss limits, goals, news), so AAI can read them out.
    get notices() { try { return readNotices(user.id); } catch { return []; } },
  };
  aaiHandlersRef.current = {
    openReviewFor: tradeId => { openNoticeTarget(`review:${tradeId}`); return true; },
    switchBalance: id => { if (!dashboardBalances.some(balance => balance.id === id)) return false; if (id === dashboardBalanceId) return false; setDashboardBalanceId(id); navigateMobile('dashboard'); return true; },
    openFinance: draft => { if (featureOff(memberAccess, 'finance')) return false; setFinanceDraft({ ...draft, n: Date.now() }); navigateMobile('finance'); return true; },
    themes: THEME_PAIRS.map(pair => ({ id: pair.id, name: pair.name })),
    setMode: mode => { setProfileTheme(mode); try { window.localStorage.setItem(`tj:profile-theme:${user.id}`, mode); } catch { /* device only */ } },
    setTheme: id => { const pair = THEME_PAIRS.find(item => item.id === id); if (!pair) return false; setProfilePalettes(palettesFor(pair, profilePalettes)); return true; },
    setHidden: hidden => { if (!!amountsHidden !== !!hidden) toggleAmounts(); },
    // Owners only: open the Administration Center with AAI's request. Nothing changes until the Owner unlocks and confirms there.
    adminIntent: intent => { if (!aaiIsOwner || !adminOfficeUiEnabled) return false; setAaiAdminIntent({ ...intent, at: Date.now() }); return true; },
    switchWorkspace: id => { const next = (accounts || []).find(item => item.id === id); if (!next || next.id === activeId) return false; setActiveId(next.id); showInfo(`Switched to ${next.name}`); return true; },
    // Quick tools: AAI only fills in the form; the member checks it and saves.
    openTrade: draft => { if (guardrails?.tradeEntryLocked) return 'locked'; return openNewTrade(draft) === false ? false : true; },
    openMarkup: draft => { if (rejectTradeLogsChange()) return false; if (entryPanelMode) { void beginMarkupEntry({ draft }); return true; } routineGate.current.request('markup', draft); return true; },
    instruments: () => knownInstruments,
    routineItems: () => activeRoutineItems(routineStore.routine),
    routineStatus: () => routineProgress(routineStore.routine),
    routineTick: ids => Promise.resolve(updateJournalRoutine(latest => completeRoutine(latest, [...routineProgress(latest).tickedIds, ...ids], new Date()))).then(result => result !== false).catch(() => false),
    openPage: target => {
      if (target === 'profile') { setModal('profile'); return true; }
      if (target === 'settings') { setModal('account'); return true; }
      if ((target === 'teach-aai' && aaiIsOwner) || NAV.some(item => item.id === target)) { navigateMobile(target); return true; }
      return false;
    },
  };
  const aaiContextValue = { show: aaiShow, blocked: aaiBlocked, isOwner: aaiIsOwner, onToggle: next => { setAaiShow(next); setShowAAI(next); }, cardStyle: aaiCardStyle, onCardStyle: next => { setAaiCardStyle(next); setAAICardStyle(next); }, coach: aaiCoach, onCoach: next => { setAaiCoach(next); setAAICoach(next); }, soundOn: aaiSound.on, sound: aaiSound.sound, onSound: patch => { const next = { ...aaiSound, ...patch }; setAaiSound(next); setAAISound(next); }, onOpenTeach: () => { setModal(null); navigateMobile('teach-aai'); } };
  const pageMeta = NAV.find((item) => item.id === page);
  const entryPanel = <PersistentEntryPanel
    mode={entryPanelMode || 'trade'}
    open={Boolean(entryPanelMode)}
    closing={entryPanelClosing}
    position={entryPanelPosition}
    behavior={entryPanelBehavior}
    userId={user.id}
    tradeProps={{ formSession:tradeEditor.version, editing:editingTrade, draft:newTradeDraft, onDraftChange:setNewTradeDraft, onDiscardCheckChange:(handler) => { entryDiscardChecks.current.trade = handler; }, panelStep:tradePanelStep, onPanelStepChange:setTradePanelStep, typeTags, mistakeTags:visibleMistakeTags(mistakeTags, account?.hiddenMistakeTags), confluenceSessions, instruments:knownInstruments, markups:markups.filter((markup)=>markup.accountId===account.id), rules:account.rules, defaultCommission:account.defaultCommission, account:tradeFormAccount, riskPresets, challengeState:challenge.state, challengeStateFor:tradeChallengeStateFor, onClose:() => { setModal(null); setTradeEditor(clearEntryEditor); setTradePanelStep(0); }, onSave:saveTrade, onSaveAndNew:async (trade) => { const saved = await saveTrade(trade); if (saved !== false) window.setTimeout(() => { void beginTradeEntry(); }, 80); return saved; } }}
    markupProps={{ formSession:markupEditor.version, editing:editingMarkup, draft:newMarkupDraft, onDraftChange:setNewMarkupDraft, onDiscardCheckChange:(handler) => { entryDiscardChecks.current.markup = handler; }, instruments:knownInstruments, markups, onClose:() => { setModal(null); setMarkupEditor(clearEntryEditor); }, onSave:handleSaveMarkup }}
  />;

  // One place for "go to where this alert points", used by the bell and by phone notification taps.
  const openNoticeTarget = (to) => {
    if (to === 'phone-settings') { setModal('profile'); return; }
    const [where, id] = String(to || '').split(':');
    let next = to;
    if (where === 'trade' && id) {
      // The trade may live in another journal: switch to it first, then open the trade for updating.
      const owner = (accounts || []).find(item => (item.trades || []).some(trade => String(trade.id) === String(id)));
      if (!owner) { showInfo('That trade is no longer in your journals.'); return; }
      if (owner.id !== activeId) { setActiveId(owner.id); showInfo(`Switched to ${owner.name}`); }
      setNoticeFocus({ page: 'tradelog', id, edit: true, n: Date.now() }); next = 'tradelog';
    }
    else if (where === 'review') { setNoticeFocus({ page: 'reviews', id: id || null, n: Date.now() }); next = 'reviews'; }
    if (['finance','challenge','analytics','news','tradelog','reviews'].includes(next)) { if (backNav.enabled) navigateMobile(next); else setPage(next); }
  };
  return (
    <ChallengeTagsProvider value={challengeTagFor}><AccountCapacityContext.Provider value={accountRoom}><NewsAlertsProvider activePage={page} onViewEvent={() => setPage("news")} userId={user.id}><ImageViewerContext.Provider value={setImageViewerSrc}><PanelPrefsContext.Provider value={panelPrefs}><AAIContext.Provider value={aaiContextValue}>
    <div ref={mountJournalRoot} className={`tj-root journal-dashboard-arrive ${(typeof document !== "undefined" && document.querySelector(".tj-ma-modal") ? maHidden : headerHidden) ? "tj-chrome-hidden" : ""} ${SHELL_V2 ? "tj-shell-v2" : ""} tj-entry-panel-position-${entryPanelPosition} ${profileTheme === "light" ? "tj-theme-light" : "tj-theme-dark"}`}>
      <style>{CSS}</style>
    {loadError && <div role="alert" style={{position:"fixed",bottom:16,right:16,zIndex:200,maxWidth:440,padding:16,border:"1px solid var(--tj-border)",borderRadius:12,background:"var(--tj-panel)",color:"var(--tj-text)"}}><strong>Cloud sync needs attention</strong><p style={{fontSize:12}}>{loadError}</p><button type="button" className="tj-btn-secondary" onClick={loadFromServer}>Retry sync</button><button type="button" className="tj-btn-secondary" onClick={() => setLoadError("")}>Dismiss</button></div>}
      
      <MemberAccessNotice access={memberAccess} onRetry={onRefreshMemberAccess}/>
      {toast && <div key={`${toast.type}:${toast.text}`} className={`tj-toast tj-toast-${toast.type}`} role={toast.type==='error'?'alert':'status'} aria-live={toast.type==='error'?'assertive':'polite'}><span>{toast.type==='success'?<CheckCircle2 size={16}/>:toast.type==='challenge'||toast.type==='warning'?<AlertTriangle size={16}/>:toast.type==='error'?<X size={16}/>:<CircleCheck size={16}/>}</span><div>{toast.kicker&&<small>{toast.kicker}</small>}<p>{toast.text}</p></div>{toast.type==='challenge'&&toast.recommendation&&<button type="button" className="tj-toast-challenge-action" onClick={()=>{setToast(null);setChallengeSetupPrompt({recommendation:toast.recommendation,context:toast.context});}}>View compatible setup</button>}<button type="button" aria-label="Dismiss notification" onClick={()=>setToast(null)}><X size={15}/></button><i className="tj-toast-timer" aria-hidden="true" style={{"--toast-ms":`${{error:6000,warning:6000,info:4500,success:3500,challenge:9000}[toast.type]||4000}ms`}}/></div>}
      {challengeSetupPrompt&&<ChallengeCompatibleDialog recommendation={challengeSetupPrompt.recommendation} onClose={()=>setChallengeSetupPrompt(null)} onApply={applyChallengeSetupRecommendation}/>} 
      <SidebarShell open={sidebarOpen} page={page} v2={SHELL_V2}>
        <div className="tj-sidebar-header">
          <button type="button" className="tj-sidebar-profile" aria-label={sidebarOpen ? "Collapse sidebar" : "Expand sidebar"} aria-expanded={sidebarOpen} onClick={(event) => { event.stopPropagation(); updateSidebarOpen((open) => !open); }}>
            <span className="tj-sidebar-profile-avatar">{personalProfileImage ? <img src={personalProfileImage} alt={`${displayName} profile`} /> : personalInitials}</span>
            <span className="tj-sidebar-profile-identity"><strong>{displayName}</strong><small className="tj-sidebar-profile-status">Online</small></span>
          </button>
        </div>
        <div className="tj-sidebar-list-wrap"><div className="tj-sidebar-scroll">
          {[["Trading", ["dashboard","markups","tradelog","reviews"]],["Insights", ["analytics","calendar","psychology","news","case-studies"]],["Grow", ["goals","challenge","finance","backtest"]],["Setup", ["management"]]].map(([group, ids]) => <div className="tj-sidebar-nav-group" key={group}><div className="tj-nav-label">{group}</div><div className="tj-nav">{ids.map((id) => NAV.find((item) => item.id === id)).map((n) => <button key={n.id} aria-label={n.label} aria-current={page === n.id ? "page" : undefined} className={`tj-nav-item ${page === n.id ? "tj-nav-active" : ""}`} onClick={() => { if (window.location.pathname !== JOURNAL_PATHS[n.id]) window.history.pushState({}, "", JOURNAL_PATHS[n.id]); setPage(n.id); setShowAccountMenu(false); if (window.innerWidth <= 900) updateSidebarOpen(false); }}><SidebarIcon id={n.id}/> <span>{n.label}</span></button>)}{group === "Setup" && <>
            {/* Account and Profile are one Settings page on desktop, so they're one item here. */}
            <button className="tj-nav-item tj-nav-settings" aria-label="Settings" aria-current={page === "settings" ? "page" : undefined} onClick={() => { if (account?.isPlaceholder) setModal("profile"); else { setAccountSettingsPane("account"); setModal("account"); } }}><SidebarIcon id="settings"/> <span>Settings</span></button>
          </>}</div></div>)}
        </div><span className="tj-sidebar-scroll-cue tj-sidebar-scroll-cue-top" aria-hidden="true"/><span className="tj-sidebar-scroll-cue tj-sidebar-scroll-cue-bottom" aria-hidden="true"/></div>
        {/* AAI floats on the page (bottom-right by default); it no longer docks in the sidebar. */}
        {/* Nothing at the bottom of the rail: the theme switch sits in the top bar and Log out in the account menu. */}
      </SidebarShell>
      {sidebarOpen && <div className="tj-backdrop" onClick={() => updateSidebarOpen(false)} />}
      <MobileShell blocked={!!dayModalDate} page={page} sheet={mobileSheet} onSheet={setMobileSheet} nav={NAV} onNavigate={navigateMobile} displayName={displayName} avatar={personalProfileImage} initials={personalInitials} verified={!!user.email_confirmed_at} account={account} accounts={accounts} onSelectAccount={setActiveId} onAddAccount={() => setModal('addaccount')} routine={routineStore.routine} busy={routineTriggerBusy} journalReadOnly={tradeLogsReadOnly} tradeLocked={financialValidation.valid && guardrails.tradeEntryLocked} challengeEnabled={isChallengeEnabled(account) || activeBalances(account).some(balance => balance.challengeEnabled)} financeEnabled={true} onProfile={() => { modalVia.current = 'more'; setModal('profile'); }} onAccount={() => { modalVia.current = 'more'; setModal('account'); }} onStartDay={openNewMarkup} onContinueRoutine={continueDailyRoutine} search={<JournalHeaderSearch account={account} markups={markups.filter(markup => markup.accountId === account.id)} reviews={reviews.filter(review => review.accountId === account.id)} onNavigate={navigateMobile}/>}/>
      <div className="tj-main" inert={mobileSheet || dayModalDate ? '' : undefined} aria-hidden={mobileSheet || dayModalDate ? true : undefined}>
        <header className={`tj-topbar ${showAccountMenu ? "tj-topbar-account-menu-open" : ""} ${headerHidden && !showAccountMenu ? "tj-topbar-hidden" : ""}`}>
          <div className="tj-topbar-left">
            {!isTopLevelPage(page) && <BackButton/>}
            <button type="button" className="tj-sidebar-toggle tj-topbar-sidebar-toggle" aria-label={sidebarOpen ? "Collapse sidebar" : "Expand sidebar"} onClick={() => updateSidebarOpen((open) => !open)}>{sidebarOpen ? <PanelLeftClose size={18}/> : <PanelLeftOpen size={18}/>}</button>
            {phoneViewport && page === "dashboard"
              ? <div className="tj-page-heading is-greeting" key={page}><strong className="tj-page-title">{greetingFor(new Date().getHours(), displayName)}</strong></div>
              : <div className="tj-page-heading" key={page}><span className="tj-page-group">{PAGE_GROUPS[page]}</span><strong className="tj-page-title">{routinePage ? 'Start Day' : phoneListTitle || (page === 'settings' ? 'Settings' : page === 'teach-aai' ? 'Teach AAI' : page === 'new-account' ? 'New account' : page === 'import-trades' ? 'Import trades' : page === 'live-sync' ? 'Live sync' : pageMeta?.label) || 'Trade Logs'}</strong><span className="tj-page-date">{new Date().toLocaleDateString(undefined,{weekday:'long',day:'numeric',month:'long'})}</span></div>}
          </div>
          <div className="tj-topbar-actions">
            {routineToday.unfinished && <button type="button" className="tj-btn-outline tj-continue-routine-action" disabled={routineTriggerBusy || tradeLogsReadOnly} aria-label={`Continue daily routine, ${routineToday.ticked} of ${routineToday.total} tasks completed`} onClick={continueDailyRoutine}><ClipboardCheck size={15}/>Routine {routineToday.ticked}/{routineToday.total}</button>}
            <button type="button" className="tj-btn-outline tj-start-day-action" disabled={routineTriggerBusy || tradeLogsReadOnly} onClick={() => requireWorkspace(openNewMarkup)}><ScanLine size={15}/>{startDayNeeded ? 'Start day' : 'New trade plan'}</button>
            <button type="button" className="tj-btn-primary" disabled={guardrails.tradeEntryLocked || tradeLogsReadOnly} onClick={() => requireWorkspace(() => openNewTrade())}><Plus size={16}/>Log trade</button>
            {!phoneViewport && <button type="button" className="tj-amount-toggle tj-theme-toggle" onClick={handleQuickThemeToggle} aria-label={profileTheme === "dark" ? "Switch to light mode" : "Switch to dark mode"}>{profileTheme === "dark" ? <Moon size={18} aria-hidden="true"/> : <Sun size={18} aria-hidden="true"/>}</button>}
            <BalancePrivacyButton hidden={amountsHidden} onToggle={toggleAmounts}/>
            <MemberBell userId={user?.id} onAction={openNoticeTarget}/>
            <div id={PHONE_HEADER_SLOT_ID} className="tj-phone-header-slot"/>
            {/* The journal switcher belongs to the Dashboard on phones; other pages keep their header clean. */}
            {(!phoneViewport || page === "dashboard") && <div className="tj-header-account-control" ref={accountMenuRef}>
              <button type="button" className="tj-header-account-switcher" aria-label={account.isPlaceholder ? "Add account" : `Switch journal: ${account.name}`} aria-expanded={showAccountMenu} onClick={() => requireWorkspace(() => setShowAccountMenu((open) => !open))}><span className="tj-account-initial" aria-hidden="true">{account.isPlaceholder ? <Plus size={14}/> : accountInitial(account.name)}</span><span>{account.isPlaceholder ? 'Add account' : account.name.length > 14 ? `${account.name.slice(0, 14)}…` : account.name}</span><ChevronDown size={16}/></button>
              {showAccountMenu && phoneViewport && <MobileWorkspaceMenu accounts={accounts} activeId={activeId} onClose={() => setShowAccountMenu(false)}
                figures={(item) => { const pnl = computeStats(item.trades || [], item.breakevenCap).netPnl; return {balance:fmtMoneyShort(financeTotals(item).tradingBalance, item.baseCurrency), pnl:fmtMoneyShort(pnl, item.baseCurrency), pnlTone:pnl > 0 ? "gain" : pnl < 0 ? "loss" : "flat"}; }}
                onSelect={(item) => { setShowAccountMenu(false); if (item.id !== activeId) { setActiveId(item.id); showInfo(`Switched to ${item.name}`); } }}
                onRename={handleRenameWorkspace} onDelete={handleDeleteAccount}
                onCreate={() => { setShowAccountMenu(false); setModal("addaccount"); }}/>}
              {showAccountMenu && !phoneViewport && <div className="tj-account-menu">
                <div className="tj-account-center-head"><div><strong>{SHELL_V2 ? "Switch account" : "Switch journal"}</strong><small>{accounts.length} {SHELL_V2 ? "account" : "journal"}{accounts.length === 1 ? "" : "s"} available</small></div><div className="tj-account-menu-actions"><button type="button" className="tj-icon-btn" aria-label="Open account settings" title="Account settings" onClick={() => { setShowAccountMenu(false); setModal("account"); }}><SlidersHorizontal size={16}/></button><button type="button" className="tj-icon-btn" aria-label="Close account center" onClick={() => setShowAccountMenu(false)}><X size={16}/></button></div></div>
                <div className="tj-account-center-active"><div className="tj-account-center-active-head"><span className="tj-account-initial tj-account-initial-lg" aria-hidden="true">{accountInitial(account.name)}</span><div className="tj-ane-mid"><AccountNameEdit key={account.id} workspace={account} accounts={accounts} onRename={handleRenameWorkspace}><div><strong>{account.name}</strong><ChallengeTag id={account.id}/><small>{SHELL_V2 ? "Current account" : "Current journal"}</small></div></AccountNameEdit></div><span className="tj-account-current-check" aria-label="Current journal">✓</span></div><div className="tj-account-center-metrics"><div><small>BALANCE</small><strong>{fmtMoneyShort(netTotal, account.baseCurrency)}</strong></div><div><small>NET P&amp;L</small><strong className={stats.netPnl >= 0 ? "tj-green" : "tj-red"}>{fmtMoneyShort(stats.netPnl, account.baseCurrency)}</strong></div></div></div>
                <div className="tj-account-center-list">{accounts.filter((a) => a.id !== activeId).map((a) => <div key={a.id} className="tj-account-row-wrap"><AccountNameEdit workspace={a} accounts={accounts} onRename={handleRenameWorkspace}><button className="tj-account-row" aria-current={a.id === activeId ? "true" : undefined} onClick={() => { setActiveId(a.id); setShowAccountMenu(false); showInfo(`Switched to ${a.name}`); }}><span className="tj-account-initial" aria-hidden="true">{accountInitial(a.name)}</span><span className="tj-account-row-name"><strong>{a.name}</strong><ChallengeTag id={a.id}/>{SHELL_V2 && <small>{fmtMoneyShort(financeTotals(a).tradingBalance, a.baseCurrency)} balance</small>}</span><span className="tj-account-row-radio" aria-hidden="true"/></button></AccountNameEdit>{manageJournals && accounts.length > 1 && <ConfirmDeleteButton className="tj-account-delete" title={`Delete ${a.name} journal`} onClick={(event) => { event.stopPropagation(); handleDeleteAccount(a); }}>Delete</ConfirmDeleteButton>}</div>)}</div>
                {manageJournals && <p className="tj-account-delete-warning">Deleting a journal removes all of its trades. This can't be undone.{accounts.length === 1 && " Keep at least one journal."}</p>}<button className="tj-add-account" onClick={() => { setModal("addaccount"); setShowAccountMenu(false); }}><Plus size={14}/> Add account</button>
                <button type="button" className="tj-account-logout" onClick={() => { setShowAccountMenu(false); onLogout(); }}><LogOut size={15} aria-hidden="true"/> Log out</button>
              </div>}
            </div>}
          </div>
        </header>
        <div className="tj-content">
          <div className="tj-content-inner">
          {page==="dashboard" && !routinePage && <AppUpdateBanner/>}
          {routinePage && <div className="tj-page-transition tj-routine-page" key="start-day"><DailyRoutinePopup asPage continueOnly={routineContinueOnly} saveAndOpenMarkup={routineOpenMarkupAfterSave} entryKind={routineEntryKind} routine={routineStore.routine} firstName={(displayName || "Trader").split(/\s+/)[0]} sessionFor={now => entrySessionFromOpenTime(now.toISOString().slice(11,16), now.toISOString().slice(0,10))} accountSummary={{name:routineBalance?.name || account.name,balance:fmtMoney(routineBalance ? financeTotals(account,routineBalance.id).tradingBalance : financeTotals(account).tradingBalance),weekPct:(() => { const scoped = routineBalance ? scopeChallengeAccount(account, routineBalance) : account; return weekPnlPercent({ trades: scoped.trades, financeMovements: scoped.financeMovements, balance: routineBalance ? financeTotals(account,routineBalance.id).tradingBalance : financeTotals(account).tradingBalance, weekStart: displayPreferences().weekStart }); })(),accounts:dashboardBalances.map(b => { const bal = financeTotals(account,b.id).tradingBalance, scoped = scopeChallengeAccount(account, b); return {id:b.id,name:b.name,balance:fmtMoney(bal),weekPct:weekPnlPercent({ trades: scoped.trades, financeMovements: scoped.financeMovements, balance: bal, weekStart: displayPreferences().weekStart })}; })}} weekly={routineWeekly} onClose={closeDailyRoutine} onSave={saveDailyRoutine} onSaveTicks={tickedIds => updateJournalRoutine(latest => completeRoutine(latest, tickedIds, new Date()))} onEdit={openRoutineManagement} onNews={() => {closeDailyRoutine();setPage("news");}}/></div>}
          <NavigationSession owner={user.id} workspace={account.id}>
          <BacktestViewSession owner={user.id}>
          <MobilePageStage page={page} account={account.id}>
          <div className="tj-page-transition" key={`${page}-${account.id}`} hidden={routinePage || undefined}>
          <PageScrollMemory page={page}/>
          {page !== "management" && page !== "journal" && page !== "challenge" && page !== "backtest" && page !== "reviews" && page !== "case-studies" && page !== "settings" && page !== "teach-aai" && page !== "new-account" && page !== "import-trades" && page !== "live-sync" && !(account.isPlaceholder && page === "dashboard" && !phoneViewport && SHELL_V2) && <JournalSignalHeader key={page} page={page} trades={page === "dashboard" ? dashboardAccount.trades : page === "backtest" ? backtestTrades : account.trades} markups={markups.filter(m=>m.accountId===account.id)} reviews={reviews.filter(r=>r.accountId===account.id)} guardrails={guardrails} monthCursor={monthCursor} challenge={challenge} loginQuote={loginQuote}/>} 
          {page === "new-account" && !phoneViewport && SHELL_V2 && createAccountView}
          {page === "import-trades" && !phoneViewport && !account.isPlaceholder && <ImportTradesPage key={account.id} initialMode={importStartMode} balanceOf={(balanceId) => { const total = Number(financeTotals(account, balanceId || null)?.tradingBalance); return Number.isFinite(total) ? total : null; }} account={account} accounts={isMultiBalanceWorkspace(account) ? targetableBalances(account) : []} parse={parseBrokerFile} money={fmtMoney} readOnly={tradeLogsReadOnly || guardrails.tradeEntryLocked} liveSync={mt5LiveSyncProps} onImport={(plan, onProgress, balanceId) => importTradesToAccount(account, plan, onProgress, balanceId)} onBack={() => settingsNavRef.current?.('settings')} onOpenTradeLogs={() => settingsNavRef.current?.('tradelog')} isRunning={isRunningTrade} onOpenTrade={(id) => { setNoticeFocus({ page: 'tradelog', id, edit: false, n: Date.now() }); settingsNavRef.current?.('tradelog'); }}/>}
          {page === "dashboard" && (account.isPlaceholder ? (SHELL_V2 && !phoneViewport) ? createAccountView : <div className="tj-panel tj-empty-start-dashboard"><NoWorkspaceState onAdd={() => setModal('addaccount')} importLink={() => requireWorkspace(() => setModal('addaccount'))}/></div> : financialValidation.valid ? <DashboardSurface onOpenChallenge={() => setPage("challenge")} balanceAmounts={dashboardBalanceAmounts} routine={routineStore.routine} onStartDay={openNewMarkup} routineBusy={routineTriggerBusy || tradeLogsReadOnly} account={dashboardAccount} workspace={account} stats={dashboardStats} liveBalance={financeTotals(dashboardAccount).tradingBalance} monthCursor={monthCursor} setMonthCursor={setMonthCursor} onDayClick={openDayDetails} guardrails={dashboardGuardrails || guardrails} displayName={displayName} loginQuote={loginQuote} challenge={challenge} userId={user.id} balances={dashboardBalances} selectedBalanceId={dashboardBalanceId} onSelectBalance={setDashboardBalanceId} onViewTrades={() => { window.history.pushState({}, "", JOURNAL_PATHS.tradelog); setPage("tradelog"); }} onViewCalendar={() => navigateMobile('calendar')} onViewChallenge={() => navigateMobile('challenge')} /> : <FinancialDataCorrection issues={financialValidation.issues}/>)}
          {page === "live-sync" && phoneViewport && !account.isPlaceholder && <MT5LiveSyncPhone key={account.id} account={account} accounts={isMultiBalanceWorkspace(account) ? targetableBalances(account) : []} money={(value) => fmtMoney(value)} readOnly={tradeLogsReadOnly} available={mt5LiveSyncProps.available} locked={mt5LiveSyncProps.locked} contact={mt5LiveSyncProps.contact || undefined} api={mt5LiveSyncProps.api} running={mt5Running} onOpenTradeLogs={() => navigateMobile("tradelog")}/>}
          {(page === "tradelog" || page === "journal") && <FeatureReadOnly off={tradeLogsReadOnly}>{(account.isPlaceholder ? <div className="tj-panel"><NoWorkspaceState onAdd={() => setModal('addaccount')}/></div> : <TradeLogPage focus={noticeFocus?.page === 'tradelog' ? noticeFocus : null} onFocused={() => setNoticeFocus(null)} readOnly={tradeLogsReadOnly} account={account} reviews={reviews.filter((review) => review.accountId === account.id)} markups={markups.filter((markup) => markup.accountId === account.id)} onSaveReview={handleSaveReview} onNewTrade={() => openNewTrade()} onEdit={(t) => { if (guardrails.tradeEntryLocked) return showInfo("This account is locked by its loss limit. Trade changes resume after the applicable reset period."); beginTradeEntry({editing:t}); }} onRetrySave={(trade) => { void saveTrade(trade); }} onDelete={handleDeleteTrade} onLinkMarkup={(trade, markupId) => saveTrade({ ...trade, premarketMarkupId: markupId })} onSaveNote={(trade, note) => saveTrade({ ...trade, context: contextWithNote(trade.context, note) })} locked={guardrails.tradeEntryLocked} />)}</FeatureReadOnly>}
          
          {page === "backtest" && <FeatureReadOnly off={featureOff(memberAccess, 'strategy_testing')}>{(backtestSnapshotReady ? <BacktestAccounts key={user.id} user={user} membership={membership} api={localBacktests ? localBacktestApi : backtestCloud} localOnly={localBacktests} presentTrade={trade=>presentBacktestEntryModel(trade,accounts)} initialData={startupBacktestData} onClearLegacy={() => { ['profile', ...accounts.map(item => item.id)].forEach(scope => window.localStorage.removeItem(backtestStorageKey(user.id,scope))); setBacktestTrades([]); }} instruments={knownInstruments} defaultRules={account.rules || []} legacyTrades={readBacktestTrades(user.id,accounts)} onViewImage={setImageViewerSrc} renderLog={props => <BacktestCenterPage {...props} logOnly/>} renderTradeForm={({run,trade,trades,onClose,onSave,busy}) => <NewTradeModal backtest backtestLocalOnly={localBacktests} entryModelWorkspace={account} entryModelWorkspaces={accounts} testType={run.testType} lockedInstrument={run.instrument} saving={busy} editing={trade} draft={trade ? null : {asset:run.instrument,timeframe:run.timeframe}} typeTags={typeTags} mistakeTags={visibleMistakeTags(mistakeTags, account?.hiddenMistakeTags)} confluenceSessions={confluenceSessions} instruments={[run.instrument]} markups={[]} rules={run.rules || []} defaultCommission={0} account={{...account,id:run.id,name:run.name,balance:run.startingBalance,baseCurrency:run.currency,defaultRiskPct:run.riskPct,workspaceType:WORKSPACE_TYPES.STANDARD,balances:[],trades,positionSizeEnabled:true}} onClose={onClose} onSave={onSave}/>} /> : <section className="tj-panel" role="status">Preparing backtests…</section>)}</FeatureReadOnly>}
          {page === "analytics" && (account.isPlaceholder ? <div className="tj-panel"><NoWorkspaceState onAdd={() => setModal('addaccount')}/></div> : financialValidation.valid ? <AnalyticsPage account={dashboardAccount} workspace={account} userId={user.id} challengeProgress={challengeProgress} balances={dashboardBalances} selectedBalanceId={dashboardBalanceId} onSelectBalance={setDashboardBalanceId} reviews={reviews.filter((review) => review.accountId === account.id)} markups={markups.filter((markup) => markup.accountId === account.id)} onSaveTradeReview={handleSaveReview} onViewMarkups={() => setPage("markups")} onOpenAccountSettings={guardrails.tradeEntryLocked ? undefined : () => setModal("account")} onSaveLossCaps={saveLossCapsFromAnalytics} /> : <FinancialDataCorrection issues={financialValidation.issues}/>)}
          {page === "settings" && !phoneViewport && <SettingsPage key={account.id} section={settingsJump.section} jump={settingsJump.n} accountLocked={!account.isPlaceholder && guardrails.tradeEntryLocked && financialValidation.valid} onOpenGoals={() => navigateMobile("goals")} renderAccount={({key, slot, onBind}) => account.isPlaceholder ? null : <AccountSettingsModal key={key} page={slot} onOpenImport={() => settingsNavRef.current?.('import-trades')} onOpenLiveSync={() => { setImportStartMode('live'); settingsNavRef.current?.('import-trades'); }} onBind={onBind} journalReadOnly={tradeLogsReadOnly} tradePanelPosition={entryPanelPosition} tradePanelBehavior={entryPanelBehavior} initialPane={accountSettingsPane} account={account} challenge={challenge} userId={user.id} canUseMultiBalance onClose={() => {}} onSave={handleSaveAccountSettings} onImport={(trades, onProgress, balanceId) => importTradesToAccount(account, trades, onProgress, balanceId)} onDelete={handleDeleteAccount} onReset={handleResetData} />} renderProfile={({key, slots, onBind}) => <ProfileSettingsModal key={key} page={slots} onBind={onBind} onLogout={onLogout} routine={routineStore.routine} onUpdateRoutine={updateJournalRoutine} onOpenRoutine={openRoutineManagement} user={{ ...user, user_metadata: { ...user.user_metadata, full_name: profileDetails.fullName, display_name: displayName, avatar_url: personalProfileImage, timezone: profileDetails.timezone, date_format: profileDetails.dateFormat, time_format: profileDetails.timeFormat, privacy_screen_enabled: privacySettings.enabled, privacy_screen_timeout_minutes: privacySettings.timeoutMinutes, theme_palettes: profilePalettes, trade_panel_position:entryPanelPosition, trade_panel_behavior:entryPanelBehavior, ...displayMetadata(displaySettings) } }} account={account} themeValue={profileTheme} themePreference={profileThemePreference} paletteValue={profilePalettes} tradePanelPosition={entryPanelPosition} tradePanelBehavior={entryPanelBehavior} onPreviewAppearance={(nextTheme, nextPalettes) => { const resolvedTheme = nextTheme === "system" ? (window.matchMedia?.('(prefers-color-scheme: dark)').matches ? "dark" : "light") : nextTheme; applyProfilePalettes(nextPalettes, resolvedTheme); setProfileTheme(nextTheme); setProfilePalettes(nextPalettes); }} onClose={() => {}} onSave={handleSaveProfileSettings} onDeleteProfile={handleDeleteProfile} onSync={syncJournal} syncing={syncing} lastSyncedAt={lastSyncedAt} cloudSyncAccess={cloudSyncAccess} cloudSyncEntitled={cloudSyncEntitled} onOpenPricing={() => window.location.assign('/pricing')} onToggleCloudSync={toggleCloudSync} />}/>}
          {page === "goals" && (account.isPlaceholder ? <div className="tj-panel"><NoWorkspaceState onAdd={() => setModal('addaccount')}/></div> : <GoalsPage key={user.id} userId={user.id} accounts={accounts || []} accountFigures={financeTotals} readOnly={goalsAreReadOnly(memberAccess)} onSaveGoals={saveGoalsFromGoals} onOpenFinance={() => { if (window.location.pathname !== JOURNAL_PATHS.finance) window.history.pushState({}, "", JOURNAL_PATHS.finance); setPage("finance"); }} challengeProgress={challengeProgress} onOpenChallenge={() => { if (JOURNAL_PATHS.challenge && window.location.pathname !== JOURNAL_PATHS.challenge) window.history.pushState({}, "", JOURNAL_PATHS.challenge); setPage("challenge"); }}/>)}
          {page === "finance" && (account.isPlaceholder ? <div className="tj-panel"><NoWorkspaceState onAdd={() => setModal('addaccount')}/></div> : financialValidation.valid ? <div className={featureOff(memberAccess, 'finance') ? 'tj-feature-off' : 'tj-feature-on'}><FinancePage readOnly={featureOff(memberAccess, 'finance')} draft={financeDraft} account={account} onRecord={handleRecordFinanceMovement} onDelete={handleDeleteFinanceMovement} onSaveSavings={handleSaveSavings} onCheckDeposit={checkDepositFunding} /></div> : <FinancialDataCorrection issues={financialValidation.issues}/>)}
          {page === "challenge" && (account.isPlaceholder ? <div className="tj-panel"><NoWorkspaceState onAdd={() => setModal('addaccount')}/></div> : financialValidation.valid ? <div className={featureOff(memberAccess, 'challenge') ? 'tj-feature-off' : 'tj-feature-on'}><TraderNameContext.Provider value={displayName}><ChallengePage onDeposit={featureOff(memberAccess, 'finance') ? undefined : recordChallengeDeposit} readOnly={featureOff(memberAccess, 'challenge')} key={account.id} account={account} challenge={challenge} challengeProgress={challengeProgress} progressReady={challengeProgressReady} loginQuote={loginQuote} userId={user.id} onDelete={handleDeleteChallenge} onSaveSetup={handleSaveChallengeSetup} onComplete={handleCompleteChallenge}/></TraderNameContext.Provider></div> : <FinancialDataCorrection issues={financialValidation.issues}/>)}
          {page === "calendar" && (account.isPlaceholder ? <div className="tj-panel"><NoWorkspaceState onAdd={() => setModal('addaccount')}/></div> : phoneCalendar
            ? <MobileCalendarV2 account={dashboardAccount} monthCursor={monthCursor} setMonthCursor={setMonthCursor} onDayClick={openDayDetails} formatMoney={fmtMoney} formatDate={formatDate} cashImpact={financeTradingImpact} renderReadout={view => <CalendarPerformanceNarrative phone view={view} trades={dashboardAccount.trades} cap={dashboardAccount.breakevenCap} balance={dashboardAccount.balance}/>}/>
            : <CalendarPage account={account} markups={markups.filter((markup)=>markup.accountId===account.id)} reviews={reviews.filter((review)=>review.accountId===account.id)} monthCursor={monthCursor} setMonthCursor={setMonthCursor} onDayClick={openDayDetails}/>) }
          {page === "psychology" && (account.isPlaceholder ? <div className="tj-panel"><NoWorkspaceState onAdd={() => setModal('addaccount')}/></div> : <PsychologyPage account={account} challenge={challenge} />)}
          {page === "news" && <NewsPage userId={user.id}/>}
          {page === "teach-aai" && aaiIsOwner && <TeachAAIPage isOwner onBack={() => navigateMobile("settings")}/>}
          {page === "management" && <ManagementPage onClassificationSave={handleClassificationSave} classificationReadOnly={tradeLogsReadOnly} membershipAdmin={membershipAdmin} revokeMembershipAdmin={revokeMembershipAdmin} onPhoneTitle={setPhoneListTitle} userId={user.id} routine={routineStore.routine} onUpdateRoutine={updateJournalRoutine} onRoutineProfile={() => setModal("profile")} onOpenRiskGuardrails={() => { setAccountSettingsPane("risk"); setModal("account"); }} routineRequest={routineRequest} rulesRequest={managementRulesRequest} account={account} typeTags={typeTags} mistakeTags={mistakeTags} confluenceSessions={confluenceSessions} instruments={customInstruments} riskPresets={riskPresets} onRiskPresets={setRiskPresets} onTypeTags={(x)=>saveList("types",x)} onMistakes={(x)=>saveList("mistakes",x)} hiddenMistakeTags={account?.hiddenMistakeTags || []} onHiddenMistakes={(x)=>saveList("hiddenMistakes",x)} onConfluence={(x)=>saveList("confluence",x)} onInstruments={(x)=>saveList("instruments",x)} onAddRule={handleAddRule} onUpdateRule={handleUpdateRule} onRemoveRule={handleRemoveRule} onExportBackup={exportBackup} onExportCloudRecovery={exportCloudRecovery} promotionPanel={membershipPreviewEnabled && cloudSyncEntitled ? <JournalPromotion userId={user.id}/> : null} onImportBackup={importBackup} snapshots={localSnapshots} onRestoreSnapshot={restoreLocalSnapshot} protectedStorage={persistentStorage} localOnly={localJournal.isLocalJournal()} />}
          {page === "markups" && (account.isPlaceholder ? <div className="tj-panel"><NoWorkspaceState onAdd={() => setModal('addaccount')}/></div> : phoneCalendar ? <MobileMarkupsV2 markups={markups.filter((markup)=>markup.accountId===account.id)} trades={account.trades} currency={account.baseCurrency} readOnly={tradeLogsReadOnly} onNew={openNewMarkup} onEdit={(markup)=>beginMarkupEntry({editing:markup})} onDelete={handleDeleteMarkup} onTrade={(markup)=>openNewTrade({ premarketMarkupId: markup.id, asset: markup.instrument || "", entrySession: markup.market || SESSIONS[2], session: markup.market || SESSIONS[2] })} onViewImage={setImageViewerSrc} /> : <MarkupsRedesign markups={markups.filter((markup)=>markup.accountId===account.id)} trades={account.trades} readOnly={tradeLogsReadOnly} onNew={openNewMarkup} onEdit={(markup)=>beginMarkupEntry({editing:markup})} onDelete={handleDeleteMarkup} onTrade={(markup)=>openNewTrade({ premarketMarkupId: markup.id, asset: markup.instrument || "", entrySession: markup.market || SESSIONS[2], session: markup.market || SESSIONS[2] })} onViewImage={setImageViewerSrc} />)}
          {page === "reviews" && (account.isPlaceholder ? <div className="tj-panel"><NoWorkspaceState onAdd={() => setModal('addaccount')}/></div> : <ReviewLibraryPage focus={noticeFocus?.page === 'reviews' ? noticeFocus : null} onFocused={() => setNoticeFocus(null)} readOnly={tradeLogsReadOnly} draftContext={journalSafety.forWorkspace(account.id)} onPhoneTitle={setPhoneListTitle} account={account} reviews={reviews.filter(r=>r.accountId===account.id)} trades={account.trades} markups={markups.filter((markup)=>markup.accountId===account.id)} periodReviews={periodReviews.filter(r=>r.accountId===account.id)} onSavePeriod={handleSavePeriodReview} onSaveTrade={handleSaveReview} routine={routineStore.routine} />)}
          {page === "case-studies" && <FeatureReadOnly off={featureOff(memberAccess, 'case_studies')}>{(phoneCalendar ? <MobileCaseStudies gateMembership={membershipGate} allowCloudImages={membership?.imageUploadsAllowed === true} draftContext={journalSafety.forWorkspace("profile")} profileRevision={profileCaseStudyRevision} onSavePatch={handleSaveMobileCaseStudyPatch} sessionOwner={user.id} profileWorkspace={profileCaseStudyState.status === 'recovery' ? (temporaryCaseStudyWorkspaceOwnerRef.current === user.id ? temporaryCaseStudyWorkspace : profileCaseStudyWorkspace) : profileCaseStudyWorkspace} libraryState={profileCaseStudyState.status === 'recovery' ? {status:'ready',message:''} : profileCaseStudyState} syncConflict={profileCaseStudyConflict} onReconcileConflict={reconcileCaseStudyLibrary} onRetryLoad={()=>setProfileCaseStudyRetry(value=>value+1)} profileName={displayName} trades={accounts.flatMap(item=>item.trades||[])} markups={markups} onSaveWorkspace={profileCaseStudyState.status === 'recovery' ? handleSaveTemporaryCaseStudyWorkspace : handleSaveCaseStudyWorkspace} /> : <CaseStudyLibrary sessionOwner={user.id} gateMembership={membershipGate} allowCloudImages={membership?.imageUploadsAllowed === true} profileWorkspace={profileCaseStudyState.status === 'recovery' ? (temporaryCaseStudyWorkspaceOwnerRef.current === user.id ? temporaryCaseStudyWorkspace : profileCaseStudyWorkspace) : profileCaseStudyWorkspace} libraryState={profileCaseStudyState.status === 'recovery' ? {status:'ready',message:''} : profileCaseStudyState} temporaryNotice={profileCaseStudyState.status === 'recovery' ? 'Device-only temporary library. Your recovered legacy library remains protected and unchanged.' : ''} syncStatus={profileCaseStudySyncStatus} onUploadDeviceLibrary={membershipPreviewEnabled && cloudSyncAccess !== true ? null : (temporaryCaseStudyWorkspaceOwnerRef.current === user.id && !!temporaryCaseStudyWorkspace) || (profileCaseStudyState.status === 'recovery' && !!profileCaseStudyWorkspace) ? prepareCaseStudyLibraryUpload : profileCaseStudyState.status === 'ready' && !!caseStudySyncOutboxRef.current?.pending && !profileCaseStudyConflict ? retryPendingCaseStudyLibrarySync : null} syncActionLabel={(temporaryCaseStudyWorkspaceOwnerRef.current === user.id && !!temporaryCaseStudyWorkspace) || profileCaseStudyState.status === 'recovery' ? 'Upload device library' : 'Retry Case Study sync'} syncConflict={profileCaseStudyConflict} onReconcileConflict={reconcileCaseStudyLibrary} onRetryLoad={()=>setProfileCaseStudyRetry(value=>value+1)} profileName={displayName} trades={accounts.flatMap(item=>item.trades||[])} markups={markups} onSaveWorkspace={profileCaseStudyState.status === 'recovery' ? handleSaveTemporaryCaseStudyWorkspace : handleSaveCaseStudyWorkspace} />)}</FeatureReadOnly>}
          </div>
          </MobilePageStage>
          </BacktestViewSession>
          </NavigationSession>
          </div>
        </div>
      </div>
      {entryPanel}
      {modal === "backtesttrade" && <NewTradeModal backtest editing={editingBacktestTrade} typeTags={typeTags} mistakeTags={visibleMistakeTags(mistakeTags, account?.hiddenMistakeTags)} confluenceSessions={confluenceSessions} instruments={knownInstruments} markups={[]} rules={account.rules || []} defaultCommission={account.defaultCommission} account={backtestFormAccount} onClose={() => { setModal(null); setEditingBacktestTrade(null); }} onSave={saveBacktestTrade} />}
      {modal === "account" && (phoneViewport || !SHELL_V2) && !account.isPlaceholder && (!guardrails.tradeEntryLocked || !financialValidation.valid) && <AccountSettingsModal journalReadOnly={tradeLogsReadOnly} tradePanelPosition={entryPanelPosition} tradePanelBehavior={entryPanelBehavior} navVia={modalVia.current} key={`${account.id}-${accountSettingsPane}`} initialPane={accountSettingsPane} account={account} challenge={challenge} userId={user.id} canUseMultiBalance onClose={() => setModal(null)} onSave={handleSaveAccountSettings} onImport={(trades, onProgress, balanceId) => importTradesToAccount(account, trades, onProgress, balanceId)} onDelete={handleDeleteAccount} onReset={handleResetData} />}
      {modal === "import" && !tradeLogsReadOnly && !account.isPlaceholder && !guardrails.tradeEntryLocked && <ImportTradesModal account={account} onClose={() => setModal(null)} onImport={(plan, onProgress, balanceId) => importTradesToAccount(account, plan, onProgress, balanceId)} />}
      <PhoneNotificationsRunner account={account} reviews={reviews} ready={loaded && !loadError} isRunning={isRunningTrade} timeZone={user?.user_metadata?.timezone || "Africa/Accra"} onOpen={openNoticeTarget}/>
      {modal === "profile" && (phoneViewport || !SHELL_V2) && <ProfileSettingsModal navVia={modalVia.current} onLogout={onLogout} routine={routineStore.routine} onUpdateRoutine={updateJournalRoutine} onOpenRoutine={openRoutineManagement} user={{ ...user, user_metadata: { ...user.user_metadata, full_name: profileDetails.fullName, display_name: displayName, avatar_url: personalProfileImage, timezone: profileDetails.timezone, date_format: profileDetails.dateFormat, time_format: profileDetails.timeFormat, privacy_screen_enabled: privacySettings.enabled, privacy_screen_timeout_minutes: privacySettings.timeoutMinutes, theme_palettes: profilePalettes, trade_panel_position:entryPanelPosition, trade_panel_behavior:entryPanelBehavior, ...displayMetadata(displaySettings) } }} account={account} themeValue={profileTheme} themePreference={profileThemePreference} paletteValue={profilePalettes} tradePanelPosition={entryPanelPosition} tradePanelBehavior={entryPanelBehavior} onPreviewAppearance={(nextTheme, nextPalettes) => { const resolvedTheme = nextTheme === "system" ? (window.matchMedia?.('(prefers-color-scheme: dark)').matches ? "dark" : "light") : nextTheme; applyProfilePalettes(nextPalettes, resolvedTheme); setProfileTheme(nextTheme); setProfilePalettes(nextPalettes); }} onClose={() => setModal(null)} onSave={handleSaveProfileSettings} onDeleteProfile={handleDeleteProfile} onSync={syncJournal} syncing={syncing} lastSyncedAt={lastSyncedAt} cloudSyncAccess={cloudSyncAccess} cloudSyncEntitled={cloudSyncEntitled} onOpenPricing={() => window.location.assign('/pricing')} onToggleCloudSync={toggleCloudSync} />}
      {routinePrompt && isRoutineTradingDay() && !routinePage && <DailyRoutinePopup continueOnly={routineContinueOnly} saveAndOpenMarkup={routineOpenMarkupAfterSave} entryKind={routineEntryKind} routine={routineStore.routine} firstName={(displayName || "Trader").split(/\s+/)[0]} sessionFor={now => entrySessionFromOpenTime(now.toISOString().slice(11,16), now.toISOString().slice(0,10))} accountSummary={{name:routineBalance?.name || account.name,balance:fmtMoney(routineBalance ? financeTotals(account,routineBalance.id).tradingBalance : financeTotals(account).tradingBalance),weekPct:(() => { const scoped = routineBalance ? scopeChallengeAccount(account, routineBalance) : account; return weekPnlPercent({ trades: scoped.trades, financeMovements: scoped.financeMovements, balance: routineBalance ? financeTotals(account,routineBalance.id).tradingBalance : financeTotals(account).tradingBalance, weekStart: displayPreferences().weekStart }); })(),accounts:dashboardBalances.map(b => { const bal = financeTotals(account,b.id).tradingBalance, scoped = scopeChallengeAccount(account, b); return {id:b.id,name:b.name,balance:fmtMoney(bal),weekPct:weekPnlPercent({ trades: scoped.trades, financeMovements: scoped.financeMovements, balance: bal, weekStart: displayPreferences().weekStart })}; })}} weekly={routineWeekly} onClose={closeDailyRoutine} onSave={saveDailyRoutine} onSaveTicks={tickedIds => updateJournalRoutine(latest => completeRoutine(latest, tickedIds, new Date()))} onEdit={openRoutineManagement} onNews={() => {closeDailyRoutine();setPage("news");}}/>}
      {modal === "addaccount" && (phoneViewport || !SHELL_V2) && !atAccountLimit && <AddAccountModal liveSyncAllowed={membership?.membership === 'owner' || memberAccess?.liveSyncAllowed === true} allowImport={!tradeLogsReadOnly} onClose={() => setModal(null)} onCreate={handleCreateAccount} userId={user.id} tradePanelPosition={entryPanelPosition} tradePanelBehavior={entryPanelBehavior}/>}
      {dayModalDate && (
        <DayTradesModal
          date={dayModalDate}
          trades={(phoneCalendar && page==='calendar' ? dashboardAccount : account).trades.filter((t) => t.date === dayModalDate)}
          markups={markups.filter((markup) => markup.accountId === account.id && markup.date === dayModalDate)}
          reviews={reviews.filter((review) => review.accountId === account.id && review.date === dayModalDate)}
          movements={((phoneCalendar && page==='calendar' ? dashboardAccount : account).financeMovements || []).filter((movement) => movement.date === dayModalDate)}
          account={account}
          tradingDays={[...new Set([...(phoneCalendar && page==='calendar' ? dashboardAccount : account).trades.map((t) => t.date), ...((phoneCalendar && page==='calendar' ? dashboardAccount : account).financeMovements || []).map((movement) => movement.date)].filter(Boolean))].sort()}
          onStepDay={setDayModalDate}
          onClose={() => setDayModalDate(null)}
          onOpenTrade={() => { setDayModalDate(null); navigateMobile("tradelog"); }}
          onEdit={(t) => { if (rejectTradeLogsChange()) return; if (guardrails.tradeEntryLocked) return showInfo("This account is locked by its loss limit. Trade changes resume after the applicable reset period."); setDayModalDate(null); beginTradeEntry({editing:t}); }}
          onDelete={(id) => handleDeleteTrade(id)}
          locked={guardrails.tradeEntryLocked}
        />
      )}
      {financeReminder.length > 0 && <FinanceReminderModal account={account} savingsPlans={financeReminder} onClose={() => setFinanceReminder([])} onOpenFinance={() => backNav.enabled ? navigateMobile("finance") : setPage("finance")} />}
      {migration.pending && (
        <MigrationPromptModal count={migration.pending.length} busy={migration.busy} onImport={runMigration} onSkip={skipMigration} />
      )}
      {aaiIsOwner && aaiAdminIntent && createPortal(<div className="ao-layer"><AdminOfficeForAAI intent={aaiAdminIntent} onClose={() => setAaiAdminIntent(null)}/></div>, document.body)}
      {aaiVisible && <AAIAssistant key={user.id} userId={user.id} phone={phoneViewport} dockTarget={null} rootEl={moneyPrivacyRoot.current} isOwner={aaiIsOwner} getContext={aaiGetContext} handlers={aaiHandlers} onOpenTeach={aaiContextValue.onOpenTeach} cardStyle={aaiCardStyle} coach={aaiCoach} coachSeen={user.user_metadata?.aai_seen}/>}
      {privacyLocked && <div className="tj-privacy-screen" role="presentation" onPointerDown={(event) => event.stopPropagation()} onDoubleClick={() => setPrivacyLocked(false)} />}
    </div>
    <ImageViewer src={imageViewerSrc} onClose={() => setImageViewerSrc(null)} />
    </AAIContext.Provider></PanelPrefsContext.Provider></ImageViewerContext.Provider></NewsAlertsProvider></AccountCapacityContext.Provider></ChallengeTagsProvider>
  );
}

/* ================================== CSS ================================= */

export const CSS = `
.tj-cloud-sync-toggle{align-items:center;margin:0}.tj-cloud-sync-toggle>span{flex:1}
/* A small journal-only reduction; landing/auth typography is unchanged. */
html:has(.tj-root) { font-size: 93.75%; }
.tj-toast { align-items:center; background:var(--tj-panel); border:1px solid var(--tj-border); border-radius:11px; box-shadow:0 12px 30px var(--color-shadow-29); color:var(--tj-text); display:flex; font-size:.9rem; font-weight:650; gap:9px; left:0; margin-inline:auto; max-width:min(90vw,520px); padding:10px 11px 10px 13px; position:fixed; right:0; text-align:left; top:16px; transform:none; width:max-content; z-index:200000; }
.tj-toast > span { align-items:center; display:flex; flex:0 0 auto; }.tj-toast p { margin:0; min-width:0; }.tj-toast button { align-items:center; background:transparent; border:0; border-radius:6px; color:inherit; cursor:pointer; display:flex; margin-left:3px; padding:4px; }.tj-toast button:hover,.tj-toast button:focus-visible { background:var(--tj-accent-muted); outline:0; }
.tj-toast-error { border-color:var(--tj-red); color:var(--tj-red); }.tj-toast-warning { border-color:var(--tj-amber); color:var(--tj-amber); }.tj-toast-success { border-color:var(--tj-accent); color:var(--tj-accent); }.tj-toast-info { border-color:var(--tj-green); color:var(--tj-green); }
/* This stylesheet is injected after imported mobile CSS. Keep phone toasts out of
   the desktop top/bottom constraint so a workspace switch remains a short bar. */
@media (max-width:767px) {
  .tj-toast { top:auto; right:12px; bottom:calc(var(--mobile-bottom,88px) + 14px + env(safe-area-inset-bottom,0px)); left:12px; width:auto; max-width:none; min-height:0; height:auto; margin:0; border-radius:17px; padding:11px 10px 11px 13px; animation:tj-mobile-alert-in .22s cubic-bezier(.22,1,.36,1); }
}
.tj-privacy-screen { position: fixed; inset: 0; z-index: 300000; display: grid; place-items: center; cursor: default; background: color-mix(in srgb, var(--tj-chrome) 24%, transparent); backdrop-filter:none; -webkit-backdrop-filter:none; user-select: none; }
:root {
  --tj-bg: var(--color-surface-5); --tj-panel: var(--color-surface-33); --tj-panel-alt: var(--color-surface-34); --tj-chrome: var(--color-surface-35); --tj-border: var(--color-border-7);
  --tj-text: var(--color-ink-8); --tj-muted: var(--color-ink-9); --tj-green: var(--profit, var(--color-ink-17)); --tj-red: var(--loss, var(--color-ink-14));
  --tj-purple: var(--color-ink-36); --tj-blue: var(--color-ink-25); --tj-amber: var(--color-ink-20); --tj-winrate-amber: var(--color-ink-37);
  --tj-input-bg: var(--color-surface-10); --tj-chart-bg: var(--color-surface-10); --tj-chart-grid: var(--color-border-38); --tj-chart-text: var(--color-ink-9);
  --tj-tooltip-bg: var(--color-surface-39); --tj-chart-hover: var(--color-ink-40); --tj-primary-hover: var(--color-ink-41); --tj-primary-muted: var(--color-ink-42); --tj-accent: var(--color-ink-21); --tj-accent-muted: var(--color-ink-43); --tj-accent-border: var(--color-border-44);
  --tj-shadow: 0 16px 36px var(--color-shadow-45); --tj-primary-contrast: var(--color-on-accent-46); --tj-grid-line: var(--color-border-47);
  --tj-bg-glow-left: var(--color-surface-48); --tj-bg-glow-right: var(--color-surface-49);
  --tj-scroll-track: var(--color-surface-50); --tj-scroll-thumb: var(--color-ink-51); --tj-scroll-thumb-hover: var(--color-ink-17);
}
.tj-theme-light {
  --tj-bg: var(--color-surface-52); --tj-panel: var(--color-surface-53); --tj-panel-alt: var(--color-surface-53); --tj-chrome: var(--color-surface-54); --tj-border: var(--color-border-55);
  --tj-text: var(--color-ink-56); --tj-muted: var(--color-ink-57); --tj-green: var(--profit, var(--color-ink-41)); --tj-red: var(--loss, var(--color-ink-58));
  --tj-purple: var(--color-ink-59); --tj-blue: var(--color-ink-60); --tj-amber: var(--warn); --tj-winrate-amber: var(--warn);
  --tj-input-bg: var(--color-surface-63); --tj-chart-bg: var(--color-surface-63); --tj-chart-grid: var(--color-border-64); --tj-chart-text: var(--color-ink-65);
  --tj-tooltip-bg: var(--color-surface-63); --tj-chart-hover: var(--color-ink-66); --tj-primary-hover: var(--color-ink-67); --tj-primary-muted: var(--color-ink-68); --tj-accent: var(--color-ink-22); --tj-accent-muted: var(--color-ink-69); --tj-accent-border: var(--color-border-70);
  --tj-shadow: 0 14px 30px var(--color-shadow-71); --tj-primary-contrast: var(--color-on-accent-72); --tj-grid-line: var(--color-border-73);
  --tj-bg-glow-left: var(--color-surface-74); --tj-bg-glow-right: var(--color-surface-75);
  --tj-scroll-track: var(--color-surface-76); --tj-scroll-thumb: var(--color-ink-77); --tj-scroll-thumb-hover: var(--color-ink-41);
}
.tj-theme-light .tj-modal-overlay { background: var(--color-surface-78); }
.tj-theme-light .tj-backdrop { background: var(--color-surface-78); }
.tj-theme-light ::placeholder { color: var(--color-ink-79); }
.tj-theme-light .tj-btn-primary, .tj-theme-light .auth-submit { color: var(--color-ink-80); }
.tj-theme-light .tj-panel, .tj-theme-light .tj-modal { box-shadow: 0 5px 18px var(--color-shadow-81); }
.tj-root { font-family: var(--font-sans); background-color: var(--tj-bg); background-image: radial-gradient(circle at 7% 8%, var(--tj-bg-glow-left), transparent 32%), radial-gradient(circle at 94% 7%, var(--tj-bg-glow-right), transparent 40%); background-size: auto, auto; background-attachment: fixed; color: var(--tj-text); color-scheme: dark; display: flex; height: 100vh; width: 100%; font-size: 1rem; overflow: hidden; }
.tj-root.tj-theme-light { color-scheme: light; }
.tj-root, .tj-root *, .tj-root *::before, .tj-root *::after { box-sizing: border-box; }
.tj-root, .tj-root * { scrollbar-width: thin; scrollbar-color: var(--tj-scroll-thumb) var(--tj-scroll-track); }
.tj-root::-webkit-scrollbar, .tj-root *::-webkit-scrollbar { width: 9px; height: 9px; }
.tj-root::-webkit-scrollbar-track, .tj-root *::-webkit-scrollbar-track { background: var(--tj-scroll-track); border-radius: 999px; }
.tj-root::-webkit-scrollbar-thumb, .tj-root *::-webkit-scrollbar-thumb { min-height: 44px; border: 2px solid var(--tj-scroll-track); border-radius: 999px; background: var(--tj-scroll-thumb); }
.tj-root::-webkit-scrollbar-thumb:hover, .tj-root *::-webkit-scrollbar-thumb:hover { background: var(--tj-scroll-thumb-hover); }
.tj-root::-webkit-scrollbar-corner, .tj-root *::-webkit-scrollbar-corner { background: var(--tj-scroll-track); }
/* Scrollable areas stay wheel/trackpad accessible but never show a native scrollbar
   anywhere in the journal (no :has() page checks: those re-scanned the whole page on every change). In particular this prevents the review and sidebar panes
   from inheriting the global green scrollbar thumb above. */
.tj-root .tj-sidebar-v2,
.tj-root .tj-sidebar-v2 *,
.tj-root,
.tj-root * {
  -ms-overflow-style: none !important;
  scrollbar-width: none !important;
  scrollbar-color: transparent transparent !important;
}
.tj-root .tj-sidebar-v2::-webkit-scrollbar,
.tj-root .tj-sidebar-v2 *::-webkit-scrollbar,
.tj-root::-webkit-scrollbar,
.tj-root *::-webkit-scrollbar {
  display: none !important;
  width: 0 !important;
  height: 0 !important;
}
.tj-root .tj-sidebar-v2::-webkit-scrollbar-track,
.tj-root .tj-sidebar-v2 *::-webkit-scrollbar-track,
.tj-root .tj-sidebar-v2::-webkit-scrollbar-thumb,
.tj-root .tj-sidebar-v2 *::-webkit-scrollbar-thumb,
.tj-root::-webkit-scrollbar-track,
.tj-root *::-webkit-scrollbar-track,
.tj-root::-webkit-scrollbar-thumb,
.tj-root *::-webkit-scrollbar-thumb {
  background: transparent !important;
  border: 0 !important;
}
.tj-privacy-setting { display: grid; grid-template-columns: minmax(0, 1fr) minmax(145px, .52fr); gap: 14px; align-items: center; margin-top: 16px; padding-top: 16px; border-top: 1px solid var(--tj-border); }
.tj-privacy-setting .tj-settings-switch-row { margin: 0; }
@media (max-width: 620px) { .tj-privacy-setting { grid-template-columns: 1fr; } }
.tj-loading { align-items: center; justify-content: center; flex-direction: column; gap: 12px; color: var(--tj-muted); }
.tj-spinner { width: 28px; height: 28px; border: 3px solid var(--tj-border); border-top-color: var(--tj-purple); border-radius: 50%; animation: tj-spin 0.8s linear infinite; }
.tj-load-error-card { display: flex; width: min(460px, calc(100vw - 32px)); padding: 28px; align-items: center; flex-direction: column; gap: 10px; border: 1px solid color-mix(in srgb, var(--tj-red) 45%, var(--tj-border)); border-radius: 16px; background: var(--tj-panel); text-align: center; box-shadow: 0 20px 60px var(--color-shadow-82); }
.tj-load-error-card svg { color: var(--tj-red); }
.tj-load-error-card strong { color: var(--tj-text); font-size: 1.1475rem; }
.tj-load-error-card span { max-width: 360px; font-size: 0.9375rem; line-height: 1.5; }
.tj-load-error-card .tj-btn-primary { margin-top: 4px; }
.tj-no-workspace-state { display:flex; flex-direction:column; align-items:center; gap:12px; padding:48px 24px; text-align:center; }
.tj-no-workspace-state svg { color:var(--tj-accent); opacity:.7; }
.tj-no-workspace-state strong { color:var(--tj-text); font-size:1.1rem; font-weight:700; }
.tj-no-workspace-state p { max-width:340px; color:var(--tj-muted); font-size:.9rem; line-height:1.55; margin:0; }
.tj-no-workspace-state .tj-btn-primary { margin-top:4px; }
.tj-no-workspace-state .tj-btn-outline { font-size:.85rem; }
.tj-empty-start-dashboard { display:grid; place-items:center; min-height:320px; }
@keyframes tj-spin { to { transform: rotate(360deg); } }
@keyframes tj-modal-backdrop-in { from { opacity: 0; backdrop-filter:none; } to { opacity: 1; backdrop-filter:none; } }
@keyframes tj-modal-panel-in { 0% { opacity: 0; transform:none; } 68% { opacity: 1; transform:none; } 100% { opacity: 1; transform:none; } }
@keyframes tj-modal-backdrop-out { from { opacity: 1; } to { opacity: 0; } }
@keyframes tj-modal-panel-out { from { opacity: 1; transform:none; } to { opacity: 0; transform:none; } }
/* Page changes render immediately; motion remains limited to intentional controls. */
.tj-page-transition, .tj-view-transition, .tj-subview-transition { width: 100%; animation: none; }
.tj-view-transition, .tj-subview-transition { transform-origin: 50% 0; }
.tj-mono { font-family: var(--font-sans); font-variant-numeric: tabular-nums; }
.tj-bold { font-weight: 700; }
.tj-green { color: var(--tj-green); } .tj-red { color: var(--tj-red); } .tj-blue { color: var(--tj-blue); }
.tj-muted-txt { color: var(--tj-muted); } .tj-purple-txt { color: var(--tj-purple); }

.tj-sidebar { width:220px; min-width:0; height:100vh; overflow:visible; background:var(--tj-chrome); border-right:1px solid var(--tj-border); display:flex; flex-direction:column; padding:18px 14px; position:relative; flex:0 0 auto; box-shadow:12px 0 28px var(--color-shadow-83); }
.tj-sidebar { background:color-mix(in srgb, var(--tj-chrome) 72%, transparent); -webkit-backdrop-filter:none; backdrop-filter:none; }
@media (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference) {
  .tj-root :is(button, a, [role="button"], [role="tab"], tr) { transition: background-color .25s ease, box-shadow .3s ease, border-color .25s ease, translate .3s cubic-bezier(.22,1,.36,1); }
  .tj-root .tj-pointer-lit {
    background-image: radial-gradient(180px circle at var(--pointer-x, 50%) var(--pointer-y, 50%), color-mix(in srgb, var(--tj-accent) 22%, transparent), transparent 80%) !important;
    box-shadow: 0 5px 15px color-mix(in srgb, var(--tj-accent) 10%, transparent);
  }
  /* Text-only link buttons ("Open →") never get the cursor light: only their text brightens. */
  .tj-root :is(.aai-go, .aaic-go, .aai-tc-go, .aai-moment-link).tj-pointer-lit { background-image: none !important; box-shadow: none; }
  /* Calendar dates use their own semantic states (win, loss, today). The
     global cursor light made every date look like a green interactive state. */
  .tj-root .tj-attached-calendar .tj-attached-day.tj-pointer-lit {
    background-image: none !important;
    box-shadow: none;
  }
  .tj-root .tj-pointer-lit:not(tr):not(td) { translate:none; }
}
.tj-root :is(button, a, [role="button"], [role="tab"]):focus-visible { }
@media (prefers-reduced-motion: reduce) { .tj-sidebar { transition: none; } }
.tj-sidebar-header { flex:0 0 auto; }.tj-sidebar-scroll { flex: 1; min-height: 0; overflow-y: auto; scrollbar-width:none; -ms-overflow-style:none; }.tj-sidebar-scroll::-webkit-scrollbar { display:none; }
.tj-sidebar-collapsed { width:64px; padding:14px 8px; }
.tj-backdrop { display: none; }
.tj-sidebar-profile { width: 100%; min-height: 80px; display: grid; place-items: center; margin: 0 0 14px; padding: 4px 4px 14px; border: 0; border-bottom: 1px solid var(--tj-border); background: transparent; color: var(--tj-text); cursor: pointer; }
.tj-sidebar-profile.tj-pointer-lit { background-image: none !important; box-shadow: none !important; translate: none !important; }
.tj-sidebar-profile:hover .tj-sidebar-profile-avatar { box-shadow: 0 8px 24px color-mix(in srgb, var(--tj-green) 24%, transparent); }
.tj-sidebar-profile-avatar { width: 64px; height: 64px; display: grid; place-items: center; overflow: hidden; border: 2px solid color-mix(in srgb, var(--tj-green) 40%, var(--tj-border)); border-radius: 50%; background: var(--tj-panel-alt); color: var(--tj-green); font-size: 1.485rem; font-weight: 800; box-shadow: 0 8px 20px var(--color-shadow-84); }
.tj-sidebar-profile-avatar img { width: 100%; height: 100%; display: block; object-fit: cover; }
.tj-nav-label { font-size: var(--text-min); letter-spacing: 1.2px; color: var(--tj-muted); margin: 14px 4px 8px; font-weight: 600; }
.tj-nav { display: flex; flex-direction: column; gap: 2px; }
.tj-nav-item { display: flex; align-items: center; gap: 10px; background: none; border: 1px solid transparent; color: var(--tj-muted); padding: 9px 10px; border-radius: 8px; cursor: pointer; font-size: 0.875rem; text-align: left; font-family: var(--font-sans); transition: background .16s ease, color .16s ease, border-color .16s ease; }
.tj-nav-symbol { width: 16px; height: 16px; display: inline-block; flex: 0 0 16px; object-fit: contain; opacity: .82; filter: brightness(0) saturate(100%) invert(73%) sepia(11%) saturate(504%) hue-rotate(174deg) brightness(91%) contrast(86%); transition: filter .16s ease, opacity .16s ease; }
.tj-theme-light .tj-nav-symbol { opacity: .76; filter: brightness(0) saturate(100%) invert(22%) sepia(14%) saturate(731%) hue-rotate(169deg) brightness(88%) contrast(89%); }
.tj-nav-item:hover .tj-nav-symbol { opacity: 1; filter: brightness(0) saturate(100%) invert(98%) sepia(3%) saturate(587%) hue-rotate(173deg) brightness(95%) contrast(91%); }
.tj-theme-light .tj-nav-item:hover .tj-nav-symbol { filter: brightness(0) saturate(100%) invert(12%) sepia(12%) saturate(912%) hue-rotate(169deg) brightness(91%) contrast(91%); }
.tj-nav-active .tj-nav-symbol, .tj-symbol-title .tj-nav-symbol, .tj-management-title .tj-nav-symbol { opacity: 1; filter: brightness(0) saturate(100%) invert(70%) sepia(58%) saturate(478%) hue-rotate(107deg) brightness(90%) contrast(89%); }
.tj-symbol-title, .tj-management-title { display: inline-flex; align-items: center; gap: 8px; }
.tj-symbol-title .tj-nav-symbol, .tj-management-title .tj-nav-symbol { width: 18px; height: 18px; flex-basis: 18px; }
.tj-nav-item:hover { background: var(--tj-panel-alt); color: var(--tj-text); }
.tj-nav-active { background: var(--tj-accent-muted); border-color: var(--tj-accent-border); color: var(--tj-accent) !important; font-weight: 700; box-shadow: none; }
.tj-nav-danger:hover { color: var(--tj-red) !important; }
.tj-sidebar-footer { position: relative; flex-shrink: 0; margin-top: 10px; padding-top: 10px; border-top: 1px solid var(--tj-border); }
.tj-sidebar-user { display:flex; align-items:center; gap:10px; width:100%; box-sizing:border-box; background:var(--tj-panel-alt); border:1px solid var(--tj-border); border-radius:10px; padding:8px 10px; cursor:pointer; font-family: var(--font-sans); color:var(--tj-text); }
.tj-account-menu { position: absolute; bottom: 58px; left: 0; width: 300px; background: var(--tj-panel-alt); border: 1px solid var(--tj-border); border-radius: 16px; padding: 12px; box-shadow: 0 18px 42px var(--color-shadow-29); z-index: 30; }
.tj-account-menu { transform-origin: bottom left; animation: tj-modal-panel-in .42s cubic-bezier(.22,1,.36,1) both; will-change:auto; }
@media (prefers-reduced-motion: reduce) { .tj-account-menu { animation: none; } }
.tj-account-center-head, .tj-account-center-section-head, .tj-account-center-active-head, .tj-account-center-result { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
.tj-account-center-head { margin-bottom: 12px; }
.tj-account-center-head > div, .tj-account-center-section-head > div { display: grid; gap: 2px; }
.tj-account-center-head span, .tj-account-center-section-head span { color: var(--tj-muted); font-size: var(--text-min); font-weight: 800; letter-spacing: 1.15px; }
.tj-account-center-head strong { font-size: 1.08rem; }
.tj-account-center-active { padding: 12px; border: 1px solid color-mix(in srgb, var(--tj-green) 28%, var(--tj-border)); border-radius: 12px; background-color: color-mix(in srgb, var(--tj-green) 5%, var(--tj-panel)); background-image: linear-gradient(color-mix(in srgb, var(--tj-green) 6%, transparent) 1px, transparent 1px), linear-gradient(90deg, color-mix(in srgb, var(--tj-green) 6%, transparent) 1px, transparent 1px), linear-gradient(164deg, transparent 0 72%, color-mix(in srgb, var(--tj-green) 15%, transparent) 72% 100%); background-size: 24px 24px, 24px 24px, 100% 100%; overflow: hidden; }
.tj-account-center-active-head { justify-content: flex-start; }
.tj-account-center-active-head > div { min-width: 0; display: grid; gap: 1px; }
.tj-account-center-active-head > div strong { overflow: hidden; font-size: 0.9375rem; text-overflow: ellipsis; white-space: nowrap; }
.tj-account-center-active-head small { color: var(--tj-muted); font-size: var(--text-min); }
.tj-account-center-active-head > em { margin-left: auto; padding: 4px 8px; border-radius: 999px; background: var(--tj-primary-muted); color: var(--tj-green); font-size: var(--text-min); font-style: normal; font-weight: 800; }
.tj-account-initial { width: 30px; height: 30px; display: inline-grid; place-items: center; flex: 0 0 auto; border: 1px solid color-mix(in srgb, var(--tj-green) 35%, var(--tj-border)); border-radius: 9px; background: linear-gradient(145deg, color-mix(in srgb, var(--tj-green) 15%, var(--tj-panel-alt)), var(--tj-panel)); color: var(--tj-green); font-size: 0.875rem; font-weight: 800; }
.tj-account-initial-lg { width: 38px; height: 38px; border-radius: 11px; font-size: 1.0125rem; }
.tj-account-center-metrics { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; margin-top: 12px; }
.tj-account-center-metrics > div { display: grid; gap: 3px; padding: 9px; border: 1px solid var(--tj-border); border-radius: 9px; background: var(--tj-panel-alt); }
.tj-account-center-metrics small { color: var(--tj-muted); font-size: var(--text-min); font-weight: 800; letter-spacing: .7px; }
.tj-account-center-metrics strong { overflow: hidden; font-size: 1rem; font-variant-numeric: tabular-nums; text-overflow: ellipsis; white-space: nowrap; }
.tj-account-center-list { max-height: 220px; display: grid; gap: 7px; overflow-y: auto; padding-right: 4px; scrollbar-gutter: stable; }
.tj-account-row { display: flex; align-items: center; gap: 9px; flex: 1; min-width: 0; background: none; border: none; color: var(--tj-text); padding: 9px; border-radius: 10px; cursor: pointer; font-family: var(--font-sans); font-size: 0.9375rem; text-align: left; }
.tj-account-row-wrap { display: flex; align-items: center; border: 1px solid var(--tj-border); border-radius: 11px; background: var(--tj-panel); }
.tj-account-row-wrap:hover { }
.tj-account-row-name { min-width: 0; display: grid; grid-template-columns: minmax(0, auto) auto; align-items: center; justify-content: start; gap: 2px 6px; }
.tj-account-row-name > strong { overflow: hidden; font-size: 0.875rem; text-overflow: ellipsis; white-space: nowrap; }
.tj-account-row-name > em { padding: 2px 6px; border-radius: 999px; background: var(--tj-primary-muted); color: var(--tj-green); font-size: var(--text-min); font-style: normal; font-weight: 800; }
.tj-account-row-name > small { grid-column: 1 / -1; color: var(--tj-muted); font-size: var(--text-min); }
.tj-account-delete { margin-right: 7px; background: color-mix(in srgb, var(--tj-red) 9%, transparent); border: 1px solid color-mix(in srgb, var(--tj-red) 20%, var(--tj-border)); color: var(--tj-red); cursor: pointer; padding: 6px; border-radius: 7px; flex-shrink: 0; }
.tj-account-delete:hover { color: var(--tj-red); background: var(--color-surface-12); }
.tj-add-account { width: 100%; min-height: 35px; display: flex; align-items: center; justify-content: center; gap: 6px; margin-top: 8px; border: 1px dashed color-mix(in srgb, var(--tj-green) 48%, var(--tj-border)); border-radius: 9px; background: color-mix(in srgb, var(--tj-green) 5%, transparent); color: var(--tj-green); font: inherit; font-size: 0.8125rem; font-weight: 800; cursor: pointer; }
.tj-add-account:hover { background: color-mix(in srgb, var(--tj-green) 11%, transparent); }
.tj-sidebar-collapsed .tj-sidebar-scroll { overflow: hidden; }
.tj-sidebar-collapsed .tj-sidebar-scroll { display: flex; flex-direction: column; align-items: center; }
.tj-sidebar-collapsed .tj-nav, .tj-sidebar-collapsed .tj-sidebar-footer { width: 46px; align-self: center; }
.tj-sidebar-collapsed .tj-nav { align-items: center; }
.tj-sidebar-collapsed .tj-nav-item, .tj-sidebar-collapsed .tj-import-nav, .tj-sidebar-collapsed .tj-theme-nav, .tj-sidebar-collapsed .tj-sidebar-user { margin-inline: auto; }
.tj-sidebar-collapsed .tj-sidebar-profile { min-height: 52px; margin-bottom: 10px; padding: 5px 0 12px; border-bottom: 1px solid var(--tj-border); border-radius: 0; background: transparent; box-shadow: none; }
.tj-sidebar-collapsed .tj-sidebar-profile-avatar { width: 40px; height: 40px; font-size: 1rem; }
.tj-nav-label, .tj-nav-item > span, .tj-sidebar-user > div:nth-child(2), .tj-sidebar-user-chevron { transition:opacity .14s ease; }.tj-nav-item { overflow:hidden; }.tj-nav-item > span { white-space:nowrap; }
.tj-sidebar-collapsed .tj-nav-label, .tj-sidebar-collapsed .tj-nav-item > span, .tj-sidebar-collapsed .tj-sidebar-user > div:nth-child(2), .tj-sidebar-collapsed .tj-sidebar-user-chevron { opacity:0; pointer-events:none; }
.tj-sidebar-collapsed .tj-nav-label { height:0; margin:0; overflow:hidden; }.tj-sidebar-collapsed .tj-nav-item > span, .tj-sidebar-collapsed .tj-sidebar-user > div:nth-child(2), .tj-sidebar-collapsed .tj-sidebar-user-chevron { width:0; overflow:hidden; }
.tj-sidebar-collapsed .tj-nav-item { width:46px; min-height:42px; justify-content:center; gap:0; padding:9px; }
.tj-sidebar-collapsed .tj-nav-item svg, .tj-sidebar-collapsed .tj-nav-symbol { flex: 0 0 auto; }
.tj-sidebar-collapsed .tj-nav-item svg { color: var(--tj-accent); }.tj-sidebar-collapsed .tj-nav-item:hover svg, .tj-sidebar-collapsed .tj-nav-active svg { color: var(--tj-accent); filter: drop-shadow(0 0 5px color-mix(in srgb,var(--tj-accent) 45%,transparent)); }
.tj-sidebar-collapsed .tj-nav-symbol { opacity:1; }.tj-root[data-profile-accent="mint"] .tj-sidebar-collapsed .tj-nav-symbol { filter:brightness(0) saturate(100%) invert(85%) sepia(27%) saturate(680%) hue-rotate(105deg) brightness(99%) contrast(85%); }.tj-root[data-profile-accent="blue"] .tj-sidebar-collapsed .tj-nav-symbol { filter:brightness(0) saturate(100%) invert(69%) sepia(56%) saturate(571%) hue-rotate(177deg) brightness(103%) contrast(93%); }.tj-root[data-profile-accent="violet"] .tj-sidebar-collapsed .tj-nav-symbol { filter:brightness(0) saturate(100%) invert(65%) sepia(35%) saturate(994%) hue-rotate(215deg) brightness(98%) contrast(96%); }.tj-root[data-profile-accent="teal"] .tj-sidebar-collapsed .tj-nav-symbol { filter:brightness(0) saturate(100%) invert(79%) sepia(52%) saturate(724%) hue-rotate(121deg) brightness(89%) contrast(92%); }.tj-root[data-profile-accent="amber"] .tj-sidebar-collapsed .tj-nav-symbol { filter:brightness(0) saturate(100%) invert(79%) sepia(64%) saturate(844%) hue-rotate(342deg) brightness(101%) contrast(96%); }.tj-root[data-profile-accent="rose"] .tj-sidebar-collapsed .tj-nav-symbol { filter:brightness(0) saturate(100%) invert(68%) sepia(69%) saturate(640%) hue-rotate(305deg) brightness(99%) contrast(98%); }
.tj-sidebar-collapsed .tj-nav-active { box-shadow: none; }
.tj-sidebar-collapsed .tj-nav + .tj-nav-label + .tj-nav { margin-top: 12px; padding-top: 12px; border-top: 1px solid var(--tj-border); }
.tj-sidebar-collapsed .tj-sidebar-user { width:46px; min-height:44px; align-self:center; justify-content:center; gap:0; padding:6px; }
.tj-sidebar-collapsed .tj-sidebar-user .tj-account-initial { width: 28px; height: 28px; }
.tj-sidebar-collapsed .tj-account-menu { left: calc(100% + 10px); bottom: 0; }

.tj-main { flex: 1; display: flex; flex-direction: column; min-width: 0; height: 100vh; overflow: hidden; }
.tj-topbar { display: flex; align-items: center; justify-content: space-between; padding: 15px 24px; border-bottom: 1px solid var(--tj-border); background: color-mix(in srgb, var(--tj-chrome) 92%, transparent); backdrop-filter:none; gap: 12px; }
.tj-topbar-left { display: flex; align-items: center; gap: 12px; }
.tj-topbar-sidebar-toggle { display:grid; place-items:center; width:32px; height:32px; padding:0; border:0; border-radius:0; background:transparent; color:var(--tj-muted); cursor:pointer; transition:color .18s ease, transform .18s ease; }
.tj-topbar-sidebar-toggle:hover { color:var(--accent); transform:none; }
.tj-topbar-sidebar-toggle:focus-visible { }
.tj-page-heading { min-height:32px; min-width:0; display:flex; align-items:center; }
.tj-page-title { font-weight: 700; font-size: 1.08rem; line-height:1; }
.tj-content { padding: 24px 32px 36px; overflow-y: auto; flex: 1; min-height: 0; }
.tj-content-inner { width: calc(100% - clamp(0px, 10vw, 192px)); max-width: none; min-height: 100%; margin: 0 auto; }
.tj-topbar { flex-shrink: 0; }

.tj-btn-primary { background: var(--tj-accent); color: var(--tj-primary-contrast); border: 1px solid var(--tj-accent); border-radius: 8px; padding: 9px 16px; font-weight: 700; font-size: 0.9375rem; cursor: pointer; display: flex; align-items: center; gap: 6px; font-family: var(--font-sans); white-space: nowrap; box-shadow: 0 7px 16px color-mix(in srgb, var(--tj-accent) 22%, transparent); transition: transform .16s ease, background .16s ease, box-shadow .16s ease; }
.tj-btn-primary:hover { background: var(--tj-primary-hover); transform:none; box-shadow: 0 9px 20px color-mix(in srgb, var(--tj-accent) 28%, transparent); }
.tj-btn-outline { background: none; border: 1px solid var(--tj-border); color: var(--tj-text); border-radius: 8px; padding: 8px 14px; font-size: 0.9375rem; cursor: pointer; font-family: var(--font-sans); }
.tj-btn-outline:hover { background: var(--tj-panel-alt); }
.tj-icon-btn { background: none; border: none; color: var(--tj-muted); cursor: pointer; padding: 4px; border-radius: 6px; display: inline-flex; }
.tj-icon-btn:hover { background: var(--tj-panel-alt); color: var(--tj-text); }
.tj-fab { position: sticky; bottom: 16px; margin: 16px auto 0; display: flex; background: var(--tj-green); color: var(--tj-primary-contrast); border: none; border-radius: 24px; padding: 10px 18px; font-weight: 700; cursor: pointer; align-items: center; gap: 6px; box-shadow: var(--tj-shadow); }

.tj-card { background: color-mix(in srgb, var(--tj-panel) 96%, transparent); border: 1px solid var(--tj-border); border-radius: 12px; box-shadow: 0 8px 22px var(--color-shadow-85); }
.tj-stat { padding: 14px 16px; }
.tj-stat-label { font-size: var(--text-min); letter-spacing: 0.5px; color: var(--tj-muted); font-weight: 600; margin-bottom: 6px; }
.tj-panel { padding: 16px; }
.tj-panel-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 10px; font-weight: 600; font-size: 0.9375rem; }
.tj-pill { font-size: 0.8125rem; padding: 3px 8px; border-radius: 20px; font-weight: 700; }
.tj-pill-green { background: var(--tj-primary-muted); color: var(--tj-green); }
.tj-pill-red { background: var(--color-surface-26); color: var(--tj-red); }

.tj-bar-track { height: 6px; border-radius: 6px; background: var(--tj-border); overflow: hidden; }
.tj-bar-fill { height: 100%; } .tj-bar-green { background: var(--tj-green); } .tj-bar-red { background: var(--tj-red); } .tj-bar-yellow { background: var(--tj-amber); }
.tj-wr-yellow { color: var(--tj-winrate-amber); }
.tj-mnum { font-family: var(--font-sans); font-size: 1.35rem; font-weight: 700;  font-weight:700; font-variant-numeric:tabular-nums; }
.tj-mlabel { font-size: var(--text-min); color: var(--tj-muted); letter-spacing: 0.5px; }
.tj-cal-day { font-size: 0.8125rem; color: var(--tj-muted); margin-bottom: 2px; }
.tj-dock-cell { transition: transform 0.18s cubic-bezier(0.34, 1.56, 0.64, 1), z-index 0s; transform-origin: center bottom; will-change:auto; position: relative; }
.tj-dock-cell:hover { transform:none; z-index: 5; }
.tj-perf-table th, .tj-perf-table td { white-space: nowrap; }
.tj-perf-summary-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin-top: 14px; }
.tj-perf-summary-card { text-align: center; }
.tj-dow-list { display: flex; flex-direction: column; gap: 14px; }
.tj-dow-row { display: flex; align-items: center; gap: 10px; }
.tj-dow-label { width: 40px; color: var(--tj-muted); font-size: 0.90625rem; flex-shrink: 0; }
.tj-dow-pnl { font-weight: 700; font-size: 0.9375rem; width: 60px; flex-shrink: 0; }
.tj-dow-bar { flex: 1; height: 8px; }
.tj-dow-wr { font-size: 0.8125rem; flex-shrink: 0; width: 60px; }
.tj-dow-count { font-size: 0.8125rem; flex-shrink: 0; width: 26px; text-align: right; }

.tj-empty { color: var(--tj-muted); font-size: 0.9375rem; padding: 30px 0; text-align: center; }
.tj-empty-years { display:flex; flex-wrap:wrap; justify-content:center; gap:8px; margin-top:14px; }
.tj-empty-block { display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 40px 0; }
.tj-empty-title { font-weight: 700; font-size: 1.0125rem; }
.tj-empty-sub { font-size: 0.875rem; color: var(--tj-muted); text-align: center; max-width: 320px; margin-bottom: 6px; }

/* trade log */
.tj-tlog-row { display: flex; align-items: center; gap: 12px; padding: 12px 14px; cursor: pointer; flex-wrap: wrap; }
.tj-sesspill { font-size: var(--text-min); color: var(--tj-muted); background: var(--tj-panel-alt); border-radius: 4px; padding: 1px 5px; }
.tj-statuspill { font-size: var(--text-min); font-weight: 700; padding: 3px 8px; border-radius: 10px; }
.tj-statuspill-win { background: var(--tj-primary-muted); color: var(--tj-green); }
.tj-statuspill-loss { background: var(--color-surface-26); color: var(--tj-red); }
.tj-statuspill-be { background: var(--color-surface-24); color: var(--tj-blue); }
.tj-daymodal-summary { margin-bottom: 14px; font-size: 0.9375rem; }
.tj-day-record-list { display: flex; flex-direction: column; gap: 6px; margin: 0 0 14px; }
.tj-day-record { display: flex; gap: 10px; padding: 8px 10px; border-radius: 7px; background: var(--tj-panel-alt); font-size: 0.875rem; }
.tj-day-record > span:first-child { color: var(--tj-green); font-weight: 700; min-width: 74px; }

/* modals & forms */
.tj-modal-overlay { position: fixed; inset: 0; background: var(--color-surface-100); backdrop-filter:none; display: flex; align-items: center; justify-content: center; z-index: 50; padding: 20px; animation: tj-modal-backdrop-in .26s ease-out both; will-change:auto; }
.tj-modal { background: var(--tj-panel); border: 1px solid var(--tj-border); border-radius: 14px; width: 560px; max-width: 100%; max-height: 92vh; overflow-x: hidden; overflow-y: auto; font-size: 1rem; transform-origin: 50% 0; animation: tj-modal-panel-in .42s cubic-bezier(.22,1,.36,1) both; will-change:auto; }
.tj-modal-closing { pointer-events: none; animation: tj-modal-backdrop-out .23s ease-in both; }
.tj-modal-closing .tj-modal { animation: tj-modal-panel-out .23s cubic-bezier(.55,0,1,.45) both; }
.tj-modal-wide { width: min(900px, 96vw); }
.tj-modal-head { display: flex; justify-content: space-between; align-items: center; padding: 17px 20px; border-bottom: 1px solid var(--tj-border); position: sticky; top: 0; background: var(--tj-panel); z-index: 2;}
.tj-modal-title { font-weight: 700; font-size: 1.08rem; }
.tj-modal-body { min-width: 0; padding: 18px 20px; }
.tj-modal-actions { display: flex; justify-content: flex-end; gap: 10px; margin-top: 18px; }.tj-modal-actions .tj-btn-outline, .tj-modal-actions .tj-btn-primary { min-height: 34px; border-radius: 999px; padding: 7px 14px; font-size: .8125rem; box-shadow: none; }.tj-modal-actions .tj-btn-outline { border-color: color-mix(in srgb, var(--tj-muted) 54%, var(--tj-border)); background: color-mix(in srgb, var(--tj-panel-alt) 75%, transparent); }.tj-modal-actions .tj-btn-outline:hover { color: var(--accent); background: color-mix(in srgb, var(--accent) 8%, var(--tj-panel-alt)); }.tj-modal-actions .tj-btn-primary:disabled { border-color: color-mix(in srgb, var(--tj-muted) 28%, var(--tj-border)); background: color-mix(in srgb, var(--tj-muted) 55%, var(--tj-panel-alt)); color: color-mix(in srgb, var(--tj-text) 56%, var(--tj-muted)); opacity: 1; cursor: not-allowed; }
.tj-modal, .tj-modal *, .tj-account-menu, .tj-account-menu * { scrollbar-width:none; }.tj-modal::-webkit-scrollbar, .tj-modal *::-webkit-scrollbar, .tj-account-menu::-webkit-scrollbar, .tj-account-menu *::-webkit-scrollbar { display:none; }
.tj-management-grid .tj-rule-list, .tj-management-list { scrollbar-width:none !important; }.tj-management-grid .tj-rule-list::-webkit-scrollbar, .tj-management-list::-webkit-scrollbar { display:none !important; width:0 !important; height:0 !important; }
@media (prefers-reduced-motion: reduce) {
  .tj-modal-overlay, .tj-modal, .tj-modal-closing, .tj-modal-closing .tj-modal, .tj-page-transition, .tj-view-transition, .tj-subview-transition { animation: none !important; }
  .tj-page-transition, .tj-view-transition, .tj-subview-transition { transform:none !important; clip-path: none !important; }
  .tj-page-transition *, .tj-view-transition *, .tj-subview-transition * { animation: none !important; }
}
.tj-field { margin-bottom: 12px; }
.tj-field-label { font-size: 0.8125rem; letter-spacing: 0.5px; color: var(--tj-muted); font-weight: 700; margin-bottom: 6px; }
.tj-section-label { font-size: 0.8125rem; letter-spacing: 0.5px; color: var(--tj-green); font-weight: 700; margin: 16px 0 8px; text-transform: uppercase; }
.tj-input { width: 100%; background: var(--tj-panel-alt); border: 1px solid var(--tj-border); color: var(--tj-text); border-radius: 8px; padding: 10px 11px; font-size: 1rem; font-family: var(--font-sans); box-sizing: border-box; }
.tj-theme-dark select { color-scheme: dark; }.tj-theme-light select { color-scheme: light; }.tj-root select option { color: var(--tj-text); background: var(--tj-panel-alt); }.tj-root select option:checked { color: var(--tj-text); background: var(--tj-primary-muted); }
.tj-textarea { min-height: 70px; resize: vertical; }
.tj-grid3 { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; }
.tj-grid4 { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 10px; }
.tj-grid2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
.tj-position-suggestion { display:grid; gap:12px; padding:14px 15px; margin-bottom:14px; overflow:hidden; border:1px solid color-mix(in srgb, var(--tj-green) 42%, var(--tj-border)); border-radius:12px; background:linear-gradient(120deg, color-mix(in srgb, var(--tj-green) 13%, var(--tj-panel-alt)), color-mix(in srgb, var(--tj-purple) 10%, var(--tj-panel-alt))); }
.tj-position-suggestion.has-lot-size { grid-template-columns:repeat(2,minmax(0,1fr)); }
.tj-position-risk-summary,.tj-position-lot-summary { display:grid; align-content:start; gap:5px; min-width:0; }
.tj-position-lot-summary { padding-left:12px; border-left:1px solid color-mix(in srgb,var(--tj-green) 35%,var(--tj-border)); }
.tj-position-risk-summary>span,.tj-position-lot-summary>span { color:var(--tj-muted); font-size:var(--text-min); font-weight:800; letter-spacing:1.25px; }
.tj-position-risk-summary>strong,.tj-position-lot-summary>strong { color:var(--tj-green); font-size:1.55rem; line-height:1.1; font-variant-numeric:tabular-nums; }
.tj-position-risk-summary>strong small,.tj-position-lot-summary>strong small { color:var(--tj-text); font-size:1rem; }
.tj-position-risk-summary>b,.tj-position-lot-summary>b { font-size:.8125rem; }
.tj-position-risk-summary>em,.tj-position-lot-summary>em { color:var(--tj-muted); font-size:var(--text-min); font-style:normal; line-height:1.4; }
@media(max-width:540px){.tj-position-suggestion.has-lot-size{grid-template-columns:1fr}.tj-position-lot-summary{padding:12px 0 0;border-left:0;border-top:1px solid color-mix(in srgb,var(--tj-green) 35%,var(--tj-border));}}
.tj-markup-meta-row { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; }
.tj-markup-pair-row { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
.tj-markup-meta-row .tj-field, .tj-markup-pair-row .tj-field { min-width: 0; }
.tj-markup-meta-row .tj-input, .tj-markup-pair-row .tj-input { height: 40px; min-height: 40px; padding-block: 7px; line-height: 24px; }
.tj-markup-session-review { margin-top: 16px; padding-top: 12px; border-top: 1px solid var(--tj-border); }
.tj-markup-session-review-toggle { width: 100%; padding: 0 0 10px; border: 0; background: transparent; color: var(--tj-text); font: inherit; font-size: 0.875rem; font-weight: 700; text-align: left; cursor: pointer; }
.tj-markup-session-review-toggle span { display: inline-flex; align-items: center; gap: 5px; }
.tj-markup-session-review-toggle svg { transition: transform 0.18s ease; }
.tj-markup-session-review-body { display: grid; gap: 2px; }
.tj-markup-session-review-body .tj-field-label { font-style: italic; font-weight: 600; letter-spacing: 0; }
.tj-markup-session-review-body .tj-textarea { min-height: 66px; }
.tj-inline-add { display: flex; gap: 8px; margin-top: 8px; }
.tj-chip-row { display: flex; gap: 8px; flex-wrap: wrap; margin-top: 8px; }
.tj-chip { background: var(--tj-panel-alt); border: 1px solid var(--tj-border); color: var(--tj-muted); border-radius: 6px; padding: 5px 10px; font-size: 0.875rem; cursor: pointer; }
.tj-chip-active { border-color: var(--tj-accent); color: color-mix(in srgb, var(--tj-accent) 72%, var(--tj-text)); background: var(--tj-accent-muted); box-shadow: 0 0 0 1px color-mix(in srgb, var(--tj-accent) 16%, transparent); }
.tj-theme-choice-row { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
.tj-theme-choice-three { grid-template-columns: repeat(3, minmax(0, 1fr)); }
.tj-accent-head { display:flex; justify-content:space-between; gap:12px; align-items:baseline; margin:14px 0 8px; }.tj-accent-head strong { font-size:.875rem; }.tj-accent-head span { color:var(--tj-muted); font-size:var(--text-min); }
.tj-accent-row { display:grid; grid-template-columns:repeat(6,minmax(0,1fr)); gap:7px; }.tj-accent-option { display:grid; justify-items:center; gap:5px; min-width:0; padding:8px 3px; border:1px solid var(--tj-border); border-radius:9px; background:var(--tj-panel); color:var(--tj-muted); font:inherit; font-size:var(--text-min); cursor:pointer; }.tj-accent-option i { width:22px; height:22px; border-radius:50%; box-shadow:inset 0 0 0 1px var(--color-shadow-101); }.tj-accent-option.tj-accent-selected { color:var(--tj-text); border-color:var(--tj-accent); background:var(--tj-accent-muted); box-shadow:0 0 0 1px color-mix(in srgb,var(--tj-accent) 24%,transparent); }
.tj-theme-choice { transition: background 0.16s ease, color 0.16s ease, border-color 0.16s ease, box-shadow 0.16s ease; }
.tj-theme-choice.tj-chip-active { background: var(--tj-primary-muted); color: var(--tj-green); border-color: var(--tj-green); box-shadow: inset 3px 0 0 var(--tj-green), 0 0 0 1px var(--color-shadow-102); }
.tj-theme-choice:hover { color: var(--tj-text); }
.tj-tagwrap { display: flex; flex-wrap: wrap; gap: 6px; }
.tj-tag { border-radius: 6px; padding: 5px 10px; font-size: 0.875rem; cursor: pointer; border: 1px solid var(--tj-border); background: var(--tj-panel-alt); color: var(--tj-muted); }
.tj-tag-purple.tj-tag-active { background: var(--color-surface-103); border-color: var(--tj-purple); color: var(--tj-purple); }
.tj-tag-red.tj-tag-active { background: var(--color-surface-26); border-color: var(--tj-red); color: var(--tj-red); }
.tj-tag-xs { font-size: var(--text-min) !important; padding: 2px 6px !important; margin: 1px; }
.tj-stars { display: flex; align-items: center; gap: 4px; } .tj-stars-label { color: var(--tj-muted); font-size: 0.875rem; margin-left: 8px; }
.tj-rating-readout { display: inline-flex; align-items: center; gap: 1px; letter-spacing: 1px; font-size: 1.0125rem; }
.tj-star-full, .tj-star-half { color: var(--tj-amber); } .tj-star-empty { color: var(--tj-muted); }
.tj-grades { display: flex; gap: 5px; align-items: center; }
.tj-grade-pip { border: 1px solid var(--tj-border); color: var(--tj-muted); background: none; border-radius: 6px; padding: 3px 8px; font-size: 0.8125rem; font-weight: 700; cursor: pointer; }
.tj-grades-sm .tj-grade-pip { padding: 1px 6px; font-size: var(--text-min); cursor: default; }

.tj-dropzone { border: 1.5px dashed var(--tj-border); border-radius: 10px; padding: 16px; text-align: center; cursor: pointer; display: flex; flex-direction: column; align-items: center; gap: 6px; background: var(--tj-panel-alt); outline: none; }
.tj-dropzone:focus { background: color-mix(in srgb, var(--accent) 10%, var(--tj-panel-alt)); }
.tj-dropzone-active { border-color: var(--tj-purple); background: var(--color-surface-104); }
.tj-shot-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; width: 100%; }
.tj-shot-thumb { position: relative; width: 100%; height: auto; aspect-ratio: 3 / 2; border-radius: 8px; overflow: hidden; border: 1px solid var(--tj-border); }
.tj-image-preview { display: block; appearance: none; border: 1px solid var(--tj-border); background: var(--tj-panel-alt); padding: 0; border-radius: 8px; overflow: hidden; cursor: zoom-in; line-height: 0; }
.tj-image-preview-selected { border-color: var(--accent); background: color-mix(in srgb, var(--accent) 15%, var(--tj-panel-alt)); box-shadow: 0 0 0 1px color-mix(in srgb, var(--accent) 35%, transparent); }
.tj-image-preview img { display: block; width: 100%; height: 100%; object-fit: contain; background: var(--tj-panel-alt); }
.tj-shot-thumb .tj-image-preview { width: 100%; height: 100%; border: none; border-radius: 0; }
.tj-shot-remove { position: absolute; top: 2px; right: 2px; background: var(--color-surface-105); border: none; color: var(--color-ink-106); border-radius: 50%; width: 16px; height: 16px; display: flex; align-items: center; justify-content: center; cursor: pointer; padding: 0; }
.tj-shot-caption { position: absolute; z-index: 1; left: 5px; right: 5px; bottom: 5px; width: calc(100% - 10px); min-width: 0; border: 1px solid color-mix(in srgb, var(--tj-text) 35%, transparent); border-radius: 5px; background: color-mix(in srgb, var(--tj-panel) 88%, transparent); color: var(--tj-text); padding: 4px 6px; font: inherit; font-size: var(--text-min); line-height: 1.2; }
.tj-shot-caption::placeholder { color: var(--tj-muted); }
.tj-shot-add { width: 100%; height: auto; aspect-ratio: 3 / 2; border-radius: 8px; border: 1px dashed var(--tj-border); display: flex; align-items: center; justify-content: center; background: transparent; cursor: pointer; }
.tj-shot-add:hover { }
.tj-image-viewer { position: fixed; inset: 0; z-index: 200100; display: flex; align-items: center; justify-content: center; padding: 24px; background: var(--color-surface-107); backdrop-filter:none; cursor: zoom-out; will-change:auto; }
.tj-image-viewer-stage { width:min(1400px,96vw); height:90vh; display:grid; place-items:center; overflow:hidden; cursor:zoom-in; touch-action:none; }
.tj-image-viewer-stage-pannable { cursor:grab; }
.tj-image-viewer-stage-pannable:active { cursor:grabbing; }
.tj-image-viewer img { display:block; max-width:100%; max-height:100%; width:auto; height:auto; object-fit:contain; border-radius:10px; box-shadow:var(--tj-shadow); cursor:inherit; transform-origin:center; transition:transform 120ms ease; user-select:none; will-change:auto; }
.tj-image-viewer-close { position: fixed; top: 18px; right: 18px; width: 40px; height: 40px; display: grid; place-items: center; border: 1px solid var(--color-border-108); background: var(--color-surface-109); color: var(--color-ink-106); border-radius: 50%; cursor: pointer; }
.tj-image-viewer-controls { position: fixed; z-index: 1; bottom: 22px; left:0; right:0; width:max-content; max-width:calc(100% - 48px); margin-inline:auto; transform:none; display: flex; align-items: center; overflow: hidden; border: 1px solid var(--color-border-110); border-radius: 9px; background: var(--color-surface-111); box-shadow: var(--tj-shadow); }
.tj-image-viewer-controls button { width: 38px; height: 36px; display: grid; place-items: center; border: 0; border-right: 1px solid var(--color-border-112); background: transparent; color: var(--color-ink-106); cursor: pointer; }
.tj-image-viewer-controls button:last-child { border-right: 0; }
.tj-image-viewer-controls button:hover:not(:disabled) { background: var(--color-surface-113); }
.tj-image-viewer-controls button:disabled { opacity: 0.42; cursor: not-allowed; }
.tj-image-viewer-controls .tj-image-viewer-zoom-level { width: 58px; font-size: var(--text-min); font-weight: 800; }

/* calendar heatmap */

/* psychology */
.tj-psychology-workspace { display: grid; gap: 14px; }
.tj-psychology-hero { min-height: 122px; display: flex; align-items: center; justify-content: space-between; gap: 24px; padding: 20px; border-radius: 17px; background: linear-gradient(110deg, color-mix(in srgb, var(--tj-purple) 10%, var(--tj-panel)), var(--tj-panel) 42%, color-mix(in srgb, var(--tj-green) 4%, var(--tj-panel))); }
.tj-psychology-hero > div:first-child { display: grid; gap: 5px; }
.tj-psychology-hero > div:first-child > span { color: var(--tj-purple); font-size: var(--text-min); font-weight: 800; letter-spacing: 1.25px; }
.tj-psychology-hero h2 { margin: 0; font-size: 1.62rem; line-height: 1.05; letter-spacing: -.45px; }
.tj-psychology-hero p { max-width: 610px; margin: 0; color: var(--tj-muted); font-size: 0.8125rem; line-height: 1.45; }
.tj-psychology-score { min-width: 142px; display: grid; justify-items: end; gap: 4px; padding: 14px; border: 1px solid color-mix(in srgb, var(--tj-purple) 48%, var(--tj-border)); border-radius: 14px; background: color-mix(in srgb, var(--tj-purple) 7%, var(--tj-panel-alt)); }
.tj-psychology-score small, .tj-psychology-summary small { color: var(--tj-muted); font-size: var(--text-min); font-weight: 800; letter-spacing: .95px; }
.tj-psychology-score strong { color: var(--tj-purple); font-size: 1.8225rem; line-height: 1; }
.tj-psychology-score span, .tj-psychology-summary span { color: var(--tj-muted); font-size: var(--text-min); }
.tj-psychology-summary { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 10px; }
.tj-psychology-summary > .tj-card { min-width: 0; min-height: 79px; display: grid; align-content: center; gap: 5px; padding: 13px; border-radius: 14px; }
.tj-psychology-summary strong { overflow: hidden; font-size: 1.2825rem; line-height: 1.1; text-overflow: ellipsis; white-space: nowrap; }
.tj-psychology-main { display: grid; grid-template-columns: minmax(0, 1.35fr) minmax(320px, .85fr); gap: 12px; }
.tj-psychology-emotions, .tj-psychology-read, .tj-psychology-mistakes { padding: 14px; border-radius: 16px; }
.tj-psychology-emotions .tj-panel-head > div, .tj-psychology-read .tj-panel-head > div, .tj-psychology-mistakes .tj-panel-head > div { display: grid; gap: 4px; }
.tj-psychology-emotions .tj-panel-head small, .tj-psychology-read .tj-panel-head small, .tj-psychology-mistakes .tj-panel-head small { color: var(--tj-muted); font-size: var(--text-min); font-weight: 500; }
.tj-mood-list { display: flex; flex-direction: column; gap: 0; }
.tj-psychology-mood-row { padding: 10px 0; border-top: 1px solid var(--tj-border); }
.tj-psychology-mood-row:first-child { border-top: 0; }
.tj-mood-header { display: flex; justify-content: space-between; margin-bottom: 5px; font-size: 0.875rem; }
.tj-psychology-mood-meta { display: flex; justify-content: space-between; gap: 12px; margin-top: 5px; color: var(--tj-muted); font-size: var(--text-min); }
.tj-psychology-mood-meta strong { font-size: var(--text-min); }
.tj-psychology-read { align-content: start; }
.tj-psychology-callout { display: grid; gap: 7px; margin: 10px 0 11px; padding: 14px; border: 1px solid color-mix(in srgb, var(--tj-purple) 34%, var(--tj-border)); border-radius: 12px; background: color-mix(in srgb, var(--tj-purple) 9%, var(--tj-panel-alt)); }
.tj-psychology-callout strong { font-size: 0.9375rem; }
.tj-psychology-callout span { color: var(--tj-muted); font-size: var(--text-min); line-height: 1.45; }
.tj-psychology-read ol { display: grid; gap: 10px; margin: 0; padding: 0; list-style: none; }
.tj-psychology-read li { display: grid; grid-template-columns: 22px minmax(0, 1fr); align-items: start; gap: 8px; }
.tj-psychology-read li > i { width: 20px; height: 20px; display: grid; place-items: center; border: 1px solid color-mix(in srgb, var(--tj-green) 56%, var(--tj-border)); border-radius: 50%; color: var(--tj-green); font-size: var(--text-min); font-style: normal; font-weight: 800; }
.tj-psychology-read li > div { display: grid; gap: 3px; }
.tj-psychology-read li strong { font-size: var(--text-min); }
.tj-psychology-read li span { color: var(--tj-muted); font-size: var(--text-min); line-height: 1.35; }
.tj-psychology-mistake-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(155px, 1fr)); gap: 9px; margin-top: 10px; }
.tj-psychology-mistake-grid > div { min-width: 0; display: grid; gap: 8px; padding: 11px; border: 1px solid var(--tj-border); border-radius: 10px; background: var(--tj-panel-alt); }
.tj-psychology-mistake-grid header { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.tj-psychology-mistake-grid header strong { overflow: hidden; font-size: var(--text-min); text-overflow: ellipsis; white-space: nowrap; }
.tj-psychology-mistake-grid header span { min-width: 20px; height: 20px; display: grid; place-items: center; border-radius: 50%; background: color-mix(in srgb, var(--tj-red) 17%, var(--tj-panel-alt)); color: var(--tj-red); font-size: var(--text-min); font-weight: 800; }
.tj-psychology-mistake-grid > div > i { height: 5px; overflow: hidden; border-radius: 99px; background: var(--tj-border); }
.tj-psychology-mistake-grid > div > i > b { display: block; height: 100%; min-width: 4px; border-radius: inherit; background: var(--tj-red); }
.tj-psychology-mistake-grid > div > small { color: var(--tj-muted); font-size: var(--text-min); }
.tj-psychology-organized .tj-psychology-hero { align-items: center; }
.tj-psychology-organized .tj-psychology-score { width: 230px; min-width: 230px; padding: 14px; border: 1px solid var(--tj-border); border-radius: 12px; background: var(--tj-panel-alt); }
.tj-psychology-organized .tj-psychology-score span { max-width: 220px; line-height: 1.45; }
.tj-psychology-diagnostics { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; }
.tj-psychology-diagnostic { min-width: 0; min-height: 240px; padding: 16px; display: flex; flex-direction: column; gap: 12px; }
.tj-psychology-organized .tj-panel-head > div { display: grid; gap: 5px; }
.tj-psychology-organized .tj-panel-head small { font-size: var(--text-min); color: var(--tj-muted); line-height: 1.4; }
.tj-psychology-rule-list, .tj-psychology-shift-list { max-height: 230px; overflow-y: auto; scrollbar-width: none; }
.tj-psychology-rule-list::-webkit-scrollbar, .tj-psychology-shift-list::-webkit-scrollbar { display: none; }
.tj-psychology-rule-list > div { display: grid; grid-template-columns: minmax(0, 1fr) auto minmax(70px, .9fr); gap: 8px; align-items: center; padding: 10px 0; border-bottom: 1px solid var(--tj-border); }
.tj-psychology-rule-list > div > div { display: grid; gap: 4px; }
.tj-psychology-rule-list strong, .tj-psychology-rule-list b, .tj-psychology-shift-list strong { font-size: .8rem; }
.tj-psychology-rule-list small, .tj-psychology-shift-list small { color: var(--tj-muted); font-size: var(--text-min); }
.tj-psychology-rule-list i { height: 5px; background: var(--tj-border); border-radius: 99px; overflow: hidden; }
.tj-psychology-rule-list em { display: block; height: 100%; background: var(--tj-green); }
.tj-psychology-shift-list > div { display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 12px 0; border-bottom: 1px solid var(--tj-border); }
.tj-psychology-shift-list span { display: grid; gap: 5px; text-align: right; }
.tj-psychology-shift-list b { font-size: .8rem; }
.tj-psychology-stat-line { display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 10px 0; border-bottom: 1px solid var(--tj-border); }
.tj-psychology-stat-line small { color: var(--tj-muted); font-size: var(--text-min); }
.tj-psychology-stat-line strong { font-size: 1rem; }
.tj-psychology-reset-note { margin: auto 0 0; padding-top: 14px; color: var(--tj-muted); font-size: var(--text-min); line-height: 1.6; }
.tj-psychology-organized .tj-psychology-main { grid-template-columns: minmax(0, 1.35fr) minmax(0, 1fr); gap: 12px; }
.tj-psychology-organized .tj-psychology-read { position: relative; }
.tj-psychology-organized .tj-psychology-read > svg { position: absolute; right: 16px; top: 16px; }
.tj-psychology-organized .tj-psychology-read .tj-panel-head { padding-right: 30px; }
.tj-psychology-organized .tj-psychology-mistake-grid { grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); }
.tj-psychology-intelligence { display: grid; gap: 12px; min-width: 0; padding-top: 8px; border-top: 1px solid var(--tj-border); }
.tj-psychology-intelligence > .tj-panel-head { padding: 8px 2px 0; margin: 0; }
.tj-psychology-intelligence .tj-insights-hero { padding: 16px; }
@media (max-width: 1100px) {
 .tj-psychology-diagnostics { grid-template-columns: minmax(0, 1fr); }
 .tj-psychology-diagnostic { min-height: 0; }
}
@media (max-width: 750px) {
 .tj-psychology-organized .tj-psychology-main { grid-template-columns: minmax(0, 1fr); }
 .tj-psychology-organized .tj-psychology-hero { flex-direction: column; align-items: stretch; }
 .tj-psychology-organized .tj-psychology-score { width: auto; min-width: 0; }
}

/* insights */
.tj-insights-workspace { display: grid; gap: 14px; }
.tj-insights-hero { min-height: 148px; display: flex; align-items: center; justify-content: space-between; gap: 28px; padding: 20px; border-radius: 17px; background: linear-gradient(108deg, color-mix(in srgb, var(--tj-green) 8%, var(--tj-panel)), var(--tj-panel) 46%, color-mix(in srgb, var(--tj-purple) 7%, var(--tj-panel))); }
.tj-insights-hero-copy { min-width: 0; display: grid; justify-items: start; gap: 6px; }
.tj-insights-hero-copy > span { color: var(--tj-green); font-size: var(--text-min); font-weight: 800; letter-spacing: 1.25px; }
.tj-insights-hero-copy h2 { margin: 0; font-size: 2.025rem; line-height: 1; letter-spacing: -.85px; }
.tj-insights-hero-copy p { margin: 0; color: var(--tj-muted); font-size: var(--text-min); line-height: 1.45; }
.tj-insights-pills { display: flex; flex-wrap: wrap; gap: 7px; margin-top: 7px; }
.tj-insights-pills i { padding: 6px 9px; border: 1px solid var(--tj-border); border-radius: 999px; background: color-mix(in srgb, var(--tj-panel-alt) 82%, transparent); color: var(--tj-muted); font-size: var(--text-min); font-style: normal; font-weight: 700; }
.tj-insights-return { min-width: 150px; display: grid; justify-items: start; gap: 4px; padding: 14px; border: 1px solid color-mix(in srgb, var(--tj-green) 42%, var(--tj-border)); border-radius: 14px; background: color-mix(in srgb, var(--tj-green) 6%, var(--tj-panel-alt)); }
.tj-insights-return small { color: var(--tj-muted); font-size: var(--text-min); font-weight: 800; letter-spacing: .95px; }
.tj-insights-return strong { font-size: 1.755rem; line-height: 1; }
.tj-insights-return span { color: var(--tj-muted); font-size: var(--text-min); }
.tj-insights-workspace .tj-risk-insights-workspace { gap: 12px; }
.tj-insights-workspace .tj-risk-insights-summary, .tj-insights-workspace .tj-risk-growth, .tj-insights-workspace .tj-risk-recommendations { border-radius: 16px; }
.tj-local-briefing { display:grid; gap:12px; padding:16px 20px 20px; border-color:color-mix(in srgb, var(--tj-accent) 34%, var(--tj-border)); background:linear-gradient(118deg, color-mix(in srgb, var(--tj-purple) 7%, var(--tj-panel)), var(--tj-panel) 52%, color-mix(in srgb, var(--tj-green) 7%, var(--tj-panel))); }
.tj-local-briefing-head { display:flex; align-items:center; justify-content:space-between; gap:20px; }.tj-local-briefing-head > div:first-child { min-width:0; }.tj-local-briefing-head > div:first-child > span { color:var(--tj-accent); font-size:var(--text-min); font-weight:800; letter-spacing:1.1px; }.tj-local-briefing-head h2 { margin:0; font-size:1.25rem; line-height:1.15; }.tj-local-briefing-head p { max-width:760px; margin:6px 0 0; color:var(--tj-muted); font-size:.8rem; line-height:1.45; }
.tj-local-briefing-result { flex:0 0 auto; display:grid; justify-items:end; gap:3px; padding:8px 0 8px 18px; border-left:1px solid var(--tj-border); text-align:right; }.tj-local-briefing-result small, .tj-local-briefing-metrics small, .tj-local-briefing-grid section > span { color:var(--tj-muted); font-size:var(--text-min); font-weight:800; letter-spacing:.8px; }.tj-local-briefing-result strong { font-size:1.45rem; line-height:1; }.tj-local-briefing-result span { color:var(--tj-muted); font-size:var(--text-min); }
.tj-local-briefing-metrics { display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); overflow:hidden; border:1px solid var(--tj-border); border-radius:14px; background:color-mix(in srgb, var(--tj-panel-alt) 86%, transparent); }.tj-local-briefing-metrics section { min-width:0; display:grid; gap:4px; padding:12px 14px; border-right:1px solid var(--tj-border); }.tj-local-briefing-metrics section:last-child { border-right:0; }.tj-local-briefing-metrics strong { overflow:hidden; font-size:1.1rem; font-variant-numeric:tabular-nums; text-overflow:ellipsis; white-space:nowrap; }.tj-local-briefing-metrics span { color:var(--tj-muted); font-size:var(--text-min); line-height:1.25; }
.tj-local-briefing-grid { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:10px; }.tj-local-briefing-grid section { min-width:0; padding:14px; border:1px solid var(--tj-border); border-radius:14px; background:color-mix(in srgb, var(--tj-panel-alt) 77%, transparent); }.tj-local-briefing-grid h3 { margin:6px 0 0; font-size:.9rem; line-height:1.3; }.tj-local-briefing-grid p { margin:7px 0 0; color:var(--tj-muted); font-size:var(--text-min); line-height:1.55; }.tj-local-briefing-grid p b { color:var(--tj-text); font-weight:800; }.tj-local-briefing-grid p b.tj-green { color:var(--tj-green); }.tj-local-briefing-grid p b.tj-red { color:var(--tj-red); }.tj-local-briefing-focus { border-color:color-mix(in srgb, var(--tj-amber) 35%, var(--tj-border)) !important; background:color-mix(in srgb, var(--tj-amber) 7%, var(--tj-panel-alt)) !important; }
.tj-local-briefing-metrics .tj-insight-metric-profit { background:color-mix(in srgb, var(--tj-green) 8%, var(--tj-panel-alt)); }.tj-local-briefing-metrics .tj-insight-metric-expectancy { background:color-mix(in srgb, var(--tj-accent) 8%, var(--tj-panel-alt)); }.tj-local-briefing-metrics .tj-insight-metric-rr { background:color-mix(in srgb, var(--tj-purple) 9%, var(--tj-panel-alt)); }.tj-local-briefing-metrics .tj-insight-metric-drawdown { background:color-mix(in srgb, var(--tj-red) 8%, var(--tj-panel-alt)); }
.tj-local-briefing-grid .tj-insight-card-performance { border-color:color-mix(in srgb, var(--tj-green) 36%, var(--tj-border)); background:linear-gradient(135deg, color-mix(in srgb, var(--tj-green) 9%, var(--tj-panel-alt)), var(--tj-panel-alt) 66%); }.tj-local-briefing-grid .tj-insight-card-performance > span { color:var(--tj-green); }
.tj-local-briefing-grid .tj-insight-card-edge { border-color:color-mix(in srgb, var(--tj-purple) 38%, var(--tj-border)); background:linear-gradient(135deg, color-mix(in srgb, var(--tj-purple) 10%, var(--tj-panel-alt)), var(--tj-panel-alt) 66%); }.tj-local-briefing-grid .tj-insight-card-edge > span { color:var(--tj-purple); }
.tj-local-briefing-grid .tj-insight-card-goals { border-color:color-mix(in srgb, var(--tj-accent) 38%, var(--tj-border)); background:linear-gradient(135deg, color-mix(in srgb, var(--tj-accent) 9%, var(--tj-panel-alt)), var(--tj-panel-alt) 66%); }.tj-local-briefing-grid .tj-insight-card-goals > span { color:var(--tj-accent); }
.tj-local-briefing-grid .tj-insight-card-challenge { border-color:color-mix(in srgb, var(--tj-amber) 38%, var(--tj-border)); background:linear-gradient(135deg, color-mix(in srgb, var(--tj-amber) 10%, var(--tj-panel-alt)), var(--tj-panel-alt) 66%); }.tj-local-briefing-grid .tj-insight-card-challenge > span { color:var(--tj-amber); }
.tj-local-briefing-grid .tj-insight-card-finance { border-color:color-mix(in srgb, var(--tj-green) 38%, var(--tj-border)); background:linear-gradient(135deg, color-mix(in srgb, var(--tj-green) 7%, var(--tj-panel-alt)), color-mix(in srgb, var(--tj-purple) 5%, var(--tj-panel-alt))); }.tj-local-briefing-grid .tj-insight-card-finance > span { color:var(--tj-green); }
.tj-local-briefing-grid .tj-insight-card-discipline { border-color:color-mix(in srgb, var(--tj-purple) 34%, var(--tj-border)); background:linear-gradient(135deg,color-mix(in srgb,var(--tj-purple) 8%,var(--tj-panel-alt)),var(--tj-panel-alt) 68%); }.tj-local-briefing-grid .tj-insight-card-discipline > span { color:var(--tj-purple); }

/* analytics */
.tj-simple-table { width: 100%; border-collapse: collapse; font-size: 0.90625rem; }
.tj-table-wrap { overflow-x: auto; }
.tj-simple-table th { text-align: left; color: var(--tj-muted); font-weight: 600; padding: 6px 8px; font-size: var(--text-min); letter-spacing: 0.3px; border-bottom: 1px solid var(--tj-border); }
.tj-simple-table td { padding: 7px 8px; border-bottom: 1px solid var(--tj-border); }
.tj-scatter-dot-wrap { position:absolute; width:0; height:0; display:grid; place-items:center; transform:none; z-index: 2; }
.tj-setup-tags { display: grid; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); gap: 14px; }
.tj-inline-bar { display: flex; align-items: center; gap: 8px; }

/* news */
.tj-news-head { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 12px; flex-wrap: wrap; gap: 8px; }
.tj-news-head-right { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.tj-news-tabs { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; margin-bottom: 12px; border-bottom: 1px solid var(--tj-border); padding-bottom: 12px; }
.tj-newstab { background: var(--tj-panel-alt); border: 1px solid var(--tj-border); color: var(--tj-muted); border-radius: 8px; padding: 6px 12px; font-size: 0.875rem; cursor: pointer; font-family: var(--font-sans); font-weight: 600; }
.tj-newstab-active { background: var(--color-surface-12); color: var(--tj-red); border-color: var(--color-border-92); }
.tj-news-weeknav { display: flex; align-items: center; gap: 4px; margin-left: auto; }
.tj-news-infobar { display: flex; justify-content: space-between; align-items: center; background: var(--tj-panel-alt); border: 1px solid var(--tj-border); border-radius: 8px; padding: 8px 12px; font-size: 0.875rem; margin-bottom: 12px; flex-wrap: wrap; gap: 6px; }
.tj-openff { color: var(--tj-green); text-decoration: none; font-weight: 700; font-size: 0.875rem; }
.tj-openff:hover { filter: brightness(1.18); }
.tj-news-stats { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-bottom: 16px; }
.tj-news-stats > div { background: var(--tj-panel-alt); border: 1px solid var(--tj-border); border-radius: 8px; padding: 10px; text-align: center; }
.tj-news-month { display:grid; gap:10px; }.tj-news-month-head { display:flex; align-items:flex-start; justify-content:space-between; gap:14px; }.tj-news-month-head > div:first-child { display:grid; gap:4px; }.tj-news-month-head strong { font-size:1rem; }.tj-news-month-head small { color:var(--tj-muted); font-size:var(--text-min); }.tj-news-month-legend { display:flex; flex-wrap:wrap; justify-content:flex-end; gap:6px; }.tj-news-impact-key { padding:3px 8px; border:1px solid var(--tj-border); border-radius:99px; font-size:var(--text-min); font-weight:800; }.tj-news-impact-key.tj-news-impact-high { border-color:color-mix(in srgb,var(--tj-red) 55%,var(--tj-border)); color:var(--tj-red); background:color-mix(in srgb,var(--tj-red) 11%,transparent); }.tj-news-impact-key.tj-news-impact-medium { border-color:color-mix(in srgb,var(--tj-amber) 55%,var(--tj-border)); color:var(--tj-amber); background:color-mix(in srgb,var(--tj-amber) 11%,transparent); }.tj-news-impact-key.tj-news-impact-low { border-color:color-mix(in srgb,var(--tj-green) 55%,var(--tj-border)); color:var(--tj-green); background:color-mix(in srgb,var(--tj-green) 11%,transparent); }.tj-news-month-dow, .tj-news-month-grid { display:grid; grid-template-columns:repeat(7,minmax(0,1fr)); }.tj-news-month-dow { gap:4px; padding:0 4px; }.tj-news-month-dow span { color:var(--tj-muted); font-size:var(--text-min); font-weight:800; letter-spacing:.08em; text-align:center; }.tj-news-month-grid { overflow:hidden; border:1px solid var(--tj-border); border-radius:14px; background:var(--tj-border); gap:1px; }.tj-news-month-day { position:relative; min-width:0; min-height:122px; padding:8px; background:var(--tj-panel); }.tj-news-month-day-outside { background:color-mix(in srgb,var(--tj-panel-alt) 72%,var(--tj-bg)); opacity:.58; }.tj-news-month-date { display:block; margin-bottom:6px; color:var(--tj-muted); font-size:var(--text-min); font-weight:800; }.tj-news-month-day-today .tj-news-month-date { display:grid; place-items:center; width:22px; height:22px; border-radius:50%; background:var(--tj-green); color:var(--tj-bg); }.tj-news-month-day.tj-news-month-impact-high { background:linear-gradient(145deg,color-mix(in srgb,var(--tj-red) 14%,var(--tj-panel)),var(--tj-panel) 72%); box-shadow:inset 3px 0 0 var(--tj-red); }.tj-news-month-day.tj-news-month-impact-medium { background:linear-gradient(145deg,color-mix(in srgb,var(--tj-amber) 13%,var(--tj-panel)),var(--tj-panel) 72%); box-shadow:inset 3px 0 0 var(--tj-amber); }.tj-news-month-day.tj-news-month-impact-low { background:linear-gradient(145deg,color-mix(in srgb,var(--tj-green) 11%,var(--tj-panel)),var(--tj-panel) 72%); box-shadow:inset 3px 0 0 var(--tj-green); }.tj-news-month-day.tj-news-month-impact-holiday { background:linear-gradient(145deg,color-mix(in srgb,var(--tj-blue) 11%,var(--tj-panel)),var(--tj-panel) 72%); box-shadow:inset 3px 0 0 var(--tj-blue); }.tj-news-month-events { display:grid; gap:4px; }.tj-news-month-event { min-width:0; display:grid; grid-template-columns:auto auto minmax(0,1fr); align-items:center; gap:4px; padding:3px 4px; border-radius:5px; font-size:var(--text-min); line-height:1.2; }.tj-news-month-event b { color:var(--tj-muted); font-size:inherit; font-variant-numeric:tabular-nums; }.tj-news-month-event em { font-style:normal; font-weight:800; }.tj-news-month-event span { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }.tj-news-month-event-high { background:color-mix(in srgb,var(--tj-red) 13%,transparent); color:var(--tj-red); }.tj-news-month-event-medium { background:color-mix(in srgb,var(--tj-amber) 13%,transparent); color:var(--tj-amber); }.tj-news-month-event-low { background:color-mix(in srgb,var(--tj-green) 12%,transparent); color:var(--tj-green); }.tj-news-month-event-holiday { background:color-mix(in srgb,var(--tj-blue) 12%,transparent); color:var(--tj-blue); }.tj-news-month-events small { color:var(--tj-muted); font-size:var(--text-min); font-weight:700; }
.tj-news-month-board { display:grid; grid-template-columns:minmax(0,1fr) 150px; gap:10px; padding:14px; border:1px solid var(--tj-border); border-radius:18px; background:var(--tj-panel-alt); }.tj-news-month-days { min-width:0; display:grid; gap:8px; }.tj-news-month-grid { gap:8px; overflow:visible; border:0; border-radius:0; background:transparent; }.tj-news-month-day { min-height:112px; padding:8px; border:1px solid color-mix(in srgb,var(--tj-border) 90%,transparent); border-radius:14px; background:var(--tj-panel); }.tj-news-month-day.tj-news-month-impact-high { box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--tj-red) 65%,transparent); }.tj-news-month-day.tj-news-month-impact-medium { box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--tj-amber) 65%,transparent); }.tj-news-month-day.tj-news-month-impact-low { box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--tj-green) 55%,transparent); }.tj-news-month-weeks { display:grid; grid-auto-rows:minmax(112px,1fr); gap:8px; }.tj-news-month-weeks > span { min-height:18px; color:var(--tj-muted); font-size:var(--text-min); font-weight:800; letter-spacing:.08em; }.tj-news-month-week { display:grid; align-content:center; gap:5px; min-width:0; padding:10px; border:1px solid var(--tj-border); border-radius:14px; background:var(--tj-panel); }.tj-news-month-week strong { color:var(--tj-muted); font-size:var(--text-min); letter-spacing:.08em; text-transform:uppercase; }.tj-news-month-week b { overflow:hidden; color:var(--tj-text); font-size:.82rem; text-overflow:ellipsis; white-space:nowrap; }.tj-news-month-week i { display:block; height:5px; overflow:hidden; border-radius:99px; background:var(--tj-border); }.tj-news-month-week i em { display:block; height:100%; border-radius:inherit; background:var(--tj-muted); }.tj-news-month-week small { color:var(--tj-muted); font-size:var(--text-min); }.tj-news-month-week-high { border-color:color-mix(in srgb,var(--tj-red) 50%,var(--tj-border)); background:color-mix(in srgb,var(--tj-red) 9%,var(--tj-panel)); }.tj-news-month-week-high b { color:var(--tj-red); }.tj-news-month-week-high i em { background:var(--tj-red); }.tj-news-month-week-medium { border-color:color-mix(in srgb,var(--tj-amber) 50%,var(--tj-border)); background:color-mix(in srgb,var(--tj-amber) 8%,var(--tj-panel)); }.tj-news-month-week-medium b { color:var(--tj-amber); }.tj-news-month-week-medium i em { background:var(--tj-amber); }.tj-news-month-week-low i em { background:var(--tj-green); }
.tj-news-month-weeks { grid-template-rows:18px; grid-auto-rows:minmax(112px,1fr); }
.tj-news-month-detail > header > small { display:none; }
.tj-news-month-day { color:var(--tj-text); font:inherit; text-align:left; cursor:pointer; }.tj-news-month-day:hover { }.tj-news-month-day:focus-visible { }.tj-news-month-day-selected { border-color:var(--accent) !important; box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--accent) 62%,transparent),0 0 0 2px color-mix(in srgb,var(--accent) 12%,transparent) !important; }.tj-news-month-detail { display:grid; gap:10px; padding:13px; border:1px solid color-mix(in srgb,var(--tj-green) 30%,var(--tj-border)); border-radius:16px; background:color-mix(in srgb,var(--tj-green) 5%,var(--tj-panel)); }.tj-news-month-detail > header { display:flex; align-items:flex-start; justify-content:space-between; gap:10px; }.tj-news-month-detail > header > div { display:grid; gap:3px; }.tj-news-month-detail > header span { color:var(--tj-muted); font-size:var(--text-min); font-weight:800; letter-spacing:.08em; }.tj-news-month-detail > header strong { font-size:.95rem; }.tj-news-month-detail > header > small, .tj-news-month-detail > p { margin:0; color:var(--tj-muted); font-size:var(--text-min); }.tj-news-month-detail > div { display:grid; gap:6px; }.tj-news-month-detail-event { display:grid; grid-template-columns:52px 40px minmax(0,1fr) minmax(160px,.75fr) auto; align-items:center; gap:8px; padding:8px 9px; border:1px solid var(--tj-border); border-radius:10px; background:var(--tj-panel); }.tj-news-month-detail-event > span { color:var(--tj-muted); font-size:var(--text-min); font-variant-numeric:tabular-nums; }.tj-news-month-detail-event > b { font-size:var(--text-min); }.tj-news-month-detail-event > strong { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; font-size:.82rem; }.tj-news-month-detail-event > small { overflow:hidden; color:var(--tj-muted); text-overflow:ellipsis; white-space:nowrap; font-size:var(--text-min); }.tj-news-month-detail-event > em { padding:3px 7px; border-radius:99px; font-size:var(--text-min); font-style:normal; font-weight:800; }.tj-news-month-detail-event-high > em { background:color-mix(in srgb,var(--tj-red) 14%,transparent); color:var(--tj-red); }.tj-news-month-detail-event-medium > em { background:color-mix(in srgb,var(--tj-amber) 14%,transparent); color:var(--tj-amber); }.tj-news-month-detail-event-low > em { background:color-mix(in srgb,var(--tj-green) 14%,transparent); color:var(--tj-green); }.tj-news-month-detail-event-holiday > em { background:color-mix(in srgb,var(--tj-blue) 14%,transparent); color:var(--tj-blue); }
.tj-news-month-detail-event { grid-template-columns:72px 40px minmax(0,1fr) minmax(220px,.8fr) auto; }.tj-news-month-detail-event > span { white-space:nowrap; }.tj-news-month-detail-event > small { white-space:nowrap; }.tj-news-month-detail-event-high { border-color:color-mix(in srgb,var(--tj-red) 50%,var(--tj-border)); background:color-mix(in srgb,var(--tj-red) 8%,var(--tj-panel)); box-shadow:inset 3px 0 0 var(--tj-red); }.tj-news-month-detail-event-medium { border-color:color-mix(in srgb,var(--tj-amber) 50%,var(--tj-border)); background:color-mix(in srgb,var(--tj-amber) 8%,var(--tj-panel)); box-shadow:inset 3px 0 0 var(--tj-amber); }.tj-news-month-detail-event-low { border-color:color-mix(in srgb,var(--tj-green) 44%,var(--tj-border)); background:color-mix(in srgb,var(--tj-green) 7%,var(--tj-panel)); box-shadow:inset 3px 0 0 var(--tj-green); }.tj-news-month-detail-event-holiday { border-color:color-mix(in srgb,var(--tj-blue) 44%,var(--tj-border)); background:color-mix(in srgb,var(--tj-blue) 7%,var(--tj-panel)); box-shadow:inset 3px 0 0 var(--tj-blue); }
.tj-holiday-list { display: flex; flex-direction: column; gap: 10px; }
.tj-holiday-row { display: flex; align-items: center; gap: 10px; font-size: 0.9375rem; padding: 8px 0; border-bottom: 1px solid var(--tj-border); }
.tj-news-filters { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; margin-bottom: 14px; }
.tj-pair-risk-card { margin: 4px 0 14px; overflow: hidden; background: var(--tj-panel-alt); border: 1px solid var(--tj-border); border-radius: 16px; }
.tj-pair-risk-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; padding: 14px 16px 12px; border-bottom: 1px solid var(--tj-border); }
.tj-pair-risk-title { color: var(--tj-text); font-size: 0.9375rem; font-weight: 800; }
.tj-pair-risk-head p { max-width: 720px; margin: 6px 0 0; color: var(--tj-muted); font-size: 0.8125rem; line-height: 1.45; }
.tj-pair-risk-week { flex: 0 0 auto; color: var(--tj-muted); font-size: var(--text-min); font-weight: 800; letter-spacing: .08em; text-transform: uppercase; }
.tj-pair-risk-grid { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 8px; padding: 12px 14px 14px; }
.tj-pair-risk-item { min-height: 66px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 3px; padding: 8px; border: 1px solid var(--tj-border); border-radius: 12px; text-align: center; background: var(--tj-panel); }
.tj-pair-risk-item strong { color: var(--tj-text); font-size: 0.8125rem; }
.tj-pair-risk-item span { font-size: var(--text-min); font-weight: 800; letter-spacing: .08em; }
.tj-pair-risk-item small { color: var(--tj-muted); font-size: var(--text-min); }
.tj-pair-risk-low { border-color: color-mix(in srgb, var(--tj-green) 34%, var(--tj-border)); background: color-mix(in srgb, var(--tj-green) 7%, var(--tj-panel)); }
.tj-pair-risk-low span { color: var(--tj-green); }
.tj-pair-risk-medium { border-color: color-mix(in srgb, var(--tj-amber) 50%, var(--tj-border)); background: color-mix(in srgb, var(--tj-amber) 9%, var(--tj-panel)); }
.tj-pair-risk-medium span { color: var(--tj-amber); }
.tj-pair-risk-high { border-color: color-mix(in srgb, var(--tj-red) 55%, var(--tj-border)); background: color-mix(in srgb, var(--tj-red) 10%, var(--tj-panel)); }
.tj-pair-risk-high span { color: var(--tj-red); }
.tj-pair-risk-unavailable { border-style: dashed; background: var(--tj-panel); }
.tj-pair-risk-unavailable span { color: var(--tj-muted); }
@media (max-width: 900px) { .tj-pair-risk-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
@media (max-width: 560px) { .tj-pair-risk-head { flex-direction: column; gap: 7px; }.tj-pair-risk-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); padding: 10px; }.tj-pair-risk-item { min-height: 62px; } }
.tj-news-day-block { margin-bottom: 16px; }
.tj-news-day-label { font-weight: 700; font-size: 0.90625rem; color: var(--tj-purple); margin-bottom: 6px; }
.tj-impact-dot { display: inline-block; width: 8px; height: 8px; border-radius: 50%; flex-shrink: 0; }
.tj-impact-dot-high { background: var(--tj-red); } .tj-impact-dot-medium { background: var(--tj-amber); } .tj-impact-dot-low { background: var(--tj-green); } .tj-impact-dot-holiday { background: var(--tj-blue); }
.tj-news-day-head { display: flex; align-items: center; gap: 8px; margin-bottom: 8px; flex-wrap: wrap; }
.tj-news-day-title { font-weight: 700; font-size: 0.90625rem; color: var(--tj-text); letter-spacing: 0.3px; }
.tj-daytag { font-size: var(--text-min); font-weight: 700; padding: 2px 7px; border-radius: 4px; letter-spacing: 0.5px; }
.tj-daytag-today { background: var(--tj-primary-muted); color: var(--tj-green); }
.tj-daytag-past { background: var(--tj-panel-alt); color: var(--tj-muted); }
.tj-news-day-count { margin-left: auto; font-size: 0.8125rem; color: var(--tj-muted); }
.tj-event-list { display: flex; flex-direction: column; }
.tj-event-row { display: flex; align-items: center; gap: 10px; padding: 8px 4px; border-bottom: 1px solid var(--tj-border); }
.tj-event-row-high { background:linear-gradient(90deg,color-mix(in srgb,var(--tj-red) 10%,transparent),transparent 68%); box-shadow:inset 3px 0 0 var(--tj-red); }.tj-event-row-medium { background:linear-gradient(90deg,color-mix(in srgb,var(--tj-amber) 10%,transparent),transparent 68%); box-shadow:inset 3px 0 0 var(--tj-amber); }.tj-event-row-low { background:linear-gradient(90deg,color-mix(in srgb,var(--tj-green) 9%,transparent),transparent 68%); box-shadow:inset 3px 0 0 var(--tj-green); }.tj-event-row-holiday { background:linear-gradient(90deg,color-mix(in srgb,var(--tj-blue) 9%,transparent),transparent 68%); box-shadow:inset 3px 0 0 var(--tj-blue); }
.tj-event-time { width: 66px; flex-shrink: 0; font-size: 0.875rem; color: var(--tj-muted); }
.tj-event-title { font-size: 0.9375rem; font-weight: 500; }
.tj-impactpill { font-size: var(--text-min); font-weight: 700; padding: 3px 8px; border-radius: 6px; flex-shrink: 0; }
.tj-impactpill-high { background: var(--color-surface-26); color: var(--tj-red); }
.tj-impactpill-medium { background: var(--color-surface-120); color: var(--tj-amber); }
.tj-impactpill-low { background: var(--tj-primary-muted); color: var(--tj-green); }
.tj-impactpill-holiday { background: var(--color-surface-24); color: var(--tj-blue); }

/* rules */
.tj-rule-list { display: flex; flex-direction: column; gap: 8px; }
.tj-rule-row { display: flex; align-items: center; gap: 10px; padding: 10px; background: var(--tj-panel-alt); border-radius: 8px; font-size: 0.9375rem; justify-content: space-between; }
.tj-rule-actions { display: inline-flex; align-items: center; gap: 4px; flex-shrink: 0; }

/* AAICOREFX workspace surfaces use the shared tokens above, so the same
   hierarchy carries cleanly through Light and Dark mode. */
.tj-panel, .tj-tlog-card, .tj-management-grid > .tj-panel { box-shadow: 0 10px 24px var(--color-shadow-121); }
.tj-panel { background: linear-gradient(150deg, color-mix(in srgb, var(--tj-panel) 98%, transparent), color-mix(in srgb, var(--tj-panel-alt) 46%, var(--tj-panel) 54%)); }.tj-management-grid .tj-rule-list, .tj-management-list { display: grid; gap: 7px; max-height: 430px; margin-top: 12px; overflow-x: hidden; overflow-y: auto; padding-right: 3px; }.tj-management-row-actions { display: inline-flex; align-items: center; gap: 3px; flex-shrink: 0; }.tj-management-default { padding: 3px 6px; border: 1px solid var(--tj-border); border-radius: 999px; color: var(--tj-muted); font-size: var(--text-min); font-style: normal; font-weight: 800; letter-spacing: .35px; }
/* Keep clipped journal surfaces opaque and their borders unanimated. Chrome can
   leave broad border-colored paint bands when these rounded layers transition. */
/* A non-interactive overlay restores mouse lighting without repainting borders
   or changing hit areas. It follows the whole row, including nested buttons. */
.tj-tlog-row { min-height: 58px; }
.tj-tradelog-stats > .tj-card, .tj-stat { position: relative; overflow: hidden; }
.tj-tradelog-stats > .tj-card::before, .tj-stat::before { content: ""; position: absolute; top: 0; left: 0; width: 26px; height: 2px; border-radius: 0 0 99px 0; background: var(--tj-green); opacity: .8; }
.tj-markup-status { display: inline-flex; align-items: center; border-radius: 999px; padding: 2px 7px; border: 1px solid var(--tj-border); font-size: var(--text-min); font-weight: 800; letter-spacing: .35px; text-transform: uppercase; vertical-align: 1px; }.tj-markup-status-planned { color: var(--tj-blue); background: color-mix(in srgb, var(--tj-blue) 12%, transparent); border-color: color-mix(in srgb, var(--tj-blue) 42%, var(--tj-border)); }.tj-markup-status-watching { color: var(--tj-amber); background: color-mix(in srgb, var(--tj-amber) 12%, transparent); border-color: color-mix(in srgb, var(--tj-amber) 42%, var(--tj-border)); }.tj-markup-status-executed { color: var(--tj-green); background: var(--tj-primary-muted); border-color: color-mix(in srgb, var(--tj-green) 45%, var(--tj-border)); }.tj-markup-status-passed, .tj-markup-status-not-executed { color: var(--tj-muted); background: var(--tj-panel-alt); }.tj-markup-pnl { display: grid; gap: 2px; min-width: 105px; text-align: right; }.tj-markup-pnl strong { font-variant-numeric: tabular-nums; }.tj-markup-pnl span { color: var(--tj-muted); font-size: var(--text-min); }.tj-linked-markup-trade { display: flex; justify-content: space-between; gap: 12px; padding: 10px; border: 1px solid var(--tj-border); border-radius: 8px; background: var(--tj-panel-alt); }.tj-linked-markup-trade > div { display: grid; gap: 3px; }.tj-linked-markup-trade span { font-size: 0.8125rem; color: var(--tj-muted); }.tj-linked-markup-trade > div:last-child { text-align: right; justify-items: end; }

/* Reference Markups list and expanded workspace. */
.tj-reference-markup-expanded { border-color: color-mix(in srgb, var(--tj-green) 67%, var(--tj-border)); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--tj-green) 13%, transparent); }
.tj-reference-markup-row { min-height: 58px; display: flex; align-items: center; justify-content: space-between; gap: 14px; padding: 10px 13px; cursor: pointer; }
.tj-markup-trade-button, .tj-markup-round-button { min-height: 30px; border: 1px solid var(--tj-border); background: color-mix(in srgb, var(--tj-panel-alt) 88%, transparent); color: var(--tj-muted); cursor: pointer; }
.tj-markup-round-button { width: 30px; height: 30px; display: inline-flex; align-items: center; justify-content: center; padding: 0; border-radius: 999px; }
.tj-markup-round-button:hover { color: var(--tj-text); }
.tj-markup-delete-button, .tj-icon-btn[title^="Delete"], .tj-icon-btn[title^="Remove"] { border: 1px solid color-mix(in srgb, var(--tj-red) 45%, var(--tj-border)); background: color-mix(in srgb, var(--tj-red) 10%, var(--tj-panel-alt)); color: var(--tj-red); }
.tj-markup-delete-button:hover, .tj-icon-btn[title^="Delete"]:hover, .tj-icon-btn[title^="Remove"]:hover { background: color-mix(in srgb, var(--tj-red) 17%, var(--tj-panel-alt)); color: var(--tj-red); }
.tj-reference-markup-detail, .tj-reference-trade-detail { display: grid; grid-template-rows: 0fr; overflow: hidden; border-top: 0 solid transparent; background: color-mix(in srgb, var(--tj-panel-alt) 48%, var(--tj-panel)); }
.tj-reference-markup-detail-open, .tj-reference-trade-detail-open { grid-template-rows: 1fr; border-top-width: 1px; border-top-color: var(--tj-border); }
.tj-reference-markup-detail-inner, .tj-reference-trade-detail-inner { min-height: 0; overflow: hidden; padding: 0 12px; opacity: 0; transform:none; transition: transform .2s cubic-bezier(.22,1,.36,1), opacity .16s ease; will-change:auto; }
.tj-reference-markup-detail-open .tj-reference-markup-detail-inner, .tj-reference-trade-detail-open .tj-reference-trade-detail-inner { padding: 12px; opacity: 1; transform:none; }
.tj-reference-detail-closing { pointer-events:none; }
.tj-reference-detail-closing .tj-reference-markup-detail-inner, .tj-reference-detail-closing .tj-reference-trade-detail-inner { opacity:0; transform:none; }
/* Dynamic-island disclosure motion: the card's space changes once, then all
   perceived motion stays on the compositor. This keeps the page and side rail
   free from per-frame layout work while the expanded details feel intentional. */
.tj-reference-markup-expanded, .tj-reference-tradelog-expanded { isolation:isolate; }
.tj-reference-markup-detail-open .tj-reference-markup-detail-inner, .tj-reference-trade-detail-open .tj-reference-trade-detail-inner { animation:tj-reference-island-in .28s cubic-bezier(.16,1,.3,1) both; }
.tj-reference-markup-detail-open .tj-reference-markup-detail-inner > *, .tj-reference-trade-detail-open .tj-reference-trade-detail-inner > * { animation:tj-reference-island-content-in .26s cubic-bezier(.16,1,.3,1) backwards; }
.tj-reference-markup-detail-open .tj-reference-markup-detail-inner > *:nth-child(2), .tj-reference-trade-detail-open .tj-reference-trade-detail-inner > *:nth-child(2) { animation-delay:.035s; }
.tj-reference-markup-detail-open .tj-reference-markup-detail-inner > *:nth-child(3), .tj-reference-trade-detail-open .tj-reference-trade-detail-inner > *:nth-child(3) { animation-delay:.07s; }
.tj-reference-detail-closing .tj-reference-markup-detail-inner, .tj-reference-detail-closing .tj-reference-trade-detail-inner { animation:tj-reference-island-out .18s cubic-bezier(.4,0,1,1) both; }
@keyframes tj-reference-island-in { from { opacity:.7; transform:none; } 65% { opacity:1; transform:none; } to { opacity:1; transform:none; } }
@keyframes tj-reference-island-content-in { from { opacity:0; transform:none; } to { opacity:1; transform:none; } }
@keyframes tj-reference-island-out { from { opacity:1; transform:none; } to { opacity:0; transform:none; } }
.tj-linked-markup-trade { min-height: 50px; padding: 8px; }
.tj-linked-markup-trade strong { font-size: 0.8125rem; }
.tj-linked-markup-trade span { font-size: var(--text-min); }
.tj-markup-chart-card-selected { border-color: var(--accent); background: color-mix(in srgb, var(--accent) 15%, var(--tj-panel-alt)); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--accent) 20%, transparent); }

/* Account control center */
.tj-settings-account-hero { display: grid; grid-template-columns: 74px minmax(0, 1fr); gap: 15px; padding: 17px; margin-bottom: 15px; border: 1px solid color-mix(in srgb, var(--tj-green) 28%, var(--tj-border)); border-radius: 22px; background: linear-gradient(130deg, color-mix(in srgb, var(--tj-green) 10%, var(--tj-panel-alt)), color-mix(in srgb, var(--tj-blue) 5%, var(--tj-panel-alt)) 78%); box-shadow: inset 0 1px 0 color-mix(in srgb, var(--tj-text) 3%, transparent); }
.tj-settings-account-hero.tj-settings-account-hero-no-avatar { grid-template-columns: minmax(0, 1fr); gap: 12px; }
.tj-settings-account-hero-no-avatar .tj-settings-hero-copy { padding: 2px 1px 4px; }.tj-settings-hero-copy { display: grid; align-content: center; gap: 5px; }.tj-settings-hero-copy > span { color: var(--tj-muted); font-size: var(--text-min); font-weight: 800; letter-spacing: 1.1px; }.tj-settings-hero-copy strong { font-size: 1.5525rem; letter-spacing: -.4px; }.tj-settings-hero-copy p { max-width: 560px; margin: 0; color: var(--tj-muted); font-size: 0.8125rem; line-height: 1.42; }
.tj-settings-section { border: 1px solid color-mix(in srgb, var(--tj-border) 78%, transparent); border-radius: 16px; background: color-mix(in srgb, var(--tj-panel-alt) 88%, transparent); margin: 12px 0; overflow: hidden; box-shadow: inset 0 1px 0 color-mix(in srgb, var(--tj-text) 2%, transparent); }
.tj-settings-section:not(.tj-settings-section-danger):nth-of-type(2n) { border-color: color-mix(in srgb, var(--tj-blue) 34%, var(--tj-border)); background: linear-gradient(118deg, color-mix(in srgb, var(--tj-blue) 10%, var(--tj-panel-alt)), color-mix(in srgb, var(--tj-panel-alt) 96%, transparent) 62%); }
.tj-settings-section:not(.tj-settings-section-danger):nth-of-type(3n) { border-color: color-mix(in srgb, var(--tj-purple) 35%, var(--tj-border)); background: linear-gradient(118deg, color-mix(in srgb, var(--tj-purple) 10%, var(--tj-panel-alt)), color-mix(in srgb, var(--tj-panel-alt) 96%, transparent) 62%); }
.tj-settings-section:not(.tj-settings-section-danger):nth-of-type(5n) { border-color: color-mix(in srgb, var(--tj-green) 37%, var(--tj-border)); background: linear-gradient(118deg, color-mix(in srgb, var(--tj-green) 10%, var(--tj-panel-alt)), color-mix(in srgb, var(--tj-panel-alt) 96%, transparent) 62%); }
.tj-settings-section:not(.tj-settings-section-danger):nth-of-type(7n) { border-color: color-mix(in srgb, var(--tj-amber) 40%, var(--tj-border)); background: linear-gradient(118deg, color-mix(in srgb, var(--tj-amber) 10%, var(--tj-panel-alt)), color-mix(in srgb, var(--tj-panel-alt) 96%, transparent) 62%); }
.tj-settings-section:not(.tj-settings-section-danger):nth-of-type(2n) .tj-settings-section-title > i { border-color: color-mix(in srgb, var(--tj-blue) 34%, var(--tj-border)); background: color-mix(in srgb, var(--tj-blue) 10%, transparent); color: var(--tj-blue); }
.tj-settings-section:not(.tj-settings-section-danger):nth-of-type(3n) .tj-settings-section-title > i { border-color: color-mix(in srgb, var(--tj-purple) 34%, var(--tj-border)); background: color-mix(in srgb, var(--tj-purple) 10%, transparent); color: var(--tj-purple); }
.tj-settings-section:not(.tj-settings-section-danger):nth-of-type(5n) .tj-settings-section-title > i { border-color: color-mix(in srgb, var(--tj-green) 34%, var(--tj-border)); background: color-mix(in srgb, var(--tj-green) 10%, transparent); color: var(--tj-green); }
.tj-settings-section:not(.tj-settings-section-danger):nth-of-type(7n) .tj-settings-section-title > i { border-color: color-mix(in srgb, var(--tj-amber) 38%, var(--tj-border)); background: color-mix(in srgb, var(--tj-amber) 10%, transparent); color: var(--tj-amber); }
.tj-settings-section-head { width: 100%; display: flex; align-items: center; justify-content: space-between; gap: 12px; border: none; background: none; color: var(--tj-text); padding: 15px 16px; text-align: left; cursor: pointer; font: inherit; }.tj-settings-section-head:hover { background: color-mix(in srgb, var(--tj-panel) 42%, transparent); }
.tj-settings-section-title { min-width: 0; display: flex; align-items: center; gap: 11px; }.tj-settings-section-title > i { width: 32px; height: 32px; flex: 0 0 32px; display: grid; place-items: center; border: 1px solid color-mix(in srgb, var(--tj-border) 78%, transparent); border-radius: 11px; color: var(--tj-muted); font-style: normal; }.tj-settings-section-title > span { min-width: 0; display: grid; gap: 3px; }.tj-settings-section-head small { color: var(--tj-muted); font-size: 0.8125rem; font-weight: 400; }.tj-settings-section-head svg { transition: transform .16s ease; color: var(--tj-muted); }.tj-settings-section-end { display: inline-flex; align-items: center; gap: 9px; flex-shrink: 0; }.tj-settings-section-end em { max-width: 140px; overflow: hidden; padding: 4px 9px; border: 1px solid var(--tj-border); border-radius: 999px; color: var(--tj-muted); font-size: var(--text-min); font-style: normal; font-weight: 700; text-overflow: ellipsis; white-space: nowrap; }.tj-settings-section-end em.tj-status-warn { border-color: color-mix(in srgb,var(--tj-amber) 45%,var(--tj-border)); color: var(--tj-amber); background: color-mix(in srgb,var(--tj-amber) 10%,transparent); }.tj-settings-section-end em.tj-status-soft { border-color: color-mix(in srgb,var(--tj-accent) 45%,var(--tj-border)); color: color-mix(in srgb,var(--tj-accent) 72%,var(--tj-text)); background: color-mix(in srgb,var(--tj-accent) 10%,transparent); }
.tj-settings-section-body { border-top: 1px solid color-mix(in srgb, var(--tj-border) 72%, transparent); padding: 16px; }.tj-settings-section-body .tj-field:last-child { margin-bottom: 0; }.tj-settings-hint { font-size: 0.8125rem; line-height: 1.4; margin-top: 5px; }
.tj-root .tj-modal.tj-modal-wide.tj-account-settings-hub-modal { width:min(880px,calc(100vw - 40px)); height:min(920px,calc(100dvh - 40px)); max-height:calc(100dvh - 40px); display:flex; flex-direction:column; overflow:hidden; }
.tj-root .tj-account-settings-hub-modal .tj-modal-body { padding:0; display:flex; flex-direction:column; min-height:0; flex:1; overflow:hidden; }
.tj-account-settings-hub-modal .tj-modal-head, .tj-account-settings-hub-modal .tj-settings-account-hero, .tj-account-settings-hub-modal .tj-settings-hub-footer { flex-shrink:0; }
.tj-account-settings-hub-modal .tj-settings-account-hero { display:flex; align-items:center; justify-content:space-between; gap:24px; margin:0; padding:20px 24px; border:0; border-bottom:1px solid var(--tj-border); border-radius:0; background:color-mix(in srgb,var(--tj-accent) 5%,var(--tj-panel)); }
.tj-settings-workspace-summary { display:flex; gap:28px; flex-shrink:0; }
.tj-settings-workspace-summary>div { display:grid; gap:6px; text-align:center; }
.tj-settings-workspace-summary small { color:var(--tj-muted); font-size:var(--text-min); letter-spacing:.8px; font-weight:800; }
.tj-settings-workspace-summary strong { font-size:1rem; font-variant-numeric:tabular-nums; }
.tj-settings-hub-content { min-width:0; min-height:0; overflow-y:auto; padding:20px 24px; }
.tj-settings-hub-content [hidden] { display:none; }
.tj-account-settings-hub-modal .tj-settings-section { margin:0 0 14px; border-color:var(--tj-border); border-radius:12px; background:var(--tj-panel-alt); }
.tj-account-settings-hub-modal .tj-settings-section:not(.tj-settings-section-danger) { border-color:var(--tj-border); background:var(--tj-panel-alt); }
.tj-account-settings-hub-modal .tj-settings-section:not(.tj-settings-section-danger) .tj-settings-section-title>i { color:var(--tj-accent); border-color:color-mix(in srgb,var(--tj-accent) 25%,var(--tj-border)); background:color-mix(in srgb,var(--tj-accent) 7%,transparent); }
.tj-account-settings-hub-modal .tj-account-details-grid, .tj-account-settings-hub-modal .tj-settings-linked-grid { grid-template-columns:repeat(2,minmax(0,1fr)); }
.tj-account-settings-hub-modal .tj-settings-hub-footer { position:sticky; bottom:0; margin:0; padding:14px 24px; border-top:1px solid var(--tj-border); background:var(--tj-panel); z-index:2; }
.tj-settings-hub-footer>span { margin-right:auto; color:var(--tj-muted); font-size:var(--text-min); }
@media(max-width:700px) {
 .tj-account-settings-hub-modal .tj-settings-account-hero { flex-direction:column; align-items:stretch; gap:16px; padding:16px; }
 .tj-settings-workspace-summary { justify-content:space-between; gap:12px; }
 .tj-settings-hub-content { padding:16px; }
 .tj-settings-hub-footer>span { display:none; }
}
@media(max-width:420px) { .tj-account-settings-hub-modal .tj-account-details-grid, .tj-account-settings-hub-modal .tj-settings-linked-grid { grid-template-columns:1fr; } }
.tj-root .tj-modal.tj-modal-wide.tj-profile-studio-modal { width:min(880px,calc(100vw - 40px)); height:min(920px,calc(100dvh - 40px)); max-height:calc(100dvh - 40px); display:flex; flex-direction:column; overflow:hidden; }
.tj-root .tj-profile-studio-modal .tj-modal-body { padding:0; min-height:0; flex:1; display:flex; flex-direction:column; overflow:hidden; }
.tj-profile-studio-modal .tj-modal-head { flex-shrink:0; }
.tj-profile-studio-modal .tj-personal-profile-card { margin:0; padding:24px; border:0; border-bottom:1px solid var(--tj-border); border-radius:0; box-shadow:none; flex-shrink:0; background:linear-gradient(110deg,color-mix(in srgb,var(--tj-accent) 10%,var(--tj-panel)),var(--tj-panel) 75%); }
.tj-profile-studio-modal .tj-personal-profile-avatar { width:78px; height:78px; border-radius:50%; border:2px solid color-mix(in srgb,var(--tj-accent) 50%,var(--tj-border)); }
.tj-profile-studio-modal .tj-profile-reference-head { gap:18px; }
.tj-profile-studio-modal .tj-profile-reference-identity strong { font-size:1.45rem; letter-spacing:-.4px; }
.tj-profile-studio-modal .tj-profile-reference-identity>span { font-size:.8rem; }
.tj-profile-studio-modal .tj-profile-reference-stats { gap:18px; }
.tj-profile-studio-modal .tj-profile-reference-stats>div { min-width:100px; border-left:0; padding-left:0; }
.tj-profile-studio-modal .tj-profile-reference-edit { border:1px solid var(--tj-border); border-radius:99px; padding:8px 12px; }
.tj-profile-studio { display:flex; flex-direction:column; flex:1; min-height:0; }
.tj-profile-studio-scroll { min-height:0; flex:1; overflow-y:auto; padding:20px 24px; }
.tj-profile-studio-modal .tj-personal-appearance-card { padding:18px; border-radius:12px; background:var(--tj-panel-alt); box-shadow:none; margin:0 0 14px; }
.tj-profile-studio-modal .tj-personal-section-title { margin-bottom:16px; }
.tj-profile-studio-modal .tj-theme-choice-three { gap:12px; }
.tj-profile-studio-modal .tj-theme-choice-three button { min-height:66px; border-radius:10px; }
.tj-profile-studio-modal .tj-accent-row-twelve { display:grid; grid-template-columns:repeat(6,minmax(0,1fr)); gap:10px; }
.tj-profile-studio-modal .tj-accent-option { width:auto; display:flex; flex-direction:column; gap:7px; align-items:center; padding:10px 5px; border-radius:10px; }
.tj-profile-studio-modal .tj-accent-option i { width:24px; height:24px; border-radius:50%; }
.tj-profile-studio-modal .tj-profile-account-security-options { grid-template-columns:1fr 1fr; }
.tj-profile-studio-modal .tj-profile-account-email,.tj-profile-studio-modal .tj-profile-danger { min-height:100px; }
.tj-profile-studio-modal .tj-profile-studio-footer { margin:0; padding:14px 24px; border-top:1px solid var(--tj-border); flex-shrink:0; background:var(--tj-panel); }
@media(max-width:650px) {
 .tj-profile-studio-modal .tj-personal-profile-card { padding:16px; }
 .tj-profile-studio-modal .tj-profile-reference-head { flex-wrap:wrap; gap:12px; }
 .tj-profile-studio-modal .tj-profile-reference-stats { width:100%; order:3; justify-content:space-between; }
 .tj-profile-studio-modal .tj-profile-reference-identity { flex:1; }
 .tj-profile-studio-modal .tj-profile-reference-identity strong { font-size:1.15rem; }
 .tj-profile-studio-modal .tj-personal-profile-avatar { width:58px; height:58px; }
 .tj-profile-studio-scroll { padding:14px; }
 .tj-profile-studio-modal .tj-accent-row-twelve { grid-template-columns:repeat(4,minmax(0,1fr)); }
 .tj-profile-studio-modal .tj-regional-fields,.tj-profile-studio-modal .tj-profile-account-security-options { grid-template-columns:1fr; }
}
.tj-root .tj-modal.tj-modal-wide.tj-entry-composer-modal { width:min(880px,calc(100vw - 40px)); height:min(780px,calc(100dvh - 40px)); max-height:calc(100dvh - 40px); display:flex; flex-direction:column; overflow:hidden; }
.tj-root .tj-entry-composer-modal .tj-modal-body { padding:0; display:flex; flex-direction:column; min-height:0; flex:1; overflow:hidden; }
.tj-entry-composer-modal .tj-modal-head { flex-shrink:0; }
.tj-entry-identity { display:grid; grid-template-columns:1.3fr 1fr 1fr; gap:20px; padding:20px 24px; border-bottom:1px solid var(--tj-border); background:color-mix(in srgb,var(--tj-accent) 5%,var(--tj-panel)); flex-shrink:0; }
.tj-entry-identity>div { display:grid; gap:6px; min-width:0; }
.tj-entry-identity>div+div { border-left:1px solid var(--tj-border); padding-left:24px; }
.tj-entry-identity small { font-size:var(--text-min); font-weight:800; letter-spacing:1px; color:var(--tj-muted); }
.tj-entry-identity strong { font-size:1.15rem; }
.tj-entry-composer { display:flex; flex-direction:column; flex:1; min-height:0; }
.tj-entry-composer-tabs { display:flex; gap:6px; padding:12px 24px; border-bottom:1px solid var(--tj-border); flex-shrink:0; }
.tj-entry-composer-tabs button { display:flex; align-items:center; justify-content:center; gap:10px; flex:1; padding:10px; border:1px solid transparent; border-radius:10px; background:transparent; color:var(--tj-muted); font:inherit; font-size:.85rem; font-weight:700; cursor:pointer; }
.tj-entry-composer-tabs i { font-style:normal; font-size:var(--text-min); opacity:.7; }
.tj-entry-composer-tabs button[aria-selected=true] { color:var(--tj-accent); background:var(--tj-sel-fill); }
.tj-entry-composer-scroll { flex:1; min-height:0; overflow-y:auto; padding:20px 24px; }
.tj-entry-composer-scroll [hidden] { display:none; }
.tj-entry-composer-modal .tj-section-label { margin:16px 0 12px; padding-bottom:10px; border-bottom:1px solid var(--tj-border); color:var(--tj-text); font-size:.8rem; letter-spacing:.4px; }
.tj-entry-composer-modal .tj-section-label:first-child { margin-top:0; }
.tj-root .tj-modal.tj-entry-composer-modal .tj-grid4 { grid-template-columns:repeat(4,minmax(0,1fr)); gap:12px; }
.tj-entry-composer-modal .tj-input { border-radius:9px; }
.tj-entry-composer-modal .tj-field-label { font-size:var(--text-min); }
.tj-entry-composer-modal .tj-position-suggestion { margin:0 0 18px; padding:14px 16px; border-radius:12px; }
.tj-entry-composer-modal .tj-markup-section { border:1px solid var(--tj-border); border-radius:12px; padding:16px; margin:0 0 14px; background:var(--tj-panel-alt); }
.tj-root .tj-modal.tj-markup-composer-modal .tj-markup-meta-row { grid-template-columns:repeat(3,minmax(0,1fr)); gap:14px; }
.tj-entry-composer-modal .tj-markup-pair-row { gap:14px; }
.tj-entry-composer-modal .tj-markup-session-review { border:1px solid var(--tj-border); border-radius:12px; padding:14px; }
.tj-entry-composer-modal .tj-trade-image-sessions>div { border:1px solid var(--tj-border); border-radius:12px; padding:14px; background:var(--tj-panel-alt); }
.tj-entry-composer-modal .tj-entry-composer-footer { padding:14px 24px; margin:0; flex-shrink:0; border-top:1px solid var(--tj-border); background:var(--tj-panel); }
@media(max-width:700px) {
 .tj-root .tj-modal.tj-entry-composer-modal .tj-grid4 { grid-template-columns:repeat(2,minmax(0,1fr)); }
 .tj-entry-identity { padding:16px; gap:12px; }
 .tj-entry-identity>div+div { padding-left:12px; }
 .tj-entry-identity strong { font-size:.9rem; }
 .tj-entry-composer-tabs { padding:10px 14px; }
 .tj-entry-composer-scroll { padding:16px; }
 .tj-root .tj-modal.tj-markup-composer-modal .tj-markup-meta-row { grid-template-columns:1fr; }
}
@media(max-width:420px) { .tj-root .tj-modal.tj-entry-composer-modal .tj-grid4 { grid-template-columns:1fr; } }
.tj-settings-info-grid, .tj-settings-reset-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 9px; margin-top: 10px; }
.tj-settings-info-grid > div, .tj-settings-reset-grid > div, .tj-settings-info-block { min-width: 0; display: grid; gap: 5px; padding: 11px; border: 1px solid var(--tj-border); border-radius: 10px; background: color-mix(in srgb, var(--tj-purple) 7%, var(--tj-panel)); }
.tj-settings-reset-grid > div { background: var(--tj-panel); }.tj-settings-info-grid small, .tj-settings-reset-grid small, .tj-settings-info-block small { color: var(--tj-muted); font-size: var(--text-min); font-weight: 800; letter-spacing: .85px; }.tj-settings-info-grid span, .tj-settings-reset-grid span, .tj-settings-info-block span { color: var(--tj-muted); font-size: var(--text-min); line-height: 1.4; }.tj-settings-reset-grid strong { font-size: 0.875rem; }
.tj-settings-switch-row { display: flex; align-items: center; gap: 10px; margin-bottom: 13px; cursor: pointer; }.tj-settings-switch-row > span { display: grid; gap: 3px; }.tj-settings-switch-row strong { font-size: 0.8125rem; }.tj-settings-switch-row small { color: var(--tj-muted); font-size: var(--text-min); }.tj-settings-switch { position: relative; width: 38px; height: 22px; flex: 0 0 38px; padding: 0; border: 1px solid var(--tj-border); border-radius: 99px; background: var(--tj-panel); cursor: pointer; }.tj-settings-switch i { position: absolute; top: 3px; left: 3px; width: 14px; height: 14px; border-radius: 50%; background: var(--tj-muted); transition: transform .16s ease, background .16s ease; }.tj-settings-switch-on { border-color: color-mix(in srgb, var(--accent) 55%, var(--tj-border)); background: color-mix(in srgb, var(--accent) 17%, var(--tj-panel)); }.tj-settings-switch-on i { background: var(--accent); transform: translateX(16px); }.tj-settings-section-body input:disabled, .tj-settings-section-body select:disabled { opacity: .46; cursor: not-allowed; }.tj-balance-target-picks { display:flex; flex-wrap:wrap; gap:8px; }.tj-balance-target-picks label { display:inline-flex; align-items:center; gap:7px; min-height:34px; padding:6px 9px; border:1px solid var(--tj-border); border-radius:8px; color:var(--tj-text); background:var(--tj-panel); font-size:.8125rem; cursor:pointer; }.tj-balance-target-picks input { accent-color:var(--tj-accent); }
.tj-settings-section-danger { border-color: color-mix(in srgb, var(--tj-red) 48%, var(--tj-border)); background: color-mix(in srgb, var(--tj-red) 5%, var(--tj-panel-alt)); }.tj-settings-section-danger .tj-settings-section-head strong, .tj-settings-section-danger .tj-settings-section-title > i { color: var(--tj-red); }.tj-settings-section-danger .tj-settings-section-title > i { border-color: color-mix(in srgb, var(--tj-red) 36%, var(--tj-border)); background: color-mix(in srgb, var(--tj-red) 9%, transparent); }.tj-btn-danger-outline { display: inline-flex; align-items: center; justify-content: center; gap: 6px; flex-shrink: 0; padding: 9px 13px; border: 1px solid color-mix(in srgb, var(--tj-red) 58%, var(--tj-border)); border-radius: 99px; background: color-mix(in srgb, var(--tj-red) 4%, transparent); color: var(--tj-red); font: inherit; font-size: 0.8125rem; font-weight: 700; cursor: pointer; }.tj-btn-danger-outline:hover { background: color-mix(in srgb, var(--tj-red) 13%, transparent); }
.tj-settings-section-account { border-color:color-mix(in srgb,var(--tj-accent) 56%,var(--tj-border)); background:linear-gradient(110deg,color-mix(in srgb,var(--tj-accent) 15%,var(--tj-panel-alt)),var(--tj-panel-alt) 72%); }.tj-settings-section-account .tj-settings-section-title > i { color:var(--tj-accent); border-color:color-mix(in srgb,var(--tj-accent) 45%,var(--tj-border)); background:color-mix(in srgb,var(--tj-accent) 13%,transparent); }
.tj-account-target-result { margin-top:14px; }.tj-account-target-result > strong { display:block; margin-bottom:8px; color:var(--tj-accent); font-size:.8125rem; }

/* Shared card and overflow guardrails. */
.tj-management-list-toggle { width:100%; min-height:34px; display:flex; align-items:center; justify-content:center; gap:6px; margin-top:12px; border:1px solid color-mix(in srgb,var(--tj-green) 35%,var(--tj-border)); border-radius:9px; background:color-mix(in srgb,var(--tj-green) 8%,var(--tj-panel-alt)); color:var(--tj-green); font:inherit; font-size:var(--text-min); font-weight:800; cursor:pointer; }.tj-management-list-toggle:hover { background:color-mix(in srgb,var(--tj-green) 14%,var(--tj-panel-alt)); }.tj-management-reveal-list { animation:tj-reference-island-in .2s ease both; }
.tj-content > *, .tj-modal-body > *, .tj-card, .tj-panel, .tj-topbar-left, .tj-page-intro > *, .tj-settings-section-title > span { min-width: 0; }
.tj-page-title { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.tj-theme-nav { width: 38px; min-height: 38px; justify-content: center; margin: 7px 0 0 4px; padding: 0; border: none; border-radius: 10px; background: transparent; box-shadow: none; }.tj-theme-nav:hover { background: transparent; color: var(--tj-text); box-shadow: none; }.tj-theme-nav:hover svg { filter: brightness(1.15); }
::view-transition-group(root) { animation-duration: .54s; }
::view-transition-old(root) { z-index: 1; animation: none; mix-blend-mode: normal; }
::view-transition-new(root) { z-index: 2; animation: tj-theme-sweep .54s cubic-bezier(.65,0,.35,1) both; mix-blend-mode: normal; }
@keyframes tj-theme-sweep { from { clip-path: inset(0 100% 0 0); } to { clip-path: inset(0 0 0 0); } }
@media (prefers-reduced-motion: reduce) { ::view-transition-group(root), ::view-transition-old(root), ::view-transition-new(root) { animation-duration: .01ms !important; } }
.tj-sidebar-collapsed .tj-theme-nav { width:46px; min-height:42px; margin:0; padding:9px; }.tj-sidebar-collapsed .tj-sync-nav { margin-top:0; }
.tj-sync-nav { margin-top: 3px; color: var(--tj-muted); }.tj-sync-nav svg { color: var(--tj-muted); }.tj-sync-nav:disabled { opacity: .62; cursor: wait; }@keyframes tj-sync-spin { to { transform: rotate(360deg); } }.tj-btn-small { font-size: 0.8125rem; min-height: 28px; padding: 5px 9px; }
.tj-theme-choice { min-height: 62px; display: grid; align-content: center; gap: 3px; text-align: left; }.tj-theme-choice span { font-size: 0.9375rem; }.tj-theme-choice small { color: var(--tj-muted); font-size: var(--text-min); font-weight: 500; }.tj-theme-choice.tj-chip-active small { color: color-mix(in srgb, var(--tj-green) 76%, var(--tj-muted)); }
.tj-personal-profile-card, .tj-personal-appearance-card { overflow: hidden; margin-bottom: 12px; padding: 16px; border: 1px solid var(--tj-border); border-radius: 14px; background: linear-gradient(145deg, color-mix(in srgb, var(--tj-green) 7%, var(--tj-panel-alt)), var(--tj-panel-alt) 72%); }.tj-personal-profile-card { overflow: visible; }
.tj-profile-account-security { position: relative; z-index: 3; overflow: visible; }.tj-profile-account-security-options { position: relative; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 9px; margin-top: 15px; isolation: isolate; }.tj-profile-account-email, .tj-profile-account-security-options .tj-profile-danger { position: relative; min-width: 0; height: 38px; padding: 0; border: 0; background: transparent; }.tj-profile-account-email .tj-btn-outline, .tj-profile-account-security-options .tj-profile-danger > .tj-danger-button { width: 100%; min-height: 38px; margin: 0; justify-content: flex-start; padding: 8px 12px; border-radius: 8px; }.tj-profile-account-email .tj-password-editor, .tj-profile-account-security-options .tj-profile-danger-confirm { position: absolute; top: calc(100% + 8px); left: 0; z-index: 8; width: 100%; margin: 0; box-shadow: 0 14px 28px color-mix(in srgb, var(--tj-panel) 65%, transparent); }
.tj-profile-reference-head { display: flex; align-items: center; gap: 14px; min-height: 70px; }.tj-profile-reference-identity { min-width: 0; display: grid; gap: 5px; }.tj-profile-reference-identity > div { display: flex; align-items: center; gap: 8px; }.tj-profile-reference-identity strong { overflow: hidden; font-size: 1rem; text-overflow: ellipsis; white-space: nowrap; }.tj-profile-name-input { width: min(190px, 38vw); min-height: 30px; padding: 4px 8px; border: 1px solid color-mix(in srgb, var(--tj-green) 60%, var(--tj-border)); border-radius: 7px; outline: none; background: var(--tj-input-bg); color: var(--tj-text); font: inherit; font-size: 1rem; font-weight: 700; }.tj-profile-reference-identity em { padding: 3px 7px; border-radius: 999px; background: color-mix(in srgb, var(--tj-green) 13%, transparent); color: var(--tj-green); font-size: var(--text-min); font-style: normal; font-weight: 800; }.tj-profile-reference-identity > span { overflow: hidden; color: var(--tj-muted); font-size: var(--text-min); text-overflow: ellipsis; white-space: nowrap; }.tj-profile-reference-stats { display: flex; align-items: center; gap: 18px; margin-left: auto; }.tj-profile-reference-stats > div { min-width: 84px; display: grid; gap: 4px; padding-left: 18px; border-left: 1px solid var(--tj-border); }.tj-profile-reference-stats small { color: var(--tj-muted); font-size: var(--text-min); font-weight: 800; letter-spacing: .65px; }.tj-profile-reference-stats strong { font-size: var(--text-min); white-space: nowrap; }.tj-profile-reference-edit { display: inline-flex; align-items: center; gap: 6px; padding: 6px 8px; border: 0; background: transparent; color: var(--tj-muted); font: inherit; font-size: var(--text-min); cursor: pointer; }.tj-profile-reference-edit:hover { color: var(--tj-accent); }.tj-profile-modal:not(.tj-profile-modal-editing) .tj-personal-profile-summary-head, .tj-profile-modal:not(.tj-profile-modal-editing) .tj-profile-summary-grid, .tj-profile-modal:not(.tj-profile-modal-editing) .tj-personal-appearance-card, .tj-profile-modal:not(.tj-profile-modal-editing) .tj-modal-actions { display: none; }
.tj-personal-profile-heading, .tj-personal-section-title { display: flex; align-items: flex-start; justify-content: space-between; gap: 14px; }.tj-personal-profile-heading > div, .tj-personal-section-title > div { display: grid; gap: 4px; }.tj-personal-profile-heading p, .tj-personal-section-title span { margin: 0; color: var(--tj-muted); font-size: 0.8125rem; line-height: 1.4; }.tj-personal-profile-heading > em, .tj-personal-section-title > em { max-width: 250px; overflow: hidden; padding: 4px 9px; border: 1px solid var(--tj-border); border-radius: 999px; color: var(--tj-muted); font-size: var(--text-min); font-style: normal; text-overflow: ellipsis; white-space: nowrap; }.tj-profile-avatar-tools { position: relative; width: 78px; height: 78px; flex: 0 0 78px; }.tj-personal-profile-avatar { position: relative; width: 78px; height: 78px; padding: 0; border: 1px solid color-mix(in srgb, var(--tj-green) 50%, var(--tj-border)); border-radius: 50%; background: var(--tj-green); color: var(--color-white); font: inherit; font-size: 1.5525rem; font-weight: 800; cursor: pointer; }.tj-personal-profile-avatar img { width: 100%; height: 100%; display: block; object-fit: cover; border-radius: inherit; }.tj-profile-avatar-tool { position: absolute; right: -5px; bottom: -5px; display: grid; place-items: center; width: 27px; height: 27px; padding: 0; border: 2px solid var(--tj-panel-alt); border-radius: 50%; background: var(--tj-green); color: var(--tj-primary-contrast); cursor: pointer; box-shadow: 0 4px 10px color-mix(in srgb, var(--tj-panel) 60%, transparent); }.tj-profile-avatar-tool:hover { filter: brightness(1.12); transform: scale(1.05); }.tj-personal-profile-avatar i { position: absolute; right: -2px; bottom: 0; display: grid; place-items: center; width: 25px; height: 25px; border: 2px solid var(--tj-panel-alt); border-radius: 50%; background: var(--tj-green); color: var(--color-white); }
.tj-personal-profile-fields { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }.tj-personal-profile-fields .tj-field { margin-bottom: 0; }.tj-personal-profile-fields input:read-only { color: var(--tj-muted); background: color-mix(in srgb, var(--tj-input-bg) 72%, var(--tj-panel)); cursor: not-allowed; }.tj-danger-button { justify-content:center; min-height:34px; padding:7px 10px; border:1px solid color-mix(in srgb,var(--tj-red) 75%,var(--tj-border)); border-radius:8px; background:color-mix(in srgb,var(--tj-red) 12%,var(--tj-panel)); color:var(--tj-red); font:inherit; font-size:.8rem; font-weight:800; cursor:pointer; }.tj-danger-button:disabled { opacity:.55; cursor:not-allowed; }.tj-profile-danger-confirm > div, .tj-password-actions { display:flex; justify-content:flex-end; gap:7px; }
.tj-regional-fields { grid-template-columns: repeat(2,minmax(0,1fr)); }.tj-password-editor { display: grid; gap: 7px; margin-top: 8px; padding: 10px; border: 1px solid var(--tj-border); border-radius: 10px; background: var(--tj-panel); }.tj-password-editor > span { font-size: var(--text-min); line-height: 1.35; }.tj-password-editor .tj-btn-small { justify-self: start; }.tj-password-actions .tj-btn-small { justify-self: auto; }
.tj-personal-section-title { margin-bottom: 13px; }.tj-personal-section-title strong { font-size: 1.0125rem; }.tj-personal-appearance-card .tj-theme-choice { padding: 12px 14px; border: 1px solid var(--tj-border); border-radius: 11px; background: var(--tj-panel); color: var(--tj-text); font-family: var(--font-sans); cursor: pointer; }

/* Dashboard inspired by the referenced workflow, with AAICOREFX data. */
.tj-reference-dashboard { display: grid; gap: 14px; }

/* Dashboard card accents mirror the colored depth used by the guardrail deck. */
.tj-challenge-dashboard-progress { display:grid; gap:6px; margin-top:4px; padding-top:7px; border-top:1px solid var(--tj-border); }.tj-challenge-dashboard-progress > div { display:flex; align-items:baseline; justify-content:space-between; gap:8px; }.tj-challenge-dashboard-progress span { color:var(--tj-muted); font-size:var(--text-min); font-weight:800; letter-spacing:.65px; }.tj-challenge-dashboard-progress strong { font-size:.9rem; font-variant-numeric:tabular-nums; }.tj-challenge-dashboard-progress > i { display:block; height:5px; overflow:hidden; border-radius:99px; background:var(--tj-panel-alt); }.tj-challenge-dashboard-progress > i > b { display:block; height:100%; border-radius:inherit; background:var(--tj-red); }.tj-challenge-dashboard-middle > i > b { background:var(--tj-blue); }.tj-challenge-dashboard-finish > i > b { background:var(--color-surface-124); }

/* Dense Trade Log layout follows the same reference hierarchy while retaining
   AAICOREFX review status, automatic rating and linked-markup data. */
.tj-tradelog-reference-summary { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 0; overflow: hidden; margin-bottom: 14px; border: 1px solid var(--tj-border); border-radius: 14px; background: var(--tj-panel); }.tj-tradelog-reference-summary > div { min-width: 0; padding: 12px 14px; border-right: 1px solid var(--tj-border); border-bottom: 1px solid var(--tj-border); background: var(--tj-panel); display: grid; gap: 3px; }.tj-tradelog-reference-summary > div:nth-child(5n) { border-right: 0; }.tj-tradelog-reference-summary > div:nth-child(n + 6) { border-bottom: 0; }.tj-tradelog-reference-summary span { color: var(--tj-muted); font-size: var(--text-min); font-weight: 800; letter-spacing: .6px; text-transform: uppercase; }.tj-tradelog-reference-summary strong { overflow: hidden; font-size: 1.08rem; font-variant-numeric: tabular-nums; text-overflow: ellipsis; white-space: nowrap; }.tj-tradelog-reference-summary small { overflow: hidden; color: var(--tj-muted); font-size: var(--text-min); text-overflow: ellipsis; white-space: nowrap; }.tj-reference-delete { color: var(--tj-red); border-color: color-mix(in srgb, var(--tj-red) 40%, var(--tj-border)); background: color-mix(in srgb, var(--tj-red) 9%, transparent); }.tj-reference-trade-detail-summary { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px; margin-bottom: 13px; }.tj-reference-trade-detail-summary > div { padding: 9px; border: 1px solid var(--tj-border); border-radius: 8px; background: var(--tj-panel); display: grid; gap: 4px; }.tj-reference-trade-detail-summary span { color: var(--tj-muted); font-size: var(--text-min); font-weight: 800; letter-spacing: .5px; }.tj-reference-trade-detail-summary strong { overflow: hidden; font-size: 0.875rem; font-variant-numeric: tabular-nums; text-overflow: ellipsis; white-space: nowrap; }
.tj-tradelog-card-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); align-items: start; gap: 14px; }
.tj-reference-trade-main-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.tj-reference-trade-brief, .tj-reference-trade-markup, .tj-reference-journal-detail { min-width: 0; padding: 10px; border: 1px solid var(--tj-border); border-radius: 11px; background: var(--tj-panel); }
.tj-reference-trade-section-head { min-height: 24px; display: flex; align-items: center; justify-content: space-between; gap: 8px; color: var(--tj-muted); font-size: var(--text-min); }
.tj-reference-trade-section-head > div { display: flex; justify-content: flex-end; gap: 4px; flex-wrap: wrap; }
.tj-reference-trade-section-head em { padding: 2px 5px; border-radius: 4px; background: var(--tj-panel-alt); color: var(--tj-muted); font-size: var(--text-min); font-style: normal; font-weight: 700; }
.tj-reference-trade-section-head small { font-size: var(--text-min); }
.tj-reference-trade-brief-rows { display: grid; margin-top: 4px; }
.tj-reference-trade-brief-rows > div { display: grid; grid-template-columns: 92px minmax(0, 1fr); gap: 10px; align-items: center; padding: 7px 0; border-top: 1px solid var(--tj-border); }
.tj-reference-trade-brief-rows span, .tj-reference-markup-shots-head span { color: var(--tj-muted); font-size: var(--text-min); font-weight: 700; letter-spacing: .55px; }
.tj-reference-trade-brief-rows strong { font-size: 0.8125rem; line-height: 1.3; }
.tj-reference-trade-note { min-height: 28px; padding-top: 9px; margin-top: 2px; border-top: 1px solid var(--tj-border); color: var(--tj-muted); font-size: 0.8125rem; }
.tj-reference-markup-shots { display: flex; gap: 8px; margin-top: 7px; overflow-x: auto; padding-bottom: 2px; }
.tj-reference-markup-shots .tj-image-preview { width: 92px; height: 66px; flex: 0 0 92px; border-color: color-mix(in srgb, var(--tj-green) 35%, var(--tj-border)); background: color-mix(in srgb, var(--tj-green) 8%, var(--tj-panel-alt)); }
.tj-reference-trade-empty { min-height: 54px; display: flex; align-items: center; color: var(--tj-muted); font-size: var(--text-min); }
.tj-reference-markup-shots .tj-image-preview-selected, .tj-reference-trade-screens .tj-image-preview-selected { border-color: var(--accent); background: color-mix(in srgb, var(--accent) 15%, var(--tj-panel-alt)); box-shadow: 0 0 0 1px color-mix(in srgb, var(--accent) 35%, transparent); }

/* Analytics workspace — uses the same theme and Forest Green tokens as the
   rest of the journal, including every chart and performance surface. */
.tj-analytics-workspace { display: grid; gap: 14px; }
.tj-analytics-workspace > .tj-view-transition { display:grid; gap:16px; }
.tj-analytics-deck { min-height: 90px; display: grid; grid-template-columns: minmax(260px, 1fr) auto minmax(140px, 1fr); align-items: center; gap: 18px; padding: 14px 16px; border-radius: 16px; background: linear-gradient(100deg, color-mix(in srgb, var(--tj-green) 7%, var(--tj-panel)), var(--tj-panel) 54%, color-mix(in srgb, var(--tj-purple) 5%, var(--tj-panel))); scroll-margin-top: 78px; }
.tj-analytics-deck-copy { display: grid; align-content: center; gap: 7px; }.tj-analytics-deck-copy > span { color: var(--tj-muted); font-size: var(--text-min); font-weight: 800; letter-spacing: 1.2px; }.tj-analytics-deck-copy > strong { font-size: 1.755rem; line-height: 1; letter-spacing: -.55px; }.tj-analytics-deck-copy > small { color: var(--tj-muted); font-size: var(--text-min); }
.tj-analytics-deck-tabs { display: flex; align-items: center; gap: 2px; padding: 4px; border: 1px solid var(--tj-border); border-radius: 11px; background: var(--tj-panel-alt); }.tj-analytics-deck-tabs button { min-height: 32px; padding: 0 13px; border: 1px solid transparent; border-radius: 8px; background: transparent; color: var(--tj-muted); font: inherit; font-size: var(--text-min); font-weight: 700; white-space: nowrap; cursor: pointer; }.tj-analytics-deck-tabs button:hover { color: var(--tj-text); }.tj-analytics-deck-tabs .tj-analytics-deck-tab-active { border-color: color-mix(in srgb, var(--accent) 36%, var(--tj-border)); background: color-mix(in srgb, var(--accent) 10%, var(--tj-panel)); color: var(--tj-text); box-shadow: 0 0 0 2px color-mix(in srgb, var(--accent) 8%, transparent); }
.tj-analytics-deck-tabs > .tj-themed-control { flex:0 0 124px; width:124px; margin-right:2px; }
.tj-analytics-deck-tabs > .tj-themed-control .tj-picker-trigger { width:124px; min-height:32px; height:32px; padding:0 8px 0 10px; border-color:transparent; border-radius:7px; background:transparent; color:var(--tj-text); font-size:var(--text-min); font-weight:700; }
.tj-analytics-period-wrap { position: relative; z-index: 25; justify-self: end; }
.tj-analytics-period { min-width: 132px; height: 34px; display: grid; grid-template-columns: auto 1fr auto; align-items: center; gap: 8px; padding: 0 11px; border: 1px solid var(--tj-border); border-radius: 10px; background: var(--tj-panel-alt); color: var(--tj-text); font: inherit; font-size: var(--text-min); font-weight: 700; cursor: pointer; }.tj-analytics-period-open { border-color: color-mix(in srgb, var(--tj-green) 60%, var(--tj-border)); }
.tj-analytics-period:hover { }.tj-analytics-period svg:first-child { color: var(--tj-green); }.tj-analytics-period svg:last-child { color: var(--tj-muted); }
.tj-analytics-period-popover { position: absolute; z-index: 60; top: calc(100% + 8px); right: 0; width: 255px; padding: 13px; border: 1px solid color-mix(in srgb, var(--tj-purple) 35%, var(--tj-border)); border-radius: 14px; background: color-mix(in srgb, var(--tj-panel) 96%, transparent); box-shadow: 0 20px 48px var(--color-shadow-125); backdrop-filter:none; }
.tj-analytics-period-popover header { display: flex; align-items: center; justify-content: space-between; gap: 12px; }.tj-analytics-period-popover header strong { color: var(--tj-muted); font-size: var(--text-min); letter-spacing: 1.15px; }.tj-analytics-period-popover header button { padding: 0; border: 0; background: transparent; color: var(--accent); font: inherit; font-size: var(--text-min); font-weight: 800; cursor: pointer; }
.tj-analytics-period-popover p { margin: 5px 0 12px; color: var(--tj-muted); font-size: var(--text-min); line-height: 1.4; }.tj-analytics-period-popover > div { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 7px; }.tj-analytics-period-popover > div button { min-width: 0; height: 38px; padding: 0 5px; border: 1px solid transparent; border-radius: 999px; background: var(--tj-panel-alt); color: var(--tj-muted); font: inherit; font-size: var(--text-min); font-weight: 800; cursor: pointer; }.tj-analytics-period-popover > div button span { opacity: .78; }.tj-analytics-period-popover > div .tj-analytics-month-active { border-color: color-mix(in srgb, var(--accent) 58%, var(--tj-border)); background: color-mix(in srgb, var(--accent) 13%, var(--tj-panel-alt)); color: var(--tj-text); }
.tj-analytics-period-popover > div button:hover:not(:disabled) { background: color-mix(in srgb, var(--accent) 13%, var(--tj-panel-alt)); color: var(--tj-text); }.tj-analytics-period-popover > div button:disabled { opacity: .4; cursor: not-allowed; }
.tj-analytics-year-picker { grid-template-columns:repeat(auto-fit,minmax(52px,1fr)) !important; margin:10px 0 2px; padding:7px; border:1px solid var(--tj-border); border-radius:10px; background:color-mix(in srgb,var(--tj-panel-alt) 72%,transparent); }.tj-analytics-period-popover > .tj-analytics-year-picker button { height:30px; border-radius:7px; font-size:var(--text-min); }.tj-analytics-period-popover > .tj-analytics-year-picker .tj-analytics-year-active { border-color:color-mix(in srgb,var(--accent) 58%,var(--tj-border)); background:color-mix(in srgb,var(--accent) 13%,var(--tj-panel-alt)); color:var(--tj-text); }.tj-analytics-equity-milestones { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 8px; margin-top: 6px; }.tj-analytics-equity-milestones > div { min-width: 0; min-height: 52px; padding: 8px 9px; border: 1px solid var(--tj-border); border-radius: 9px; background: var(--tj-panel); display: grid; align-content: center; gap: 2px; }.tj-analytics-equity-milestones small, .tj-engine-metrics small, .tj-rhythm-top small, .tj-coach-note small, .tj-coach-risk small { color: var(--tj-muted); font-size: var(--text-min); font-weight: 800; letter-spacing: .7px; }.tj-analytics-equity-milestones strong { overflow: hidden; font-size: 0.875rem; font-variant-numeric: tabular-nums; text-overflow: ellipsis; white-space: nowrap; }.tj-analytics-equity-milestones span { overflow: hidden; color: var(--tj-muted); font-size: var(--text-min); text-overflow: ellipsis; white-space: nowrap; }
.tj-analytics-workspace [id^="analytics-"] { scroll-margin-top: 78px; }.tj-confluence-row:hover, .tj-confluence-row-selected { background: color-mix(in srgb, var(--accent) 8%, var(--tj-panel-alt)); }
.tj-core-breakdown-grid { display: grid; grid-template-columns: minmax(300px, .8fr) minmax(0, 1.2fr); gap: 10px; margin-top: 10px; }.tj-core-breakdown-grid > section { min-width: 0; padding: 12px; border: 1px solid var(--tj-border); border-radius: 12px; background: color-mix(in srgb, var(--tj-purple) 5%, var(--tj-panel-alt)); }.tj-core-breakdown-grid > section:first-child > div:first-child, .tj-discipline-head { display: grid; grid-template-columns: minmax(150px, .8fr) minmax(180px, 1.2fr); gap: 14px; align-items: center; }.tj-core-breakdown-grid span { display: grid; gap: 4px; }.tj-core-breakdown-grid span > strong { font-size: 1.8225rem; line-height: 1; }.tj-core-breakdown-grid span > strong > i { color: var(--tj-muted); font-size: var(--text-min); font-style: normal; }.tj-core-breakdown-grid p { margin: 0; color: var(--tj-muted); font-size: var(--text-min); line-height: 1.45; }.tj-core-breakdown-grid > section:first-child > i { display: block; height: 7px; overflow: hidden; border-radius: 99px; background: var(--tj-border); }.tj-core-breakdown-grid > section:first-child > i > b { display: block; height: 100%; border-radius: inherit; background: linear-gradient(90deg, var(--tj-amber), var(--tj-green)); }.tj-core-breakdown-grid section:last-child > footer { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 11px; }.tj-core-breakdown-grid section:last-child > footer > span { padding: 5px 8px; border-radius: 99px; background: var(--tj-panel); color: var(--tj-muted); font-size: var(--text-min); font-weight: 700; }.tj-risk-title { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; }.tj-risk-title > div { display: grid; gap: 6px; }.tj-risk-title strong { font-size: 0.9375rem; }.tj-risk-title > div > span { color: var(--tj-muted); font-size: var(--text-min); line-height: 1.4; }
.tj-risk-insights-workspace { display: grid; gap: 14px; }.tj-risk-insights-summary, .tj-risk-growth, .tj-risk-recommendations { padding: 14px; border-radius: 16px; background: linear-gradient(105deg, color-mix(in srgb, var(--tj-green) 4%, var(--tj-panel)), var(--tj-panel) 58%, color-mix(in srgb, var(--tj-purple) 4%, var(--tj-panel))); }.tj-risk-insight-five { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 8px; margin-top: 11px; }.tj-risk-insight-five > div { min-width: 0; min-height: 88px; display: grid; align-content: space-between; gap: 5px; padding: 11px; border: 1px solid var(--tj-border); border-radius: 10px; background: var(--tj-panel-alt); }.tj-risk-insight-five small { color: var(--tj-muted); font-size: var(--text-min); font-weight: 800; letter-spacing: .8px; }.tj-risk-insight-five strong { overflow: hidden; font-size: 1.35rem; text-overflow: ellipsis; white-space: nowrap; }.tj-risk-insight-five span { color: var(--tj-muted); font-size: var(--text-min); }
.tj-risk-growth-chart { min-height: 280px; margin-top: 11px; padding: 8px 8px 0 0; border: 1px solid var(--tj-border); border-radius: 12px; background: color-mix(in srgb, var(--tj-green) 4%, var(--tj-panel-alt)); }.tj-risk-growth > footer { display: flex; gap: 15px; margin-top: 9px; color: var(--tj-muted); font-size: var(--text-min); }.tj-risk-growth > footer span { display: flex; align-items: center; gap: 5px; }.tj-risk-growth > footer i { width: 14px; height: 2px; background: var(--tj-green); }.tj-risk-growth > footer span:last-child i { background: repeating-linear-gradient(90deg, var(--tj-purple) 0 4px, transparent 4px 7px); }
.tj-risk-recommendations > div:last-child { display: grid; gap: 8px; margin-top: 10px; }.tj-risk-recommendation { display: grid; gap: 5px; padding: 11px; border: 1px solid var(--tj-border); border-left-width: 3px; border-radius: 9px; background: var(--tj-panel-alt); }.tj-risk-recommendation small { color: var(--tj-muted); font-size: var(--text-min); font-weight: 800; letter-spacing: .9px; }.tj-risk-recommendation strong { font-size: 0.875rem; }.tj-risk-recommendation span { color: var(--tj-muted); font-size: var(--text-min); line-height: 1.4; }.tj-risk-recommendation-danger { border-left-color: var(--tj-red); }.tj-risk-recommendation-warning { border-left-color: var(--tj-amber); }.tj-risk-recommendation-good { border-left-color: var(--tj-green); }.tj-risk-recommendation-neutral { border-left-color: var(--tj-purple); }.tj-engine-metrics { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 7px; }.tj-engine-metrics > div { display: grid; gap: 3px; min-width: 0; padding: 9px; border: 1px solid var(--tj-border); border-radius: 8px; background: var(--tj-panel-alt); }.tj-engine-metrics strong { overflow: hidden; font-size: 1.0125rem; text-overflow: ellipsis; white-space: nowrap; }.tj-engine-metrics span { color: var(--tj-muted); font-size: var(--text-min); line-height: 1.3; }
.tj-core-breakdown-grid > section:first-child > div > p, .tj-discipline-head > p, .tj-session-time-head > div > span { display: none; }
.tj-settings-hint, .tj-settings-off-note, .tj-review-editor-intro > span, .tj-management-grid > .tj-panel > .tj-muted-txt, .tj-rules-head > div > .tj-muted-txt, .tj-news-head > div > .tj-muted-txt, .tj-period-at-glance > .tj-muted-txt, .tj-period-trades-head .tj-muted-txt, .tj-reference-flow-head > div:first-child > span, .tj-dashboard-analytics-grid .tj-panel-head .tj-muted-txt, .tj-risk-title > div > span, .tj-execution-title > div > span, .tj-entry-time-empty > p, .tj-entry-time-empty header > small, .tj-backtest-empty > span, .tj-management-rules-note { display: none; }.tj-live-donut { position: relative; width: 145px; max-width: 72%; aspect-ratio: 1; display: grid; place-items: center; border-radius: 50%; box-shadow: inset 0 0 24px color-mix(in srgb, var(--tj-purple) 20%, transparent); }.tj-live-donut::before { content: ""; position: absolute; inset: 18px; border: 1px solid var(--tj-border); border-radius: 50%; background: var(--tj-panel); }.tj-live-donut > div { position: relative; z-index: 1; display: grid; justify-items: center; gap: 2px; text-align: center; }.tj-live-donut strong { font-size: 1.9575rem; line-height: 1; }.tj-live-donut span { color: var(--tj-muted); font-size: var(--text-min); font-weight: 800; letter-spacing: 1px; }.tj-live-donut small { max-width: 100px; color: var(--tj-muted); font-size: var(--text-min); line-height: 1.25; }
/* These legacy drill-downs have dedicated homes in Performance Metrics and
   Execution Rhythm, so the Overview remains focused and compact. */

/* Review Library — period cards intentionally act as clear launch points for
   a saved monthly, quarterly, or annual reflection. */
.tj-review-library { display: grid; gap: 14px; }
.tj-review-year-switch { display: flex; align-items: center; gap: 12px; }
.tj-review-year-switch strong { font-size: 1.08rem; min-width: 48px; text-align: center; }
.tj-modal-head-actions { display: flex; align-items: center; gap: 7px; }
.tj-modal-close { border-color: color-mix(in srgb, var(--tj-muted) 52%, var(--tj-border)); background: color-mix(in srgb, var(--tj-panel-alt) 72%, transparent); color: var(--tj-text); }.tj-modal-close:hover { color: var(--tj-green); background: color-mix(in srgb, var(--tj-green) 9%, var(--tj-panel-alt)); }
.tj-review-table-tags { display: flex; gap: 4px; overflow: hidden; }
.tj-review-table-tags em { padding: 2px 5px; border: 1px solid var(--tj-purple); border-radius: 4px; background: color-mix(in srgb, var(--tj-purple) 13%, transparent); color: var(--tj-purple); font-size: var(--text-min); font-style: normal; }
.tj-review-editor-modal, .tj-period-review-modal { width: min(920px, 96vw); }
.tj-root .tj-modal-overlay:has(> .tj-review-editor-modal) { z-index: 151; }
.tj-review-trade-banner { display: flex; align-items: center; justify-content: space-between; gap: 14px; padding: 11px 12px; margin-bottom: 10px; border: 1px solid var(--tj-border); border-radius: 10px; background: var(--tj-panel-alt); }
.tj-review-trade-banner > div { display: grid; gap: 5px; }
.tj-review-trade-banner > div > strong { font-size: 1.0125rem; }
.tj-review-trade-banner > div > span { display: flex; align-items: center; gap: 10px; color: var(--tj-muted); font-size: var(--text-min); }
.tj-review-trade-banner em { font-style: normal; }
.tj-review-trade-banner > strong { font-size: 1.08rem; font-variant-numeric: tabular-nums; }
.tj-review-reference-stack { display: grid; gap: 9px; padding: 12px; margin-bottom: 12px; border: 1px solid var(--tj-border); border-radius: 12px; background: color-mix(in srgb, var(--tj-panel-alt) 80%, transparent); }
.tj-review-reference-card { padding: 10px; border: 1px solid var(--tj-border); border-radius: 10px; background: var(--tj-panel); }
.tj-review-reference-card > header, .tj-review-markup-shots-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; color: var(--tj-muted); font-size: var(--text-min); }
.tj-review-reference-card > header > div { display: flex; gap: 5px; flex-wrap: wrap; justify-content: flex-end; }
.tj-review-reference-card > header em { padding: 2px 5px; border-radius: 4px; background: var(--tj-panel-alt); font-style: normal; font-weight: 800; }
.tj-review-reference-card > header small { color: var(--tj-muted); font-size: var(--text-min); }
.tj-review-reference-card > p, .tj-review-journal-block > p { margin: 9px 0 0; color: var(--tj-muted); font-size: var(--text-min); }
.tj-review-brief-rows { display: grid; margin-top: 7px; }
.tj-review-brief-rows > div { min-height: 27px; display: grid; grid-template-columns: 100px minmax(0, 1fr); align-items: center; gap: 8px; border-top: 1px solid var(--tj-border); }
.tj-review-brief-rows span, .tj-review-journal-block > span, .tj-review-markup-shots-head > span, .tj-review-execution-grid span { color: var(--tj-muted); font-size: var(--text-min); letter-spacing: .5px; }
.tj-review-brief-rows strong { font-size: var(--text-min); }
.tj-review-markup-title { display: block; margin-top: 7px; font-size: 0.9375rem; }
.tj-review-markup-meta { display: flex; gap: 10px; padding: 7px 0; color: var(--tj-muted); font-size: var(--text-min); }
.tj-review-markup-shots-head { padding-top: 8px; border-top: 1px solid var(--tj-border); }
.tj-review-markup-shots { display: flex; gap: 8px; margin-top: 7px; overflow-x: auto; }
.tj-review-markup-shots > div { min-width: 166px; display: grid; grid-template-columns: 64px 1fr; grid-template-rows: auto auto; align-items: center; gap: 2px 8px; padding: 6px; border: 1px solid var(--tj-border); border-radius: 8px; background: var(--tj-panel-alt); }
.tj-review-markup-shots .tj-image-preview { grid-row: 1 / 3; width: 64px; height: 42px; }
.tj-review-markup-shots strong { font-size: var(--text-min); }
.tj-review-markup-shots small { color: var(--tj-muted); font-size: var(--text-min); }
.tj-review-execution-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 7px; margin-top: 7px; }
.tj-review-execution-grid > div { display: grid; gap: 4px; padding: 9px; border: 1px solid var(--tj-border); border-radius: 8px; background: var(--tj-panel-alt); }
.tj-review-execution-grid strong { font-size: 1.0125rem; }
.tj-review-execution-grid small { color: var(--tj-muted); font-size: var(--text-min); }
.tj-review-journal-block { display: grid; gap: 7px; margin-top: 9px; }
.tj-review-journal-block .tj-tag { cursor: default; font-size: var(--text-min); font-style: normal; padding: 2px 6px; }
.tj-review-trade-shots { display: flex; gap: 7px; overflow-x: auto; }
.tj-review-trade-shots .tj-image-preview { width: 90px; height: 58px; flex: 0 0 90px; }
.tj-review-editor-modal .tj-textarea { min-height: 62px; }

/* Saved trade review: roomy reference layout, using the active journal theme. */
.tj-root .tj-modal.tj-modal-wide.tj-review-view-modal { width: min(960px, calc(100vw - 40px)); max-height: calc(100dvh - 32px); }
.tj-review-view-modal .tj-modal-body { padding: 18px 20px; }
.tj-review-view-modal .tj-review-trade-banner { padding: 18px; margin-bottom: 16px; border-left: 2px solid var(--tj-green); border-radius: 8px; }
.tj-review-view-modal .tj-review-trade-banner > div > strong, .tj-review-view-modal .tj-review-trade-banner > strong { font-size: 1.4rem; }
.tj-review-view-modal .tj-review-reference-stack { grid-template-columns: minmax(0, 1.28fr) minmax(0, 1fr); gap: 16px; padding: 0; border: 0; background: none; margin-bottom: 18px; }
.tj-review-view-modal .tj-review-reference-card { padding: 16px; border-radius: 8px; min-width: 0; }
.tj-review-view-modal .tj-review-reference-card:nth-child(1) { grid-column: 1; grid-row: 1; }
.tj-review-view-modal .tj-review-reference-card:nth-child(3) { grid-column: 2; grid-row: 1; }
.tj-review-view-modal .tj-review-reference-card:nth-child(2), .tj-review-view-modal .tj-review-reference-card:nth-child(4) { grid-column: 1 / -1; }
.tj-review-view-modal .tj-review-reference-card > header { padding-bottom: 12px; border-bottom: 1px solid var(--tj-border); }
.tj-review-view-modal .tj-review-brief-rows { margin-top: 0; }
.tj-review-view-modal .tj-review-brief-rows > div { min-height: 36px; }
.tj-review-view-modal .tj-review-brief-rows > div:first-child { border-top: 0; }
.tj-review-view-modal .tj-review-brief-rows strong { font-weight: 500; }
.tj-review-view-modal .tj-review-execution-grid { gap: 10px; margin-top: 12px; }
.tj-review-view-modal .tj-review-execution-grid > div { min-height: 88px; padding: 12px; align-content: center; }
.tj-review-view-modal .tj-review-reference-card > p { margin-top: 14px; }
.tj-review-view-modal .tj-review-journal-block { padding: 13px 0; margin: 0; border-bottom: 1px solid var(--tj-border); }
.tj-review-view-modal .tj-review-journal-block:last-child { border-bottom: 0; padding-bottom: 0; }
.tj-review-psychology { display: flex; flex-wrap: wrap; align-items: center; gap: 7px; font-size: .8125rem; }
.tj-review-psychology small { color: var(--tj-muted); }
.tj-review-psychology b { color: var(--tj-green); }
.tj-review-reflection { overflow: hidden; border: 1px solid var(--tj-border); border-radius: 8px; background: var(--tj-panel); }
.tj-review-reflection > header { display: flex; align-items: end; justify-content: space-between; gap: 12px; padding: 16px; border-bottom: 1px solid var(--tj-border); background: var(--tj-panel-alt); }
.tj-review-reflection > header > div { display: grid; gap: 4px; }
.tj-review-reflection small { color: var(--tj-muted); font-size: var(--text-min); letter-spacing: .5px; }
.tj-review-reflection-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); }
.tj-review-reflection-grid > div { min-height: 120px; padding: 16px; border-bottom: 1px solid var(--tj-border); }
.tj-review-reflection-grid > div:nth-child(odd) { border-right: 1px solid var(--tj-border); }
.tj-review-reflection-grid > div:nth-last-child(-n+2) { border-bottom: 0; }
.tj-review-reflection-grid p { margin: 9px 0 0; font-size: .8125rem; line-height: 1.5; white-space: pre-wrap; overflow-wrap: anywhere; }
.tj-review-reflection > .tj-review-trade-shots { padding: 16px; border-top: 1px solid var(--tj-border); }
@media (max-width: 650px) {
  .tj-root .tj-modal.tj-modal-wide.tj-review-view-modal { width: calc(100vw - 24px); max-height: calc(100dvh - 24px); }
  .tj-review-view-modal .tj-modal-body { padding: 12px; }
  .tj-review-view-modal .tj-review-reference-stack { grid-template-columns: minmax(0, 1fr); gap: 12px; }
  .tj-review-view-modal .tj-review-reference-card:nth-child(n) { grid-column: 1; grid-row: auto; }
  .tj-review-view-modal .tj-review-reference-card:nth-child(3) { order: 2; }
  .tj-review-view-modal .tj-review-reference-card:nth-child(2) { order: 3; }
  .tj-review-view-modal .tj-review-reference-card:nth-child(4) { order: 4; }
  .tj-review-reflection-grid { grid-template-columns: minmax(0, 1fr); }
  .tj-review-reflection-grid > div:nth-child(n) { border-right: 0; border-bottom: 1px solid var(--tj-border); min-height: 100px; }
  .tj-review-reflection-grid > div:last-child { border-bottom: 0; }
}

@media (max-width: 1200px) {
  .tj-psychology-summary { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .tj-analytics-deck { grid-template-columns: minmax(0, 1fr) auto; }
  .tj-analytics-deck-tabs { grid-column: 1 / -1; grid-row: 2; justify-self: stretch; overflow-x: auto; }
  .tj-analytics-period-wrap { grid-column: 2; grid-row: 1; }
  .tj-risk-insight-five { grid-template-columns: repeat(3, minmax(0, 1fr)); }
  .tj-local-briefing-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@media (max-width: 900px) {
  /* On narrow screens the normal menu control is sufficient; the persistent
     edge tab would compete with already compact content. */
  .tj-psychology-main { grid-template-columns: 1fr; }
  .tj-analytics-equity-milestones { grid-template-columns: repeat(3, minmax(0, 1fr)); }
  .tj-core-breakdown-grid, .tj-execution-bottom { grid-template-columns: 1fr; }
  .tj-sidebar { position: fixed; z-index: 50; top: 0; left: 0; height:100dvh; margin:0; border-radius:0; box-shadow: 0 0 0 9999px transparent; }
  .tj-sidebar.tj-sidebar-collapsed { width: 220px; min-width: 220px; padding: 18px 14px; left:-220px;transform:none; border-right: 1px solid var(--tj-border); }
  .tj-sidebar.tj-sidebar-shown { left:0; transform:none; box-shadow: 20px 0 40px var(--color-shadow-29); }
  .tj-backdrop { display: block; position: fixed; inset: 0; background: var(--color-surface-127); z-index: 45; }
  .tj-topbar { padding: 12px 14px; flex-wrap: wrap; row-gap: 8px; }
  .tj-content { padding: 14px; }
  .tj-content-inner { width: 100%; }
  .tj-setup-tags { grid-template-columns: 1fr; }
  .tj-grid4 { grid-template-columns: repeat(2, 1fr); }
  .tj-tradelog-reference-summary { grid-template-columns: repeat(3, minmax(0, 1fr)); }.tj-reference-trade-detail-summary { grid-template-columns: repeat(3, minmax(0, 1fr)); }
}
@media (max-width: 700px) {
  .tj-insights-hero { align-items: flex-start; flex-direction: column; }
  .tj-insights-return { width: 100%; }
  .tj-local-briefing-head { flex-direction:column; gap:10px; }
  .tj-local-briefing-result { width:100%; justify-items:start; padding:10px 0 0; border-top:1px solid var(--tj-border); border-left:0; text-align:left; }
  .tj-local-briefing-metrics { grid-template-columns:repeat(2, minmax(0, 1fr)); }
  .tj-local-briefing-metrics section:nth-child(2) { border-right:0; }
  .tj-local-briefing-metrics section:nth-child(-n+2) { border-bottom:1px solid var(--tj-border); }
  .tj-local-briefing-grid { grid-template-columns:1fr; }
  .tj-analytics-deck { grid-template-columns: 1fr; align-items: stretch; }
  .tj-analytics-period-wrap { grid-column: 1; grid-row: 2; justify-self: start; }
  .tj-analytics-period-popover { right: auto; left: 0; }
  .tj-analytics-deck-tabs { grid-column: 1; grid-row: 3; }
  .tj-core-breakdown-grid > section:first-child > div:first-child, .tj-discipline-head { grid-template-columns: 1fr; }
  .tj-risk-insight-five { grid-template-columns: 1fr; }
  .tj-reference-markup-row { align-items: flex-start; flex-direction: column; }
  .tj-tradelog-card-grid { grid-template-columns: 1fr; }
  .tj-reference-trade-main-grid, .tj-reference-journal-grid { grid-template-columns: 1fr; }
}
@media (max-width: 520px) {
  .tj-insights-hero-copy h2 { font-size: 1.6875rem; }
  .tj-insights-pills { align-items: stretch; flex-direction: column; }
  .tj-psychology-hero { align-items: flex-start; flex-direction: column; }
  .tj-psychology-score { width: 100%; justify-items: start; }
  .tj-psychology-summary { grid-template-columns: 1fr; }
  .tj-settings-account-hero { grid-template-columns: 58px minmax(0, 1fr); padding: 13px; }
  .tj-settings-hero-copy strong { font-size: 1.2825rem; }
  .tj-personal-profile-fields, .tj-settings-info-grid, .tj-settings-reset-grid { grid-template-columns: 1fr; }
  .tj-settings-section-end em { max-width: 84px; }
  .tj-analytics-equity-milestones, .tj-analytics-equity-side, .tj-analytics-command-grid, .tj-engine-metrics, .tj-rhythm-top, .tj-entry-type-highlights { grid-template-columns: 1fr 1fr; }
  .tj-tlog-row { gap: 8px; }
  .tj-modal-wide { width: 100%; }
  .tj-grid3, .tj-grid2, .tj-grid4 { grid-template-columns: 1fr; }
  .tj-reference-trade-brief-rows > div { grid-template-columns: 1fr; gap: 4px; }
  .tj-cal-day { font-size: var(--text-min); margin-bottom: 0; }
  .tj-settings-section-body { padding: 12px; }.tj-markup-pnl { margin-left: auto; }.tj-linked-markup-trade { align-items: flex-start; }.tj-linked-markup-trade > div:last-child { min-width: 85px; }
  .tj-tradelog-reference-summary { grid-template-columns: 1fr 1fr; }.tj-tradelog-reference-summary > div { padding: 10px; }.tj-reference-trade-detail-summary { grid-template-columns: 1fr 1fr; }
}
@media (max-width: 560px) {
  .tj-image-viewer { padding: 14px; }
  .tj-image-viewer img { max-width: 96vw; max-height: 84vh; }
  .tj-image-viewer-close { top: 10px; right: 10px; }
  .tj-shot-thumb, .tj-shot-add { width: 100%; height: auto; }
}

/* Compact day details shared by every calendar. */
.tj-calendar-day-modal { width: 560px; }
.tj-calendar-day-modal .tj-modal-head { padding: 16px; }
.tj-calendar-day-modal .tj-modal-title { font-size: 1rem; }
.tj-calendar-day-modal .tj-modal-body { padding: 16px; }
.tj-calendar-day-modal .tj-daymodal-summary { margin-bottom: 10px; font-size: 0.875rem; }
.tj-day-trade-list { display: grid; gap: 10px; }
.tj-day-trade { min-width: 0; padding: 11px 12px 8px; border: 1px solid var(--tj-border); border-left: 2px solid var(--tj-green); border-radius: 16px; background: color-mix(in srgb, var(--tj-input-bg) 58%, transparent); }
.tj-day-trade-loss { border-left-color: var(--tj-red); }
.tj-day-trade-be { border-left-color: var(--tj-blue); }
.tj-day-trade-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 0 0 8px 18px; }
.tj-day-trade-identity { min-width: 0; }
.tj-day-trade-identity > strong { font-size: 0.9375rem; overflow-wrap: anywhere; }
.tj-day-trade-identity > div { display: flex; flex-wrap: wrap; gap: 7px; margin-top: 3px; font-size: var(--text-min); font-weight: 700; color: var(--tj-muted); }
.tj-day-trade-result { display: flex; align-items: baseline; justify-content: flex-end; flex-wrap: wrap; gap: 6px; font-variant-numeric: tabular-nums; }
.tj-day-trade-result strong { font-size: 1.0125rem; }
.tj-day-trade-result small { color: var(--tj-muted); font-size: var(--text-min); font-weight: 700; }
.tj-day-trade-tags { padding: 6px 0; border-top: 1px solid color-mix(in srgb, var(--tj-border) 38%, transparent); color: var(--tj-muted); font-size: var(--text-min); font-weight: 600; overflow-wrap: anywhere; }
.tj-day-trade-footer { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding-top: 7px; border-top: 1px solid color-mix(in srgb, var(--tj-border) 38%, transparent); }
.tj-day-trade-shots { min-width: 0; display: flex; flex-wrap: wrap; gap: 7px; }
.tj-calendar-day-modal .tj-day-trade-shots .tj-image-preview { flex: 0 0 96px; width: 96px; height: 66px; padding: 4px; border-radius: 8px; }
.tj-calendar-day-modal .tj-day-trade-shots .tj-image-preview img { display: block; width: 100%; height: 100%; object-fit: contain; border-radius: 3px; }
.tj-day-trade-actions { flex-shrink: 0; display: flex; gap: 6px; margin-left: auto; }
.tj-day-trade-actions .tj-icon-btn { width: 28px; min-width: 28px; height: 28px; min-height: 28px; display: inline-flex; align-items: center; justify-content: center; padding: 0; border: 1px solid var(--tj-border); border-radius: 50%; background: color-mix(in srgb, var(--tj-panel-alt) 82%, var(--tj-panel)); color: var(--tj-muted); }
.tj-day-trade-actions .tj-icon-btn:hover:not(:disabled) { background: var(--tj-accent-muted); color: var(--tj-accent); }
.tj-day-trade-actions .tj-day-trade-delete { color: var(--tj-red); border-color: color-mix(in srgb, var(--tj-red) 40%, var(--tj-border)); background: color-mix(in srgb, var(--tj-red) 15%, var(--tj-panel-alt)); }
@media (max-width: 420px) { .tj-day-trade-head { padding-left: 0; } .tj-day-trade-footer { flex-wrap: wrap; } }

/* Attached P&L calendar — shared by Dashboard and Calendar. */
.tj-attached-calendar { padding: 18px; border-radius: 22px; background: var(--tj-panel-alt); box-shadow: inset 0 1px 0 color-mix(in srgb, var(--tj-text) 4%, transparent), 0 12px 30px var(--color-shadow-128); }
.tj-attached-calendar-head { display: flex; align-items: center; justify-content: space-between; gap: 14px; margin-bottom: 16px; }
.tj-attached-month-nav { display: flex; align-items: center; gap: 8px; }
.tj-attached-month-nav strong { font-size: 1.08rem; font-weight: 600; white-space: nowrap; }
.tj-attached-month-nav button { display: grid; place-items: center; width: 30px; height: 30px; padding: 0; border: 1px solid var(--tj-border); border-radius: 10px; background: color-mix(in srgb, var(--tj-input-bg) 78%, transparent); color: var(--tj-muted); cursor: pointer; }
.tj-attached-month-nav button:hover, .tj-attached-month-nav button:focus-visible { color: var(--tj-text); background: var(--tj-panel-alt); outline: none; }
.tj-attached-month-nav .tj-attached-this-month { width: auto; min-width: 78px; margin-left: 2px; padding: 0 12px; border-radius: 99px; color: var(--tj-text); font-size: 0.8125rem; font-weight: 700; }
.tj-attached-month-nav > .tj-themed-control { flex:0 0 124px; width:124px; }
.tj-attached-month-nav > .tj-themed-control .tj-picker-trigger { display:flex; justify-content:space-between; align-items:center; width:124px; min-height:30px; height:30px; padding:0 8px 0 12px; border-radius:99px; background:color-mix(in srgb, var(--tj-input-bg) 78%, transparent); color:var(--tj-text); font-size:var(--text-min); font-weight:700; }
.tj-attached-month-result { display: flex; align-items: center; justify-content: flex-end; flex-wrap: wrap; gap: 6px; color: var(--tj-muted); font-size: 0.8125rem; white-space: nowrap; }
.tj-attached-month-result strong { margin-right: 2px; font-size: 1.08rem; font-weight: 700; }
.tj-attached-month-result > span { display: inline-flex; align-items: center; min-height: 24px; padding: 0 9px; border: 1px solid transparent; border-radius: 99px; background: color-mix(in srgb, var(--tj-panel-alt) 84%, transparent); font-size: var(--text-min); font-weight: 800; }
.tj-attached-month-result .tj-month-win { color: var(--tj-green); border-color: color-mix(in srgb, var(--tj-green) 30%, transparent); background: color-mix(in srgb, var(--tj-green) 11%, var(--tj-panel-alt)); }
.tj-attached-month-result .tj-month-loss { color: var(--tj-red); border-color: color-mix(in srgb, var(--tj-red) 30%, transparent); background: color-mix(in srgb, var(--tj-red) 11%, var(--tj-panel-alt)); }
.tj-attached-month-result .tj-month-be { color: var(--tj-blue); border-color: color-mix(in srgb, var(--tj-blue) 30%, transparent); background: color-mix(in srgb, var(--tj-blue) 10%, var(--tj-panel-alt)); }
.tj-attached-calendar-scroll { max-width: 100%; overflow-x: auto; padding: 14px; border: 1px solid color-mix(in srgb, var(--tj-border) 54%, transparent); border-radius: 20px; background-image: linear-gradient(color-mix(in srgb, var(--tj-muted) 4%, transparent) 1px, transparent 1px), linear-gradient(90deg, color-mix(in srgb, var(--tj-muted) 4%, transparent) 1px, transparent 1px), linear-gradient(color-mix(in srgb, var(--tj-panel-alt) 88%, transparent), color-mix(in srgb, var(--tj-panel-alt) 88%, transparent)); background-size: 28px 28px, 28px 28px, auto; box-shadow: inset 0 1px 18px var(--color-shadow-129); scrollbar-width: thin; }
.tj-attached-calendar-grid { display: grid; grid-template-columns: repeat(7, minmax(72px, 1fr)) 152px; gap: 8px; min-width: 720px; }
.tj-attached-dow { padding: 3px 8px 7px; color: var(--tj-muted); font-size: var(--text-min); font-weight: 800; letter-spacing: 1.05px; text-transform: uppercase; }
.tj-attached-day, .tj-attached-day-empty, .tj-attached-week { min-height: 72px; }
.tj-attached-day { display: flex; flex-direction: column; min-width: 0; padding: 8px; border: 1px solid color-mix(in srgb, var(--tj-border) 38%, transparent); border-radius: 15px; background: color-mix(in srgb, var(--tj-panel-alt) 46%, transparent); color: var(--tj-text); font: inherit; text-align: left; transition: transform .16s ease, border-color .16s ease, background .16s ease; }
.tj-attached-day-quiet { border-style: solid; }
.tj-attached-day-win { border-style: dashed; border-color: color-mix(in srgb, var(--tj-green) 36%, var(--tj-border)); background: color-mix(in srgb, var(--tj-green) 4%, var(--tj-panel-alt)); cursor: pointer; }
.tj-attached-day-loss { border-style: dashed; border-color: color-mix(in srgb, var(--tj-red) 36%, var(--tj-border)); background: color-mix(in srgb, var(--tj-red) 4%, var(--tj-panel-alt)); cursor: pointer; }
.tj-attached-day-be { border-style: dashed; border-color: color-mix(in srgb, var(--tj-blue) 36%, var(--tj-border)); background: color-mix(in srgb, var(--tj-blue) 4%, var(--tj-panel-alt)); cursor: pointer; }
.tj-attached-day-win:hover, .tj-attached-day-loss:hover, .tj-attached-day-be:hover { transform:none; }
.tj-attached-day-today { box-shadow: inset 0 0 0 1px var(--tj-purple); }
.tj-attached-day-number { margin-bottom: 4px; color: var(--tj-muted); font-size: 0.8125rem; }
.tj-attached-day-placeholder { flex: 1; margin-top: 4px; border: 1px dashed color-mix(in srgb, var(--tj-border) 24%, transparent); border-radius: 10px; background: color-mix(in srgb, var(--tj-bg) 8%, transparent); }
.tj-attached-day-pill { display: flex; flex: 1; align-items: center; justify-content: space-between; gap: 4px; width: 100%; margin-top: 4px; padding: 4px 6px; border: 1px solid currentColor; border-radius: 10px; font-size: 0.8125rem; box-shadow: 0 3px 10px var(--color-shadow-130); }
.tj-attached-day-pill b { overflow: hidden; font-weight: 600; text-overflow: ellipsis; white-space: nowrap; }
.tj-attached-day-pill i { font-style: normal; font-size: 0.8125rem; }
.tj-attached-day-win .tj-attached-day-pill { color: var(--tj-green); background: color-mix(in srgb, var(--tj-green) 17%, var(--tj-panel-alt)); border-color: color-mix(in srgb, var(--tj-green) 58%, var(--tj-border)); }
.tj-attached-day-loss .tj-attached-day-pill { color: var(--tj-red); background: color-mix(in srgb, var(--tj-red) 17%, var(--tj-panel-alt)); border-color: color-mix(in srgb, var(--tj-red) 58%, var(--tj-border)); }
.tj-attached-day-be .tj-attached-day-pill { color: var(--tj-blue); background: color-mix(in srgb, var(--tj-blue) 16%, var(--tj-panel-alt)); border-color: color-mix(in srgb, var(--tj-blue) 58%, var(--tj-border)); }
.tj-attached-week { display: flex; flex-direction: column; justify-content: center; gap: 5px; padding: 10px 12px; border: 1px solid color-mix(in srgb, var(--tj-border) 62%, transparent); border-radius: 15px; background: color-mix(in srgb, var(--tj-panel-alt) 88%, var(--tj-input-bg)); }
.tj-attached-week-active { border-color: color-mix(in srgb, var(--tj-green) 30%, var(--tj-border)); background: color-mix(in srgb, var(--tj-green) 8%, var(--tj-panel-alt)); }
.tj-attached-week-loss { border-color: color-mix(in srgb, var(--tj-red) 30%, var(--tj-border)); background: color-mix(in srgb, var(--tj-red) 7%, var(--tj-panel-alt)); }
.tj-attached-week small { color: var(--tj-muted); font-size: var(--text-min); font-weight: 800; letter-spacing: .8px; }
.tj-attached-week strong { font-size: 1.08rem; font-weight: 700; }
.tj-attached-week-bar { display: block; overflow: hidden; width: 100%; height: 5px; border-radius: 99px; background: color-mix(in srgb, var(--tj-border) 70%, transparent); }
.tj-attached-week-bar b { display: block; min-width: 0; height: 100%; border-radius: inherit; background: var(--tj-green); }
.tj-attached-week-loss .tj-attached-week-bar b { background: var(--tj-red); }
.tj-attached-week span { color: var(--tj-muted); font-size: 0.8125rem; white-space: nowrap; }
.tj-dashboard-welcome { display:grid; grid-template-columns:minmax(0,1fr) minmax(260px,360px); align-items:start; gap:18px; padding:0 0 7px; margin:18px 0 7px; border-bottom:1px solid var(--tj-border); }
.tj-dashboard-welcome-copy { min-width: 0; }
.tj-dashboard-welcome-copy > span { color: var(--accent); font-size: var(--text-min); letter-spacing: 1.7px; font-weight: 600; }
.tj-dashboard-welcome h1 { font-size:clamp(1.6rem,2.8vw,2.6rem); line-height:1.15; letter-spacing:-1.2px; margin:0 0 7px; overflow-wrap:anywhere; }
.tj-dashboard-welcome h1 { width:fit-content; max-width:100%; color:var(--accent); }
@supports ((background-clip: text) or (-webkit-background-clip: text)) {
  .tj-dashboard-welcome h1 { background:linear-gradient(105deg,var(--accent) 0%,color-mix(in srgb,var(--accent) 40%,var(--tj-text)) 32%,var(--tj-text) 52%,color-mix(in srgb,var(--accent) 75%,var(--tj-text)) 76%,var(--accent) 100%); background-clip:text; -webkit-background-clip:text; color:transparent; -webkit-text-fill-color:transparent; }
}
@media (forced-colors: active) { .tj-dashboard-welcome h1 { background:none; color:CanvasText; -webkit-text-fill-color:CanvasText; } }
.tj-dashboard-welcome p { color:var(--tj-muted); font-size:.875rem; line-height:1.6; margin:0; }
.tj-dashboard-quote { display: flex; align-items: flex-start; gap: 13px; padding: 18px; border-radius: 13px; border: 1px solid color-mix(in srgb, var(--accent) 38%, var(--tj-border)); background: color-mix(in srgb, var(--accent) 13%, var(--tj-panel)); }
.tj-dashboard-quote strong { display: block; color: var(--accent); font-size: .875rem; margin-bottom: 6px; }
.tj-dashboard-quote blockquote { font-size: .875rem; line-height: 1.6; font-style: italic; color: var(--tj-text); margin: 0; }
@media (max-width: 760px) { .tj-dashboard-welcome { grid-template-columns: minmax(0, 1fr); gap: 8px; padding-top: 0; } .tj-dashboard-welcome h1 { letter-spacing: -.7px; } }
.tj-main-attached-calendar { margin-top: 12px; }
@media (max-width: 760px) {
  .tj-attached-calendar { padding: 14px; }
  .tj-attached-calendar-head { align-items: flex-start; flex-direction: column; gap: 8px; }
  .tj-markup-meta-row, .tj-markup-pair-row { grid-template-columns: 1fr; }
}
/* Responsive surfaces: allow content to reflow instead of widening the page. */
.tj-root, .tj-main { height: 100dvh; }
@media (min-width: 901px) { .tj-sidebar { width:232px; height:calc(100dvh - 20px); margin:10px; padding:18px 14px; border:1px solid var(--tj-border); border-radius:28px; background:var(--tj-chrome); box-shadow:0 18px 42px color-mix(in srgb,var(--tj-bg) 62%,transparent); }.tj-topbar { margin:10px 10px 0 0; padding:14px 20px; border:1px solid var(--tj-border); border-radius:28px; background:var(--tj-chrome); box-shadow:0 14px 32px color-mix(in srgb,var(--tj-bg) 48%,transparent); }.tj-content { margin:10px 10px 10px 0; border:1px solid var(--tj-border); border-radius:28px; background:var(--tj-bg); }.tj-sidebar-shown .tj-theme-nav { width:100%; min-height:40px; justify-content:flex-start; gap:10px; margin:0; padding:9px 10px; border:1px solid transparent; }.tj-sidebar-shown .tj-theme-nav > span:last-child { color:inherit; font-family: var(--font-sans); font-size:.875rem; font-weight:inherit; line-height:normal; }.tj-sidebar.tj-sidebar-collapsed { width:64px; padding:14px 8px; border-radius:28px; }.tj-sidebar-collapsed .tj-nav-item, .tj-sidebar-collapsed .tj-sidebar-user, .tj-sidebar-collapsed .tj-import-nav, .tj-sidebar-collapsed .tj-theme-nav { width:42px; }.tj-sidebar-collapsed .tj-nav-item { min-height:44px; }.tj-sidebar-collapsed .tj-sidebar-user { min-height:48px; }.tj-sidebar-collapsed .tj-sidebar-profile { margin-bottom:12px; }.tj-sidebar-collapsed .tj-sidebar-profile-avatar { width:42px; height:42px; }.tj-sidebar-collapsed .tj-theme-nav .tj-theme-toggle-icons svg, .tj-sidebar-collapsed .tj-sync-nav, .tj-sidebar-collapsed .tj-sync-nav svg { color:var(--tj-accent); } }
@media (min-width: 901px) { .tj-content { background:transparent; scrollbar-width:none; }.tj-content::-webkit-scrollbar { width:0; height:0; } }
@media (min-width: 768px) and (max-width: 900px) { .tj-content { scrollbar-width:none; }.tj-content::-webkit-scrollbar { width:0; height:0; } }
@media (min-width: 901px) { .tj-sidebar-collapsed .tj-account-menu { position:fixed; left:76px; bottom:18px; width:min(300px, calc(100vw - 96px)); z-index:120; } }
/* Sidebar expansion: open the rail first, then bring its content in with a gentle cascade. */
@media (min-width: 901px) and (prefers-reduced-motion: no-preference) {
  /*
   * The rail is the one deliberate layout transition: it owns the flex-space
   * that the main workspace must reclaim. Everything inside it is composited,
   * avoiding a width/padding transition on every navigation item.
   */
  .tj-sidebar { contain:none; z-index:130; transition: width .32s cubic-bezier(.22,1,.36,1); }
  .tj-nav-label, .tj-nav-item > span:not(.tj-theme-toggle-icons), .tj-sidebar-user > div:nth-child(2), .tj-sidebar-user-chevron { max-width:170px; opacity:1; transform:none; transition:opacity .16s ease, transform .2s cubic-bezier(.22,1,.36,1); will-change:auto; }
  .tj-sidebar-collapsed .tj-nav-item > span:not(.tj-theme-toggle-icons), .tj-sidebar-collapsed .tj-sidebar-user > div:nth-child(2), .tj-sidebar-collapsed .tj-sidebar-user-chevron { max-width:0; opacity:0; transform:none; }
  .tj-sidebar-collapsed .tj-nav-label { max-width:0; opacity:0; transform:none; }
  .tj-sidebar-shown .tj-sidebar-profile, .tj-sidebar-shown .tj-nav, .tj-sidebar-shown .tj-sidebar-import, .tj-sidebar-shown .tj-sidebar-footer, .tj-sidebar-shown .tj-nav-label, .tj-sidebar-shown .tj-nav-item > span, .tj-sidebar-shown .tj-sidebar-user > div:nth-child(2), .tj-sidebar-shown .tj-sidebar-user-chevron, .tj-sidebar-shown .tj-nav-active { animation:none; }

  /* Zush-inspired rail timing: the frame moves slowly, then its labels settle
     into place. Only the single rail width changes layout; every child motion
     below is transform/opacity on the compositor. The account menu is excluded
     so its fixed/absolute positioning and independent popover animation remain
     untouched. */
  .tj-sidebar { transition-duration:.48s; transition-timing-function:cubic-bezier(.16,1,.3,1); }
  .tj-sidebar :is(.tj-nav-item > svg, .tj-nav-item > .tj-nav-symbol, .tj-sidebar-profile-avatar, .tj-sidebar-user .tj-account-initial) { transform:none; transition:transform .48s cubic-bezier(.16,1,.3,1), filter .24s ease; will-change:auto; }
  .tj-sidebar-collapsed :is(.tj-nav-item > svg, .tj-nav-item > .tj-nav-symbol) { transform:none; }
  .tj-sidebar-collapsed .tj-sidebar-profile-avatar, .tj-sidebar-collapsed .tj-sidebar-user .tj-account-initial { transform:none; }
}
@media (min-width: 901px) and (hover: hover) and (prefers-reduced-motion: no-preference) { .tj-sidebar { transition:width .9s cubic-bezier(.22,1,.36,1), padding .9s cubic-bezier(.22,1,.36,1); } }
@keyframes tj-sidebar-content-in { from { opacity:0; transform:none; } to { opacity:1; transform:none; } }
@keyframes tj-sidebar-section-in { from { opacity:0; transform:none; } to { opacity:1; transform:none; } }
@keyframes tj-sidebar-active-in { from { clip-path:inset(0 100% 0 0 round 8px); } to { clip-path:inset(0 0 0 0 round 8px); } }
@media (prefers-reduced-motion: reduce) { .tj-sidebar *, .tj-sidebar *::before, .tj-sidebar *::after { animation:none !important; transition-duration:.01ms !important; } }
/* Shared content-surface shape: softer, more tactile corners without changing controls or tables. */
.tj-card, .tj-panel, .tj-tlog-card, .tj-reference-markup-card, .tj-command-panel, .tj-personal-profile-card, .tj-personal-appearance-card, .tj-performance-stat-card, .tj-performance-instrument-card, .tj-live-panel, .tj-review-library-card, .tj-review-reference-card, .tj-period-review-summary, .tj-period-at-glance, .tj-tradelog-reference-summary { border-radius:22px; box-shadow:0 16px 34px color-mix(in srgb, var(--tj-bg) 24%, transparent); }
.tj-markup-plan-card, .tj-markup-linked-card, .tj-markup-charts-card, .tj-setup-card, .tj-session-card, .tj-performance-mini-metrics > span, .tj-engine-drill-card, .tj-reference-trade-detail-summary > div, .tj-reference-linked-markup { border-radius:16px; }
/* The dashboard KPI row is one shared strip, not five standalone cards. */
/* Calendar is a single workspace: month grid on the left, every performance view beside it. */
.tj-calendar-page { display:grid; gap:14px; }
.tj-calendar-workspace { display:grid; grid-template-columns:minmax(0, 1.35fr) minmax(0, .85fr); align-items:stretch; gap:14px; }
.tj-calendar-workspace .tj-main-attached-calendar { margin-top:0; }
.tj-calendar-insights { min-width:0; min-height:100%; display:grid; align-content:start; gap:14px; padding:18px; border:1px solid var(--tj-border); border-radius:22px; background:var(--tj-panel-alt); box-shadow:inset 0 1px 0 color-mix(in srgb, var(--tj-text) 4%, transparent), 0 12px 30px var(--color-shadow-128); container-type:inline-size; }
.tj-calendar-insights-head { display:flex; align-items:center; justify-content:space-between; gap:12px; padding:0 2px; }
.tj-calendar-insights-head > div { display:grid; gap:3px; }
.tj-calendar-insights-head strong { font-size:1rem; }
.tj-calendar-insights-head span { color:var(--tj-muted); font-size:var(--text-min); line-height:1.4; }
.tj-calendar-insights-head nav { display:flex; flex-shrink:0; gap:4px; padding:3px; border:1px solid var(--tj-border); border-radius:11px; background:var(--tj-panel); }
.tj-calendar-insights-head nav button { min-height:27px; padding:4px 8px; border:0; border-radius:8px; background:transparent; color:var(--tj-muted); font:inherit; font-size:var(--text-min); font-weight:800; cursor:pointer; transition:background .16s ease, color .16s ease; }
.tj-calendar-insights-head nav button:hover { color:var(--tj-text); }
.tj-calendar-insights-head nav .tj-calendar-insight-active { background:var(--tj-accent-muted); color:var(--tj-accent); box-shadow:inset 0 0 0 1px var(--tj-accent-border); }
.tj-calendar-insight-section { min-width:0; display:grid; gap:8px; }
.tj-calendar-insights .tj-panel { padding:13px; border-radius:18px; }
.tj-calendar-insights .tj-panel-head { margin-bottom:8px; font-size:.875rem; }
.tj-calendar-insights .tj-table-wrap { max-height:236px; overflow:auto; scrollbar-width:none; }
.tj-calendar-insights .tj-table-wrap::-webkit-scrollbar { display:none; }
.tj-calendar-insights .tj-perf-table { font-size:var(--text-min); }
.tj-calendar-insights .tj-perf-table th, .tj-calendar-insights .tj-perf-table td { padding:8px 7px; }
.tj-calendar-insights .tj-calendar-period-panel { display:flex; flex-direction:column; overflow:hidden; }
.tj-calendar-insights .tj-calendar-period-panel .tj-table-wrap { width:100%; max-width:100%; flex:1; min-height:0; max-height:388px; }
.tj-calendar-insights .tj-calendar-period-panel .tj-perf-table { min-width:100%; height:100%; font-variant-numeric:tabular-nums; }
.tj-calendar-insights .tj-calendar-period-panel .tj-perf-table thead th { position:sticky; top:0; z-index:1; background:var(--tj-panel-alt); }
.tj-calendar-insights .tj-calendar-period-panel .tj-perf-table tbody tr { height:63px; }
.tj-calendar-insights .tj-calendar-period-panel .tj-perf-table td { vertical-align:middle; white-space:nowrap; }
.tj-calendar-insights .tj-calendar-period-panel .tj-perf-table th:last-child, .tj-calendar-insights .tj-calendar-period-panel .tj-perf-table td:last-child { width:76px; overflow:hidden; }
.tj-calendar-insights .tj-calendar-period-panel .tj-statuspill { display:inline-flex; box-sizing:border-box; max-width:100%; overflow:hidden; align-items:center; text-overflow:ellipsis; white-space:nowrap; }
/* Calendar performance can briefly live in a narrow column during a rail
   resize. Simplify the table at its own container width instead of exposing
   only a clipped sliver of the Result column. */
@container (max-width: 520px) {
  .tj-calendar-insights .tj-table-wrap { overflow-x:hidden; }
  .tj-calendar-insights .tj-perf-table { width:100%; min-width:0; table-layout:fixed; }
  .tj-calendar-insights .tj-perf-table th:nth-child(3), .tj-calendar-insights .tj-perf-table td:nth-child(3),
  .tj-calendar-insights .tj-perf-table th:nth-child(4), .tj-calendar-insights .tj-perf-table td:nth-child(4) { display:none; }
  .tj-calendar-insights .tj-perf-table th, .tj-calendar-insights .tj-perf-table td { overflow:hidden; padding-inline:5px; text-overflow:ellipsis; }
  .tj-calendar-insights .tj-inline-bar { gap:4px; }
  .tj-calendar-insights .tj-inline-bar .tj-bar-track { width:44px !important; }
  .tj-calendar-insights .tj-statuspill { max-width:100%; overflow:hidden; text-overflow:ellipsis; }
}
@container (max-width: 250px) {
  .tj-calendar-insights .tj-perf-table th:nth-child(2), .tj-calendar-insights .tj-perf-table td:nth-child(2),
  .tj-calendar-insights .tj-perf-table th:nth-child(5), .tj-calendar-insights .tj-perf-table td:nth-child(5) { display:none; }
  .tj-calendar-insights .tj-perf-table th, .tj-calendar-insights .tj-perf-table td { padding-inline:3px; }
  .tj-calendar-insights .tj-statuspill { font-size:var(--text-min); padding:3px 4px; }
}
.tj-calendar-insights .tj-perf-summary-grid { grid-template-columns:repeat(3, minmax(0, 1fr)); gap:7px; margin-top:7px; }
.tj-calendar-insights .tj-perf-summary-card { min-width:0; min-height:64px; display:grid; align-content:center; gap:2px; padding:9px 6px; border-radius:14px; }
.tj-calendar-insights .tj-perf-summary-card > div:nth-child(1) { line-height:1; }
.tj-calendar-insights .tj-perf-summary-card > div:nth-child(2) { font-size:1rem !important; line-height:1.05; white-space:nowrap; }
.tj-calendar-insights .tj-perf-summary-card > div:nth-child(3) { overflow:hidden; font-size:var(--text-min) !important; line-height:1.1; text-overflow:ellipsis; white-space:nowrap; }
.tj-calendar-insights .tj-calendar-daily-panel { display:flex; flex-direction:column; }
.tj-calendar-insights .tj-dow-list { flex:1; display:flex; justify-content:space-evenly; gap:0; padding:7px 0; }
.tj-calendar-insights .tj-dow-row { display:grid; grid-template-columns:38px max-content minmax(0, 1fr) 48px; align-items:center; gap:8px; min-height:34px; }
.tj-calendar-insights .tj-dow-label { width:auto; font-size:.8125rem; }
.tj-calendar-insights .tj-dow-pnl { width:auto; font-size:.8125rem; line-height:1.15; font-variant-numeric:tabular-nums; text-align:left; white-space:nowrap; }
.tj-calendar-insights .tj-dow-bar { width:100%; height:7px; }
.tj-calendar-insights .tj-dow-wr { width:auto; font-size:var(--text-min); text-align:right; white-space:nowrap; }
.tj-calendar-insights .tj-dow-row .tj-daytag, .tj-calendar-insights .tj-dow-count { display:none; }
.tj-calendar-narrative { display:grid; gap:12px; padding:16px 20px 20px; border:1px solid color-mix(in srgb, var(--tj-accent) 30%, var(--tj-border)); background:linear-gradient(135deg, color-mix(in srgb, var(--tj-green) 8%, var(--tj-panel-alt)), var(--tj-panel) 52%, color-mix(in srgb, var(--tj-blue) 7%, var(--tj-panel))); }
.tj-calendar-narrative-head { display:flex; align-items:center; justify-content:space-between; gap:20px; }
.tj-calendar-narrative-head > div:first-child { min-width:0; }
.tj-calendar-narrative h2 { margin:0; font-size:1.18rem; line-height:1.15; }
.tj-calendar-narrative-head p { max-width:720px; margin:6px 0 0; color:var(--tj-muted); font-size:.8rem; line-height:1.45; }
.tj-calendar-narrative-result { flex:0 0 auto; display:grid; justify-items:end; gap:2px; padding:9px 0 9px 18px; border-left:1px solid var(--tj-border); text-align:right; }
.tj-calendar-narrative-result span, .tj-calendar-narrative-metrics small, .tj-calendar-narrative-grid section > span { color:var(--tj-muted); font-size:var(--text-min); font-weight:800; letter-spacing:.8px; }
.tj-calendar-narrative-result strong { font-size:1.4rem; line-height:1.05; }
.tj-calendar-narrative-result small { color:var(--tj-muted); font-size:var(--text-min); }
.tj-calendar-narrative-metrics { display:grid; grid-template-columns:repeat(4, minmax(0, 1fr)); overflow:hidden; border:1px solid var(--tj-border); border-radius:14px; background:color-mix(in srgb, var(--tj-panel-alt) 88%, transparent); }
.tj-calendar-narrative-metrics > span { display:grid; gap:4px; min-width:0; padding:12px 14px; border-right:1px solid var(--tj-border); }
.tj-calendar-narrative-metrics > span:last-child { border-right:0; }
.tj-calendar-narrative-metrics b { color:var(--tj-text); font-size:1rem; font-variant-numeric:tabular-nums; }
.tj-calendar-narrative-metrics b.tj-green { color:var(--tj-green); }
.tj-calendar-narrative-metrics b.tj-red { color:var(--tj-red); }
.tj-calendar-narrative-metrics i { color:var(--tj-muted); font-style:normal; }
.tj-calendar-narrative-grid { display:grid; grid-template-columns:repeat(3, minmax(0, 1fr)); gap:10px; }
.tj-calendar-narrative-grid section { min-width:0; padding:14px; border:1px solid var(--tj-border); border-radius:14px; background:color-mix(in srgb, var(--tj-panel-alt) 76%, transparent); }
.tj-calendar-narrative-grid p { margin:7px 0 0; color:var(--tj-muted); font-size:.8rem; line-height:1.55; }
.tj-calendar-narrative-grid p b { color:var(--tj-text); font-weight:800; }
.tj-calendar-narrative-grid p b.tj-green { color:var(--tj-green); }
.tj-calendar-narrative-grid p b.tj-red { color:var(--tj-red); }
@media (min-width: 1181px) {
  .tj-calendar-insights { grid-template-rows:auto minmax(0, 1fr); }
  .tj-calendar-insight-section { min-height:0; height:100%; display:flex; flex-direction:column; }
  .tj-calendar-insight-section > .tj-panel { flex:1 1 auto; min-height:0; }
  .tj-calendar-insight-section > .tj-perf-summary-grid { margin-top:auto; padding-top:7px; }
}
@media (max-width: 1180px) { .tj-calendar-workspace { grid-template-columns:1fr; }.tj-calendar-insights { grid-template-columns:repeat(2, minmax(0, 1fr)); }.tj-calendar-insights-head, .tj-calendar-insight-section:last-child { grid-column:1 / -1; } }
@media (max-width: 760px) { .tj-calendar-narrative-head { flex-direction:column; gap:10px; }.tj-calendar-narrative-result { width:100%; justify-items:start; padding:10px 0 0; border-top:1px solid var(--tj-border); border-left:0; text-align:left; }.tj-calendar-narrative-metrics { grid-template-columns:repeat(2, minmax(0, 1fr)); }.tj-calendar-narrative-metrics > span:nth-child(2) { border-right:0; }.tj-calendar-narrative-metrics > span:nth-child(-n+2) { border-bottom:1px solid var(--tj-border); }.tj-calendar-narrative-grid { grid-template-columns:1fr; } }
@media (max-width: 680px) { .tj-calendar-insights { grid-template-columns:1fr; }.tj-calendar-insights-head, .tj-calendar-insight-section:last-child { grid-column:auto; }.tj-calendar-insights-head { align-items:flex-start; flex-direction:column; }.tj-calendar-insights .tj-perf-summary-grid { grid-template-columns:1fr; }.tj-calendar-insights .tj-table-wrap { max-height:220px; }.tj-calendar-insights .tj-dow-row { grid-template-columns:32px max-content minmax(0,1fr) 42px; gap:6px; }.tj-calendar-insights .tj-dow-pnl { font-size:var(--text-min); }.tj-calendar-insights .tj-dow-wr { font-size:var(--text-min); }.tj-calendar-narrative { padding:15px; } }
.tj-content, .tj-modal { overscroll-behavior-y: contain; }
.tj-content-inner, .tj-page-transition, .tj-view-transition, .tj-subview-transition { min-width: 0; max-width: 100%; }
.tj-root :is(.tj-card, .tj-panel, .tj-field, .tj-grid2, .tj-grid3, .tj-grid4) > * { min-width: 0; }
.tj-root :is(.tj-card, .tj-panel, .tj-modal) { overflow-wrap: anywhere; }
.tj-root img { max-width: 100%; }
.tj-account-menu { max-height: calc(100dvh - 90px); overflow-y: auto; overscroll-behavior: contain; }
@media (max-width: 900px) {
  /* Keep the compact app shell intentional on phones and narrow desktop windows.
     The root still fills the viewport; these small insets preserve the rounded chrome. */
  .tj-main { height: 100%; min-height: 0; }
  .tj-topbar { margin: max(8px, env(safe-area-inset-top)) 8px 0; border: 1px solid var(--tj-border); border-radius: 22px; background: var(--tj-chrome); box-shadow: 0 12px 28px color-mix(in srgb, var(--tj-bg) 44%, transparent); }
  .tj-content { margin: 8px; border: 1px solid var(--tj-border); border-radius: 22px; background: var(--tj-bg); }
  .tj-sidebar { top: max(8px, env(safe-area-inset-top)); left: 8px; height: calc(100dvh - env(safe-area-inset-top) - env(safe-area-inset-bottom) - 16px); margin: 0; border: 1px solid var(--tj-border); border-radius: 24px; background: var(--tj-chrome); box-shadow: 0 18px 42px color-mix(in srgb, var(--tj-bg) 58%, transparent); isolation: isolate; padding-bottom: max(14px, env(safe-area-inset-bottom)); }
  .tj-sidebar.tj-sidebar-collapsed { width: min(86vw, 340px); min-width: min(86vw, 340px); left:calc(-1 * min(86vw, 340px) - 8px);transform:none; }
  .tj-sidebar.tj-sidebar-shown { left:8px; transform:none; box-shadow: 18px 0 42px var(--color-shadow-131); }
  .tj-sidebar-shown .tj-theme-nav { width: 100%; min-height: 40px; justify-content: flex-start; gap: 10px; margin: 0; padding: 9px 10px; border: 1px solid transparent; }
  .tj-sidebar-shown .tj-theme-nav > span:last-child { color: inherit; font-family: var(--font-sans); font-size: .875rem; font-weight: inherit; line-height: normal; }
  .tj-account-menu, .tj-sidebar-collapsed .tj-account-menu { position: fixed; left: 10px; bottom: 76px; width: min(320px, calc(100vw - 20px)); }
  .tj-modal-overlay { z-index: 80; padding: 12px; }
  .tj-modal { max-height: calc(100dvh - 24px); }
  .tj-attached-calendar-grid { min-width: 0; grid-template-columns: repeat(7, minmax(0, 1fr)); }
  .tj-attached-week-heading { display: none; }
  .tj-attached-week { grid-column: 1 / -1; min-height: 52px; display: grid; grid-template-columns: auto auto minmax(24px, 1fr) auto; align-items: center; gap: 10px; }
  .tj-attached-week span { white-space: normal; }
  .tj-attached-month-nav { flex-wrap: wrap; }
}
@media (max-width: 600px) {
  .tj-root { background-attachment: scroll; }
  .tj-content { padding: 12px 10px max(18px, env(safe-area-inset-bottom)); }
  .tj-topbar { padding: 10px; backdrop-filter:none; }
  .tj-topbar-left { flex: 1; }
  .tj-modal-overlay { padding: 8px; padding-top: max(8px, env(safe-area-inset-top)); padding-bottom: max(8px, env(safe-area-inset-bottom)); }
  .tj-modal { width: 100%; max-height: calc(100dvh - 16px - env(safe-area-inset-top) - env(safe-area-inset-bottom)); border-radius: 14px; }
  .tj-modal-head { padding: 12px; gap: 8px; }
  .tj-modal-head-actions { flex-shrink: 0; }
  .tj-modal-body { padding: 12px; }
  .tj-modal-actions { flex-wrap: wrap; }
  .tj-input { font-size: 16px; min-height: 44px; }
  .tj-markup-meta-row .tj-input, .tj-markup-pair-row .tj-input, .tj-trade-identity-grid .tj-input { height: 44px; min-height: 44px; }
  .tj-root :is(.tj-btn-primary, .tj-btn-outline, .tj-nav-item, .tj-account-row, .tj-icon-btn) { min-height: 40px; }
  .tj-icon-btn { min-width: 40px; }
  .tj-grid2, .tj-grid3, .tj-grid4, .tj-guardrail-grid, .tj-dashboard-analytics-grid, .tj-management-grid { grid-template-columns: minmax(0, 1fr); }
  .tj-analytics-deck-tabs, .tj-engine-tabs { flex-wrap: wrap; overflow: visible; }
  .tj-analytics-deck-tabs > *, .tj-engine-tabs > * { flex: 1 1 auto; white-space: normal; }
  .tj-reference-trade-right, .tj-reference-trade-left, .tj-reference-linked-markup, .tj-linked-markup-trade { flex-wrap: wrap; gap: 8px; }
  .tj-settings-account-hero { grid-template-columns: minmax(0, 1fr); }
  .tj-reference-flow-metrics, .tj-tradelog-reference-summary { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .tj-markup-filter-popover, .tj-tradelog-filter-popover, .tj-analytics-period-popover { max-width: calc(100vw - 48px); }
  .tj-attached-calendar { padding: 10px; border-radius: 16px; }
  .tj-attached-calendar-scroll { padding: 5px; border-radius: 12px; }
  .tj-attached-calendar-grid { gap: 3px; }
  .tj-attached-dow { padding: 4px 0; font-size: var(--text-min); letter-spacing: 0; text-align: center; }
  .tj-attached-day { padding: 3px; min-height: 70px; border-radius: 8px; }
  .tj-attached-day-empty { min-height: 70px; }
  .tj-attached-day-pill { flex-direction: column; justify-content: center; padding: 2px 0; gap: 2px; border-radius: 6px; font-size: var(--text-min); }
  .tj-attached-day-pill b { max-width: 100%; }
  .tj-attached-day-pill i { font-size: var(--text-min); }
  .tj-attached-week { grid-template-columns: auto 1fr; padding: 8px; gap: 5px 10px; margin-bottom: 5px; }
  .tj-attached-week strong { text-align: right; }
  .tj-attached-week-bar { grid-column: 1 / -1; }
  .tj-attached-week span { grid-column: 1 / -1; }
  .tj-attached-month-nav { gap: 6px; }
  .tj-attached-month-nav strong { font-size: 1rem; }
  .tj-attached-month-result { justify-content: flex-start; white-space: normal; }
}
@media (max-width: 600px) { .tj-profile-summary-grid, .tj-profile-account-security-options { grid-template-columns: 1fr; }.tj-profile-summary-grid > section, .tj-profile-account-email, .tj-profile-account-security-options .tj-profile-danger { min-height: auto; }.tj-profile-reference-head { flex-wrap: wrap; }.tj-profile-reference-stats { width: 100%; margin-left: 0; }.tj-profile-reference-stats > div { padding-left: 0; border-left: 0; }.tj-profile-reference-edit { margin-left: auto; } }
@media (max-width: 360px) {
  .tj-attached-month-nav .tj-attached-this-month { margin-left: 0; }
}
/* Compact phone layout; desktop sizing and editable input text stay unchanged. */
@media (max-width: 600px) {
  html:has(.tj-root) { font-size: 14px; }
  .tj-reference-dashboard, .tj-performance-workspace { gap: 10px; }
  .tj-attached-calendar-head { gap: 6px; margin-bottom: 8px; }
  .tj-attached-month-nav strong { font-size: 1rem; }
  .tj-attached-month-result { gap: 5px; font-size: .8rem; }
  .tj-attached-day, .tj-attached-day-empty { min-height: 52px; }
  .tj-attached-day-number { margin-bottom: 2px; font-size: var(--text-min); }
  .tj-attached-day-placeholder { border: 0; margin-top: 0; background: none; }
  .tj-attached-day-pill { min-height: 26px; }
  .tj-attached-week { min-height: 28px; grid-template-columns: auto auto minmax(0, 1fr); gap: 3px 7px; padding: 4px 6px; margin-bottom: 2px; border-radius: 6px; }
  .tj-attached-week small { font-size: var(--text-min); letter-spacing: .2px; }
  .tj-attached-week strong { font-size: .8rem; }
  .tj-attached-week span { grid-column: auto; text-align: right; font-size: var(--text-min); white-space: nowrap; }
  .tj-attached-week-bar { display: none; }
}
/* Calendar details are intentionally a compact, centered dialogue—not a drawer. */
.tj-modal-overlay.tj-modal-overlay-centered { align-items: center; justify-content: center; padding: 20px; }
.tj-modal-overlay.tj-modal-overlay-centered .tj-calendar-day-modal { width: min(560px, calc(100vw - 40px)); height: auto; max-height: calc(100dvh - 40px); border-radius: 14px; animation: none; }
.tj-modal-overlay.tj-modal-overlay-centered .tj-finance-reminder { width: min(430px, calc(100vw - 40px)); height: auto; max-height: calc(100dvh - 40px); border-radius: 14px; animation: none; }.tj-finance-reminder .tj-modal-head { padding: 13px 15px; }.tj-finance-reminder .tj-modal-body { padding: 15px; }
.tj-attached-day-finance { border-color: var(--tj-purple); }.tj-attached-day-cash-deposit { color: var(--tj-green) !important; background: color-mix(in srgb, var(--tj-green) 15%, var(--tj-panel-alt)) !important; border-color: color-mix(in srgb, var(--tj-green) 60%, var(--tj-border)) !important; }.tj-attached-day-cash-withdrawal { color: var(--tj-red) !important; background: color-mix(in srgb, var(--tj-red) 15%, var(--tj-panel-alt)) !important; border-color: color-mix(in srgb, var(--tj-red) 60%, var(--tj-border)) !important; }.tj-attached-day-cash-transfer { color: var(--tj-purple) !important; background: color-mix(in srgb, var(--tj-purple) 15%, var(--tj-panel-alt)) !important; border-color: color-mix(in srgb, var(--tj-purple) 60%, var(--tj-border)) !important; }.tj-day-cash-list { display: grid; gap: 6px; margin: 12px 0; padding: 11px; border: 1px solid color-mix(in srgb, var(--tj-purple) 36%, var(--tj-border)); border-radius: 11px; background: color-mix(in srgb, var(--tj-purple) 5%, var(--tj-panel)); }.tj-day-cash-list > strong { color: var(--tj-muted); font-size: var(--text-min); letter-spacing: .8px; }.tj-day-cash-item { display: flex; justify-content: space-between; gap: 10px; font-size: var(--text-min); }.tj-day-cash-item span { color: var(--tj-muted); }.tj-finance-reminder-copy { display: grid; justify-items: center; gap: 8px; text-align: center; }.tj-finance-reminder-copy svg { color: var(--tj-purple); }.tj-finance-reminder-copy p { margin: 0; color: var(--tj-muted); font-size: .83rem; }.tj-finance-reminder-list { display: grid; gap: 7px; margin-top: 14px; }.tj-finance-reminder-list > div { display:flex; justify-content:space-between; gap:10px; padding:9px; border:1px solid var(--tj-border); border-radius:9px; font-size:.8rem; }.tj-finance-reminder-list strong { color:var(--tj-purple); }

/* Finance — account-scoped cash ledger and savings plans. */
.tj-attached-day-finance { border-color: color-mix(in srgb, var(--tj-purple) 50%, var(--tj-border)); background: color-mix(in srgb, var(--tj-purple) 9%, var(--tj-panel)); }.tj-attached-day-cash b { color: var(--tj-purple); }
.tj-finance-page { display: grid; gap: 14px; }.tj-finance-hero span, .tj-finance-card-title small, .tj-finance-summary small, .tj-finance-saving small { color: var(--tj-muted); font-size: var(--text-min); font-weight: 800; letter-spacing: 1px; }.tj-finance-layout { display: grid; grid-template-columns: minmax(0, 1fr) minmax(230px, 28%); align-items: start; gap: 14px; }.tj-finance-ledger { padding: 14px; }.tj-finance-card-title { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-bottom: 13px; }.tj-finance-card-title > div { display: grid; gap: 3px; }.tj-finance-card-title strong { font-size: .95rem; }.tj-finance-card-title > span { padding: 4px 7px; border: 1px solid var(--tj-border); font-size: var(--text-min); letter-spacing: .7px; color: var(--tj-muted); }.tj-finance-form { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 9px; }.tj-finance-form .tj-field { min-width: 0; }.tj-finance-record { margin-top: 10px; }.tj-finance-movement-list { max-height: 390px; overflow: auto; margin-top: 14px; border-top: 1px solid var(--tj-border); }.tj-finance-movement { display: grid; grid-template-columns: auto minmax(0, 1fr) auto auto; align-items: center; gap: 10px; padding: 11px 0; border-bottom: 1px solid var(--tj-border); }.tj-finance-movement > i { display: grid; place-items: center; width: 28px; height: 28px; border-radius: 8px; font-style: normal; }.tj-finance-movement-in { color: var(--tj-green); background: color-mix(in srgb, var(--tj-green) 13%, transparent); }.tj-finance-movement-out { color: var(--tj-red); background: color-mix(in srgb, var(--tj-red) 12%, transparent); }.tj-finance-movement > div { min-width: 0; display: grid; gap: 2px; }.tj-finance-movement strong { font-size: .8rem; }.tj-finance-movement span { overflow: hidden; color: var(--tj-muted); font-size: var(--text-min); text-overflow: ellipsis; white-space: nowrap; }.tj-finance-movement > b { font-size: .85rem; font-variant-numeric: tabular-nums; white-space: nowrap; }.tj-finance-delete { width: 29px; height: 29px; padding: 0; display: grid; place-items: center; border: 1px solid color-mix(in srgb, var(--tj-red) 50%, var(--tj-border)); border-radius: 50%; color: var(--tj-red); background: transparent; }.tj-finance-savings { padding: 14px; border: 1px solid var(--tj-border); border-radius: 15px; background: var(--tj-panel); }.tj-finance-empty { padding: 22px 8px; color: var(--tj-muted); font-size: .82rem; text-align: center; }
.tj-finance-card-capital { border-color: color-mix(in srgb, var(--tj-green) 42%, var(--tj-border)); background: color-mix(in srgb, var(--tj-green) 7%, var(--tj-panel)); }.tj-finance-card-capital strong { color: var(--tj-green); }.tj-finance-card-savings { border-color: color-mix(in srgb, var(--tj-purple) 45%, var(--tj-border)); background: color-mix(in srgb, var(--tj-purple) 7%, var(--tj-panel)); }.tj-finance-card-savings strong { color: var(--tj-purple); }.tj-finance-movement:not(.tj-finance-movement-deposit):not(.tj-finance-movement-transfer) > b { color: var(--tj-red); }.tj-finance-movement.tj-finance-movement-deposit > b { color: var(--tj-green); }.tj-finance-movement:not(.tj-finance-movement-deposit):not(.tj-finance-movement-transfer) > i { color: var(--tj-red); }.tj-finance-movement-list { max-height: 365px; }
.tj-finance-form { grid-template-columns: repeat(5, minmax(0, 1fr)); }.tj-import-modal { width: min(620px, calc(100vw - 40px)); height: auto; max-height: calc(100dvh - 40px); border-radius: 14px; }.tj-import-account { display: flex; align-items: center; gap: 9px; margin-bottom: 10px; padding: 10px 12px; border: 1px solid color-mix(in srgb, var(--tj-green) 36%, var(--tj-border)); border-radius: 10px; background: color-mix(in srgb, var(--tj-green) 8%, var(--tj-panel)); color: var(--tj-green); }.tj-import-account > div { display: grid; gap: 2px; }.tj-import-account small { color: var(--tj-muted); font-size: var(--text-min); font-weight: 800; letter-spacing: .8px; }.tj-import-account strong { color: var(--tj-text); font-size: .875rem; }.tj-import-preview { display: grid; gap: 7px; max-height: 245px; overflow: auto; margin-top: 14px; padding: 12px; border: 1px solid var(--tj-border); border-radius: 10px; background: var(--tj-panel-alt); font-size: .8rem; }.tj-import-preview > div { display: flex; justify-content: space-between; gap: 12px; padding-top: 7px; border-top: 1px solid var(--tj-border); }.tj-import-preview span { overflow: hidden; color: var(--tj-muted); text-overflow: ellipsis; white-space: nowrap; }.tj-import-preview small { color: var(--tj-muted); }.tj-import-live { display: flex; align-items: center; gap: 9px; margin-top: 12px; padding: 10px 12px; border: 1px solid color-mix(in srgb, var(--tj-green) 40%, var(--tj-border)); border-radius: 10px; background: color-mix(in srgb, var(--tj-green) 8%, var(--tj-panel)); }.tj-import-live > div { display: grid; gap: 2px; }.tj-import-live strong { font-size: .8125rem; }.tj-import-live span { color: var(--tj-muted); font-size: var(--text-min); }.tj-import-error { margin-top: 12px; padding: 9px 11px; border: 1px solid color-mix(in srgb, var(--tj-red) 55%, var(--tj-border)); border-radius: 9px; color: var(--tj-red); background: color-mix(in srgb, var(--tj-red) 8%, var(--tj-panel)); font-size: .8rem; line-height: 1.4; }
.tj-import-button { display: inline-flex; align-items: center; gap: 7px; margin-top: 9px; }.tj-import-progress { width: 30px; height: 30px; flex: 0 0 30px; display: grid; place-items: center; border: 1px solid color-mix(in srgb, var(--tj-green) 52%, var(--tj-border)); border-radius: 50%; background: radial-gradient(circle, var(--tj-panel) 57%, transparent 59%), conic-gradient(var(--tj-green) var(--progress), color-mix(in srgb, var(--tj-green) 17%, var(--tj-panel)) 0); color: var(--tj-text); font-size: var(--text-min); font-style: normal; font-weight: 800; font-variant-numeric: tabular-nums; line-height: 1; text-shadow: 0 1px 1px color-mix(in srgb, var(--tj-panel) 80%, transparent); }
.tj-modal-save { color:var(--tj-accent); border-color:transparent; background:transparent; box-shadow:none; }.tj-modal-save:hover:not(:disabled), .tj-modal-save:focus-visible { background:color-mix(in srgb,var(--tj-accent) 10%, transparent); }.tj-modal-save:disabled { color:var(--tj-muted); background:transparent; }.tj-settings-workspace-heading { gap:9px; }.tj-account-context-grid { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:10px; align-items:stretch; }.tj-account-context-grid > .tj-field { margin:0; padding:12px; border:1px solid var(--tj-border); border-radius:12px; background:var(--tj-panel-alt); }.tj-account-context-grid .tj-field-label { min-height:18px; }.tj-balance-context-card { min-width:0; display:flex; flex-direction:column; align-items:flex-start; justify-content:center; gap:5px; padding:12px; border:1px solid var(--tj-border); border-radius:12px; background:var(--tj-panel-alt); color:var(--tj-text); text-align:left; transition:border-color .16s ease, background .16s ease, transform .16s ease; }.tj-balance-context-card:hover { }.tj-balance-context-card-active { border-color:var(--tj-accent); background:color-mix(in srgb,var(--tj-accent) 11%,var(--tj-panel-alt)); box-shadow:0 0 0 1px color-mix(in srgb,var(--tj-accent) 28%,transparent); }.tj-balance-context-card small { color:var(--tj-muted); font-size:var(--text-min); font-weight:800; letter-spacing:.08em; }.tj-balance-context-card-active small { color:var(--tj-accent); }.tj-balance-context-card strong { overflow:hidden; width:100%; text-overflow:ellipsis; white-space:nowrap; font-size:.88rem; }.tj-balance-context-card span { color:var(--tj-accent); font-weight:700; font-size:var(--text-min); }.tj-settings-selected-balance { margin:14px 0 8px; color:var(--tj-muted); font-size:.8rem; }.tj-settings-selected-balance b { color:var(--tj-text); }.tj-balance-context-actions { display:flex; align-items:center; flex-wrap:wrap; gap:8px; margin-top:2px; }.tj-balance-context-actions .tj-settings-hint { flex:1 1 280px; margin:0; }.tj-account-details-grid { grid-template-columns:repeat(4,minmax(0,1fr)); }.tj-account-details-grid .tj-field { min-width:0; } @media (max-width:600px) { .tj-account-details-grid { grid-template-columns:repeat(2,minmax(0,1fr)); } }
@media (max-width:760px) { .tj-account-context-grid { grid-template-columns:1fr; } }
.tj-list-pagination { display: flex; justify-content: flex-end; align-items: center; flex-wrap: wrap; gap: 9px; padding-top: 4px; color: var(--tj-muted); font-size: .8125rem; }.tj-list-pagination > span, .tj-pagination-arrows > span { font-variant-numeric: tabular-nums; }.tj-pagination-arrows { display: inline-flex; align-items: center; gap: 7px; }.tj-pagination-arrows > span { min-width: 42px; text-align: center; }
/* The workspace is intentionally frameless. Individual panels retain their own borders and rounding. */
.tj-content { border: 0; border-radius: 0; background: transparent; box-shadow: none; }
@media (max-width: 900px) { .tj-content { margin: 8px 0 0; } }
/* Shell geometry is defined in shellAlignment.css. */
.tj-main { position: relative; }
.tj-content { padding: 0; }
.tj-content-inner { padding: 24px 32px 36px; }
/* Percentages are a single value, never separate lines. Reserve enough room
   for the meter before allowing the neighbouring cash figure to truncate. */
/* Guardrails: separate amounts from targets so neither is truncated. */
/* The sidebar reduces the journal's usable width long before the browser hits
   a viewport breakpoint. These dashboard grids therefore respond to the page
   column itself, rather than compressing full desktop layouts into it. */
.tj-content-inner { container-type: inline-size; }
.tj-dashboard-account-challenge { display: grid; min-width: 0; gap: 7px; padding: 0 12px; }
.tj-dashboard-account-challenge:first-child { padding-left: 0; }
.tj-dashboard-account-challenge:last-child { padding-right: 0; }
.tj-dashboard-account-challenge + .tj-dashboard-account-challenge { border-left: 1px solid color-mix(in srgb, var(--tj-border) 88%, transparent); }
.tj-dashboard-account-challenge-top { display: flex; align-items: center; justify-content: space-between; gap: 7px; }
.tj-dashboard-account-challenge-top span { min-width: 0; overflow: hidden; color: var(--tj-muted); font-size: var(--text-min); font-weight: 800; letter-spacing: .05em; text-overflow: ellipsis; text-transform: uppercase; white-space: nowrap; }
.tj-dashboard-account-challenge-top b { color: var(--tj-accent); font-size: var(--text-min); font-weight: 800; letter-spacing: .04em; text-transform: uppercase; }
.tj-dashboard-account-challenge > strong { font-size: 1.15rem; font-variant-numeric: tabular-nums; }
.tj-dashboard-account-challenge > i { display: block; height: 5px; overflow: hidden; border-radius: 999px; background: var(--tj-panel-alt); }
.tj-dashboard-account-challenge > i > em { display: block; height: 100%; border-radius: inherit; background: var(--tj-accent); }
.tj-dashboard-account-challenge-complete > i > em { background: var(--tj-green); }
.tj-dashboard-account-challenge > small { min-height: 2.25em; color: var(--tj-muted); font-size: var(--text-min); line-height: 1.25; }
@media (max-width: 700px) { .tj-dashboard-account-challenge { padding: 0; } .tj-dashboard-account-challenge + .tj-dashboard-account-challenge { padding-top: 10px; border-top: 1px solid color-mix(in srgb, var(--tj-border) 88%, transparent); border-left: 0; } }
/* Keep both desktop summary rows equal while retaining the board's original
   vertical information rhythm. */
@media (min-width: 641px) { .tj-tradelog-reference-summary { grid-auto-rows: 1fr; } }
.tj-tradelog-reference-summary > div {
  justify-items: center;
  text-align: center;
}
/* Bar labels and percentages are data tokens, not prose: reserve a whole
   column for them so they never split into vertical fragments. */
/* Markups overview: compact operational summary with the detail aligned along
   the lower edge of every card. */
.tj-markup-overview-metrics { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; margin-top: auto; padding-top: 9px; border-top: 1px solid var(--tj-border); }
.tj-markup-overview-metrics > div { min-width: 0; display: grid; gap: 3px; padding: 0; border: 0; border-radius: 0; background: transparent; }
.tj-markup-overview-metrics small, .tj-markup-overview-bars small { color: var(--tj-muted); font-size: var(--text-min); font-weight: 800; letter-spacing: .65px; text-transform: uppercase; white-space: nowrap; }
.tj-markup-overview-metrics b { min-width: 0; overflow-wrap: anywhere; font-size: 1rem; font-variant-numeric: tabular-nums; line-height: 1.25; white-space: normal; }
/* Six summary metrics belong to one desktop strip; narrower page columns
   still use the responsive layouts below. */
/* Trade Log and Markups need to respond to the journal column, not the whole
   browser: a narrow desktop window can have the same usable width as a phone. */
@container (max-width: 860px) {
  .tj-tradelog-card-grid, .tj-markup-card-grid { grid-template-columns: 1fr; }
  .tj-reference-markup-row { align-items: flex-start; flex-direction: column; }
  .tj-markup-expanded-grid, .tj-markup-charts-head, .tj-markup-chart-columns,
  .tj-reference-trade-main-grid, .tj-reference-journal-grid { grid-template-columns: 1fr; }
  .tj-reference-trade-detail-summary { grid-template-columns: repeat(3, minmax(0, 1fr)); }
}
@container (max-width: 620px) {
  .tj-tradelog-reference-summary, .tj-reference-trade-detail-summary { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .tj-tradelog-reference-summary > div { padding: 10px; }
}
/* A narrow desktop column still has room for two concise journal cards.
   Reserve the one-column stack for actual phone-sized columns. */
@container (min-width: 621px) and (max-width: 860px) {
  .tj-tradelog-card-grid, .tj-markup-card-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .tj-tradelog-card-grid .tj-reference-tradelog-expanded { grid-column: 1 / -1; }
}
@media (max-width: 900px) {
  .tj-topbar { top: max(8px, env(safe-area-inset-top)); }
  .tj-content-inner { padding: 14px; }
}
@media (min-width: 901px) {
  .tj-sidebar.tj-sidebar-shown { width: 180px; }
  .tj-sidebar { height: 100dvh; margin: 0 10px 0; }
  .tj-sidebar.tj-sidebar-collapsed { height: 100dvh; margin: 0 10px; border-radius: 28px; }
  .tj-content { margin: 0 10px 10px 0; }
.tj-topbar { top:0; margin:0 4px 0 0; padding:14px 20px; }
}
/* Desktop rail: reserve the compact icon strip and slide the full sidebar over
   it. This keeps the workspace stable while the sidebar uses the same
   transform-only motion as the header. */
@media (min-width: 901px) and (prefers-reduced-motion: no-preference) {
  .tj-sidebar { position:absolute; top:0; left:10px; width:180px; min-width:180px; height:100dvh; margin:0; padding:18px 14px; border-radius:24px; transform:none; transition:transform .9s cubic-bezier(.22,1,.36,1); will-change:auto; }
  .tj-sidebar.tj-sidebar-shown { width:180px; min-width:180px; padding:18px 14px; transform:none; }
  .tj-sidebar.tj-sidebar-collapsed { width:64px; min-width:64px; padding:14px 8px; transform:none; }
  .tj-sidebar-collapsed .tj-sidebar-header { display:flex; justify-content:flex-end; }
  .tj-sidebar-collapsed .tj-sidebar-profile { width:46px; align-self:flex-end; }
  .tj-sidebar-collapsed .tj-sidebar-scroll { align-items:flex-end; }
  .tj-sidebar-collapsed .tj-nav, .tj-sidebar-collapsed .tj-sidebar-footer { align-self:flex-end; }
}
@media (min-width: 901px) and (max-height: 960px) {
  .tj-sidebar-collapsed .tj-nav-item { min-height: 38px; }
  .tj-sidebar-collapsed .tj-sidebar-profile { min-height: 44px; margin-bottom: 8px; padding-bottom: 8px; }
  .tj-sidebar-collapsed .tj-sidebar-user { min-height: 44px; }
}
@media (max-width: 600px) { .tj-content-inner { padding: 12px 10px max(18px, env(safe-area-inset-bottom)); } }
@media (prefers-reduced-motion: reduce) { .tj-topbar { transition: none; } }
@media (max-width: 900px) { .tj-finance-layout { grid-template-columns: 1fr; }.tj-finance-form { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@media (max-width: 580px) {.tj-finance-form { grid-template-columns: 1fr; }.tj-finance-movement { grid-template-columns: auto minmax(0, 1fr) auto; }.tj-finance-delete { grid-column: 3; }.tj-finance-movement > b { grid-column: 2; }.tj-finance-movement > div { grid-column: 2; }.tj-finance-movement > i { grid-row: span 2; }.tj-import-modal { width: min(100%, calc(100vw - 24px)); }.tj-import-preview > div { font-size: var(--text-min); } }
.tj-settings-linked-grid { grid-template-columns: repeat(4, minmax(0, 1fr)); }
@media (max-width: 480px) { .tj-settings-linked-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
/* A small global type reduction keeps every journal page more compact. */
html { font-size: 15px; }
@media (min-width: 621px) { .tj-modal .tj-trade-pnl-grid { grid-template-columns: repeat(4, minmax(0, 1fr)) !important; } }
@media (min-width: 621px) { .tj-modal .tj-trade-entry-grid { grid-template-columns: repeat(4, minmax(0, 1fr)) !important; } }
@media (min-width: 621px) { .tj-modal .tj-trade-core-grid { grid-template-columns: repeat(4, minmax(0, 1fr)) !important; } }
@media (max-width: 620px) { .tj-modal .tj-trade-pnl-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@media (max-width: 620px) { .tj-modal .tj-trade-entry-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@media (max-width: 620px) { .tj-modal .tj-trade-core-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
/* Keep the expanded Trade Log identity compact: the direction belongs with the
   instrument, leaving its timestamps and review controls their own room. */
.tj-reference-tradelog-expanded .tj-tlog-row {
  display: grid;
  grid-template-columns: 165px 165px 165px minmax(120px, 1fr) auto auto auto;
  align-items: center;
  gap: 0;
}
.tj-reference-tradelog-expanded .tj-markup-round-button { margin-left: 8px; }
@media (max-width: 1100px) {
  .tj-reference-tradelog-expanded .tj-tlog-row { align-items: stretch; flex-direction: column; }
}
/* Expanded trade cards use the complete row in compact desktop grids. This
   leaves a dedicated timestamp line beneath the instrument and prevents the
   P&L, review status, and action buttons from overlapping it. */
@container (max-width: 1250px) {
  .tj-reference-tradelog-expanded .tj-tlog-row { align-items: stretch; flex-direction: column; }
}

/* Sidebar and header restored from the supplied reference project. */
.tj-sidebar {
  position:relative !important;
  left:auto !important;
  width:220px !important;
  min-width:0 !important;
  height:100vh !important;
  margin:0 !important;
  padding:18px 14px !important;
  overflow:visible;
  transform:none !important;
  border:1px solid var(--tj-border) !important;
  border-radius:28px !important;
  background:var(--tj-chrome) !important;
  box-shadow:12px 0 28px var(--color-shadow-129) !important;
}
.tj-sidebar.tj-sidebar-collapsed { width:64px !important; min-width:0 !important; padding:14px 8px !important; transition:width .62s cubic-bezier(.22,1,.36,1), padding .62s cubic-bezier(.22,1,.36,1); }
.tj-sidebar-toggle { width:32px; height:32px; min-width:32px; min-height:32px; flex:0 0 32px; display:grid; place-items:center; padding:0; line-height:0; background:var(--tj-panel-alt); border:1px solid var(--tj-border); border-radius:9px; }
.tj-sidebar-toggle svg { display:block; }
@media (min-width:768px) {
  .tj-sidebar.tj-sidebar-shown { width:180px !important; }
  .tj-sidebar { height:100dvh !important; margin:0 16px 0 10px !important; transition:width .9s cubic-bezier(.22,1,.36,1), padding .9s cubic-bezier(.22,1,.36,1); }
  .tj-sidebar-collapsed .tj-sidebar-header { justify-content:center; }
  .tj-sidebar-collapsed .tj-sidebar-profile { align-self:center; }
  .tj-sidebar-collapsed .tj-sidebar-scroll { align-items:center; }
  .tj-sidebar-collapsed .tj-nav, .tj-sidebar-collapsed .tj-sidebar-footer { align-self:center; }
  .tj-content { margin:0 10px 10px 0; }
  .tj-topbar { top:0; margin:0 10px 0 0; padding:14px 20px; }
}

/* Standalone backtest workspace. It intentionally shares no live-trade links. */
.tj-backtest-workspace { display:grid; gap:16px; }
.tj-backtest-hero { display:flex; align-items:end; justify-content:space-between; gap:20px; padding:4px 2px 2px; }
.tj-backtest-hero > div { min-width:0; }.tj-backtest-hero-actions { display:flex; flex-wrap:wrap; justify-content:flex-end; gap:8px; }.tj-backtest-hero-actions .tj-btn-outline { min-height:38px; }.tj-backtest-hero span, .tj-backtest-summary span, .tj-backtest-log-card header span, .tj-backtest-list small { color:var(--tj-muted); font-size:var(--text-min); font-weight:800; letter-spacing:.1em; text-transform:uppercase; }
.tj-backtest-hero h2 { width:fit-content; max-width:100%; margin:5px 0 4px; color:var(--tj-green); font-size:clamp(1.35rem,2.4vw,2rem); letter-spacing:-.045em; } @supports ((background-clip:text) or (-webkit-background-clip:text)) { .tj-backtest-hero h2 { background:linear-gradient(105deg,var(--tj-green) 0%,color-mix(in srgb,var(--tj-green) 40%,var(--tj-text)) 32%,var(--tj-text) 52%,color-mix(in srgb,var(--tj-green) 75%,var(--tj-text)) 76%,var(--tj-green) 100%); background-clip:text; -webkit-background-clip:text; color:transparent; -webkit-text-fill-color:transparent; } } @media (forced-colors:active) { .tj-backtest-hero h2 { background:none; color:CanvasText; -webkit-text-fill-color:CanvasText; } } .tj-backtest-hero p { margin:0; color:var(--tj-muted); font-size:.86rem; }
.tj-backtest-summary { display:grid; grid-template-columns:repeat(5,minmax(0,1fr)); gap:10px; }.tj-backtest-summary .tj-card { display:grid; gap:7px; min-height:114px; padding:15px; }.tj-backtest-summary strong { color:var(--tj-text); font-size:1.45rem; line-height:1; font-variant-numeric:tabular-nums; }.tj-backtest-summary small { color:var(--tj-muted); font-size:var(--text-min); }
.tj-backtest-log-card { overflow:hidden; padding:0; }.tj-backtest-log-card > header { display:flex; align-items:center; justify-content:space-between; gap:16px; padding:16px 18px; border-bottom:1px solid var(--tj-border); }.tj-backtest-log-card > header > div:first-child { display:grid; gap:4px; }.tj-backtest-log-card > header strong { color:var(--tj-text); font-size:1rem; }.tj-backtest-filters { display:flex; flex-wrap:wrap; justify-content:flex-end; gap:8px; }.tj-backtest-filters .tj-input { width:auto; min-width:132px; min-height:34px; padding-block:6px; font-size:var(--text-min); }
.tj-backtest-list { display:grid; }.tj-backtest-list article { display:grid; grid-template-columns:minmax(108px,.85fr) minmax(74px,.55fr) minmax(142px,1fr) minmax(76px,.55fr) minmax(82px,.6fr) minmax(100px,.7fr) 68px; align-items:center; gap:12px; padding:13px 18px; border-bottom:1px solid color-mix(in srgb,var(--tj-border) 78%,transparent); cursor:pointer; transition:background .18s ease; }.tj-backtest-list article:hover, .tj-backtest-list article:focus-visible { background:color-mix(in srgb,var(--tj-accent) 5%,transparent); outline:0; }.tj-backtest-list article:last-child { border-bottom:0; }.tj-backtest-list article.tj-backtest-row-open { border-bottom:0; background:color-mix(in srgb,var(--tj-accent) 5%,transparent); }.tj-backtest-list article > div { display:grid; min-width:0; gap:4px; }.tj-backtest-list article strong { overflow:hidden; color:var(--tj-text); font-size:.86rem; text-overflow:ellipsis; white-space:nowrap; }.tj-backtest-list article span { overflow:hidden; color:var(--tj-muted); font-size:var(--text-min); text-overflow:ellipsis; white-space:nowrap; }.tj-backtest-date small { letter-spacing:normal; text-transform:none; }.tj-backtest-row-actions { display:flex !important; align-items:center; justify-content:flex-end; gap:6px; }.tj-backtest-row-actions .tj-markup-round-button { flex:0 0 30px; width:30px; height:30px; }
.tj-backtest-detail-shell { border-bottom:1px solid color-mix(in srgb,var(--tj-border) 78%,transparent); background:color-mix(in srgb,var(--tj-accent) 4%,var(--tj-panel-alt)); }.tj-backtest-detail { display:grid; gap:12px; }.tj-backtest-detail .tj-reference-trade-detail-summary { margin-bottom:0; }.tj-backtest-brief-tags { display:flex; flex-wrap:wrap; align-items:center; gap:4px; min-height:20px; }.tj-reference-trade-brief-rows .tj-backtest-brief-tags .tj-tag { color:inherit; font-size:var(--text-min); letter-spacing:0; }.tj-reference-trade-brief-rows .tj-backtest-brief-tags .tj-muted-txt { color:var(--tj-muted); font-size:var(--text-min); font-weight:400; letter-spacing:0; }
.tj-tradelog-brief-tags { display:flex; flex-wrap:wrap; align-items:center; gap:4px; min-height:20px; }.tj-reference-trade-brief-rows .tj-tradelog-brief-tags .tj-tag { color:inherit; font-size:var(--text-min); letter-spacing:0; }.tj-reference-trade-brief-rows .tj-tradelog-brief-tags .tj-muted-txt { color:var(--tj-muted); font-size:var(--text-min); font-weight:400; letter-spacing:0; }
/* Live Trade Log evidence uses the full width of its dedicated panel. */
/* Backtest evidence is intentionally larger than live-trade thumbnails. */
.tj-backtest-detail .tj-reference-trade-main-grid { align-items:stretch; }.tj-backtest-detail .tj-reference-trade-markup { display:flex; flex-direction:column; min-height:340px; }.tj-backtest-detail .tj-reference-markup-shots { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); grid-auto-rows:minmax(118px,1fr); flex:1; gap:10px; margin-top:10px; overflow:hidden; padding:0; }.tj-backtest-detail .tj-reference-markup-shots:has(> .tj-image-preview:only-child) { grid-template-columns:1fr; grid-auto-rows:1fr; }.tj-backtest-detail .tj-reference-markup-shots .tj-image-preview { width:100%; min-width:0; height:100%; min-height:118px; flex:none; border-color:color-mix(in srgb,var(--tj-green) 45%,var(--tj-border)); }.tj-backtest-detail .tj-reference-markup-shots .tj-image-preview img { object-fit:cover; }
.tj-backtest-empty { display:grid; justify-items:center; gap:8px; padding:54px 20px; color:var(--tj-muted); text-align:center; }.tj-backtest-empty svg { color:var(--tj-accent); }.tj-backtest-empty strong { color:var(--tj-text); }.tj-backtest-empty span { font-size:.84rem; }.tj-backtest-empty > div { display:flex; flex-wrap:wrap; justify-content:center; gap:8px; margin-top:4px; }.tj-backtest-empty .tj-btn-outline { display:inline-flex; align-items:center; gap:6px; }
@media (max-width:1000px) { .tj-backtest-summary { grid-template-columns:repeat(3,minmax(0,1fr)); }.tj-backtest-list article { grid-template-columns:repeat(3,minmax(0,1fr)) 68px; }.tj-backtest-list article > div:nth-child(4), .tj-backtest-list article > div:nth-child(5), .tj-backtest-list article > div:nth-child(6) { margin-top:4px; } }
@media (max-width:640px) { .tj-backtest-hero, .tj-backtest-log-card > header { align-items:flex-start; flex-direction:column; }.tj-backtest-summary { grid-template-columns:repeat(2,minmax(0,1fr)); }.tj-backtest-filters { justify-content:flex-start; width:100%; }.tj-backtest-filters .tj-input { flex:1 1 130px; }.tj-backtest-list article { grid-template-columns:1fr 1fr 68px; gap:10px; }.tj-backtest-list article > div:nth-child(3) { grid-column:1 / -1; }.tj-backtest-list article > div:nth-child(4), .tj-backtest-list article > div:nth-child(5), .tj-backtest-list article > div:nth-child(6) { margin-top:0; } .tj-backtest-row-actions { grid-column:3; grid-row:1; }.tj-backtest-detail .tj-reference-trade-markup { min-height:300px; }.tj-backtest-detail .tj-reference-markup-shots { grid-template-columns:1fr; grid-auto-rows:minmax(150px,1fr); } }
.tj-finance-movement.tj-finance-movement-transfer > i,
.tj-finance-movement.tj-finance-movement-transfer > b { color:var(--tj-purple) !important; }
.tj-finance-movement.tj-finance-movement-transfer > i { background:color-mix(in srgb,var(--tj-purple) 13%,transparent) !important; }
.tj-finance-movement-transfer > i,
.tj-finance-movement-transfer > b { color:var(--tj-purple) !important; }
.tj-finance-movement-transfer > i { background:color-mix(in srgb,var(--tj-purple) 13%,transparent) !important; }
/* Account Settings reference treatment: quiet blue-charcoal surfaces, a
   seafoam accent and horizontal settings tabs. This stays scoped to the
   settings modal so a personal theme choice still controls the journal. */
.tj-account-settings-hub-modal { --tj-panel:var(--color-surface-132); --tj-panel-alt:var(--color-surface-133); --tj-input-bg:var(--color-surface-134); --tj-border:var(--color-border-135); --tj-text:var(--color-ink-136); --tj-muted:var(--color-ink-137); --tj-accent:var(--color-ink-138); --tj-green:var(--color-ink-138); --tj-chrome:var(--color-surface-139); }
.tj-root .tj-modal.tj-modal-wide.tj-account-settings-hub-modal { width:min(920px,calc(100vw - 32px)); height:min(920px,calc(100dvh - 40px)); border-radius:16px; background:var(--tj-panel); }
.tj-account-settings-hub-modal .tj-modal-head { display:none; }
.tj-account-settings-hub-modal .tj-settings-cancel-text { min-width:88px; min-height:40px; padding:10px 18px; border-radius:10px; }
.tj-account-settings-hub-modal .tj-modal-head > :first-child { display:none; }
.tj-account-settings-hub-modal .tj-settings-account-hero { padding:25px 28px 20px; background:var(--color-surface-132); border-bottom:1px solid var(--tj-border); }
.tj-account-settings-hub-modal .tj-settings-workspace-heading p { color:var(--tj-muted); }
.tj-account-settings-hub-modal .tj-settings-workspace-summary { gap:10px; }
.tj-account-settings-hub-modal .tj-settings-workspace-summary>div { min-width:82px; padding:10px 12px; border:1px solid var(--tj-border); border-radius:10px; background:var(--color-surface-133); }
.tj-account-settings-hub-modal .tj-settings-workspace-summary small { font-size:var(--text-min); }
.tj-account-settings-hub-modal .tj-settings-workspace-summary>div strong { display:block; margin-top:3px; }
.tj-account-settings-hub-modal .tj-settings-workspace-summary>div b { display:block; margin-top:3px; color:var(--tj-accent); font-size:1.22rem; font-variant-numeric:tabular-nums; }
.tj-account-settings-hub-modal .tj-settings-workspace-summary>div em { display:block; margin-top:3px; color:var(--tj-muted); font-size:var(--text-min); font-style:normal; }
.tj-account-settings-hub-modal .tj-settings-hub-content { padding:22px 28px; background:var(--color-surface-132); }
.tj-account-settings-hub-modal .tj-settings-section { border-color:var(--tj-border); border-radius:14px; background:var(--color-surface-133); }
.tj-account-settings-hub-modal .tj-settings-section:not(.tj-settings-section-danger) { background:var(--color-surface-133); }
.tj-account-settings-hub-modal .tj-settings-section-head { padding:16px 18px; }
.tj-account-settings-hub-modal .tj-settings-section-body { padding:16px 18px; }
.tj-account-settings-hub-modal .tj-input { border-color:var(--color-border-142); background:var(--color-surface-143); }
.tj-root .tj-modal.tj-modal-wide.tj-profile-studio-modal { width:min(920px,calc(100vw - 32px)); }
.tj-root.tj-theme-dark .tj-profile-studio-modal { --tj-panel:var(--color-surface-132); --tj-panel-alt:var(--color-surface-133); --tj-input-bg:var(--color-surface-143); --tj-border:var(--color-border-135); --tj-text:var(--color-ink-136); --tj-muted:var(--color-ink-137); }
.tj-profile-studio-modal .tj-modal-head { display:none; }
.tj-root.tj-theme-dark .tj-trade-composer-modal { --tj-panel:var(--color-surface-144); --tj-panel-alt:var(--color-surface-133); --tj-border:var(--color-border-145); --tj-text:var(--color-ink-136); --tj-muted:var(--color-ink-137); --tj-input-bg:var(--color-surface-144); }
.tj-root .tj-modal.tj-modal-wide.tj-trade-composer-modal { width:min(920px,calc(100vw - 40px)); height:min(920px,calc(100dvh - 40px)); border-radius:18px; }
.tj-trade-composer-modal .tj-modal-head { min-height:64px; padding:18px 28px; }
.tj-trade-composer-modal .tj-modal-title { font-size:1.25rem; font-weight:800; }
.tj-trade-composer-modal .tj-modal-head-actions { display:none; }
.tj-trade-composer-modal .tj-modal-header-note { margin-left:auto; color:var(--tj-muted); font-size:.8rem; }
.tj-trade-composer-modal .tj-entry-identity { grid-template-columns:repeat(3,minmax(0,1fr)); padding:16px 28px; gap:12px; background:var(--tj-panel-alt); }
.tj-trade-composer-modal .tj-entry-identity>div { text-align:center; gap:2px; border:0; padding:0; }
.tj-trade-composer-modal .tj-entry-identity small { font-size:var(--text-min); font-weight:400; letter-spacing:.2px; }
.tj-trade-composer-modal .tj-entry-identity strong { font-size:1rem; }
.tj-trade-composer-modal .tj-entry-composer-tabs { margin:12px 28px 0; padding:0; gap:0; border:1px solid var(--tj-border); border-radius:12px; overflow:hidden; }
.tj-trade-composer-modal .tj-entry-composer-tabs button { min-height:44px; border:0; border-radius:0; gap:3px; font-size:.8rem; }
.tj-trade-composer-modal .tj-entry-composer-tabs i { font-size:inherit; opacity:1; }
.tj-trade-composer-modal .tj-entry-composer-tabs i:after { content:' ·'; }
.tj-trade-composer-modal .tj-entry-composer-scroll { padding:14px 28px; }
.tj-trade-composer-modal .tj-trade-reference-card { border:1px solid var(--tj-border); border-radius:14px; background:var(--tj-panel-alt); padding:18px 16px 16px; margin-bottom:14px; }
.tj-trade-composer-modal .tj-trade-reference-card h4 { margin:0 0 14px; font-size:.875rem; font-weight:700; }
.tj-trade-composer-modal .tj-trade-reference-setup .tj-section-label,.tj-trade-composer-modal .tj-trade-reference-accounts>.tj-section-label { display:none; }
.tj-trade-composer-modal .tj-field-label { font-size:var(--text-min); font-weight:400; text-transform:none; letter-spacing:0; margin-bottom:6px; color:var(--tj-muted); }
.tj-trade-composer-modal .tj-input { min-height:42px; border-radius:10px; background:var(--tj-input-bg,var(--tj-panel)); font-size:.875rem; }
.tj-trade-composer-modal .tj-trade-timing-row { display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:10px; margin-top:14px; }
.tj-trade-composer-modal .tj-trade-direction-toggle { display:flex; min-height:40px; border:1px solid var(--tj-border); border-radius:10px; overflow:hidden; background:var(--tj-input-bg,var(--tj-panel)); }
.tj-trade-composer-modal .tj-trade-direction-toggle button { flex:1; border:0; background:transparent; color:var(--tj-muted); font:inherit; font-size:var(--text-min); font-weight:700; cursor:pointer; }
.tj-trade-composer-modal .tj-trade-direction-toggle button[aria-pressed=true] { background:color-mix(in srgb,var(--tj-accent) 10%,var(--tj-panel)); color:var(--tj-accent); }
.tj-trade-composer-modal .tj-trade-direction-toggle button:last-child[aria-pressed=true] { color:var(--tj-red); background:color-mix(in srgb,var(--tj-red) 10%,var(--tj-panel)); }
.tj-trade-composer-modal .tj-calculation-method-toggle button:last-child[aria-pressed=true] { color:var(--tj-accent); background:color-mix(in srgb,var(--tj-accent) 10%,var(--tj-panel)); }
.tj-trade-composer-modal .tj-account-target-result { border:0; background:transparent; padding:0; margin-top:14px; }
.tj-trade-composer-modal .tj-account-target-result>strong { display:block; margin-bottom:12px; font-size:.8rem; color:var(--tj-accent); }
.tj-trade-composer-modal .tj-balance-target-picks label { padding:8px 14px; border-radius:10px; font-size:.8rem; }
.tj-trade-composer-modal .tj-balance-target-picks label:has(input:checked) { border-color:var(--tj-accent); color:var(--tj-accent); background:color-mix(in srgb,var(--tj-accent) 8%,var(--tj-panel)); }
.tj-trade-composer-modal .tj-trade-reference-psychology-grid { display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:10px; }
.tj-trade-composer-modal .tj-trade-reference-psychology-grid>.tj-grid2 { display:contents; }
.tj-trade-composer-modal .tj-trade-image-sessions>div { border:0; padding:0; background:transparent; min-width:0; }
.tj-trade-composer-modal .tj-entry-composer-footer { padding:16px 28px; }
.tj-trade-composer-modal .tj-entry-composer-footer>button { min-height:42px; border-radius:10px; padding:0 20px; }
@media(max-width:700px) { .tj-trade-composer-modal .tj-entry-composer-tabs { margin-left:14px; margin-right:14px; }.tj-trade-composer-modal .tj-entry-composer-scroll { padding:14px; }.tj-trade-composer-modal .tj-trade-timing-row,.tj-trade-composer-modal .tj-trade-reference-psychology-grid { grid-template-columns:repeat(2,minmax(0,1fr)); }.tj-trade-composer-modal .tj-modal-header-note { font-size:var(--text-min); } }
.tj-profile-studio-modal .tj-profile-studio-footer { display:flex; justify-content:flex-end; gap:10px; padding:16px 28px; background:var(--tj-panel); }
.tj-profile-studio-modal .tj-profile-studio-footer>button { min-height:42px; border-radius:10px; padding:0 20px; font-weight:700; }
.tj-profile-studio-modal .tj-profile-studio-footer>.tj-btn-outline { min-width:88px; background:transparent; }
.tj-profile-studio-modal .tj-profile-studio-footer>.tj-btn-primary { min-width:141px; background:var(--tj-accent); color:var(--color-ink-146); }
.tj-profile-studio-modal .tj-personal-profile-card { padding:24px 28px; background:var(--tj-panel); }
.tj-profile-studio-modal .tj-personal-profile-avatar { width:64px; height:64px; border:0; background:var(--tj-accent); color:var(--tj-panel); }
.tj-profile-studio-modal .tj-profile-reference-stats { display:flex; flex-direction:column; gap:4px; text-align:right; }
.tj-profile-studio-modal .tj-profile-reference-stats>div { display:flex; justify-content:flex-end; align-items:center; gap:4px; }
.tj-profile-studio-modal .tj-profile-reference-stats small { font-size:var(--text-min); letter-spacing:0; font-weight:400; }
.tj-profile-studio-modal .tj-profile-reference-edit { border-radius:10px; }
.tj-profile-studio-modal .tj-profile-studio-scroll { padding:18px 28px; }
.tj-profile-studio-modal .tj-personal-appearance-card { margin:0; border-radius:14px; min-width:0; }
.tj-profile-studio-modal .tj-personal-security-card { grid-column:1 / -1; }
.tj-profile-studio-modal .tj-theme-choice-row { display:flex; gap:0; border:1px solid var(--tj-border); border-radius:10px; overflow:hidden; }
.tj-profile-studio-modal .tj-theme-choice-row button { flex:1; min-height:40px; border:0; border-radius:0; }
.tj-profile-studio-modal .tj-accent-row-twelve { display:flex; flex-wrap:wrap; gap:10px; }
.tj-profile-studio-modal .tj-accent-option { width:30px; padding:0; border:0; background:transparent; }
.tj-profile-studio-modal .tj-accent-option i { width:30px; height:30px; }
.tj-profile-studio-modal .tj-accent-option span { display:none; }
.tj-profile-studio-modal .tj-accent-option[aria-pressed=true] i { }
.tj-profile-studio-modal .tj-accent-head { display:block; margin:16px 0 12px; }
.tj-profile-studio-modal .tj-accent-head span { display:block; margin-top:5px; font-size:var(--text-min); }
.tj-profile-studio-modal .tj-regional-fields { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:14px 10px; }
.tj-profile-studio-modal .tj-regional-fields>.tj-field:nth-child(-n+2) { grid-column:1 / -1; }
.tj-profile-studio-modal .tj-personal-security-card>.tj-theme-choice-row { max-width:420px; }
.tj-profile-studio-modal .tj-profile-security-combined { width:min(100%,460px); margin-inline:auto; padding:18px; }
.tj-profile-studio-modal .tj-profile-security-combined>.tj-personal-section-title { margin-bottom:14px; }
.tj-profile-studio-modal .tj-profile-security-grid { display:grid; grid-template-columns:1fr; border-top:1px solid var(--tj-border); }
.tj-profile-studio-modal .tj-profile-security-grid>.tj-personal-appearance-card { display:block; min-height:0; padding:16px 0; border:0; border-radius:0; background:transparent; }
.tj-profile-studio-modal .tj-profile-security-grid>.tj-personal-appearance-card+ .tj-personal-appearance-card { border-top:1px solid var(--tj-border); }
.tj-profile-studio-modal .tj-profile-security-grid .tj-personal-section-title { margin-bottom:12px; }
.tj-profile-studio-modal .tj-cloud-sync-toggle { margin:0; width:100%; }
.tj-profile-studio-modal .tj-cloud-sync-toggle>span { flex:1; min-width:0; }
.tj-profile-studio-modal .tj-cloud-sync-status { font-style:normal; font-size:var(--text-min); color:var(--tj-muted); border:1px solid var(--tj-border); border-radius:20px; padding:4px 10px; }
.tj-profile-studio-modal .tj-profile-account-security-options .tj-profile-account-email { height:auto; }
.tj-profile-studio-modal .tj-profile-account-email>button { max-width:300px; min-height:44px; justify-content:center; text-align:center; border-radius:10px; }
.tj-profile-studio-modal .tj-profile-account-email .tj-password-editor { position:static; margin-top:12px; box-shadow:none; }
@media(max-width:700px) {.tj-profile-studio-modal .tj-profile-security-combined { width:100%; }.tj-profile-studio-modal .tj-profile-studio-scroll { padding:16px; } }
.tj-settings-enabled-fields { border:0; padding:0; margin:0; min-width:0; }
.tj-settings-enabled-fields:disabled { opacity:.5; }
.tj-account-settings-hub-modal .tj-reference-accounts-card,
.tj-account-settings-hub-modal .tj-reference-details-card,
.tj-account-settings-hub-modal .tj-reference-position-card { padding:18px; border:1px solid var(--tj-border); border-radius:14px; background:var(--color-surface-133); min-width:0; }
.tj-account-settings-hub-modal .tj-challenge-reference-layout { display:flex; flex-direction:column; padding:0; border:0; background:transparent; }
.tj-account-settings-hub-modal .tj-challenge-reference-layout>strong { display:none; }
.tj-account-settings-hub-modal .tj-challenge-reference-layout .tj-challenge-mode-buttons { order:-1; display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:12px; padding:0; margin:0 0 16px; border:0; }
.tj-account-settings-hub-modal .tj-challenge-reference-layout .tj-challenge-mode-buttons button { padding:16px; border:1px solid var(--tj-border); border-radius:12px; background:var(--color-surface-143); text-align:left; color:var(--tj-text); }
.tj-account-settings-hub-modal .tj-challenge-reference-layout .tj-challenge-mode-buttons button[aria-pressed=true] { background:var(--accent-soft); color:var(--accent); }
.tj-account-settings-hub-modal .tj-challenge-reference-layout .tj-challenge-mode-buttons small { display:block; margin-top:6px; color:var(--tj-muted); font-size:var(--text-min); font-weight:400; }
.tj-account-settings-hub-modal .tj-challenge-reference-layout .tj-challenge-setup-cards { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:12px; }
.tj-account-settings-hub-modal .tj-challenge-reference-layout .tj-challenge-setup-card { padding:0; border:0; background:transparent; }
@media(max-width:600px) { .tj-account-settings-hub-modal .tj-challenge-reference-layout .tj-challenge-setup-cards { grid-template-columns:1fr; } }
.tj-account-settings-hub-modal .tj-reference-details-card h4,
.tj-account-settings-hub-modal .tj-reference-position-card h4 { margin:0 0 16px; font-size:.94rem; color:var(--tj-text); }
.tj-account-settings-hub-modal .tj-reference-position-card header { display:flex; align-items:center; justify-content:space-between; gap:12px; margin-bottom:16px; }
.tj-account-settings-hub-modal .tj-reference-position-card header h4 { margin:0; }
.tj-account-settings-hub-modal .tj-reference-trade-costs { margin-bottom:16px; padding-bottom:16px; border-bottom:1px solid var(--tj-border); }
.tj-account-settings-hub-modal .tj-reference-trade-costs .tj-chip-row { display:none; }
.tj-account-settings-hub-modal .tj-reference-position-card p { font-size:var(--text-min); color:var(--tj-muted); margin:14px 0 0; }
.tj-account-settings-hub-modal .tj-account-picker-heading { display:flex; align-items:flex-start; justify-content:space-between; gap:16px; margin:0 0 12px; }
.tj-account-settings-hub-modal .tj-account-picker-heading strong { display:block; color:var(--tj-text); font-size:.94rem; }
.tj-account-settings-hub-modal .tj-account-picker-heading p { max-width:440px; margin:3px 0 0; color:var(--tj-muted); font-size:var(--text-min); line-height:1.4; }
.tj-account-mode-toggle { display:flex; overflow:hidden; flex:0 0 auto; border:1px solid var(--tj-border); border-radius:10px; background:var(--color-surface-134); }
.tj-account-settings-hub-modal .tj-account-context-grid { grid-template-columns:repeat(3,minmax(0,1fr)); }
.tj-account-settings-hub-modal .tj-balance-context-card, .tj-account-settings-hub-modal .tj-balance-context-add { min-height:57px; border-radius:11px; background:var(--color-surface-143); }
.tj-account-settings-hub-modal .tj-balance-context-card-active { border-color:var(--tj-accent); background:color-mix(in srgb,var(--tj-accent) 8%,var(--color-surface-143)); box-shadow:none; }
.tj-balance-context-add { display:grid; place-items:center; gap:3px; padding:9px; border:1px dashed var(--color-border-150); border-radius:11px; color:var(--tj-text); font:inherit; cursor:pointer; background:transparent; }
.tj-balance-context-add strong { display:flex; align-items:center; gap:5px; font-size:var(--text-min); }.tj-balance-context-add small { color:var(--tj-muted); font-size:var(--text-min); }
.tj-balance-context-add:hover { color:var(--tj-accent); }
.tj-account-settings-hub-modal .tj-settings-hub-footer { padding:16px 28px; border-top-color:var(--tj-border); background:var(--color-surface-132); }
.tj-account-settings-hub-modal .tj-btn-primary { border-radius:10px; background:var(--color-surface-151); color:var(--color-ink-146); }
@media(max-width:700px) { .tj-root .tj-modal.tj-modal-wide.tj-account-settings-hub-modal { width:calc(100vw - 16px); height:calc(100dvh - 16px); }.tj-account-settings-hub-modal .tj-settings-account-hero { align-items:flex-start; padding:18px; }.tj-account-settings-hub-modal .tj-settings-hub-content { padding:14px; }.tj-account-settings-hub-modal .tj-account-picker-heading { align-items:stretch; flex-direction:column; }.tj-account-mode-toggle { align-self:flex-start; }.tj-account-settings-hub-modal .tj-account-context-grid { grid-template-columns:1fr; } }

/* Blur lives behind readable content, never on its container. */
.tj-privacy-screen {isolation:isolate;}
.tj-privacy-screen::before {content:"";position:absolute;inset:0;z-index:-1;pointer-events:none;border-radius:inherit;backdrop-filter:blur(5px) saturate(1.04);-webkit-backdrop-filter:blur(5px) saturate(1.04);}
.tj-sidebar {isolation:isolate;}
.tj-sidebar::before {content:"";position:absolute;inset:0;z-index:-1;pointer-events:none;border-radius:inherit;backdrop-filter:blur(18px) saturate(1.12);-webkit-backdrop-filter:blur(18px) saturate(1.12);}
.tj-topbar {isolation:isolate;}
.tj-topbar::before {content:"";position:absolute;inset:0;z-index:-1;pointer-events:none;border-radius:inherit;backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);}
.tj-modal-overlay {isolation:isolate;}
.tj-modal-overlay::before {content:"";position:absolute;inset:0;z-index:-1;pointer-events:none;border-radius:inherit;backdrop-filter:blur(2px);-webkit-backdrop-filter:blur(2px);}
.tj-image-viewer {isolation:isolate;}
.tj-image-viewer::before {content:"";position:absolute;inset:0;z-index:-1;pointer-events:none;border-radius:inherit;backdrop-filter:blur(5px);-webkit-backdrop-filter:blur(5px);}
.tj-analytics-period-popover {isolation:isolate;}
.tj-analytics-period-popover::before {content:"";position:absolute;inset:0;z-index:-1;pointer-events:none;border-radius:inherit;backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);}

/* Shared action control standard: the Trade Log's compact rounded rectangles. */
.tj-root .tj-account-delete { min-width:0; padding-inline:12px; }
.tj-root .tj-settings-hub-footer > .tj-btn-outline,.tj-root .tj-settings-hub-footer > .tj-btn-primary { min-width:96px; }
.tj-root .tj-account-settings-redesign .tj-settings-switch-row > .tj-btn-outline { min-height:38px; padding:8px 14px; border-radius:8px !important; }

/* Dashboard visual refinement: keep the existing data and order while making
   the reading hierarchy quieter and more deliberate. These selectors are
   scoped to the Dashboard wrapper so the standalone Calendar stays unchanged. */
/* KPIs 6 → 3 → 2 by workspace width: workspaceAdaptive.css (container journal-workspace). */

/* Desktop Dashboard V2 — scoped so phone Dashboard V6 and all other pages
   retain their own layouts.  Colour comes only from the active journal theme. */

/* Keep the header actions in their original top-right position after removing search. */
@media (min-width:901px) {
  .tj-topbar { position:relative; }
  /* The analytics period picker has its own page layer. Raise the header only
     while the journal switcher is open so page controls cannot paint through it. */
  .tj-topbar.tj-topbar-account-menu-open { z-index:70; }
  .tj-topbar-actions { position:absolute; right:20px; margin-left:0; }
  .tj-sidebar-v2 .tj-sidebar-settings { display:grid !important; gap:2px; padding-top:10px; border-top:1px solid var(--tj-border); }
  .tj-header-account-control { position:relative; }
  .tj-header-account-switcher { display:inline-flex; align-items:center; gap:8px; min-width:120px; max-width:180px; height:38px; padding:0 10px 0 7px; border:1px solid var(--tj-border); border-radius:10px; background:var(--tj-panel); color:var(--tj-text); font:700 13px var(--font-sans); cursor:pointer; }
  .tj-header-account-switcher > span:nth-child(2) { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
  .tj-header-account-switcher svg { flex:none; margin-left:auto; color:var(--tj-muted); }
  .tj-header-account-switcher .tj-account-initial { width:24px; height:24px; flex:none; font-size:11px; }
  .tj-header-account-control .tj-account-menu { position:absolute; top:calc(100% + 10px); right:0; bottom:auto; left:auto; width:300px; transform-origin:top right; z-index:150; background:var(--tj-panel); opacity:1; }
}

/* Appearance studio — visual theme picker */
.tj-profile-appearance-redesign { padding:22px !important; background:var(--tj-panel) !important; }
.tj-profile-appearance-redesign .tj-theme-choice-row { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:4px; margin:0; padding:4px; border:1px solid var(--tj-border); border-radius:13px; background:var(--raised); }
.tj-profile-appearance-redesign .tj-theme-choice-row .tj-theme-choice { display:inline-flex; align-items:center; justify-content:center; gap:8px; min-height:44px; padding:0 12px; border:0; border-radius:9px; background:transparent; color:var(--tj-muted); font-weight:750; }
.tj-profile-appearance-redesign .tj-theme-choice-row .tj-theme-choice.tj-chip-active { background:var(--accent); color:var(--on-accent); box-shadow:none; }
@media (max-width:600px) { .tj-profile-appearance-redesign { padding:16px !important; } }

/* Profile Settings uses its own final composition. This block lives here
   because this inline sheet is rendered after imported component styles. */
.tj-profile-studio-modal.tj-profile-redesign { display:flex!important; flex-direction:column!important; width:min(760px,calc(100vw - 32px))!important; height:min(816px,calc(100dvh - 32px))!important; max-height:calc(100dvh - 32px)!important; overflow:hidden!important; }
.tj-profile-studio-modal.tj-profile-redesign>.tj-modal-head { display:none!important; }
.tj-profile-studio-modal .tj-personal-profile-card { margin:0!important; padding:16px 20px!important; border:0!important; border-bottom:1px solid var(--border)!important; border-radius:0!important; background:var(--surface)!important; }
.tj-profile-studio-modal .tj-profile-studio { flex:1 1 auto!important; min-height:0!important; overflow:hidden!important; }
.tj-profile-studio-modal .tj-profile-studio-scroll { height:100%!important; padding:16px 20px!important; overflow-y:auto!important; }
.tj-profile-studio-modal .tj-profile-reference-grid { display:grid!important; grid-template-columns:repeat(2,minmax(0,1fr))!important; gap:14px!important; }
.tj-profile-studio-modal .tj-profile-reference-top { grid-column:1/-1!important; display:grid!important; grid-template-columns:minmax(0,1fr)!important; gap:14px!important; }
.tj-profile-studio-modal :is(.tj-profile-appearance-redesign,.tj-profile-region-display-card,.tj-personal-security-card,.tj-profile-security-combined) { width:auto!important; margin:0!important; padding:14px!important; border:1px solid var(--border)!important; border-radius:12px!important; background:var(--raised)!important; }
.tj-profile-studio-modal .tj-profile-card-heading { display:flex!important; align-items:flex-start!important; justify-content:space-between!important; gap:12px!important; margin-bottom:12px!important; }
.tj-profile-studio-modal .tj-profile-card-heading>div { display:grid!important; gap:3px!important; }
.tj-profile-studio-modal .tj-profile-card-heading span { display:block!important; color:var(--muted)!important; font-size:var(--text-min)!important; line-height:1.35!important; }
.tj-profile-studio-modal .tj-profile-card-heading em { padding:3px 8px!important; border:1px solid var(--border)!important; border-radius:999px!important; color:var(--muted)!important; font-size:var(--text-min)!important; font-style:normal!important; }
.tj-profile-studio-modal .tj-theme-choice-three { width:100%!important; max-width:none!important; margin:0 0 12px!important; overflow:hidden!important; border:1px solid var(--border)!important; border-radius:8px!important; }
.tj-profile-studio-modal .tj-profile-appearance-redesign .tj-theme-choice-three { display:grid!important; grid-template-columns:repeat(3,minmax(0,1fr))!important; box-sizing:border-box!important; }
.tj-profile-studio-modal .tj-profile-appearance-redesign .tj-theme-choice-three>.tj-theme-choice { display:flex!important; align-items:center!important; justify-content:center!important; min-width:0!important; padding:0 8px!important; text-align:center!important; white-space:nowrap!important; }
.tj-profile-studio-modal .tj-profile-region-display-card { container-type:inline-size; }
.tj-profile-studio-modal .tj-profile-region-display-card .tj-regional-fields { display:grid!important; grid-template-columns:repeat(3,minmax(0,1fr))!important; gap:10px!important; min-width:0!important; width:100%!important; }
.tj-profile-studio-modal .tj-profile-region-display-card .tj-regional-fields>.tj-field { grid-column:auto!important; grid-row:auto!important; min-width:0!important; width:auto!important; }
.tj-profile-studio-modal .tj-profile-region-display-card .tj-regional-fields :is(.tj-input,.tj-picker-trigger) { width:100%!important; min-width:0!important; }
.tj-profile-studio-modal .tj-profile-region-display-card .tj-profile-display-row { display:grid!important; justify-content:start!important; gap:6px!important; padding:12px 0 0!important; margin-top:12px!important; border-top:1px solid var(--border)!important; }
.tj-profile-studio-modal .tj-profile-region-display-card .tj-theme-choice-row { width:218px!important; overflow:hidden!important; border:1px solid var(--border)!important; border-radius:8px!important; }
.tj-root.tj-theme-light .tj-psychology-mistake-grid header span { border:1px solid color-mix(in srgb,var(--tj-red) 30%,var(--tj-border)); background:color-mix(in srgb,var(--tj-red) 12%,var(--tj-panel)); color:var(--tj-red); }
.tj-profile-studio-modal .tj-profile-security-combined { align-self:stretch!important; }
.tj-profile-studio-modal .tj-profile-security-grid { display:grid!important; grid-template-columns:1fr!important; width:100%!important; border-top:1px solid var(--border)!important; }
.tj-profile-studio-modal .tj-profile-security-grid>.tj-personal-appearance-card { display:block!important; min-height:0!important; padding:11px 0 0!important; margin:11px 0 0!important; border:0!important; border-top:1px solid var(--border)!important; border-radius:0!important; background:transparent!important; }
.tj-profile-studio-modal .tj-profile-security-grid>.tj-personal-appearance-card:first-child { padding-top:0!important; margin-top:0!important; border-top:0!important; }
.tj-profile-studio-modal .tj-profile-studio-footer { position:relative!important; z-index:1!important; margin:0!important; padding:12px 20px!important; border-top:1px solid var(--border)!important; background:var(--surface)!important; }
@media(max-width:640px) { .tj-profile-studio-modal.tj-profile-redesign { width:calc(100vw - 16px)!important; height:calc(100dvh - 16px)!important; }.tj-profile-studio-modal .tj-profile-reference-grid { grid-template-columns:1fr!important; } }
@container (max-width:360px) { .tj-profile-studio-modal .tj-profile-region-display-card .tj-regional-fields { grid-template-columns:1fr!important; } }

`;

/* =============================== AUTH ROOT =============================== */
/* Gates the app behind real Supabase authentication. Session state is
   restored from Supabase's own persisted session (localStorage-backed by
   the SDK itself, refreshed automatically) — not a custom scheme.        */

export default function AppRoot() {
  const requestedPage = useRef(JOURNAL_PAGES_BY_PATH[window.location.pathname]);
  const [sessionTheme] = useSiteTheme();
  const [user, setUser] = useState(undefined); // undefined = checking, null = logged out
  const [membership, setMembership] = useState({ status: 'unauthenticated', membership: null, error: '' });
  const { access: memberAccess, refresh: refreshMemberAccess, markDeleting: markMemberDeleting } = useMemberAccess(user?.id);
  const [passwordRecovery, setPasswordRecovery] = useState(false);
  const [financialDisclaimer, setFinancialDisclaimer] = useState(null);
  const [financialDisclaimerBusy, setFinancialDisclaimerBusy] = useState(false);
  useEffect(() => {
    if (user?.user_metadata?.language) setLanguage(user.user_metadata.language);
  }, [user?.id]);

  // Membership is refreshed for every authenticated account identity. It is
  // deliberately never persisted in browser storage and is not an authority:
  // Supabase's current JWT and RLS policies remain the source of truth.
  useEffect(() => {
    let cancelled = false;
    if (!user?.id) {
      setMembership({ status: 'unauthenticated', membership: null, error: '' });
      return undefined;
    }
    setMembership({ status: 'loading', membership: null, error: '' });
    let request = 0;
    let lastRun = 0;
    const refresh = async (event) => {
      // Tab returns reuse the last answer for five minutes; the first load always runs.
      if (event && Date.now() - lastRun < 5 * 60 * 1000) return;
      lastRun = Date.now();
      const sequence = ++request;
      const next = await resolveJournalMembership({ authenticated: true });
      if (!cancelled && sequence === request) setMembership(next);
    };
    void refresh();
    const resume = (event) => { if (document.visibilityState === 'visible') void refresh(event); };
    // Image grants can change independently while whole-journal preview stays off.
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', resume);
    return () => {
      cancelled = true;
      window.removeEventListener('focus', refresh);
      document.removeEventListener('visibilitychange', resume);
    };
  }, [user?.id]);

  useEffect(() => {
    let cancelled = false;

    // Restore whatever session Supabase already has persisted (this is what
    // makes "close the browser, come back later, still logged in" work).
    (async () => {
      const session = await getSession();
      if (!cancelled) { await activatePrivateUser(session?.user?.id || null); if (!cancelled) setUser(session ? session.user : null); }
    })();

    // Live updates: covers sign-in, sign-out in another tab, token refresh,
    // and the special PASSWORD_RECOVERY event fired when someone arrives via
    // a "reset your password" email link.
    const unsubscribe = onAuthStateChange((event, session) => {
      if (cancelled) return;
      if (event === "PASSWORD_RECOVERY") { setPasswordRecovery(true); return; }
      setUser(session ? session.user : null);
    });

    return () => { cancelled = true; unsubscribe(); };
  }, []);

  // iOS standalone launches can reopen the installed app at `/` rather than
  // its last in-app route. Restore the signed-in person's remembered page
  // before PublicSite is allowed to render.
  useEffect(() => {
    if (!user || JOURNAL_PAGES_BY_PATH[window.location.pathname]) return;
    const destination = requestedPage.current || resolveStartPage(user.user_metadata, readActivePage(user.id));
    const destinationPath = JOURNAL_PATHS[destination] || JOURNAL_PATHS.dashboard;
    window.history.replaceState(window.history.state, "", destinationPath);
    setUser(current => current ? { ...current } : current);
  }, [user?.id]);

  useEffect(() => {
    let cancelled = false;
    if (!user?.id) {
      setFinancialDisclaimer(null);
      return undefined;
    }
    setFinancialDisclaimer({ checking: true, accepted: false, error: '' });
    void getFinancialDisclaimerStatus(user.id).then((status) => {
      if (!cancelled) setFinancialDisclaimer({ checking: false, ...status });
    });
    return () => { cancelled = true; };
  }, [user?.id]);

  if (user === undefined) {
    return <JournalPreloader theme={sessionTheme} />;
  }

  if (passwordRecovery) {
    return <ResetPasswordForm onDone={() => setPasswordRecovery(false)} />;
  }

  if (user && JOURNAL_PAGES_BY_PATH[window.location.pathname]) {
    if (financialDisclaimer?.checking || financialDisclaimer === null) return <JournalPreloader theme={sessionTheme} />;
    if (!financialDisclaimer.accepted) {
      return <FinancialDisclaimerGate
        busy={financialDisclaimerBusy}
        error={financialDisclaimer.error}
        onLogout={async () => { const result = await signOut(); if (!result.error) setUser(null); }}
        onAccept={async () => {
          setFinancialDisclaimerBusy(true);
          const result = await acceptFinancialDisclaimer();
          setFinancialDisclaimerBusy(false);
          if (result.error) setFinancialDisclaimer(current => ({ ...current, error: result.error }));
          else setFinancialDisclaimer({ checking: false, accepted: true, acceptedAt: result.acceptedAt, error: '' });
        }}
      />;
    }
  }

  if (user && !JOURNAL_PAGES_BY_PATH[window.location.pathname]) {
    return <JournalPreloader theme={sessionTheme} />;
  }

  if (!user || !JOURNAL_PAGES_BY_PATH[window.location.pathname]) {
    return <PublicSite user={user} onAuthed={(u) => { const destination = requestedPage.current || resolveStartPage(u.user_metadata, readActivePage(u.id)); window.history.replaceState({}, '', JOURNAL_PATHS[destination] || '/dashboard'); setUser(u); }} />;
  }

  return (
    <TradingJournalApp key={user.id}
      user={user}
      membership={applyMemberAccess(membership, memberAccess)}
      memberAccess={memberAccess}
      onRefreshMemberAccess={refreshMemberAccess}
      onMarkDeleting={markMemberDeleting}
      onLogout={async () => { const result = await signOut(); if (!result.error) setUser(null); }}
    />
  );
}
import {backtestLedger} from './backtestLedger.js';

// Helpers the lazily loaded pages in DesktopPages.jsx use.
export { AccountGuardrailsPanel, CalendarPerformanceNarrative, Card, CompactChartTooltip, DEFAULT_MISTAKE_TAGS, DdMoneyCount, Field, ImagePreview, JournalEntryLayout, MONTH_NAMES, Modal, RatingDisplay, ResponsiveContainer, SESSIONS, SHELL_V2, ScreenshotUploader, UI_COLORS, accountGuardrails, allMistakeTags, clamp, classify, closedTrades, computeDayOfWeekPerformance, computeMonthlyPerformance, computeStats, computeWeeklyPerformanceAll, currencySymbol, currentTradeNetPnl, customInstrumentSymbol, financeMovementBelongsToBalance, financeTotals, financeTradingImpact, fmtBalance, fmtMoney, fmtMoneyShort, formatAccountBasePercent, formatDate, formatMonthYear, formatRatio, formatTime, getWeekRangeFromEvents, isRunningTrade, norm, normalizeSession, nowTime, scopeAccountToBalance, screenshotCaption, screenshotSource, todayISO, tradeNote, tradeScreenshotItems, tradingOpeningBalance, useDashboardBalanceCountUp, useDeviceManagementList, wrColorClass };
