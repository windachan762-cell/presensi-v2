/* Penjaga chunk basi LAPIS AWAL: skrip sebaris yang jalan sebelum
   chunk mana pun dimuat (pola GerbangMuat). Bila chunk utama gagal
   sebelum hidrasi, komponen klien PenjagaChunk tidak pernah
   terpasang — skrip ini yang menangkap galat muat SCRIPT/LINK ke
   /_next/static/ (fase capture) dan penolakan import() dinamis,
   melaporkannya ke server, lalu memuat ulang SEKALI dengan penanda
   anti-loop yang sama dengan lib/laporan-error-klien. */

const SKRIP = `(function(){
  var KUNCI="presensi-v2:muat-ulang-chunk";
  function galatChunk(pesan,nama){
    return nama==="ChunkLoadError" ||
      /loading chunk [\\w-]+ failed/i.test(pesan) ||
      /loading css chunk/i.test(pesan) ||
      /failed to fetch dynamically imported module/i.test(pesan) ||
      /error loading dynamically imported module/i.test(pesan) ||
      /importing a module script failed/i.test(pesan) ||
      /chunkloaderror/i.test(pesan);
  }
  function tangani(pesan,nama,stack){
    try{
      if(!galatChunk(pesan||"",nama||""))return;
      try{
        fetch("/api/db/laporan-error",{method:"POST",headers:{"Content-Type":"application/json"},keepalive:true,cache:"no-store",body:JSON.stringify({pesan:String(pesan||nama||"ChunkLoadError").slice(0,500),stack:String(stack||"").slice(0,2000),digest:"",halaman:location.pathname})}).catch(function(){});
      }catch(e){}
      if(typeof navigator!=="undefined"&&!navigator.onLine)return;
      var terakhir=0;
      try{
        terakhir=Number(sessionStorage.getItem(KUNCI)||0);
        if(terakhir&&Date.now()-terakhir<60000)return;
        sessionStorage.setItem(KUNCI,String(Date.now()));
      }catch(e){return;}
      setTimeout(function(){try{location.reload();}catch(e){}},700);
    }catch(e){}
  }
  window.addEventListener("error",function(ev){
    try{
      var t=ev&&ev.target;
      if(t&&(t.tagName==="SCRIPT"||t.tagName==="LINK")){
        var url=t.src||t.href||"";
        if(url.indexOf("/_next/static/")!==-1){
          tangani("Loading chunk failed: "+url,"ChunkLoadError","");
        }
        return;
      }
      var err=ev&&ev.error;
      tangani(err&&err.message?err.message:(ev&&ev.message)||"",err&&err.name?err.name:"",err&&err.stack?err.stack:"");
    }catch(e){}
  },true);
  window.addEventListener("unhandledrejection",function(ev){
    try{
      var r=ev&&ev.reason;
      tangani(r&&r.message?r.message:String(r||""),r&&r.name?r.name:"",r&&r.stack?r.stack:"");
    }catch(e){}
  });
})();`;

export default function PenjagaChunkSebaris() {
  return <script dangerouslySetInnerHTML={{ __html: SKRIP }} />;
}
