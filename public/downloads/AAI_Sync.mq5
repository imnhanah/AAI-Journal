//+------------------------------------------------------------------+
//| AAI Sync — sends this MT5 account's trades to your AAI journal,   |
//| and gives you a trade panel that sizes each trade for your risk.  |
//| It never trades by itself: the panel places a trade only when     |
//| you click Buy, Sell or Place.                                     |
//| Light: one small message when a trade opens, when its stop or     |
//| target moves, when it closes (fully or in part), and a check-in   |
//| every 2 minutes on weekdays. Past trades are sent once.           |
//| 1.10: also sends the account balance and deposits, so the journal |
//| can set the starting and current balance from MT5.                |
//| 1.11: closed trades also carry the stop and target they closed   |
//| with, so a stop or target set after opening still reaches you.   |
//| 1.12: trade panel (Normal / Challenge) with risk-based lot size,  |
//| drag lines for stop, target and pending entry, and the journal's  |
//| rules (level risk and target, loss limits). Trades that close     |
//| while MT5 or the EA is off are now sent when it starts again.     |
//| 1.13: the panel's background follows the chart's background; its |
//| buttons and lines use Nana's theme: teal for buy and gains, grey  |
//| for sell and losses, no red, blue or amber.                       |
//| 1.14: the challenge box names the mode (Loss Limit, Loss Streak   |
//| or Adaptive Risk) and says in one line what steps you back.       |
//+------------------------------------------------------------------+
#property copyright "AAICOREFX"
#property version   "1.14"
#property description "Syncs this account's trades to your AAI journal, with a trade panel that sizes trades for your risk. Trades are placed only when you click."
#property strict

#include <Trade/Trade.mqh>

enum PanelSide { LeftSide=0, RightSide=1 };

input string    SyncKey        = "";          // Sync key from the journal (Import trades > Live sync)
input int       HistoryDays    = 3650;        // Past trades to check once, when connecting (days)
input string    SyncUrl        = "https://vuopjbkkbrcohtjlzlxt.supabase.co/functions/v1/mt5-sync"; // Journal address (leave as is)
input bool      ShowPanel      = true;        // Show the trade panel on this chart
input PanelSide PanelStartSide = LeftSide;   // Side the panel starts on (the ‹ › button on its title bar moves it)
input double    DefaultRiskPct = 1.0;         // Risk % when the journal has no usual risk set
input bool      ConfirmClicks  = true;        // Ask for a second click before placing a trade
input long      MagicNumber    = 551121;      // Tag on trades placed from the panel

ulong    g_pending[];          // positions waiting to be sent (kept until the journal confirms)
datetime g_lastPing   = 0;
datetime g_lastSent   = 0;
datetime g_retryAfter = 0;
string   g_status     = "Starting";
bool     g_historyBusy = false;
bool     g_waitingAccount = false; // key made while creating a new journal account: check in every 30 s until it exists

//--- small helpers --------------------------------------------------
string Esc(string s){ StringReplace(s,"\\","\\\\"); StringReplace(s,"\"","\\\""); return s; }
string T(datetime t){ return TimeToString(t, TIME_DATE|TIME_SECONDS); }
string D(double v,int digits){ return DoubleToString(v, digits); }
bool   IsWeekday(){ MqlDateTime d; TimeToStruct(TimeGMT(), d); return d.day_of_week>=1 && d.day_of_week<=5; }
string g_key="";      // the sync key in use: the one for the MT5 account that's logged in
string g_keyWarn="";  // why it isn't syncing (a key from another account)
string g_short="Offline";  // the short status on the panel's title bar
bool   Syncing(){ return StringLen(g_key)>=20; }

//--- sync keys, remembered for each MT5 account (1.12) ----------------
// Kept in MT5's own shared data folder on this computer, never shown on the chart.
// Each key is tied to the MT5 account it was first used on, so one account's trades can't go to another's journal account.
string ReadNote(string name){
   if(!FileIsExist(name,FILE_COMMON)) return "";
   int h=FileOpen(name,FILE_READ|FILE_TXT|FILE_ANSI|FILE_COMMON); if(h==INVALID_HANDLE) return "";
   string v=FileReadString(h); FileClose(h); StringTrimLeft(v); StringTrimRight(v); return v;
}
void WriteNote(string name,string v){
   int h=FileOpen(name,FILE_WRITE|FILE_TXT|FILE_ANSI|FILE_COMMON); if(h==INVALID_HANDLE) return;
   FileWriteString(h,v); FileClose(h);
}
string KeyId(string key){   // a short fingerprint of the key (FNV-1a), so the key itself isn't in a file name
   uint h=(uint)2166136261; for(int i=0;i<StringLen(key);i++){ h^=(uint)StringGetCharacter(key,i); h*=16777619; }
   return StringFormat("%08x",h);
}
string KeyFile(string login){ return "AAI_Sync_key_"+login+".txt"; }
string OwnerFile(string key){ return "AAI_Sync_owner_"+KeyId(key)+".txt"; }
void ChooseKey(){
   g_key=""; g_keyWarn="";
   string login=IntegerToString(AccountInfoInteger(ACCOUNT_LOGIN));
   if(login=="0") return;                                // not logged in yet
   string typed=SyncKey; StringTrimLeft(typed); StringTrimRight(typed);
   string saved=ReadNote(KeyFile(login));
   if(StringLen(typed)>=20){
      string owner=ReadNote(OwnerFile(typed));
      if(owner!="" && owner!=login){
         // the key in the EA's inputs belongs to another MT5 account: use this account's own saved key, if any
         if(StringLen(saved)>=20) g_key=saved;
         else g_keyWarn="This key belongs to account "+owner+", not "+login+". Paste this account's key.";
         return;
      }
      if(owner=="") WriteNote(OwnerFile(typed),login);
      if(saved!=typed) WriteNote(KeyFile(login),typed);
      g_key=typed; return;
   }
   if(StringLen(saved)>=20) g_key=saved;                // nothing typed: this account's saved key
}
string Sl0Name(ulong pos){ return "AAI_SL0_"+IntegerToString((long)pos); }
string Tp0Name(ulong pos){ return "AAI_TP0_"+IntegerToString((long)pos); }
string OpenPrefix(){ return "AAI_OPEN_"+IntegerToString(AccountInfoInteger(ACCOUNT_LOGIN))+"_"; }
string OpenName(ulong pos){ return OpenPrefix()+IntegerToString((long)pos); }

void Queue(ulong pos){
   if(pos==0) return;
   for(int i=0;i<ArraySize(g_pending);i++) if(g_pending[i]==pos) return;
   int n=ArraySize(g_pending); ArrayResize(g_pending,n+1); g_pending[n]=pos;
}
void Unqueue(ulong pos){
   int n=ArraySize(g_pending);
   for(int i=0;i<n;i++) if(g_pending[i]==pos){ g_pending[i]=g_pending[n-1]; ArrayResize(g_pending,n-1); return; }
}
void Show(){
   // With the panel on, its title bar shows the sync time; only problems are written on the chart.
   if(ShowPanel && StringFind(g_status,"Connected")==0){ Comment(""); return; }
   Comment("AAI Sync · ", g_status,
           g_lastSent>0 ? "\nLast trade sent " + TimeToString(g_lastSent, TIME_MINUTES) : "",
           ArraySize(g_pending)>0 ? "\nWaiting to send: " + IntegerToString(ArraySize(g_pending)) : "");
}

//--- the journal's rules for the trade panel (from ping and position replies) ---
bool     R_has=false, R_ch=false;
string   R_lock="", R_saved="", R_mode="";   // R_mode (1.14): risk, streak or adaptive, from the journal
double   R_riskPct=0, R_dayCap=0, R_dayPnl=0, R_monCap=0, R_monPnl=0, R_reward=0, R_riskUsd=0, R_balance=0, R_next=0;
int      R_level=0, R_levels=0;
datetime R_at=0;

int JPos(const string src,const string key){
   int p=StringFind(src,"\""+key+"\":"); if(p<0) return -1;
   p+=StringLen(key)+3;
   while(p<StringLen(src) && StringGetCharacter(src,p)==' ') p++;
   return p;
}
double JNum(const string src,const string key,double def){
   int p=JPos(src,key); if(p<0) return def;
   int e=p; while(e<StringLen(src)){ ushort c=StringGetCharacter(src,e); if(c==',' || c=='}' || c==' ') break; e++; }
   string v=StringSubstr(src,p,e-p); if(v=="null" || v=="") return def;
   return StringToDouble(v);
}
bool JBool(const string src,const string key){ int p=JPos(src,key); return p>=0 && StringSubstr(src,p,4)=="true"; }
string JStr(const string src,const string key){
   int p=JPos(src,key); if(p<0 || StringGetCharacter(src,p)!='"') return "";
   int e=StringFind(src,"\"",p+1); if(e<0) return "";
   return StringSubstr(src,p+1,e-p-1);
}
//--- the challenge mode's name and its step-back rule (1.14) --------------
string ModeName(const string mode){
   if(mode=="risk") return "LOSS LIMIT";
   if(mode=="streak") return "LOSS STREAK";
   if(mode=="adaptive") return "ADAPTIVE RISK";
   return "";                                  // an older journal sends no mode: the box stays as before
}
string ModeRule(const string mode){
   if(mode=="risk") return "One big loss steps you back";
   if(mode=="streak") return "Two losses on this level step you back";
   if(mode=="adaptive") return "Sized from your real balance";
   return "";
}

//--- one chart syncs per MT5 account (1.12) ------------------------------
// The EAs on the same account agree on one "syncing" chart. It talks to the journal; the others only
// run their panels and read the journal's rules from a small shared note. If the syncing chart closes,
// another takes over within a minute. Every trade on the account still syncs, from any chart.
void ReadRules(const string reply);   // below
double g_me=0;            // this chart's EA, for the agreement
bool   g_lead=false;      // this chart does the syncing
bool   g_sharing=false;   // reading the shared rules (not from the journal)
string g_rulesSeen="";
string LeadName(){ return "AAI_SYNC_LEAD_"+IntegerToString(AccountInfoInteger(ACCOUNT_LOGIN)); }
string BeatName(){ return "AAI_SYNC_BEAT_"+IntegerToString(AccountInfoInteger(ACCOUNT_LOGIN)); }
string RulesFile(){ return "AAI_Sync_rules_"+IntegerToString(AccountInfoInteger(ACCOUNT_LOGIN))+".txt"; }
bool ClaimLead(){
   double now=(double)TimeLocal();
   if(!GlobalVariableCheck(LeadName())) GlobalVariableSet(LeadName(),0);
   double cur=GlobalVariableGet(LeadName());
   if(cur==g_me){ GlobalVariableSet(BeatName(),now); return true; }
   double beat = GlobalVariableCheck(BeatName()) ? GlobalVariableGet(BeatName()) : 0;
   if(cur==0 || now-beat>60){
      if(GlobalVariableSetOnCondition(LeadName(),g_me,cur)){ GlobalVariableSet(BeatName(),now); return true; }
   }
   return false;
}
void ReleaseLead(){ if(GlobalVariableCheck(LeadName())) GlobalVariableSetOnCondition(LeadName(),0,g_me); }
void ReadSharedRules(){
   string note=ReadNote(RulesFile()); if(note=="" || note==g_rulesSeen) return;
   g_rulesSeen=note;
   int bar=StringFind(note,"|"); if(bar<0) return;
   datetime at=(datetime)StringToInteger(StringSubstr(note,0,bar));
   g_sharing=true; ReadRules("\"rules\":"+StringSubstr(note,bar+1)); g_sharing=false;
   R_at=at; g_lastPing=at; g_status="Connected"; g_short="Synced";
}

void ReadRules(const string reply){
   int p=StringFind(reply,"\"rules\":"); if(p<0) return;
   int s=StringFind(reply,"{",p); int n=StringFind(reply,"null",p);
   if(s<0 || (n>=0 && n<s)){ R_has=false; R_ch=false; R_mode=""; return; }   // the journal hasn't saved rules for this account yet
   int e=StringFind(reply,"}",s); if(e<0) return;
   string r=StringSubstr(reply,s,e-s+1);
   R_has=true; R_at=TimeCurrent();
   if(!g_sharing) WriteNote(RulesFile(),IntegerToString((long)TimeCurrent())+"|"+r);   // the other charts on this account read this
   R_ch=JBool(r,"challenge");
   R_lock=JStr(r,"lock"); R_saved=JStr(r,"saved"); R_mode=JStr(r,"mode");
   R_riskPct=JNum(r,"risk_pct",0);
   R_dayCap=JNum(r,"day_cap",0); R_dayPnl=JNum(r,"day_pnl",0);
   R_monCap=JNum(r,"month_cap",0); R_monPnl=JNum(r,"month_pnl",0);
   R_level=(int)JNum(r,"level",0); R_levels=(int)JNum(r,"levels",0);
   R_reward=JNum(r,"reward_r",0); R_riskUsd=JNum(r,"risk_usd",0);
   R_balance=JNum(r,"balance",0); R_next=JNum(r,"next_at",0);
   if(R_ch && (R_level<=0 || R_reward<=0 || R_riskUsd<=0)) R_ch=false;
}

//--- send one message; returns the reply text, or "" on failure -----
string Post(string body){
   if(TimeCurrent()<g_retryAfter && g_retryAfter>0) return "";
   char data[], result[]; string headers;
   StringToCharArray(body, data, 0, StringLen(body), CP_UTF8);
   ResetLastError();
   int code = WebRequest("POST", SyncUrl, "Content-Type: application/json\r\n", 8000, data, result, headers);
   if(code==-1){
      int err=GetLastError();
      if(err==4014){ g_status="Allow the journal: Tools > Options > Expert Advisors > Allow WebRequest, add https://vuopjbkkbrcohtjlzlxt.supabase.co"; g_short="Allow WebRequest"; }
      else { g_status="Offline · will retry"; g_short="Offline"; }
      g_retryAfter=TimeCurrent()+60; Show(); return "";
   }
   string reply=CharArrayToString(result, 0, WHOLE_ARRAY, CP_UTF8);
   if(code==401){ g_status="Sync key not active · paste this account's current key from the journal"; g_short="Key not active"; Show(); return ""; }
   if(code==409){ g_waitingAccount=true; g_status="Connected · finish creating the account in the journal"; g_retryAfter=TimeCurrent()+30; Show(); return ""; }
   if(code==403){ g_short="Sync off"; g_status="Live sync is off for this account · contact the journal admin"; g_retryAfter=TimeCurrent()+900; Show(); return ""; }
   if(code!=200){ g_short="Journal busy"; g_status="Journal busy · will retry"; g_retryAfter=TimeCurrent()+60; Show(); return ""; }
   g_retryAfter=0;
   ReadRules(reply);
   return reply;
}

//--- this MT5 account: number, server, currency, balance, equity and deposits ---
string AccountJson(){
   double deposits=0, withdrawals=0; datetime first=0;
   if(HistorySelect(0, TimeCurrent())){
      int total=HistoryDealsTotal();
      for(int i=0;i<total;i++){
         ulong d=HistoryDealGetTicket(i); if(d==0) continue;
         if(HistoryDealGetInteger(d, DEAL_TYPE)!=DEAL_TYPE_BALANCE) continue;
         double amount=HistoryDealGetDouble(d, DEAL_PROFIT);
         if(amount>0){ deposits+=amount; datetime t=(datetime)HistoryDealGetInteger(d, DEAL_TIME); if(first==0 || t<first) first=t; }
         else withdrawals+=-amount;
      }
   }
   return "{\"login\":\""+IntegerToString(AccountInfoInteger(ACCOUNT_LOGIN))+"\",\"server\":\""+Esc(AccountInfoString(ACCOUNT_SERVER))+"\""
        + ",\"currency\":\""+Esc(AccountInfoString(ACCOUNT_CURRENCY))+"\",\"balance\":"+D(AccountInfoDouble(ACCOUNT_BALANCE),2)
        + ",\"equity\":"+D(AccountInfoDouble(ACCOUNT_EQUITY),2)+",\"deposits\":"+D(deposits,2)+",\"withdrawals\":"+D(withdrawals,2)
        + (first>0 ? ",\"first_deposit\":\""+T(first)+"\"" : "") + "}";
}
void SendAccount(){ Post("{\"key\":\""+Esc(g_key)+"\",\"kind\":\"account\",\"account\":"+AccountJson()+"}"); }

//--- build one position as JSON from its deals ----------------------
bool BuildPosition(ulong pos, string &out){
   if(!HistorySelectByPosition(pos)) return false;
   int deals=HistoryDealsTotal(); if(deals<=0) return false;
   string symbol=""; string side=""; datetime openTime=0; double openPrice=0, volIn=0, commIn=0;
   double sl0=0, tp0=0, outSl=0, outTp=0; string closes=""; int nClose=0; int digits=5;
   for(int i=0;i<deals;i++){
      ulong d=HistoryDealGetTicket(i); if(d==0) continue;
      long entry=HistoryDealGetInteger(d, DEAL_ENTRY);
      long type =HistoryDealGetInteger(d, DEAL_TYPE);
      if(type!=DEAL_TYPE_BUY && type!=DEAL_TYPE_SELL) continue;
      double vol=HistoryDealGetDouble(d, DEAL_VOLUME), price=HistoryDealGetDouble(d, DEAL_PRICE);
      if(symbol==""){ symbol=HistoryDealGetString(d, DEAL_SYMBOL); digits=(int)SymbolInfoInteger(symbol, SYMBOL_DIGITS); if(digits<=0) digits=5; }
      if(entry==DEAL_ENTRY_IN){
         if(openTime==0){
            openTime=(datetime)HistoryDealGetInteger(d, DEAL_TIME);
            side = type==DEAL_TYPE_BUY ? "BUY" : "SELL";
            ulong order=(ulong)HistoryDealGetInteger(d, DEAL_ORDER);
            if(order>0 && HistoryOrderSelect(order)){ sl0=HistoryOrderGetDouble(order, ORDER_SL); tp0=HistoryOrderGetDouble(order, ORDER_TP); }
         }
         openPrice = volIn+vol>0 ? (openPrice*volIn + price*vol)/(volIn+vol) : price;
         volIn+=vol; commIn+=HistoryDealGetDouble(d, DEAL_COMMISSION);
      } else if(entry==DEAL_ENTRY_OUT || entry==DEAL_ENTRY_OUT_BY || entry==DEAL_ENTRY_INOUT){
         if(nClose>=50) continue;
         closes += (nClose>0?",":"") + "{\"t\":\""+T((datetime)HistoryDealGetInteger(d, DEAL_TIME))+"\",\"v\":"+D(vol,2)+",\"p\":"+D(price,digits)
                 + ",\"profit\":"+D(HistoryDealGetDouble(d, DEAL_PROFIT),2)+",\"commission\":"+D(HistoryDealGetDouble(d, DEAL_COMMISSION),2)
                 + ",\"swap\":"+D(HistoryDealGetDouble(d, DEAL_SWAP),2)+"}";
         nClose++;
         // The stop and target in force when it closed (MT5 keeps them on the closing deal).
         double dSl=HistoryDealGetDouble(d, DEAL_SL), dTp=HistoryDealGetDouble(d, DEAL_TP);
         if(dSl>0) outSl=dSl; if(dTp>0) outTp=dTp;
      }
   }
   if(openTime==0 || symbol=="") return false;
   bool open=PositionSelectByTicket(pos);
   double sl=0, tp=0;
   if(open){ sl=PositionGetDouble(POSITION_SL); tp=PositionGetDouble(POSITION_TP); }
   else { if(outSl>0) sl=outSl; if(outTp>0) tp=outTp; }
   // The first stop and target are kept, so the journal's R uses the plan, not a moved stop.
   if(sl0<=0 && GlobalVariableCheck(Sl0Name(pos))) sl0=GlobalVariableGet(Sl0Name(pos));
   if(tp0<=0 && GlobalVariableCheck(Tp0Name(pos))) tp0=GlobalVariableGet(Tp0Name(pos));
   if(sl0<=0 && sl>0) sl0=sl;
   if(tp0<=0 && tp>0) tp0=tp;
   if(open){ if(sl0>0) GlobalVariableSet(Sl0Name(pos), sl0); if(tp0>0) GlobalVariableSet(Tp0Name(pos), tp0); }
   bool closed = !open && nClose>0;
   out = "{\"ticket\":\""+IntegerToString((long)pos)+"\",\"symbol\":\""+Esc(symbol)+"\",\"side\":\""+side+"\",\"open_time\":\""+T(openTime)+"\""
       + ",\"open_price\":"+D(openPrice,digits)+",\"volume\":"+D(volIn,2)+",\"sl0\":"+D(sl0,digits)+",\"tp0\":"+D(tp0,digits)
       + ",\"sl\":"+D(sl,digits)+",\"tp\":"+D(tp,digits)+",\"commission_in\":"+D(commIn,2)
       + ",\"closes\":["+closes+"],\"closed\":"+(closed?"true":"false")+"}";
   return true;
}

//--- send everything waiting ----------------------------------------
void Flush(){
   int n=ArraySize(g_pending);
   for(int i=n-1;i>=0;i--){
      if(i>=ArraySize(g_pending)) continue;
      ulong pos=g_pending[i]; string p;
      if(!BuildPosition(pos, p)){
         Unqueue(pos);
         if(!PositionSelectByTicket(pos)) GlobalVariableDel(OpenName(pos));   // nothing to send for it
         continue;
      }
      string reply=Post("{\"key\":\""+Esc(g_key)+"\",\"kind\":\"position\",\"position\":"+p+"}");
      if(reply=="") return;                      // offline: keep everything, try again later
      Unqueue(pos); g_lastSent=TimeCurrent(); g_status="Connected";
      if(StringFind(p,"\"closed\":true")>=0){
         GlobalVariableDel(Sl0Name(pos)); GlobalVariableDel(Tp0Name(pos)); GlobalVariableDel(OpenName(pos));
         SendAccount();   // balance changed
      }
   }
   Show();
}

//--- trades that closed while MT5 or the EA was off (1.12) ------------
// Every open trade is noted (the note survives restarts). A noted trade that is no longer open
// has closed, even if MT5 never told this EA, so its close is sent.
void TrackOpen(){
   for(int i=0;i<PositionsTotal();i++){
      ulong t=PositionGetTicket(i);
      if(t>0 && !GlobalVariableCheck(OpenName(t))) GlobalVariableSet(OpenName(t), (double)TimeCurrent());
   }
   string prefix=OpenPrefix();
   for(int i=GlobalVariablesTotal()-1;i>=0;i--){
      string name=GlobalVariableName(i);
      if(StringFind(name,prefix)!=0) continue;
      ulong pos=(ulong)StringToInteger(StringSubstr(name,StringLen(prefix)));
      if(pos>0 && !PositionSelectByTicket(pos)) Queue(pos);
   }
}

//--- past trades, once ----------------------------------------------
void SendHistory(){
   if(g_historyBusy) return; g_historyBusy=true;
   datetime to=TimeCurrent(), from=to-(datetime)MathMax(1,HistoryDays)*86400;
   if(!HistorySelect(from,to)){ g_historyBusy=false; return; }
   ulong ids[]; int total=HistoryDealsTotal();
   for(int i=0;i<total;i++){
      ulong d=HistoryDealGetTicket(i); if(d==0) continue;
      long entry=HistoryDealGetInteger(d, DEAL_ENTRY);
      if(entry!=DEAL_ENTRY_OUT && entry!=DEAL_ENTRY_OUT_BY) continue;
      ulong pos=(ulong)HistoryDealGetInteger(d, DEAL_POSITION_ID); bool seen=false;
      for(int k=0;k<ArraySize(ids);k++) if(ids[k]==pos){ seen=true; break; }
      if(!seen && !PositionSelectByTicket(pos)){ int m=ArraySize(ids); ArrayResize(ids,m+1); ids[m]=pos; }
   }
   string batch=""; int inBatch=0; int count=ArraySize(ids);
   for(int i=0;i<count;i++){
      string p; if(BuildPosition(ids[i], p)){ batch += (inBatch>0?",":"") + p; inBatch++; }
      bool last = (i==count-1);
      if(inBatch>=40 || (last && inBatch>0)){
         string reply=Post("{\"key\":\""+Esc(g_key)+"\",\"kind\":\"history\",\"done\":"+(last?"true":"false")+",\"positions\":["+batch+"]}");
         if(reply==""){ g_historyBusy=false; return; }   // try again at the next check-in
         batch=""; inBatch=0;
      }
   }
   if(count==0) Post("{\"key\":\""+Esc(g_key)+"\",\"kind\":\"history\",\"done\":true,\"positions\":[]}");
   g_status="Connected · past trades sent"; Show();
   g_historyBusy=false;
}

bool Ping(){
   string reply=Post("{\"key\":\""+Esc(g_key)+"\",\"kind\":\"ping\",\"account\":"+AccountJson()+"}");
   if(reply=="") return false;
   g_lastPing=TimeCurrent();
   g_waitingAccount = StringFind(reply,"\"pending\":true")>=0;
   g_status = g_waitingAccount ? "Connected · finish creating the account in the journal" : "Connected";
   if(StringFind(reply,"\"history\":true")>=0) SendHistory();
   Show();
   return true;
}

//====================================================================
//  TRADE PANEL
//  Flat boxes, text and buttons (what MT5 chart objects can draw).
//  Lines on the chart: SL (red), TP (green), pending entry (blue),
//  and in Challenge the target window (amber, dotted).
//====================================================================
#define P_ "AAIP_"
#define L_ "AAIL_"
#define PW 288

color C_PANEL, C_HEAD, C_RAISE, C_TRACK, C_LINE, C_TEXT, C_MUTED, C_DIM, C_ACC, C_SEL, C_GREEN, C_RED, C_BLUE, C_AMBER, C_DARK;
bool  g_light=false;
// Blend two colours: t=0 gives a, t=1 gives b. MT5 keeps colours as blue-green-red.
color Mix(color a,color b,double t){
   uint x=(uint)a, y=(uint)b;
   int r=(int)MathRound((x&0xFF)*(1-t)+(y&0xFF)*t);
   int g=(int)MathRound(((x>>8)&0xFF)*(1-t)+((y>>8)&0xFF)*t);
   int bl=(int)MathRound(((x>>16)&0xFF)*(1-t)+((y>>16)&0xFF)*t);
   return (color)(r | (g<<8) | (bl<<16));
}
// The panel's background follows the chart's background, whatever colour it is: the panel is the
// chart's own colour, and only its switches, buttons and lines are a few steps darker or lighter.
// Text is dark on a light chart and light on a dark one. Buy, sell and the lines keep Nana's theme
// (the FS / PSM colours): teal for buy and gains, grey for sell and losses, marks grey for the entry,
// liquidity grey for the challenge level lines. No red, blue or amber.
// C_RED, C_BLUE and C_AMBER keep their names but carry these theme greys.
void ApplyTheme(){
   color bg=(color)ChartGetInteger(0,CHART_COLOR_BACKGROUND);
   uint c=(uint)bg; int r=(int)(c&0xFF), g=(int)((c>>8)&0xFF), b=(int)((c>>16)&0xFF);
   g_light = (0.299*r+0.587*g+0.114*b) > 140;
   color toward = g_light ? C'0,0,0' : C'255,255,255';   // a light chart steps darker, a dark chart steps lighter
   C_PANEL=bg; C_HEAD=bg; C_TRACK=Mix(bg,toward,0.07);   // the panel is exactly the chart's colour
   C_RAISE=Mix(bg,toward,0.17); C_LINE=Mix(bg,toward,0.22); C_DIM=Mix(bg,toward,0.38);
   C_GREEN=C'38,166,154'; C_ACC=C_GREEN; C_RED=C'140,144,154'; C_AMBER=C'163,158,147';
   C_SEL=Mix(C_TRACK,C_GREEN,0.25);
   if(g_light){ C_TEXT=C'19,23,34';    C_MUTED=C'93,96,96';    C_BLUE=C'93,96,96';    C_DARK=C'19,23,34'; }
   else       { C_TEXT=C'230,232,238'; C_MUTED=C'169,173,182'; C_BLUE=C'169,173,182'; C_DARK=C'7,8,21'; }
}
bool     g_folded=false, g_pendOrder=false, g_inited=false;
int      g_place=0;              // 0 Calculator (nothing is placed), 1 asking to turn Trade on, 2 Trade
datetime g_armAt=0;
bool     g_mouseDown=false;
bool     g_dragging=false;       // moving the panel by its title bar
int      g_dragDX=0, g_dragDY=0, g_panelX=0, g_panelY=0;
long     g_mouseScroll=-1;       // the chart's own mouse-scroll setting, paused while you move the panel      // while you drag a line or the panel, the panel doesn't redraw under your mouse
int      g_mode=0;               // 0 Normal, 1 Challenge
int      g_kind=0;               // 0 % of balance, 1 money
double   g_riskIn=1.0, g_r=2.0, g_sl=0, g_en=0;
string   g_riskShown="";         // what the risk box was last set to (so typing isn't overwritten)
string   g_confirm=""; datetime g_confirmAt=0;
string   g_msg=""; color g_msgColor=clrGray;
long     g_foreground=-1;        // the chart's own 'chart on foreground' setting, given back when the EA is removed
bool     g_dry=false;           // measuring the panel's height without touching anything on the chart (no flicker)
bool     g_front=false;          // another program drew on the chart after the panel
uint     g_frontAt=0;
bool     g_tpForce=false;        // put the TP line where the panel says (after you let go of it)
double   g_tpSet=0;              // where the panel last put the TP line
int      g_cw=0, g_chh=0;        // chart size at the last redraw
double   g_slOff=0, g_enOff=0;   // stop and entry, relative to price, while the panel is folded
int      g_secs=0;
uint     g_lastDraw=0;
int      g_side=-1;              // 0 left, 1 right (-1 = use PanelStartSide); open it sits in the middle, folded at the bottom

// The worked-out trade
bool   c_buy=true, c_ok=false;
double c_entry=0, c_sl=0, c_tp=0, c_dist=0, c_lot=0, c_risk=0, c_reward=0, c_target=0, c_rMin=0.5, c_rMax=20;
double c_other=0, c_dayUsed=0;   // risk already on in other trades and orders; today's loss
string c_type="", c_why="";
ENUM_ORDER_TYPE c_otype=ORDER_TYPE_BUY;

string Money(double v){
   string cur=AccountInfoString(ACCOUNT_CURRENCY);
   string s=DoubleToString(MathAbs(v),2);
   return (v<0?"-":"") + (cur=="USD" ? "$"+s : s+" "+cur);
}
string Px(double p){ return DoubleToString(p,(int)SymbolInfoInteger(_Symbol,SYMBOL_DIGITS)); }
double NormPx(double p){ double ts=SymbolInfoDouble(_Symbol,SYMBOL_TRADE_TICK_SIZE); if(ts<=0) return NormalizeDouble(p,_Digits); return NormalizeDouble(MathRound(p/ts)*ts,_Digits); }
double Pip(){ return (_Digits==3 || _Digits==5) ? 10*_Point : _Point; }
string Rtxt(double r){ return DoubleToString(r, MathAbs(r*10-MathRound(r*10))>0.001 ? 2 : 1)+"R"; }
bool   Challenge(){ return g_mode==1 && R_ch; }
// While the account has a challenge running, the panel stays in Challenge (Normal is locked).
void   FollowChallenge(){ if(R_ch){ if(g_mode!=1){ g_mode=1; g_r=R_reward; } } else g_mode=0; }
string PosKey(string k){ return "AAI_PANEL_"+k+"_"+IntegerToString(ChartID()); }
// Calculator / Trade is remembered for each MT5 account
string TradeKey(){ return "AAI_TRADE_ON_"+IntegerToString(AccountInfoInteger(ACCOUNT_LOGIN)); }
bool   TradeOn(){ return g_place==2; }

//--- objects ---------------------------------------------------------
// Every object's last look is remembered, so a redraw only touches what really changed
// (re-setting the same things makes MT5 repaint, which shows as flicker).
string g_cn[], g_cv[];
bool   g_dirty=false;
int  Idx(string n){ for(int i=0;i<ArraySize(g_cn);i++) if(g_cn[i]==n) return i; return -1; }
bool Same(string n,string sig){
   int i=Idx(n);
   if(i>=0){ if(g_cv[i]==sig) return true; g_cv[i]=sig; return false; }
   int k=ArraySize(g_cn); ArrayResize(g_cn,k+1); ArrayResize(g_cv,k+1); g_cn[k]=n; g_cv[k]=sig; return false;
}
void Forget(string prefix){
   for(int i=ArraySize(g_cn)-1;i>=0;i--) if(StringFind(g_cn[i],prefix)==0){
      int last=ArraySize(g_cn)-1; g_cn[i]=g_cn[last]; g_cv[i]=g_cv[last]; ArrayResize(g_cn,last); ArrayResize(g_cv,last);
   }
}
bool Make(string n,ENUM_OBJECT type){
   if(Idx(n)>=0) return false;
   if(ObjectFind(0,n)<0) ObjectCreate(0,n,type,0,0,0);
   return true;
}
string Sig(int x,int y,int w,int h,string t,color a,color b,int size,bool show){
   return IntegerToString(x)+","+IntegerToString(y)+","+IntegerToString(w)+","+IntegerToString(h)+","+t+","+IntegerToString((int)a)+","+IntegerToString((int)b)+","+IntegerToString(size)+(show?"":"#hidden");
}
void Base(string n,int x,int y,bool show){
   ObjectSetInteger(0,n,OBJPROP_CORNER,CORNER_LEFT_UPPER);
   ObjectSetInteger(0,n,OBJPROP_XDISTANCE,x); ObjectSetInteger(0,n,OBJPROP_YDISTANCE,y);
   ObjectSetInteger(0,n,OBJPROP_BACK,false); ObjectSetInteger(0,n,OBJPROP_HIDDEN,true);
   ObjectSetInteger(0,n,OBJPROP_TIMEFRAMES, show ? OBJ_ALL_PERIODS : OBJ_NO_PERIODS);
   g_dirty=true;
}
void Rect(string id,int x,int y,int w,int h,color bg,color border,bool show=true){
   if(g_dry) return;
   string n=P_+id; bool fresh=Make(n,OBJ_RECTANGLE_LABEL);
   if(Same(n,Sig(x,y,w,h,"",bg,border,0,show)) && !fresh) return;
   Base(n,x,y,show);
   ObjectSetInteger(0,n,OBJPROP_BORDER_TYPE,BORDER_FLAT);
   ObjectSetInteger(0,n,OBJPROP_XSIZE,w); ObjectSetInteger(0,n,OBJPROP_YSIZE,h);
   ObjectSetInteger(0,n,OBJPROP_BGCOLOR,bg); ObjectSetInteger(0,n,OBJPROP_COLOR,border);
   ObjectSetInteger(0,n,OBJPROP_SELECTABLE,false); ObjectSetInteger(0,n,OBJPROP_ZORDER,0);
}
void Text(string id,int x,int ymid,string txt,color c,int size=9,bool bold=false,bool right=false,bool show=true){
   if(g_dry) return;
   string n=P_+id; bool fresh=Make(n,OBJ_LABEL);
   if(Same(n,Sig(x,ymid,bold?1:0,right?1:0,txt,c,0,size,show)) && !fresh) return;
   Base(n,x,ymid,show);
   ObjectSetInteger(0,n,OBJPROP_ANCHOR, right ? ANCHOR_RIGHT : ANCHOR_LEFT);
   ObjectSetString(0,n,OBJPROP_TEXT,txt==""?" ":txt); ObjectSetString(0,n,OBJPROP_FONT, bold ? "Segoe UI Semibold" : "Segoe UI");
   ObjectSetInteger(0,n,OBJPROP_FONTSIZE,size); ObjectSetInteger(0,n,OBJPROP_COLOR,c);
   ObjectSetInteger(0,n,OBJPROP_SELECTABLE,false); ObjectSetInteger(0,n,OBJPROP_ZORDER,3);
}
// text centred on a point (for values inside a box)
void TextC(string id,int xmid,int ymid,string txt,color c,int size=9){
   if(g_dry) return;
   string n=P_+id; bool fresh=Make(n,OBJ_LABEL);
   if(Same(n,Sig(xmid,ymid,9,9,txt,c,0,size,true)) && !fresh) return;
   Base(n,xmid,ymid,true);
   ObjectSetInteger(0,n,OBJPROP_ANCHOR,ANCHOR_CENTER);
   ObjectSetString(0,n,OBJPROP_TEXT,txt); ObjectSetString(0,n,OBJPROP_FONT,"Segoe UI Semibold");
   ObjectSetInteger(0,n,OBJPROP_FONTSIZE,size); ObjectSetInteger(0,n,OBJPROP_COLOR,c);
   ObjectSetInteger(0,n,OBJPROP_SELECTABLE,false); ObjectSetInteger(0,n,OBJPROP_ZORDER,3);
}
void Btn(string id,int x,int y,int w,int h,string txt,color bg,color fg,int size=9,bool show=true){
   if(g_dry) return;
   string n=P_+id; bool fresh=Make(n,OBJ_BUTTON);
   if(Same(n,Sig(x,y,w,h,txt,bg,fg,size,show)) && !fresh) return;
   Base(n,x,y,show);
   ObjectSetInteger(0,n,OBJPROP_XSIZE,w); ObjectSetInteger(0,n,OBJPROP_YSIZE,h);
   ObjectSetString(0,n,OBJPROP_TEXT,txt); ObjectSetString(0,n,OBJPROP_FONT,"Segoe UI Semibold"); ObjectSetInteger(0,n,OBJPROP_FONTSIZE,size);
   ObjectSetInteger(0,n,OBJPROP_BGCOLOR,bg); ObjectSetInteger(0,n,OBJPROP_COLOR,fg); ObjectSetInteger(0,n,OBJPROP_BORDER_COLOR,bg);
   ObjectSetInteger(0,n,OBJPROP_STATE,false); ObjectSetInteger(0,n,OBJPROP_SELECTABLE,false); ObjectSetInteger(0,n,OBJPROP_ZORDER,5);
}
void Hide(string id){
   if(g_dry) return;
   string n=P_+id; int i=Idx(n); if(i<0) return;
   if(StringFind(g_cv[i],"#hidden")>=0) return;
   g_cv[i]=g_cv[i]+"#hidden";
   ObjectSetInteger(0,n,OBJPROP_TIMEFRAMES,OBJ_NO_PERIODS); g_dirty=true;
}

// a two-way switch: a track with two halves; the selected half gets the soft accent fill
void Seg(string id,int x,int y,int w,string a,string b,int on,bool aOk=true,bool bOk=true,color bTint=clrNONE){
   Rect(id+"T",x,y,w,28,C_TRACK,C_TRACK);
   int half=(w-6)/2;
   Btn(id+"A",x+2,y+2,half,24,a, on==0 ? C_SEL : C_TRACK, !aOk ? C_DIM : on==0 ? C_ACC : C_MUTED, 9);
   Btn(id+"B",x+4+half,y+2,half,24,b, on==1 ? C_SEL : C_TRACK, bTint!=clrNONE ? bTint : !bOk ? C_DIM : on==1 ? C_ACC : C_MUTED, 9);
}
void HideSeg(string id){ Hide(id+"T"); Hide(id+"A"); Hide(id+"B"); }

// horizontal lines on the chart: stop, target, pending entry, and the challenge target window
void DropLine(string id){
   string n=L_+id;
   if(ObjectFind(0,n)>=0){ ObjectDelete(0,n); g_dirty=true; }
   if(ObjectFind(0,n+"_t")>=0){ ObjectDelete(0,n+"_t"); g_dirty=true; }
   Forget(n);
}
void HLine(string id,double price,color c,ENUM_LINE_STYLE style,bool drag,bool show){
   string n=L_+id;
   if(!show){ if(Idx(n)>=0 || ObjectFind(0,n)>=0) DropLine(id); return; }
   bool fresh=Make(n,OBJ_HLINE);
   if(Same(n,DoubleToString(price,_Digits)+","+IntegerToString((int)c)+","+IntegerToString((int)style)) && !fresh) return;
   ObjectSetDouble(0,n,OBJPROP_PRICE,price);
   ObjectSetInteger(0,n,OBJPROP_COLOR,c); ObjectSetInteger(0,n,OBJPROP_STYLE,style); ObjectSetInteger(0,n,OBJPROP_WIDTH,1);
   ObjectSetInteger(0,n,OBJPROP_BACK,false); ObjectSetInteger(0,n,OBJPROP_HIDDEN,true);
   ObjectSetInteger(0,n,OBJPROP_SELECTABLE,drag); ObjectSetInteger(0,n,OBJPROP_SELECTED,drag);
   ObjectSetString(0,n,OBJPROP_TEXT,_Symbol);   // remembers which symbol its price belongs to
   g_dirty=true;
}
// The words on a line sit on the chart itself (price and bar), so they move with it when you scroll.
void LineTag(string id,double price,string txt,color c,int barsIn){
   string n=L_+id+"_t";
   int first=(int)ChartGetInteger(0,CHART_FIRST_VISIBLE_BAR);
   datetime t=iTime(_Symbol,_Period,(int)MathMax(0,first-barsIn));
   bool fresh=Make(n,OBJ_TEXT);
   if(Same(n,DoubleToString(price,_Digits)+","+IntegerToString((long)t)+","+txt+","+IntegerToString((int)c)) && !fresh) return;
   ObjectSetInteger(0,n,OBJPROP_TIME,t); ObjectSetDouble(0,n,OBJPROP_PRICE,price);
   ObjectSetInteger(0,n,OBJPROP_ANCHOR,ANCHOR_LEFT_LOWER);
   ObjectSetString(0,n,OBJPROP_TEXT,txt); ObjectSetString(0,n,OBJPROP_FONT,"Segoe UI Semibold"); ObjectSetInteger(0,n,OBJPROP_FONTSIZE,9);
   ObjectSetInteger(0,n,OBJPROP_COLOR,c); ObjectSetInteger(0,n,OBJPROP_SELECTABLE,false); ObjectSetInteger(0,n,OBJPROP_HIDDEN,true);
   ObjectSetInteger(0,n,OBJPROP_BACK,false);
   g_dirty=true;
}

//--- money at risk elsewhere and today's result, from MT5 itself ------
double LossTo(ENUM_ORDER_TYPE type,string sym,double vol,double from,double to){
   double p=0; if(to<=0 || vol<=0) return 0;
   if(!OrderCalcProfit(type,sym,vol,from,to,p)) return 0;
   return p<0 ? -p : 0;
}
double OpenRisk(){
   double sum=0;
   for(int i=0;i<PositionsTotal();i++){
      ulong t=PositionGetTicket(i); if(t==0) continue;
      ENUM_ORDER_TYPE ty = PositionGetInteger(POSITION_TYPE)==POSITION_TYPE_BUY ? ORDER_TYPE_BUY : ORDER_TYPE_SELL;
      sum+=LossTo(ty,PositionGetString(POSITION_SYMBOL),PositionGetDouble(POSITION_VOLUME),PositionGetDouble(POSITION_PRICE_OPEN),PositionGetDouble(POSITION_SL));
   }
   for(int i=0;i<OrdersTotal();i++){
      ulong t=OrderGetTicket(i); if(t==0) continue;
      long ot=OrderGetInteger(ORDER_TYPE);
      ENUM_ORDER_TYPE ty = (ot==ORDER_TYPE_BUY_LIMIT || ot==ORDER_TYPE_BUY_STOP || ot==ORDER_TYPE_BUY_STOP_LIMIT) ? ORDER_TYPE_BUY : ORDER_TYPE_SELL;
      sum+=LossTo(ty,OrderGetString(ORDER_SYMBOL),OrderGetDouble(ORDER_VOLUME_CURRENT),OrderGetDouble(ORDER_PRICE_OPEN),OrderGetDouble(ORDER_SL));
   }
   return sum;
}
double DayPnl(){
   MqlDateTime d; TimeToStruct(TimeCurrent(),d); d.hour=0; d.min=0; d.sec=0;
   if(!HistorySelect(StructToTime(d),TimeCurrent()+60)) return 0;
   double sum=0; int n=HistoryDealsTotal();
   for(int i=0;i<n;i++){
      ulong t=HistoryDealGetTicket(i); if(t==0) continue;
      long ty=HistoryDealGetInteger(t,DEAL_TYPE); if(ty!=DEAL_TYPE_BUY && ty!=DEAL_TYPE_SELL) continue;
      sum+=HistoryDealGetDouble(t,DEAL_PROFIT)+HistoryDealGetDouble(t,DEAL_COMMISSION)+HistoryDealGetDouble(t,DEAL_SWAP);
   }
   return sum;
}

//--- work out the trade from the lines and the risk -------------------
void Work(){
   double bid=SymbolInfoDouble(_Symbol,SYMBOL_BID), ask=SymbolInfoDouble(_Symbol,SYMBOL_ASK);
   c_ok=false; c_why=""; c_lot=0; c_risk=0; c_reward=0;
   c_other=OpenRisk(); c_dayUsed=R_has && R_dayCap>0 ? MathMax(0,-MathMin(R_dayPnl,DayPnl())) : MathMax(0,-R_dayPnl);
   if(bid<=0 || ask<=0){ c_why="No price for "+_Symbol+" yet."; return; }
   double mid=(bid+ask)/2;
   c_buy = g_pendOrder ? (g_sl<g_en) : (g_sl<mid);
   c_entry = g_pendOrder ? g_en : (c_buy ? ask : bid);
   c_sl=g_sl; c_dist=MathAbs(c_entry-c_sl);
   // the target window: Challenge = the level's target up to +0.5R (fees and swaps), 0.1R steps
   if(Challenge()){ c_rMin=R_reward; c_rMax=R_reward+0.5; } else { c_rMin=0.5; c_rMax=20; }
   if(g_r<c_rMin) g_r=c_rMin;
   if(g_r>c_rMax) g_r=c_rMax;
   c_tp = NormPx(c_buy ? c_entry+c_dist*g_r : c_entry-c_dist*g_r);
   // order type
   if(!g_pendOrder){ c_otype = c_buy ? ORDER_TYPE_BUY : ORDER_TYPE_SELL; c_type = c_buy ? "Buy" : "Sell"; }
   else if(c_buy){ c_otype = c_entry<ask ? ORDER_TYPE_BUY_LIMIT : ORDER_TYPE_BUY_STOP; c_type = c_entry<ask ? "Buy Limit" : "Buy Stop"; }
   else          { c_otype = c_entry>bid ? ORDER_TYPE_SELL_LIMIT : ORDER_TYPE_SELL_STOP; c_type = c_entry>bid ? "Sell Limit" : "Sell Stop"; }
   // money to risk
   double balance=AccountInfoDouble(ACCOUNT_BALANCE);
   c_target = Challenge() ? R_riskUsd : (g_kind==0 ? balance*g_riskIn/100.0 : g_riskIn);
   if(c_dist<=0){ c_why="Move the stop line away from the entry."; return; }
   double stops=(double)SymbolInfoInteger(_Symbol,SYMBOL_TRADE_STOPS_LEVEL)*_Point;
   if(stops>0 && c_dist<stops){ c_why="The stop is closer than "+_Symbol+" allows ("+DoubleToString(stops/Pip(),1)+" pips)."; return; }
   double perLot=LossTo(c_buy?ORDER_TYPE_BUY:ORDER_TYPE_SELL,_Symbol,1.0,c_entry,c_sl);
   if(perLot<=0){
      double ts=SymbolInfoDouble(_Symbol,SYMBOL_TRADE_TICK_SIZE), tv=SymbolInfoDouble(_Symbol,SYMBOL_TRADE_TICK_VALUE_LOSS);
      if(tv<=0) tv=SymbolInfoDouble(_Symbol,SYMBOL_TRADE_TICK_VALUE);
      if(ts>0 && tv>0) perLot=c_dist/ts*tv;
   }
   if(perLot<=0){ c_why="Can't work out the lot size for "+_Symbol+"."; return; }
   double step=SymbolInfoDouble(_Symbol,SYMBOL_VOLUME_STEP), vmin=SymbolInfoDouble(_Symbol,SYMBOL_VOLUME_MIN), vmax=SymbolInfoDouble(_Symbol,SYMBOL_VOLUME_MAX);
   if(step<=0) step=0.01;
   double lot=MathFloor(c_target/perLot/step+1e-9)*step;     // always rounds down, so the risk never goes over
   if(vmax>0 && lot>vmax) lot=MathFloor(vmax/step+1e-9)*step;
   int vd=(int)MathMax(0,MathCeil(-MathLog10(step)-1e-9));
   c_lot=NormalizeDouble(lot,vd);
   c_risk=c_lot*perLot;
   double gain=0; if(OrderCalcProfit(c_buy?ORDER_TYPE_BUY:ORDER_TYPE_SELL,_Symbol,c_lot,c_entry,c_tp,gain)) c_reward=gain; else c_reward=c_risk*g_r;
   if(c_lot<vmin || c_lot<=0){
      double minRisk=vmin*perLot, bal=AccountInfoDouble(ACCOUNT_BALANCE);
      c_why="Stop too wide for "+Money(c_target)+": the smallest lot ("+DoubleToString(vmin,vd)+") would risk "+Money(minRisk)
           +(bal>0?" ("+DoubleToString(minRisk/bal*100,1)+"%)":"")+". Move the stop closer or raise the risk.";
      return;
   }
   // the journal's rules
   if(R_has && R_lock!=""){ c_why=R_lock+"."; return; }
   if(Challenge()){
      string busy="";
      if(PositionsTotal()>0){ ulong t=PositionGetTicket(0); if(t>0) busy=PositionGetString(POSITION_SYMBOL)+" trade"; }
      else if(OrdersTotal()>0){ ulong t=OrderGetTicket(0); if(t>0) busy=OrderGetString(ORDER_SYMBOL)+" order"; }
      if(busy!=""){ c_why="One trade at a time in the challenge: wait for your "+busy+" to finish."; return; }
   }
   if(Challenge() && TimeCurrent()-R_at>1800){ c_why="Can't reach the journal to check your challenge. Check the connection."; return; }
   if(R_has && R_dayCap>0){
      double left=R_dayCap-c_dayUsed-c_other;
      if(c_risk>left+0.005){ c_why="This trade risks "+Money(c_risk)+", but only "+Money(MathMax(0,left))+" is left of today's loss limit."; return; }
   }
   if(R_has && R_monCap>0){
      double left=R_monCap-MathMax(0,-R_monPnl)-c_other;
      if(c_risk>left+0.005){ c_why="This trade risks "+Money(c_risk)+", but only "+Money(MathMax(0,left))+" is left of this month's loss limit."; return; }
   }
   c_ok=true;
}

//--- draw ------------------------------------------------------------
void Wrap(string text,string &lines[],int width){
   ArrayResize(lines,0); string words[]; int n=StringSplit(text,' ',words); string cur="";
   for(int i=0;i<n;i++){
      string next = cur=="" ? words[i] : cur+" "+words[i];
      if(StringLen(next)>width && cur!=""){ int k=ArraySize(lines); ArrayResize(lines,k+1); lines[k]=cur; cur=words[i]; }
      else cur=next;
   }
   if(cur!=""){ int k=ArraySize(lines); ArrayResize(lines,k+1); lines[k]=cur; }
}

int Layout(int x0,int y0){
   int x=x0+14, w=PW-28, xr=x0+PW-14, y=y0;
   string lot=DoubleToString(c_lot,2);
   // MT5 draws objects in the order they were made: the panel's back first, then the title bar, then the rest
   Rect("bg",x0,y0,PW,36,C_PANEL,C_LINE);
   Rect("hdr",x0,y0,PW,36,C_HEAD,C_LINE);
   Text("title",x,y0+18,"AAI TRADE",C_TEXT,9,true);
   string sync = !Syncing() ? (g_keyWarn!="" ? "Wrong key" : "No sync key") : StringFind(g_status,"Connected")==0
               ? (g_lastPing>0 ? "Synced "+TimeToString(g_lastPing,TIME_MINUTES) : "Connected") : g_short;
   bool okSync = Syncing() && StringFind(g_status,"Connected")==0;
   if(g_folded){ Hide("dot"); Text("sync",xr-60,y0+18,lot+" lots",C_ACC,9,true,true); }
   else { Text("dot",xr-60-StringLen(sync)*6-12,y0+18,"●",okSync ? C_GREEN : C_AMBER,7); Text("sync",xr-60,y0+18,sync,C_MUTED,8,false,true); }
   bool onRight = (g_side<0 ? (int)PanelStartSide : g_side)==1;
   Btn("side",x0+PW-60,y0+6,24,24, onRight ? "‹" : "›", C_RAISE, C_MUTED, 11);   // move to the other side
   Btn("min",x0+PW-32,y0+6,24,24, g_folded ? "+" : "–", C_RAISE, C_MUTED, 11);
   string ids[]={"pT","pA","pB","mT","mA","mB","chB","ch0","ch1","ch2","ch3","ch4","rkL","kT","kA","kB","rkM","rkBox","rkV","rkC","rkP","rkU","rkN",
                 "odL","oT","oA","oB","d1","enL","enV","slL","slV","tpL","tpV","rL","rM","rBox","rV","rP","d2","ltL","ltV","arL","arV","atL","atV",
                 "d3","gL","g1L","g1V","g2L","g2V","b0","b1","b2","msg","cB","c0","c1","c2","buy","sell","place"};
   if(g_folded){ for(int i=0;i<ArraySize(ids);i++) Hide(ids[i]); return 36; }
   y=y0+36+12;
   bool ch=Challenge();
   // Calculator / Trade
   if(g_place==1) Seg("p",x,y,w,"Calculator","Trade?",0,true,true,C_AMBER);
   else Seg("p",x,y,w,"Calculator","Trade",TradeOn()?1:0);
   y+=36;
   // Normal / Challenge (Normal is locked while a challenge is running)
   Seg("m",x,y,w,"Normal","Challenge",ch?1:0,!R_ch,R_ch);
   y+=38;
   // the challenge level
   if(ch){
      string modeName=ModeName(R_mode);
      int top=modeName=="" ? 0 : 18;          // 1.14: the mode's name sits on top when the journal sends it
      Rect("chB",x,y,w,46+top+(modeName=="" ? 0 : 16),C_TRACK,C_TRACK);
      if(modeName!="") Text("ch0",x+10,y+12,modeName,C_ACC,7,true); else Hide("ch0");
      Text("ch1",x+10,y+14+top,"Level "+IntegerToString(R_level)+(R_levels>0?" of "+IntegerToString(R_levels):""),C_TEXT,9,true);
      Text("ch2",xr-10,y+14+top,"Target "+Rtxt(R_reward)+"–"+Rtxt(R_reward+0.5),C_MUTED,8,false,true);
      Text("ch3",x+10,y+33+top,"Balance "+Money(R_balance)+(R_next>0?" · next level "+Money(R_next):""),C_MUTED,8);
      if(modeName!="") Text("ch4",x+10,y+49+top,ModeRule(R_mode),C_MUTED,8); else Hide("ch4");
      y+=56+top+(modeName=="" ? 0 : 16);
   } else { Hide("chB"); Hide("ch0"); Hide("ch1"); Hide("ch2"); Hide("ch3"); Hide("ch4"); }
   // risk
   Text("rkL",x,y+12,"RISK",C_MUTED,7,true);
   if(ch){
      HideSeg("k"); Hide("rkM"); Hide("rkBox"); Hide("rkV"); Hide("rkP"); Hide("rkU");
      Text("rkC",xr,y+12,Money(R_riskUsd),C_TEXT,10,true,true);
      Text("rkN",x,y+34,"Set by your level · updates when you pass",C_MUTED,8);
      y+=50;
   } else {
      Hide("rkN"); Hide("rkC");
      Seg("k",xr-64,y-2,64,"%","$",g_kind);
      y+=34;
      Btn("rkM",x,y,28,28,"–",C_RAISE,C_TEXT,11);
      Rect("rkBox",x+32,y,92,28,C_TRACK,C_TRACK);
      TextC("rkV",x+78,y+14,g_kind==0 ? DoubleToString(g_riskIn,2)+"%" : Money(g_riskIn),C_TEXT,10);
      Btn("rkP",x+128,y,28,28,"+",C_RAISE,C_TEXT,11);
      Text("rkU",xr,y+14,g_kind==0 ? "= "+Money(c_target) : "per trade",C_MUTED,9,false,true);
      y+=40;
   }
   // order type
   Text("odL",x,y+12,"ORDER",C_MUTED,7,true);
   Seg("o",xr-150,y-2,150,"Instant","Pending",g_pendOrder?1:0);
   y+=36;
   Rect("d1",x,y,w,1,C_LINE,C_LINE); y+=8;
   // prices (rows of 24)
   Text("enL",x,y+12,"Entry",C_MUTED,9);       Text("enV",xr,y+12,Px(c_entry)+(g_pendOrder?" · "+c_type:" · market"),C_TEXT,9,true,true); y+=24;
   Text("slL",x,y+12,"Stop loss",C_MUTED,9);   Text("slV",xr,y+12,Px(c_sl)+" · "+DoubleToString(c_dist/Pip(),1)+" pips",C_TEXT,9,true,true); y+=24;
   Text("tpL",x,y+12,"Take profit",C_MUTED,9); Text("tpV",xr,y+12,Px(c_tp)+" · "+DoubleToString(MathAbs(c_tp-c_entry)/Pip(),1)+" pips",C_TEXT,9,true,true); y+=28;
   // reward in R, 0.1R steps (or drag the TP line)
   Text("rL",x,y+12,ch ? "REWARD "+DoubleToString(c_rMin,1)+"–"+DoubleToString(c_rMax,1)+"R" : "REWARD",C_MUTED,7,true);
   Btn("rM",xr-112,y,24,24,"–",C_RAISE, g_r-0.05<c_rMin ? C_DIM : C_TEXT, 10);
   Rect("rBox",xr-84,y,56,24,C_TRACK,C_TRACK);
   TextC("rV",xr-56,y+12,Rtxt(g_r),C_ACC,9);
   Btn("rP",xr-24,y,24,24,"+",C_RAISE, g_r+0.05>c_rMax ? C_DIM : C_TEXT, 10);
   y+=34;
   Rect("d2",x,y,w,1,C_LINE,C_LINE); y+=8;
   // lot size and money
   Text("ltL",x,y+18,"LOT SIZE",C_MUTED,7,true); Text("ltV",xr,y+18,lot,C_ACC,17,true,true); y+=38;
   double bal=AccountInfoDouble(ACCOUNT_BALANCE);
   Text("arL",x,y+12,"At risk",C_MUTED,9);   Text("arV",xr,y+12,"-"+Money(c_risk)+(bal>0?" · "+DoubleToString(c_risk/bal*100,2)+"%":""),C_RED,9,true,true); y+=24;
   Text("atL",x,y+12,"At target",C_MUTED,9); Text("atV",xr,y+12,"+"+Money(c_reward),C_GREEN,9,true,true); y+=30;
   Rect("d3",x,y,w,1,C_LINE,C_LINE); y+=8;
   // the account's guards from the journal
   Text("gL",x,y+12,"GUARDS",C_MUTED,7,true); y+=24;
   if(!R_has){
      Text("g1L",x,y+12,!Syncing() ? "Paste this account's sync key for its rules" : (g_short=="Key not active" && StringFind(g_status,"Connected")!=0 ? "Key not active: paste the current key from the journal" : "Waiting for the journal's rules"),C_MUTED,8);
      Hide("g1V"); Hide("g2L"); Hide("g2V"); y+=26;
   } else {
      Text("g1L",x,y+12,"Daily loss",C_MUTED,9);
      Text("g1V",xr,y+12, R_dayCap>0 ? Money(c_dayUsed+c_other)+" of "+Money(R_dayCap) : "No limit set", R_dayCap>0 && c_dayUsed>=R_dayCap ? C_RED : C_TEXT,9,true,true); y+=24;
      if(ch){ Text("g2L",x,y+12,"Challenge",C_MUTED,9); Text("g2V",xr,y+12, R_lock=="" ? "OK" : "Locked", R_lock=="" ? C_TEXT : C_RED,9,true,true); }
      else  { Text("g2L",x,y+12,"Monthly loss",C_MUTED,9);
              Text("g2V",xr,y+12, R_monCap>0 ? Money(MathMax(0,-R_monPnl)+c_other)+" of "+Money(R_monCap) : "No limit set",C_TEXT,9,true,true); }
      y+=28;
   }
   // why it's blocked, and the last result
   string lines[]; if(c_why!="") Wrap(c_why,lines,42);
   for(int i=0;i<3;i++){
      string id="b"+IntegerToString(i);
      if(i<ArraySize(lines)){ Text(id,x,y+8,lines[i],C_RED,8); y+=16; } else Hide(id);
   }
   if(ArraySize(lines)>0) y+=6;
   string note = g_place==1 ? "Click Trade again to let the panel place orders." : g_msg;
   color noteC = g_place==1 ? C_AMBER : g_msgColor;
   if(note!=""){ Text("msg",x,y+8,note,noteC,8); y+=22; } else Hide("msg");
   // Calculator: the numbers to type into MT5. Trade: the buttons.
   if(g_confirm!="" && TimeCurrent()-g_confirmAt>8) g_confirm="";
   if(!TradeOn()){
      Hide("buy"); Hide("sell"); Hide("place");
      // Calculator: a short notice, the same size as the buttons. The order itself is in the rows above.
      Rect("cB",x,y,w,40,C_TRACK,C_TRACK);
      TextC("c0",x+w/2,y+13,"CALCULATOR ONLY",C_MUTED,8);
      Hide("c1"); TextC("c2",x+w/2,y+28,"Enter the numbers above in MT5",C_MUTED,8);
      y+=40;
   } else {
      Hide("cB"); Hide("c0"); Hide("c1"); Hide("c2");
      if(g_pendOrder){
         Hide("buy"); Hide("sell");
         string t = g_confirm=="place" ? "Confirm "+c_type+" "+lot : "Place "+c_type+" · "+lot;
         Btn("place",x,y,w,40,t, c_ok ? (c_buy?C_GREEN:C_RED) : C_RAISE, c_ok ? C_DARK : C_DIM, 10);
      } else {
         Hide("place");
         bool bb=c_ok && c_buy, ss=c_ok && !c_buy;
         Btn("buy",x,y,(w-8)/2,40, g_confirm=="buy" ? "Confirm "+lot : "Buy "+lot, bb?C_GREEN:C_RAISE, bb?C_DARK:C_DIM, 10);
         Btn("sell",x+(w-8)/2+8,y,(w-8)/2,40, g_confirm=="sell" ? "Confirm "+lot : "Sell "+lot, ss?C_RED:C_RAISE, ss?C_DARK:C_DIM, 10);
      }
      y+=40;
   }
   y+=14;
   int h=y-y0;
   Rect("bg",x0,y0,PW,h,C_PANEL,C_LINE);
   return h;
}

void Lines(){
   // The lines only show while the panel is open (fold it to clear them off the chart).
   bool show=!g_folded;
   double tick=SymbolInfoDouble(_Symbol,SYMBOL_TRADE_TICK_SIZE); if(tick<=0) tick=_Point;
   HLine("SL",c_sl,C_RED,STYLE_DASH,true,show);
   // while you hold the TP line, it isn't pulled back to where the panel last put it
   bool tpHeld = show && !g_tpForce && Idx(L_+"TP")>=0 && MathAbs(ObjectGetDouble(0,L_+"TP",OBJPROP_PRICE)-g_tpSet)>tick/2;
   if(!tpHeld){ HLine("TP",c_tp,C_GREEN,STYLE_DASH,true,show); g_tpSet=c_tp; }
   HLine("EN",c_entry,C_BLUE,STYLE_DASH,true,show && g_pendOrder);
   bool ch=show && Challenge() && c_dist>0;
   double lo = c_buy ? c_entry+c_dist*c_rMin : c_entry-c_dist*c_rMin;
   double hi = c_buy ? c_entry+c_dist*c_rMax : c_entry-c_dist*c_rMax;
   HLine("LO",lo,C_AMBER,STYLE_DOT,false,ch);
   HLine("HI",hi,C_AMBER,STYLE_DOT,false,ch);
   if(!show) return;
   LineTag("SL",c_sl,"SL · "+DoubleToString(c_dist/Pip(),1)+" pips · -"+Money(c_risk),C_RED,3);
   if(!tpHeld) LineTag("TP",c_tp,"TP · "+Rtxt(g_r)+" · +"+Money(c_reward),C_GREEN,3);
   if(g_pendOrder) LineTag("EN",c_entry,c_type+" · "+Px(c_entry),C_BLUE,3);
   if(ch){
      LineTag("LO",lo,"Level target "+Rtxt(c_rMin)+" · TP can't go below",C_AMBER,40);
      LineTag("HI",hi,"Max "+Rtxt(c_rMax)+" · target + 0.5R for fees and swaps",C_AMBER,40);
   }
}

// MT5 draws newer objects on top. When another tool draws after the panel, the panel is made again
// (newest), once things have been quiet for a moment, so it isn't redone while you scroll or drag.
void BringToFront(){
   ObjectsDeleteAll(0,P_); Forget(P_);
   g_front=false;
}

void Draw(){
   if(!ShowPanel) return;
   ApplyTheme();
   // the lines are the plan: read where you've put them
   if(!g_folded){
      if(Idx(L_+"SL")>=0){ double p=ObjectGetDouble(0,L_+"SL",OBJPROP_PRICE); if(p>0) g_sl=NormPx(p); }
      if(g_pendOrder && Idx(L_+"EN")>=0){ double p=ObjectGetDouble(0,L_+"EN",OBJPROP_PRICE); if(p>0) g_en=NormPx(p); }
   }
   Work();
   int cw=(int)ChartGetInteger(0,CHART_WIDTH_IN_PIXELS), chh=(int)ChartGetInteger(0,CHART_HEIGHT_IN_PIXELS);
   g_cw=cw; g_chh=chh;
   g_dry=true; int h=Layout(0,0); g_dry=false;   // measure first, without moving anything
   if(g_front && !g_mouseDown && GetTickCount()-g_frontAt>1200) BringToFront();
   int x=0,y=0;
   bool right = (g_side<0 ? (int)PanelStartSide : g_side)==1;
   x = right ? cw-PW-12 : 12;
   y = g_folded ? chh-h-12 : (chh-h)/2;   // open in the middle of the side, folded down at the bottom
   x=(int)MathMax(0,MathMin(x,cw-PW)); y=(int)MathMax(0,MathMin(y,MathMax(0,chh-h)));   // always stays on the chart
   Layout(x,y);
   g_panelX=x; g_panelY=y;
   Lines();
   if(g_dirty) ChartRedraw();   // only when something actually changed
   g_dirty=false;
   g_lastDraw=GetTickCount();
}

//--- set up the lines the first time ----------------------------------
void StartLines(){
   double bid=SymbolInfoDouble(_Symbol,SYMBOL_BID), ask=SymbolInfoDouble(_Symbol,SYMBOL_ASK);
   bool same = ObjectFind(0,L_+"SL")>=0 && ObjectGetString(0,L_+"SL",OBJPROP_TEXT)==_Symbol;
   if(same){
      g_sl=ObjectGetDouble(0,L_+"SL",OBJPROP_PRICE);
      if(ObjectFind(0,L_+"EN")>=0) g_en=ObjectGetDouble(0,L_+"EN",OBJPROP_PRICE);
   } else { ObjectsDeleteAll(0,L_); g_sl=0; g_en=0; }
   if(bid<=0) return;
   double range=0; int bars=0;
   for(int i=1;i<=14;i++){ double hi=iHigh(_Symbol,_Period,i), lo=iLow(_Symbol,_Period,i); if(hi>0 && lo>0){ range+=hi-lo; bars++; } }
   double gap = bars>0 ? range/bars*1.5 : bid*0.002;
   if(g_sl<=0) g_sl=NormPx(bid-gap);
   if(g_en<=0) g_en=NormPx(g_sl<bid ? ask-gap*0.6 : bid+gap*0.6);
}

//--- place the trade ---------------------------------------------------
void Place(){
   if(!TradeOn()) return;   // Calculator mode never sends an order
   if(Syncing()) Ping();   // fresh rules right before the trade
   FollowChallenge();
   Draw();
   if(!c_ok || !TradeOn()){ g_msg="Not placed."; g_msgColor=C_RED; Draw(); return; }
   CTrade trade;
   trade.SetExpertMagicNumber((ulong)MagicNumber);
   trade.SetDeviationInPoints(20);
   bool sent=false;
   if(!g_pendOrder){
      trade.SetTypeFillingBySymbol(_Symbol);
      sent = c_buy ? trade.Buy(c_lot,_Symbol,0,c_sl,c_tp,"AAI panel") : trade.Sell(c_lot,_Symbol,0,c_sl,c_tp,"AAI panel");
   } else {
      trade.SetTypeFilling(ORDER_FILLING_RETURN);
      sent = trade.OrderOpen(_Symbol,c_otype,c_lot,0,NormPx(c_entry),c_sl,c_tp,ORDER_TIME_GTC,0,"AAI panel");
   }
   uint rc=trade.ResultRetcode();
   if(sent && (rc==TRADE_RETCODE_DONE || rc==TRADE_RETCODE_PLACED || rc==TRADE_RETCODE_DONE_PARTIAL)){
      g_msg=c_type+" "+DoubleToString(c_lot,2)+" placed · "+TimeToString(TimeCurrent(),TIME_MINUTES); g_msgColor=C_GREEN;
   } else {
      g_msg="Not placed: "+trade.ResultRetcodeDescription(); g_msgColor=C_RED;
   }
   Draw();
}

void Click(string id){
   if(id=="side"){
      g_side = (g_side<0 ? (int)PanelStartSide : g_side)==1 ? 0 : 1;
      GlobalVariableSet(PosKey("S"),g_side);
      BringToFront();
   }
   else if(id=="min"){
      double mid=(SymbolInfoDouble(_Symbol,SYMBOL_BID)+SymbolInfoDouble(_Symbol,SYMBOL_ASK))/2;
      if(!g_folded){ g_slOff=g_sl-mid; g_enOff=g_en-mid; }                 // folding clears the lines
      else if(mid>0 && g_slOff!=0){ g_sl=NormPx(mid+g_slOff); g_en=NormPx(mid+g_enOff); }   // opening brings them back, same distance from price
      g_folded=!g_folded;
      BringToFront();   // rebuild in order, so the title bar stays on top
   }
   else if(id=="pA"){ g_place=0; GlobalVariableSet(TradeKey(),0); }
   else if(id=="pB"){
      // turning Trade on takes two clicks, so a stray click can never let the panel place orders
      if(g_place==1 && TimeCurrent()-g_armAt<=5){ g_place=2; GlobalVariableSet(TradeKey(),1); }
      else if(g_place==0){ g_place=1; g_armAt=TimeCurrent(); }
   }
   else if(id=="mA"){ if(R_ch){ g_msg="Normal is locked while a challenge is running."; g_msgColor=C_AMBER; } else g_mode=0; }
   else if(id=="mB"){ FollowChallenge(); }
   else if(id=="kA" && !Challenge()){ if(g_kind!=0){ g_kind=0; g_riskIn=R_riskPct>0?R_riskPct:DefaultRiskPct; } }
   else if(id=="kB" && !Challenge()){ if(g_kind!=1){ g_kind=1; g_riskIn=MathMax(1,MathRound(AccountInfoDouble(ACCOUNT_BALANCE)*(R_riskPct>0?R_riskPct:DefaultRiskPct)/100)); } }
   else if(id=="rkM" || id=="rkP"){
      double dir = id=="rkP" ? 1 : -1;
      if(g_kind==0) g_riskIn=MathMin(20,MathMax(0.1,MathRound((g_riskIn+dir*0.1)*10)/10));
      else { double step = g_riskIn>=100 ? 10 : g_riskIn>=20 ? 5 : 1; g_riskIn=MathMax(1,MathRound(g_riskIn+dir*step)); }
   }
   else if(id=="oA"){ g_pendOrder=false; }
   else if(id=="oB"){
      if(!g_pendOrder){
         double bid=SymbolInfoDouble(_Symbol,SYMBOL_BID), ask=SymbolInfoDouble(_Symbol,SYMBOL_ASK);
         bool buy=g_sl<(bid+ask)/2; double dist=MathMax(c_dist,bid*0.001), gap=MathMax(dist*0.6,bid*0.001);
         g_en=NormPx(buy ? ask-gap : bid+gap);
         if(buy && g_sl>=g_en) g_sl=NormPx(g_en-dist);
         if(!buy && g_sl<=g_en) g_sl=NormPx(g_en+dist);
      }
      g_pendOrder=true;
   }
   else if(id=="rM"){ g_r=MathRound((g_r-0.1)*10)/10; }
   else if(id=="rP"){ g_r=MathRound((g_r+0.1)*10)/10; }
   else if(id=="buy" || id=="sell" || id=="place"){
      if(!TradeOn()){ g_confirm=""; Draw(); return; }   // Calculator: nothing is placed
      Work();
      bool usable = id=="place" ? c_ok : (c_ok && (id=="buy")==c_buy);
      if(!usable){ g_confirm=""; Draw(); return; }
      if(ConfirmClicks && (g_confirm!=id || TimeCurrent()-g_confirmAt>8)){ g_confirm=id; g_confirmAt=TimeCurrent(); g_msg=""; Draw(); return; }
      g_confirm=""; Place(); return;
   }
   g_confirm="";
   Draw();
}

//--- MT5 events -----------------------------------------------------
int OnInit(){
   ApplyTheme();
   // Pick the key for the MT5 account that's logged in. Switching accounts restarts the EA, so
   // nothing waiting from the last account is sent with this one's key.
   ChooseKey();
   ArrayResize(g_pending,0); R_has=false; R_ch=false; R_lock=""; R_mode=""; g_lastPing=0; g_retryAfter=0; g_waitingAccount=false;
   if(ShowPanel){
      if(GlobalVariableCheck(PosKey("S"))) g_side=(int)GlobalVariableGet(PosKey("S"));
      if(!g_inited) g_riskIn=DefaultRiskPct;
      // Calculator unless Trade was switched on for this account before
      g_place = GlobalVariableCheck(TradeKey()) && GlobalVariableGet(TradeKey())==1 ? 2 : 0;   // each account has its own
      g_riskShown="";
      StartLines();
   }
   if(!Syncing()){
      g_status = g_keyWarn!="" ? g_keyWarn : "Paste this account's sync key in the EA's Inputs";
      if(g_keyWarn!=""){ g_msg=g_keyWarn; g_msgColor=C_AMBER; }
      if(!ShowPanel){ Show(); return(INIT_PARAMETERS_INCORRECT); }
      Show();
   } else {
      if(g_me==0){ MathSrand((int)(GetTickCount()^(uint)ChartID())); g_me=(double)(1+MathRand())*100000.0+(double)(GetTickCount()%100000); }
      g_lead=ClaimLead();
      if(g_lead){
         for(int i=0;i<PositionsTotal();i++){ ulong t=PositionGetTicket(i); if(t>0) Queue(t); }   // running trades show at once
         TrackOpen();                                                                         // and ones that closed while off
      } else ReadSharedRules();
   }
   EventSetTimer(1);
   if(ShowPanel) ChartSetInteger(0,CHART_EVENT_OBJECT_CREATE,true);   // to know when another tool draws over the panel
   if(ShowPanel){
      ChartSetInteger(0,CHART_EVENT_MOUSE_MOVE,true);
      // candles drawn on top of objects would show through the panel, so the panel sits in front
      if(g_foreground<0) g_foreground=ChartGetInteger(0,CHART_FOREGROUND);
      ChartSetInteger(0,CHART_FOREGROUND,false);
   }
   if(Syncing() && g_lead){ Ping(); Flush(); }
   if(!g_inited && R_has && R_riskPct>0 && g_kind==0) g_riskIn=R_riskPct;
   g_inited=true;
   FollowChallenge();
   Draw();
   return(INIT_SUCCEEDED);
}
void OnDeinit(const int reason){
   EventKillTimer(); Comment("");
   if(g_lead){ ReleaseLead(); g_lead=false; }
   ObjectsDeleteAll(0,P_); Forget(P_); Forget(L_);
   if(g_foreground>=0 && reason!=REASON_CHARTCHANGE) ChartSetInteger(0,CHART_FOREGROUND,g_foreground!=0);
   if(g_mouseScroll>=0 && g_dragging) ChartSetInteger(0,CHART_MOUSE_SCROLL,g_mouseScroll!=0);
   // keep the lines through a timeframe change, so the plan stays where you put it
   if(reason!=REASON_CHARTCHANGE) ObjectsDeleteAll(0,L_);
   else { string tags[]={"SL_t","TP_t","EN_t","LO_t","HI_t"}; for(int i=0;i<5;i++) ObjectDelete(0,L_+tags[i]); }
   ChartRedraw();
}

void OnTick(){
   if(ShowPanel && g_sl<=0) StartLines();
   if(ShowPanel && !g_mouseDown && !g_pendOrder && GetTickCount()-g_lastDraw>400) Draw();   // instant entry follows the price
}

void OnTradeTransaction(const MqlTradeTransaction &trans, const MqlTradeRequest &request, const MqlTradeResult &result){
   if(ShowPanel && (trans.type==TRADE_TRANSACTION_ORDER_ADD || trans.type==TRADE_TRANSACTION_ORDER_DELETE || trans.type==TRADE_TRANSACTION_DEAL_ADD)) Draw();   // one-trade rule follows at once
   if(!Syncing() || !g_lead) return;   // only the syncing chart reports trades
   if(trans.type==TRADE_TRANSACTION_DEAL_ADD && trans.deal>0){
      if(HistoryDealSelect(trans.deal)) Queue((ulong)HistoryDealGetInteger(trans.deal, DEAL_POSITION_ID));
   } else if(trans.type==TRADE_TRANSACTION_POSITION && trans.position>0){
      Queue(trans.position);                       // stop or target moved
   }
}

void OnTimer(){
   g_secs++;
   if(g_place==1 && TimeCurrent()-g_armAt>5){ g_place=0; Draw(); }   // not confirmed: back to Calculator
   if(g_front && !g_mouseDown && GetTickCount()-g_frontAt>1200) Draw();   // another tool drew on the chart: put the panel back on top
   if(Syncing() && g_secs%5==0){
      bool was=g_lead; g_lead=ClaimLead();
      if(g_lead && !was){   // took over the syncing: catch up at once
         for(int i=0;i<PositionsTotal();i++){ ulong t=PositionGetTicket(i); if(t>0) Queue(t); }
         TrackOpen(); Ping(); Flush(); Draw();
      }
      if(!g_lead){ string before=g_rulesSeen; ReadSharedRules(); if(g_rulesSeen!=before){ FollowChallenge(); Draw(); } }
   }
   if(g_secs%30!=0) return;
   if(Syncing() && g_lead){
      TrackOpen();
      if(ArraySize(g_pending)>0) Flush();
      if(g_waitingAccount ? TimeCurrent()-g_lastPing>=30 : (IsWeekday() && TimeCurrent()-g_lastPing>=120)) Ping();
   }
   FollowChallenge();
   if(!g_mouseDown) Draw();
}

void OnChartEvent(const int id,const long &lparam,const double &dparam,const string &sparam){
   if(!ShowPanel) return;
   if(id==CHARTEVENT_MOUSE_MOVE){
      int mx=(int)lparam, my=(int)dparam; bool down=(((int)StringToInteger(sparam))&1)==1;
      g_mouseDown=down;   // the panel isn't dragged: the ‹ › button moves it to the other side
      return;
   }
   if(id==CHARTEVENT_OBJECT_CLICK && StringFind(sparam,P_)==0){
      if(ObjectGetInteger(0,sparam,OBJPROP_TYPE)==OBJ_BUTTON) Click(StringSubstr(sparam,StringLen(P_)));
      return;
   }
   if(id==CHARTEVENT_OBJECT_ENDEDIT && sparam==P_+"risk"){
      string typed=ObjectGetString(0,sparam,OBJPROP_TEXT); StringReplace(typed,",",".");
      double v=StringToDouble(typed);
      if(v>0 && (g_kind==1 || v<=20)){ g_riskIn=v; g_msg=""; }
      else { g_msg = g_kind==0 ? "Risk must be above 0% and at most 20%." : "Risk must be above 0."; g_msgColor=C_AMBER; }
      g_riskShown="";   // show the value in use
      Draw(); return;
   }
   if(id==CHARTEVENT_OBJECT_DRAG){
      g_mouseDown=false;
      if(sparam==L_+"SL"){ g_sl=NormPx(ObjectGetDouble(0,sparam,OBJPROP_PRICE)); g_confirm=""; Draw(); return; }
      if(sparam==L_+"EN"){ g_en=NormPx(ObjectGetDouble(0,sparam,OBJPROP_PRICE)); g_confirm=""; Draw(); return; }
      if(sparam==L_+"TP"){
         Work();
         double tp=ObjectGetDouble(0,sparam,OBJPROP_PRICE);
         double r = c_dist>0 ? (c_buy ? tp-c_entry : c_entry-tp)/c_dist : g_r;
         r=MathRound(r*10)/10;
         g_msg="";
         if(r>c_rMax){ r=c_rMax; if(Challenge()){ g_msg="Level target is "+Rtxt(R_reward)+". TP can go up to "+Rtxt(c_rMax)+", no further."; g_msgColor=C_AMBER; } }
         else if(r<c_rMin){ r=c_rMin; if(Challenge()){ g_msg="Level target is "+Rtxt(R_reward)+". TP can't go below it."; g_msgColor=C_AMBER; } }
         g_r=r; g_confirm="";
         Forget(L_+"TP"); g_tpForce=true; Draw(); g_tpForce=false;   // snap the line to the R it landed on
         return;
      }
   }
   if(id==CHARTEVENT_OBJECT_CREATE){ if(StringFind(sparam,P_)!=0 && StringFind(sparam,L_)!=0){ g_front=true; g_frontAt=GetTickCount(); } return; }
   if(id==CHARTEVENT_CHART_CHANGE){
      // scrolling or zooming moves nothing on the panel; only a new chart size or colour needs a redraw
      if(g_front) g_frontAt=GetTickCount();
      color bg=(color)ChartGetInteger(0,CHART_COLOR_BACKGROUND);
      bool light=(0.299*((uint)bg&0xFF)+0.587*(((uint)bg>>8)&0xFF)+0.114*(((uint)bg>>16)&0xFF))>140;
      if((int)ChartGetInteger(0,CHART_WIDTH_IN_PIXELS)!=g_cw || (int)ChartGetInteger(0,CHART_HEIGHT_IN_PIXELS)!=g_chh || light!=g_light) Draw();
      return;
   }
   if(id==CHARTEVENT_CLICK){
      // a click on the chart unselects objects; keep the lines and the title bar grabbable with one click
      string keep[]={"AAIL_SL","AAIL_TP","AAIL_EN"};
      for(int i=0;i<3;i++) if(ObjectFind(0,keep[i])>=0) ObjectSetInteger(0,keep[i],OBJPROP_SELECTED,true);
   }
}
//+------------------------------------------------------------------+
