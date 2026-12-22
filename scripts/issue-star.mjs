import fs from 'node:fs/promises';
import {pdf} from '../src/star-pdf.mjs';
const catalog=JSON.parse(await fs.readFile(new URL('../public/data/forever-star-catalog.json',import.meta.url),'utf8'));
export function validateIssue(request, payment, ledger){
 const ref=request.registry_reference;
 if(!/^MA-[0-9A-F]{8}-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{12}$/.test(ref||'') || payment.registry_reference!==ref || payment.product_id!=='MC-SPACE-STAR-099' || payment.status!=='COMPLETED' || payment.currency!=='USD' || payment.amount_cents!==99 || !payment.transaction_id || !request.dedication || request.consent!=='yes') throw Error('A matching verified, completed $0.99 PayPal payment and consent are required.');
 if(ledger.some(r=>r.registry_reference===ref||r.transaction_id===payment.transaction_id))throw Error('Already processed; do not issue twice.');
 const star=catalog.rows.find(r=>r.name===request.catalog_star);
 if(!star)throw Error('Catalog star not found.');
 return {...star,registration:ref,dedication:request.dedication,assigned_at:new Date().toISOString()};
}
if(process.argv[1]&&new URL(import.meta.url).pathname===process.argv[1]){
 const [reqPath,payPath,ledgerPath,outPath]=process.argv.slice(2);
 if(!reqPath||!payPath||!ledgerPath||!outPath)throw Error('Usage: node scripts/issue-star.mjs request.json verified-payment.json private-ledger.json certificate.pdf');
 const request=JSON.parse(await fs.readFile(reqPath,'utf8')),payment=JSON.parse(await fs.readFile(payPath,'utf8')),ledger=JSON.parse(await fs.readFile(ledgerPath,'utf8'));
 const record=validateIssue(request,payment,ledger);
 await fs.writeFile(outPath,pdf(record),{flag:'wx',mode:0o600}); 
 await fs.writeFile(ledgerPath,JSON.stringify([...ledger,{registry_reference:record.registration,transaction_id:payment.transaction_id,star:record.name,issued_at:record.assigned_at}],null,2),{mode:0o600});
}
