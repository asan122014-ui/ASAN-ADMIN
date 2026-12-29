import {useCallback,useEffect,useRef,useState} from 'react';
import {Bell,Wallet} from 'lucide-react';
import adminApi from '../services/adminApi';
const endpoint='/invoices/admin/manual-wallet/requests';
const money=n=>Number.isSafeInteger(n)&&n>=0?'\u20b9'+Math.floor(n/100).toLocaleString('en-IN')+'.'+String(n%100).padStart(2,'0'):'Not available';
export default function ManualWithdrawalPanel({compact,onOpen}) {
 const [queue,setQueue]=useState(null),[error,setError]=useState(''),[busy,setBusy]=useState(''),[confirm,setConfirm]=useState({}),[refs,setRefs]=useState({}),[message,setMessage]=useState('');
 const inFlight=useRef(false),sequence=useRef(0);
 const load=useCallback(async()=>{const stamp=++sequence.current;try{const r=await adminApi.get(endpoint);if(stamp===sequence.current){setQueue(r.data?.data??null);setError('');}}catch{if(stamp===sequence.current){setQueue(null);setError('Withdrawal requests temporarily unavailable.');}}},[]);
 useEffect(()=>{load();const timer=setInterval(()=>{if(document.visibilityState==='visible'&&!inFlight.current)load();},15000);return()=>{clearInterval(timer);sequence.current++;};},[load]);
 async function action(r,type,body){
  if(inFlight.current)return;inFlight.current=true;setBusy(r.id);setMessage('');
  try{await adminApi.post(endpoint+'/'+encodeURIComponent(r.id)+'/'+type,body);setMessage(type==='done'?'Manual transfer recorded. Captain wallet updated.':type==='claim'?'Request reserved for your manual transfer. Do not transfer twice.':'Request declined. Earnings released.');}
  catch(e){setMessage(e.response?.data?.message||'Confirmation unavailable. Refresh the request before taking further action.');}
  finally{await load();inFlight.current=false;setBusy('');}
 }
 if(compact){
  if(!(queue?.enabled||queue?.ledgerAvailable)||!queue.count)return null;
  return <button type="button" onClick={onOpen} className="w-full flex gap-3 items-center rounded-2xl border border-[#F0D48C] bg-[#FFF3D1] p-4 text-left mb-4"><Bell size={20}/><span className="font-bold">{queue.count} Captain withdrawal request{queue.count===1?'':'s'} awaiting completion</span><span className="ml-auto underline">Review</span></button>;
 }
 return <section className="bg-[#FFFDF8] border border-[#EEE4D5] rounded-2xl p-5 mb-5" aria-label="Manual Captain withdrawals">
  <header className="flex items-center gap-3 mb-4"><Wallet size={22}/><div className="flex-1"><h2 className="font-black text-xl">Captain withdrawal requests</h2><p className="text-sm">Record transfers completed outside ASAN.</p></div><button type="button" className="underline font-bold" disabled={!!busy} onClick={load}>Refresh</button></header>
  {error?<p role="alert">{error}</p>:!queue?<p role="status">Loading requests...</p>:!(queue.enabled||queue.ledgerAvailable)?<p>Manual withdrawals are not enabled yet.</p>:<>
   {!queue.enabled&&<p className="mb-3 text-sm font-bold">Read-only: new requests and transfer confirmation are on hold.</p>}
   <p className="font-bold mb-3">{queue.count} open request{queue.count===1?'':'s'}</p>
   {queue.requests.length===0&&<p>No pending withdrawals.</p>}
   {queue.requests.map(r=><article key={r.id} className="border border-[#EEE4D5] bg-white rounded-xl p-4 mb-3">
    <div className="flex flex-wrap items-center justify-between gap-2"><div><strong>{r.driverRef}</strong><p className="text-xs text-stone-600">Request {r.id}</p></div><strong className="text-xl">{money(r.amountPaise)}</strong></div>
    <p className="text-sm font-bold mt-2">{r.status==='processing'?'Transfer in progress':'Requested'}</p>
    {!queue.enabled?<p className="mt-2 text-sm">Actions on hold.</p>:r.status==='requested'?<>
     <label className="flex gap-2 items-start mt-3 text-sm"><input type="checkbox" checked={!!confirm[r.id]} onChange={e=>setConfirm({...confirm,[r.id]:e.target.checked})}/>I verified completed service, cleared ASAN funds and the Captain's bank beneficiary outside the app.</label>
     <div className="flex flex-wrap gap-2 mt-3"><button type="button" disabled={!!busy||!confirm[r.id]} onClick={()=>action(r,'claim',{verified:true})} className="bg-[#FFD400] disabled:opacity-50 rounded-xl px-4 py-3 font-bold">Start manual transfer</button><button type="button" disabled={!!busy} onClick={()=>action(r,'decline',{})} className="border rounded-xl px-4 py-3">Decline request</button></div>
    </>:r.claimedByMe?<>
     <p className="mt-2 text-sm">Complete the transfer yourself using the verified beneficiary. Do not send again if its status is uncertain.</p>
     <label className="block font-bold mt-3 text-sm">Bank transfer reference (UTR)<input value={refs[r.id]??''} onChange={e=>setRefs({...refs,[r.id]:e.target.value.toUpperCase()})} maxLength={64} className="block border rounded-lg p-2 w-full mt-1" placeholder="Enter actual transfer reference"/></label>
     <label className="flex gap-2 items-start mt-3 text-sm"><input type="checkbox" checked={!!confirm['done-'+r.id]} onChange={e=>setConfirm({...confirm,['done-'+r.id]:e.target.checked})}/>I confirm {money(r.amountPaise)} was successfully transferred to this Captain.</label>
     <button type="button" disabled={!!busy||!confirm['done-'+r.id]||!/^[A-Z0-9-]{8,64}$/.test(refs[r.id]??'')} onClick={()=>action(r,'done',{confirmed:true,bankReference:refs[r.id],amountPaise:r.amountPaise})} className="bg-[#FFD400] disabled:opacity-50 rounded-xl px-5 py-3 font-bold mt-3">Done — mark paid</button>
    </>:<p className="mt-2 text-sm">Another Super Admin is handling this transfer. Do not pay again.</p>}
   </article>)}
   {queue.history?.length>0&&<div className="mt-5"><h3 className="font-black mb-2">Recent completed requests</h3>{queue.history.map(r=><article key={r.id} className="flex flex-wrap justify-between gap-2 border-b py-3 text-sm"><div><strong>{r.driverRef}</strong><p>{r.status==='done'?'Recorded paid':'Declined'}{r.bankReference?' • '+r.bankReference:''}</p></div><strong>{money(r.amountPaise)}</strong></article>)}</div>}
  </>}
  {message&&<p role="status" className="mt-3 font-semibold">{message}</p>}
 </section>;
}