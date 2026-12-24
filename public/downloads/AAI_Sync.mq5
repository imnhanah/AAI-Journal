//+------------------------------------------------------------------+
//| AAI Sync — sends this MT5 account's trades to your AAI journal.   |
//| Read-only: it never opens, changes or closes a trade.             |
//| Light: one small message when a trade opens, when its stop or     |
//| target moves, when it closes (fully or in part), and a check-in   |
//| every 15 minutes on weekdays. Past trades are sent once.          |
//| 1.10: also sends the account balance and deposits, so the journal |
//| can set the starting and current balance from MT5.                |
//| 1.11: closed trades also carry the stop and target they closed   |
//| with, so a stop or target set after opening still reaches you.   |
//+------------------------------------------------------------------+
#property copyright "AAICOREFX"
#property version   "1.11"
#property description "Sends this account's trades to your AAI journal. Read-only."
#property strict

input string SyncKey     = "";   // Sync key from the journal (Import trades > Live sync)
input int    HistoryDays = 3650; // Past trades to check once, when connecting (days)
input string SyncUrl     = "https://vuopjbkkbrcohtjlzlxt.supabase.co/functions/v1/mt5-sync"; // Journal address (leave as is)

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
string Sl0Name(ulong pos){ return "AAI_SL0_"+IntegerToString((long)pos); }
string Tp0Name(ulong pos){ return "AAI_TP0_"+IntegerToString((long)pos); }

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
   Comment("AAI Sync · ", g_status,
           g_lastSent>0 ? "\nLast trade sent " + TimeToString(g_lastSent, TIME_MINUTES) : "",
           ArraySize(g_pending)>0 ? "\nWaiting to send: " + IntegerToString(ArraySize(g_pending)) : "");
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
      if(err==4014) g_status="Allow the journal: Tools > Options > Expert Advisors > Allow WebRequest, add https://vuopjbkkbrcohtjlzlxt.supabase.co";
      else g_status="Offline · will retry";
      g_retryAfter=TimeCurrent()+60; Show(); return "";
   }
   string reply=CharArrayToString(result, 0, WHOLE_ARRAY, CP_UTF8);
   if(code==401){ g_status="Sync key not active · make a new key in the journal"; Show(); return ""; }
   if(code==409){ g_waitingAccount=true; g_status="Connected · finish creating the account in the journal"; g_retryAfter=TimeCurrent()+30; Show(); return ""; }
   if(code==403){ g_status="Live sync is off for this account · contact the journal admin"; g_retryAfter=TimeCurrent()+900; Show(); return ""; }
   if(code!=200){ g_status="Journal busy · will retry"; g_retryAfter=TimeCurrent()+60; Show(); return ""; }
   g_retryAfter=0;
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
void SendAccount(){ Post("{\"key\":\""+Esc(SyncKey)+"\",\"kind\":\"account\",\"account\":"+AccountJson()+"}"); }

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
      if(!BuildPosition(pos, p)){ Unqueue(pos); continue; }
      string reply=Post("{\"key\":\""+Esc(SyncKey)+"\",\"kind\":\"position\",\"position\":"+p+"}");
      if(reply=="") return;                      // offline: keep everything, try again later
      Unqueue(pos); g_lastSent=TimeCurrent(); g_status="Connected";
      if(StringFind(p,"\"closed\":true")>=0){ GlobalVariableDel(Sl0Name(pos)); GlobalVariableDel(Tp0Name(pos)); SendAccount(); }   // balance changed
   }
   Show();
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
         string reply=Post("{\"key\":\""+Esc(SyncKey)+"\",\"kind\":\"history\",\"done\":"+(last?"true":"false")+",\"positions\":["+batch+"]}");
         if(reply==""){ g_historyBusy=false; return; }   // try again at the next check-in
         batch=""; inBatch=0;
      }
   }
   if(count==0) Post("{\"key\":\""+Esc(SyncKey)+"\",\"kind\":\"history\",\"done\":true,\"positions\":[]}");
   g_status="Connected · past trades sent"; Show();
   g_historyBusy=false;
}

void Ping(){
   string reply=Post("{\"key\":\""+Esc(SyncKey)+"\",\"kind\":\"ping\",\"account\":"+AccountJson()+"}");
   if(reply=="") return;
   g_lastPing=TimeCurrent();
   g_waitingAccount = StringFind(reply,"\"pending\":true")>=0;
   g_status = g_waitingAccount ? "Connected · finish creating the account in the journal" : "Connected";
   if(StringFind(reply,"\"history\":true")>=0) SendHistory();
   Show();
}

//--- MT5 events -----------------------------------------------------
int OnInit(){
   if(StringLen(SyncKey)<20){ g_status="Paste your sync key in the EA's Inputs"; Show(); return(INIT_PARAMETERS_INCORRECT); }
   for(int i=0;i<PositionsTotal();i++){ ulong t=PositionGetTicket(i); if(t>0) Queue(t); }   // running trades show at once
   EventSetTimer(30);
   Ping(); Flush();
   return(INIT_SUCCEEDED);
}
void OnDeinit(const int reason){ EventKillTimer(); Comment(""); }

void OnTradeTransaction(const MqlTradeTransaction &trans, const MqlTradeRequest &request, const MqlTradeResult &result){
   if(trans.type==TRADE_TRANSACTION_DEAL_ADD && trans.deal>0){
      if(HistoryDealSelect(trans.deal)) Queue((ulong)HistoryDealGetInteger(trans.deal, DEAL_POSITION_ID));
   } else if(trans.type==TRADE_TRANSACTION_POSITION && trans.position>0){
      Queue(trans.position);                       // stop or target moved
   }
}

void OnTimer(){
   if(ArraySize(g_pending)>0) Flush();
   if(g_waitingAccount ? TimeCurrent()-g_lastPing>=30 : (IsWeekday() && TimeCurrent()-g_lastPing>=900)) Ping();
}
//+------------------------------------------------------------------+
