import React from "react";
import '@fontsource-variable/inter';
import '@fontsource-variable/jetbrains-mono';
import ReactDOM from "react-dom/client";
import './themeTokens.css?theme-tokens=4';
import './typographyTokens.css';
import './analyticsLayout.css';
import TradingJournal from "./TradingJournal.jsx?header-controls=161";
import PhoneSkeleton from './PhoneSkeleton.jsx';
import {ConfirmationProvider} from './ConfirmationDialog.jsx';
import {MobileAlertProvider} from './MobileAlert.jsx';
import './shellAlignment.css';
import './financeRedesign.css';
import './backtestRedesign.css';
import './calendarDayPopup.css';
import './reviewLibraryRedesign.css';
import './mobileFrame.css';
import './mobileCalendar.css';
import './mobileReview.css';
import './mobileProfile.css?profile-region-layout=1';
import './mobileLogTrade.css';
import './mobileMarkups.css';
import './mobileMarkupsV2.css';
import './mobileDashboard.css';
import './mobileAnalytics.css';
import './mobileAnalyticsV5.css';
import './mobileJournalHubV2.css';
import './mobileBacktest.css';
import './mobilePsychology.css';
import './mobileNews.css';
import './mobileChallenge.css';
import './mobileManagement.css';
import './mobileAccountSettings.css';
import './mobilePopups.css';
import './mobileRules.css';
import './unifiedCardSurfaces.css';
import './tradeLogThemeFix.css?review-controls=3';
import './selectedControlBorders.css?selected-controls=12';
import './borderlessInterface.css?borderless-interface=1';
import './writingFields.css?writing-fields=1';
import './mobileApp.css';
import './mobileAlerts.css';
import './toastRedesign.css';
import './perfTiers.css';
import { useLanguage } from './LanguageSelector';
import { loadAccent } from './siteTheme';
import { installHaptics } from './haptics.js';
import { installChartReveal } from './chartReveal.js';
import { installInputMode } from './inputMode.js';
import { startNativeShell } from './nativeShell.js';
import { applyPerfTier } from './perfTier.js';

const LocalTradeValidationHarness = import.meta.env.DEV
  ? React.lazy(() => import('./LocalTradeValidationHarness.jsx'))
  : null;
const LocalOnboardingHarness = import.meta.env.DEV
  ? React.lazy(() => import('./LocalOnboardingHarness.jsx'))
  : null;
const LocalSetupHarness = import.meta.env.DEV
  ? React.lazy(() => import('./LocalSetupHarness.jsx'))
  : null;
const LocalChallengeHarness = import.meta.env.DEV
  ? React.lazy(() => import('./LocalChallengeHarness.jsx'))
  : null;

function LocalizedApp() {
  const [language] = useLanguage();
  return <ConfirmationProvider><MobileAlertProvider><TradingJournal language={language}/></MobileAlertProvider></ConfirmationProvider>;
}

const DeviceRecovery = React.lazy(() => import('./DeviceRecovery.jsx'));

function AppEntry() {
  if (window.location.pathname === '/device-recovery') return <DeviceRecovery />;
  if (LocalTradeValidationHarness && window.location.pathname === '/__local-validation') return <LocalTradeValidationHarness />;
  if (LocalOnboardingHarness && window.location.pathname === '/__local-onboarding') return <LocalOnboardingHarness />;
  if (LocalSetupHarness && window.location.pathname === '/__local-setup') return <LocalSetupHarness />;
  if (LocalChallengeHarness && window.location.pathname === '/__local-challenge') return <LocalChallengeHarness />;
  return <LocalizedApp />;
}

loadAccent();
installHaptics();
installChartReveal();
installInputMode();
void startNativeShell();
applyPerfTier();
// Keep a single React root when styles or translated copy reload in development.
const appRoot = import.meta.hot?.data.root || ReactDOM.createRoot(document.getElementById("root"));
if (import.meta.hot) import.meta.hot.data.root = appRoot;
appRoot.render(
  <React.StrictMode>
    <React.Suspense fallback={<div style={{minHeight: '100dvh', background: 'var(--bg)'}}><PhoneSkeleton variant="page" label="Loading"/></div>}>
      <AppEntry />
    </React.Suspense>
  </React.StrictMode>
);
