/* Set endpoint to the HTTPS Worker /roles URL after owner setup. */
(function(root){
  'use strict';
  const endpoint = 'https://morning-school-control.ivanmlshv92.workers.dev/roles';
  async function load(){
    if(!endpoint)throw Error('Missing role settings URL');
    const url=new URL(endpoint);
    if(url.protocol!=='https:')throw Error('Invalid role settings URL');
    const controller=new AbortController();
    const timer=setTimeout(()=>controller.abort(),5000);
    try{
      const r=await fetch(url,{redirect:'error',cache:'no-store',credentials:'omit',signal:controller.signal});
      if(!r.ok)throw Error('Role settings unavailable');
      const p=await r.json();
      if(p.configured!==true||typeof p.seller!=='boolean'||typeof p.client!=='boolean')throw Error('Invalid role settings');
      return {seller:p.seller,client:p.client};
    }finally{clearTimeout(timer)}
  }
  root.SchoolRoleControl={load};
})(globalThis);
