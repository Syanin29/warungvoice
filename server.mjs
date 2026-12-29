// Twilio Conversation Relay server. `ws` is the only dependency (live relay).
import http from 'node:http'; import crypto from 'node:crypto';
import { WarungSession } from './agent-logic.mjs';
import { openLedger } from './ledger-store.mjs';
const PORT=process.env.PORT||8080;
const PUBLIC_WSS=process.env.PUBLIC_WSS_URL||'wss://YOUR-HOST/relay';
const PUBLIC_URL=process.env.PUBLIC_URL||'';            // https://your-host (for signature check)
const AUTH=process.env.TWILIO_AUTH_TOKEN||'';           // optional; enables X-Twilio-Signature check
const store=openLedger(process.env.LEDGER_FILE||'ledger.jsonl');
export const twiml=()=>`<?xml version="1.0" encoding="UTF-8"?><Response><Connect><ConversationRelay url="${PUBLIC_WSS}" language="id-ID" transcriptionProvider="google" interruptible="any" dtmfDetection="true" welcomeGreeting="Halo, WarungVoice siap. Sebutkan pesanan atau utang, misalnya dua kopi satu nasi."/></Connect></Response>`;
// Twilio request validation: HMAC-SHA1(authToken, url + sorted key+value pairs), base64.
export function validSignature(url,params,signature){
  if(!AUTH) return true;
  const data=url+Object.keys(params).sort().map(k=>k+params[k]).join('');
  const expected=crypto.createHmac('sha1',AUTH).update(data).digest('base64');
  return signature?.length===expected.length &&
    crypto.timingSafeEqual(Buffer.from(signature),Buffer.from(expected));
}
const server=http.createServer((req,res)=>{
  if(req.url==='/health'){res.writeHead(200,{'content-type':'application/json'});
    return res.end(JSON.stringify({ok:true,agent:'WarungVoice',entries:store.rows.length}));}
  if(req.url==='/voice'){
    let body=''; req.on('data',c=>body+=c); req.on('end',()=>{
      const params=Object.fromEntries(new URLSearchParams(body));
      if(AUTH&&PUBLIC_URL&&!validSignature(PUBLIC_URL+'/voice',params,req.headers['x-twilio-signature'])){
        res.writeHead(403); return res.end('bad signature');}
      res.writeHead(200,{'content-type':'text/xml'}); res.end(twiml());});
    return;
  }
  res.writeHead(404);res.end('not found');
});
try{
  const {WebSocketServer}=await import('ws');
  const wss=new WebSocketServer({server,path:'/relay'});
  wss.on('connection',ws=>{
    // One brain per call, sharing the append-only ledger across calls.
    const session=new WarungSession(store.rows,e=>{store.append(e);});
    ws.on('message',raw=>{
      let m; try{m=JSON.parse(raw);}catch{return;}
      if(m.type==='prompt'&&m.last!==false){
        ws.send(JSON.stringify({type:'text',token:session.handle(m.voicePrompt||''),last:true,interruptible:true}));
      } else if(m.type==='dtmf'&&m.digit==='0'){
        ws.send(JSON.stringify({type:'text',token:session.handle('rekap'),last:true}));
      } // setup/interrupt: no reply; interruptible=true lets the caller barge in
    });
  });
  console.log('Conversation Relay WS on /relay');
}catch{ console.log('ws not installed: TwiML+health only (npm i to enable relay)'); }
if(process.env.NODE_ENV!=='test') server.listen(PORT,()=>console.log(`WarungVoice on :${PORT}  POST /voice -> TwiML`));
export { server };
