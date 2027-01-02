import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { challengeRulesFor } from './challengeRules.js';
const read = (f) => readFileSync(new URL(f, import.meta.url), 'utf8');

test('Markups is called Trade Plans, lives at /trade-plans, and old /markups links still open it', () => {
  const journal = read('./TradingJournal.jsx');
  assert.match(journal, /\{ id: "markups", label: "Trade Plans", icon: ClipboardList \}/);
  assert.match(journal, /markups:'\/trade-plans'/);
  assert.match(journal, /'\/markups': 'markups'/);
  assert.match(read('./MarkupsRedesign.jsx'), /New trade plan/);
});

test('challenge modes are named by what steps you back, with no Mode 1/2/3', () => {
  assert.equal(challengeRulesFor('risk').title, 'Loss Limit rules');
  assert.equal(challengeRulesFor('streak').title, 'Loss Streak rules');
  assert.equal(challengeRulesFor('adaptive').title, 'Adaptive Risk rules');
  for (const file of ['./ChallengeSetupWindow.jsx', './ChallengeStartDesk.jsx', './ChallengeDeskV3.jsx', './ChallengeModeSettings.jsx', './ChallengeLifecyclePage.jsx', './ChallengePage.jsx', './DesktopChallenge.jsx', './weeklyChallenge.js', './challengeModel.js']) {
    const code = read(file).split('\n').filter((line) => !line.trim().startsWith('//')).join('\n');
    assert.doesNotMatch(code, /['"`>]\s*Mode [123]|MODE [123]/, file);
  }
  assert.match(read('./ChallengeSetupWindow.jsx'), /One loss bigger than 40% of the level’s risk steps you back a level\./);
});

test('every account with a challenge carries its mode tag, and the mode badges are icons', async () => {
  const { challengeTagData, challengeTagText, challengeModeName } = await import('./challengeModes.js');
  assert.equal(challengeTagData({ challengeMode: 'streak' }, { activeLevel: 14 }, { enabled: true }).name, 'Loss Streak');
  assert.equal(challengeTagData({ challengeMode: 'risk' }, null, { enabled: false }), null, 'no challenge, no tag');
  assert.equal(challengeTagData({}, { automation: { mode: 'adaptive' } }, { enabled: true, paused: true }), null, 'a paused challenge shows no tag');
  assert.equal(challengeTagText({ mode: 'adaptive', name: 'Adaptive Risk', level: 2 }), ' · AR', 'pickers show the short code, no level');
  assert.equal(challengeTagText({ mode: 'risk' }), ' · LL');
  assert.equal(challengeTagText({ mode: 'streak' }), ' · LS');
  assert.equal(challengeModeName('adaptive'), 'Adaptive Risk');
  const journal = read('./TradingJournal.jsx');
  assert.match(journal, /<ChallengeTagsProvider value=\{challengeTagFor\}>/);
  assert.match(journal, /challengeRisk \? `\$\{challengePresetName\} · \$\{challengeModeName\(challengeRisk\.mode\)\}`/);
  assert.doesNotMatch(journal, /challengePresetName\} · Mode/);
  assert.match(read('./DesktopPages.jsx'), /<b>\{name\}<\/b><ChallengeTag id=\{result\.balanceId\}\/>/);
  assert.match(read('./TradePanelParts.jsx'), /<ChallengeTag id=\{tagId\} level=\{challenge\?\.level\}\/>/);
  assert.match(read('./AccountSheet.jsx'), /<ChallengeTag id=\{tagId\}\/>/);
  assert.match(read('./ChallengeDeskV3.jsx'), /<span className="cx3-mi"><ChallengeModeIcon mode=\{mode\}/);
  assert.match(read('./challengeModes.js'), /risk: Shield, streak: Repeat2, adaptive: TrendingUp/);
});
