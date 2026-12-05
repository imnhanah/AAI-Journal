// Ready-made plans for the vital areas. Every title can be edited before the plan is created.
export const AREA_TEMPLATES = [
  {id: 'trading', name: 'Trading', emoji: '📈', tpls: [
    {n: 'Pass the funded challenge', y: 'Pass the funded-account challenge', q: ['Plan the challenge', 'Hit phase 1', 'Hit phase 2', 'Take the first payout'], m: 'Risk 0.5% per trade', w: 'Take only A+ setups', d: 'Review the daily bias before the open'},
    {n: 'Consistent and disciplined', y: 'Trade my plan with zero rule breaks', q: ['Lock in the rules', 'Reduce mistakes', 'Build the streak', 'Review the year'], m: 'Keep every loss inside the daily cap', w: 'Journal every trade the same day', d: 'Complete the pre-trade checklist'}]},
  {id: 'business', name: 'Business', emoji: '🏪', tpls: [
    {n: 'Open a second sales point', y: 'Open a second sales point', q: ['Find a location', 'Negotiate and sign', 'Stock and fit out', 'Open and promote'], m: 'Visit 3 possible locations', w: 'Shortlist and compare costs', d: 'Call one landlord'},
    {n: 'Grow monthly sales', y: 'Grow monthly sales by 30%', q: ['Fix the best sellers', 'Add 2 new products', 'Run a promotion', 'Reward loyal buyers'], m: 'Reach the monthly sales target', w: 'Restock the fast movers', d: 'Post new stock to customers'}]},
  {id: 'health', name: 'Health', emoji: '💪', tpls: [
    {n: 'Run a half marathon', y: 'Run a half marathon', q: ['Build a base', 'Add distance', 'Race-pace weeks', 'Race and recover'], m: 'Run 3 times a week', w: 'One long run on Saturday', d: 'Easy 20 minute run'},
    {n: 'Strong and consistent', y: 'Work out 4 times every week', q: ['Build the habit', 'Add strength', 'Add cardio', 'Hold the routine'], m: 'Complete every planned workout', w: '4 workouts this week', d: '30 minutes of training'}]},
  {id: 'money', name: 'Money', emoji: '💰', link: true, tpls: [
    {n: 'Build a business fund', y: 'Build a business fund', q: ['Save the first quarter', 'Save the second quarter', 'Save the third quarter', 'Save the last quarter'], m: 'Move the monthly amount to the fund', w: 'Review spending on Friday', d: 'Log expenses before bed'},
    {n: 'Emergency fund', y: 'Save 3 months of expenses', q: ['One month saved', 'Two months saved', 'Three months saved', 'Keep it untouched'], m: 'Transfer the fixed amount on payday', w: 'Check the budget', d: 'Skip one unplanned purchase'}]},
  {id: 'personal', name: 'Personal', emoji: '🌱', tpls: [
    {n: 'Learn a new skill', y: 'Learn a new skill', q: ['Learn the basics', 'Practise daily', 'Build a portfolio', 'Share it'], m: 'Finish one course module', w: 'Complete 3 practice sessions', d: 'Practise for 30 minutes'},
    {n: 'Read more', y: 'Read 12 books', q: ['Read 3 books', 'Read 6 books', 'Read 9 books', 'Read 12 books'], m: 'Finish one book', w: 'Read 100 pages', d: 'Read for 20 minutes'}]},
  {id: 'faith', name: 'Faith', emoji: '🙏', tone: '#d1a23b', sym: '✦', tpls: [
    {n: 'Daily prayer and reading', y: 'Grow in my faith every day', q: ['Build the daily habit', 'Read through one book', 'Join a fellowship group', 'Serve others'], m: 'Pray and read every day this month', w: 'Attend the weekly service', d: 'Pray and read for 15 minutes'},
    {n: 'Give and serve', y: 'Give back and serve my community', q: ['Choose a cause', 'Give monthly', 'Volunteer', 'Review the impact'], m: 'Give the planned amount', w: 'Do one act of service', d: 'Encourage one person'}]},
  {id: 'family', name: 'Family', emoji: '👨‍👩‍👧', tone: '#e5739b', sym: '♥', tpls: [
    {n: 'Quality family time', y: 'Be present with my family', q: ['Set the routine', 'Plan a family outing', 'Plan a family trip', 'Reflect together'], m: 'One planned family outing', w: 'One planned evening with family', d: 'Call or visit a loved one'},
    {n: 'Home and relationships', y: 'Strengthen my home', q: ['Fix the home basics', 'Plan a shared goal', 'Celebrate milestones', 'Plan next year'], m: 'One date or catch-up', w: 'Family meal together', d: 'Say thank you to someone'}]},
  {id: 'learning', name: 'Learning', emoji: '🎓', tone: '#34c3c7', sym: '✎', tpls: [
    {n: 'Master a subject', y: 'Master one subject this year', q: ['Learn the foundations', 'Practise with projects', 'Build something real', 'Teach it to others'], m: 'Finish one chapter or module', w: 'Three focused study sessions', d: 'Study for 45 minutes'},
    {n: 'Earn a certificate', y: 'Earn a certificate', q: ['Choose the course', 'Finish half', 'Finish the course', 'Pass the exam'], m: 'Complete the monthly lessons', w: 'Finish one lesson set', d: 'One lesson and notes'}]},
];
