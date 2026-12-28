/* Kairvexia Studio: Central de conteúdo e planejador de campanhas.
   Os rascunhos são armazenados localmente e separados pelo UID autenticado.
   Não publica em redes sociais nem envia dados para serviços externos. */
const $c = id => document.getElementById(id);
const state = { package: null, campaigns: [] };
function userContext(){
  try { return window.kairvexiaAIContext?.() || null; } catch { return null; }
}
function storageKey(){
  const ctx=userContext();
  return ctx?.authenticated && ctx.userId ? "kairvexiaCampaigns:"+ctx.userId : null;
}
function loadCampaigns(){
  const key=storageKey();
  if(!key){state.campaigns=[];renderCampaigns();return;}
  try{
    const value=JSON.parse(localStorage.getItem(key)||"[]");
    state.campaigns=Array.isArray(value)?value.filter(x=>x&&typeof x.id==="string"):[];
  }catch{state.campaigns=[];}
  renderCampaigns();
}
function persistCampaigns(){
  const key=storageKey();
  if(!key){alert("Entre na sua conta para salvar campanhas.");return false;}
  try{localStorage.setItem(key,JSON.stringify(state.campaigns));renderCampaigns();return true;}
  catch{alert("O navegador não conseguiu salvar. Verifique o espaço disponível.");return false;}
}
function safeText(value){return String(value??"").trim();}
function productOptions(){
  const ctx=userContext(),products=ctx?.authenticated?ctx.products||[]:[];
  for(const id of ["contentProduct"]){
    const select=$c(id);if(!select)return;
    const selected=select.value;
    select.replaceChildren(new Option("Escolha um produto do catálogo",""));
    products.forEach(p=>select.add(new Option([p.name,p.plataform,p.price].filter(Boolean).join(" • "),p.id)));
    if(products.some(p=>String(p.id)===selected))select.value=selected;
  }
  return products;
}
function selectedProduct(){
  const id=$c("contentProduct")?.value;
  return productOptions().find(p=>String(p.id)===id)||null;
}
function slug(value){return safeText(value).normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g,"").slice(0,24);}
function makePackage(){
  const p=selectedProduct();if(!p){alert("Cadastre ou selecione um produto primeiro.");return null;}
  const name=safeText(p.name)||"este produto",price=safeText(p.price),link=safeText(p.link),extra=safeText($c("contentExtra").value);
  const channel=$c("contentChannel").value,goal=$c("contentGoal").value,tone=$c("contentTone").value;
  const openers={
    offer:"Olha essa oportunidade!",
    launch:"Tem novidade chegando!",
    engagement:"Me conta: você também estava procurando algo assim?",
    urgency:"Se estava esperando uma boa oportunidade, dá uma olhada!"
  };
  const voices={
    direct:"Confira os detalhes e veja se combina com o que você procura.",
    friendly:"Uma opção que merece entrar na sua lista. Dá uma olhadinha!",
    premium:"Uma escolha pensada para unir praticidade e estilo.",
    fun:"Esse aqui pode virar seu novo queridinho!"
  };
  const details=[price?"Preço informado: "+price+".":"",safeText(p.category)?"Categoria: "+safeText(p.category)+".":"",extra].filter(Boolean).join(" ");
  const cta=link?"Veja a oferta: "+link:"Consulte o link da oferta no catálogo antes de publicar.";
  const caption=[openers[goal],name+".",voices[tone],details,cta,"Confira as condições e a disponibilidade antes de comprar."].filter(Boolean).join("\n\n");
  const short=[name,price,extra,cta].filter(Boolean).join(" | ");
  const video=["ROTEIRO • "+channel,"Cena 1 (0–3s): mostre "+name+".","Cena 2 (3–7s): destaque "+(safeText(p.description)||safeText(p.category)||"o principal benefício do produto")+".","Cena 3 (7–12s): apresente "+(price||"a oferta")+".","Cena 4 (12–15s): "+(link?"convide a pessoa a conferir o link.":"oriente a pessoa a acessar o link da oferta.")].join("\n");
  const tags=["oferta","achadinhos",slug(p.category),slug(p.name),"compras"].filter(Boolean).map(x=>"#"+x).join(" ");
  return {productId:p.id,productName:name,channel,goal,tone,caption,short,video,hashtags:tags,createdAt:new Date().toISOString()};
}
function readPackage(){return {caption:$c("contentCaption").value,short:$c("contentShort").value,video:$c("contentVideo").value,hashtags:$c("contentHashtags").value};}
function packageText(pkg){return ["LEGENDA\n"+pkg.caption,"VERSÃO CURTA\n"+pkg.short,"ROTEIRO DE VÍDEO\n"+pkg.video,"HASHTAGS\n"+pkg.hashtags].join("\n\n--------------------\n\n");}
function downloadText(filename,content){
  const blob=new Blob([content],{type:"text/plain;charset=utf-8"}),url=URL.createObjectURL(blob),a=document.createElement("a");
  a.href=url;a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
async function copyText(text){
  try{await navigator.clipboard.writeText(text);return true;}
  catch{
    const area=document.createElement("textarea");area.value=text;area.style.position="fixed";area.style.opacity="0";document.body.append(area);area.select();
    let ok=false;try{ok=document.execCommand("copy");}catch{}area.remove();return ok;
  }
}
function renderCampaigns(){
  const board=$c("campaignBoard");if(!board)return;
  const total=state.campaigns.length,scheduled=state.campaigns.filter(x=>x.date).length,published=state.campaigns.filter(x=>x.status==="published").length;
  $c("campaignTotal").textContent=total;$c("campaignScheduled").textContent=scheduled;$c("campaignPublished").textContent=published;
  board.replaceChildren();
  if(!total){const empty=document.createElement("div");empty.className="product-empty";empty.textContent="Nenhuma campanha salva ainda. Crie uma na Central de conteúdo.";board.append(empty);return;}
  [...state.campaigns].sort((a,b)=>(a.date||"9999").localeCompare(b.date||"9999")).forEach(item=>{
    const card=document.createElement("article");card.className="campaign-card";
    const head=document.createElement("div");head.className="campaign-card-head";
    const title=document.createElement("h3");title.textContent=item.productName||"Campanha sem título";
    const chip=document.createElement("span");chip.className="campaign-chip";chip.textContent=item.status==="published"?"Publicada":item.date?"Agendada":"Rascunho";
    head.append(title,chip);
    const meta=document.createElement("p");meta.textContent=[item.channel,item.date?new Date(item.date+"T12:00:00").toLocaleDateString("pt-BR"):"Sem data definida"].join(" • ");
    const preview=document.createElement("p");preview.textContent=(item.caption||"").slice(0,220)+(item.caption?.length>220?"…":"");
    const actions=document.createElement("div");actions.className="campaign-card-actions";
    const status=document.createElement("button");status.textContent=item.status==="published"?"Marcar como rascunho":"Marcar como publicada";status.addEventListener("click",()=>{item.status=item.status==="published"?"draft":"published";persistCampaigns();});
    const copy=document.createElement("button");copy.textContent="Copiar texto";copy.addEventListener("click",async()=>{copy.textContent=await copyText(item.caption||"")?"Copiado!":"Falha ao copiar";});
    const remove=document.createElement("button");remove.textContent="Excluir";remove.addEventListener("click",()=>{if(confirm("Excluir esta campanha?")){state.campaigns=state.campaigns.filter(x=>x.id!==item.id);persistCampaigns();}});
    actions.append(status,copy,remove);card.append(head,meta,preview,actions);board.append(card);
  });
}
function saveCampaign(){
  const p=selectedProduct(),pkg=readPackage();if(!p){alert("Selecione um produto.");return;}
  const item={id:crypto.randomUUID?.()||String(Date.now()),...state.package, ...pkg,productName:p.name,productId:p.id,channel:$c("contentChannel").value,date:"",status:"draft"};
  const date=prompt("Data planejada (AAAA-MM-DD). Deixe vazio para salvar como rascunho:","");
  if(date&&!/^\d{4}-\d{2}-\d{2}$/.test(date)){alert("Use o formato AAAA-MM-DD.");return;}
  item.date=date||"";
  state.campaigns.unshift(item);
  if(persistCampaigns())$c("contentStatus").textContent="Campanha salva neste dispositivo. A publicação continua manual.";
}
function initCampaignStudio(){
  if(!$c("generateContent"))return;
  $c("generateContent").addEventListener("click",()=>{
    const pkg=makePackage();if(!pkg)return;state.package=pkg;
    $c("contentCaption").value=pkg.caption;$c("contentShort").value=pkg.short;$c("contentVideo").value=pkg.video;$c("contentHashtags").value=pkg.hashtags;
    $c("contentOutputPanel").hidden=false;$c("contentStatus").textContent="Pacote criado. Revise as informações antes de publicar.";
  });
  $c("clearContent").addEventListener("click",()=>{$c("contentExtra").value="";$c("contentOutputPanel").hidden=true;state.package=null;});
  $c("copyAllContent").addEventListener("click",async()=>{$c("contentStatus").textContent=await copyText(packageText(readPackage()))?"Pacote copiado!":"Não foi possível copiar automaticamente.";});
  $c("downloadContent").addEventListener("click",()=>downloadText("kairvexia-conteudo.txt",packageText(readPackage())));
  $c("saveContentCampaign").addEventListener("click",saveCampaign);
  $c("exportCampaigns").addEventListener("click",()=>downloadText("kairvexia-campanhas.json",JSON.stringify(state.campaigns,null,2)));
  document.querySelectorAll('[data-section="campanhas"],[data-section="conteudo"]').forEach(b=>b.addEventListener("click",()=>{productOptions();loadCampaigns();}));
  document.addEventListener("kairvexia:products-updated",productOptions);
  window.addEventListener("storage",event=>{if(event.key===storageKey())loadCampaigns();});
  productOptions();loadCampaigns();
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",initCampaignStudio,{once:true});else initCampaignStudio();
