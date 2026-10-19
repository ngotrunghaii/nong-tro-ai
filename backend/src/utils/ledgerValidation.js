// Ledger APIs accept calendar dates and ISO timestamps, never Date's numeric/coercion shortcuts.
export function parseLedgerDate(value) {
 if(typeof value!=='string')return null;
 const m=/^(\d{4})-(\d{2})-(\d{2})(?:T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2}))?$/.exec(value);
 if(!m)return null;
 const y=Number(m[1]),mo=Number(m[2]),d=Number(m[3]),leap=y%4===0&&(y%100!==0||y%400===0),max=mo===2?(leap?29:28):[4,6,9,11].includes(mo)?30:31;
 if(y<1||mo<1||mo>12||d<1||d>max)return null;
 const date=new Date(value);return Number.isNaN(date.getTime())?null:date;
}
export function validateLedgerBody(body,{dateField,textFields,partial=false}) {
 if(!body||typeof body!=='object'||Array.isArray(body))return 'Invalid request body.';
 for(const field of textFields)if(body[field]!==undefined&&typeof body[field]!=='string')return field+' must be text.';
 if((!partial||body[dateField]!==undefined)&&!parseLedgerDate(body[dateField]))return 'Invalid calendar date.';
 return null;
}
export function validateLedgerQuery(query,{from='fromDate',to='toDate',search='q'}={}) {
 for(const k of ['page','limit','season','seasonId',from,to,search])if(query[k]!==undefined&&typeof query[k]!=='string')return 'Invalid filter type.';
 for(const k of ['page','limit'])if(query[k]!==undefined&&!/^-?\d+$/.test(query[k]))return 'Invalid pagination.';
 for(const k of ['season','seasonId'])if(query[k]&&!/^[a-f0-9]{24}$/i.test(query[k]))return 'Invalid season ID.';
 for(const k of [from,to])if(query[k]&&!parseLedgerDate(query[k]))return 'Invalid date filter.';
 if(query[from]&&query[to]&&new Date(query[from])>new Date(query[to]))return 'Invalid date range.';
 return null;
}
export const escapeLedgerSearch = value => value.replace(/[.*+?^$\x7b\x7d()|[\]\\]/g,'\\$&');
export function ledgerDateEnd(value) { const d=parseLedgerDate(value);if(d&&value.length===10)d.setUTCHours(23,59,59,999);return d; }
