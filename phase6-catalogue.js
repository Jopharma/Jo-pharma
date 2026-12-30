/* Version-pinned public catalogue. No user data is written to cache. */
(function(root){'use strict';
 let attempt=0;
 async function load(meta){
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),25000);
  try{
   const response=await fetch(meta.file,{signal:controller.signal,credentials:'same-origin',cache:attempt++?'reload':'default',redirect:'error'});
   if(!response.ok)throw Error('Catalogue HTTP '+response.status);
   const bytes=await response.arrayBuffer();if(bytes.byteLength!==meta.bytes)throw Error('Catalogue size mismatch');
   if(!globalThis.crypto?.subtle)throw Error('Secure context required');
   const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');if(hash!==meta.sha256)throw Error('Catalogue checksum mismatch');
   const d=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes)),r=d.registry;
   if(d.schema!==meta.schema||!Array.isArray(d.legacy)||d.legacy.length!==meta.legacyRecords||!r||!Array.isArray(r.rows)||r.rows.length!==meta.registryRows||!Array.isArray(r.fields)||!r.packMatches||!r.relatedPacks||!r.dictionaries||!r.constants||!r.ingredients)throw Error('Catalogue schema mismatch');
   return d;
  }finally{clearTimeout(timer)}
 }
 const api=Object.freeze({load});if(typeof module==='object'&&module.exports)module.exports=api;else root.JP6Catalogue=api;
})(globalThis);
