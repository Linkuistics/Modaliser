// Classify the directly archived mutation prefix, independently of process exit.
export function classifyNative(stderr, result) {
 let rows;
 try {rows=stderr.split('\n').filter(x=>x.trim()).map(x=>JSON.parse(x));}
 catch {return {classification:'indeterminate-prefix'};}
 const entries=rows.filter(x=>x?.phase==='native-enter');
 const returns=rows.filter(x=>x?.phase==='native-return');
 if(entries.length>1||returns.length>1||returns.length>entries.length||
    (returns.length&&rows.indexOf(returns[0])<rows.indexOf(entries[0])))return {classification:'indeterminate-prefix'};
 if(!entries.length)return {classification:'refused-before-entry'};
 if(!returns.length)return {classification:'entered-without-return'};
 const error=returns[0].receipt?.error;
 if(!Number.isInteger(error))return {classification:'indeterminate-prefix'};
 return {classification:error!==0?'returned-error':result.status===0&&!result.error?'returned-success':'returned-success-process-failed',error};
}
