/* Registro manual de vendas e comissões. Dados locais, isolados por UID autenticado.
   Não representa integração ou saldo oficial das plataformas. */
const $s=id=>document.getElementById(id);
const salesState={items:[]};
const saleStatuses={pending:"Aguardando aprovação",approved:"Liberado para saque",paid:"Recebido",cancelled:"Cancelado"};
function salesContext(){try{return window.kairvexiaAIContext?.()||null;}catch{return null;}}
function salesKey(){const c=salesContext();return c?.authenticated&&c.userId?"kairvexiaSalesLedger:"+c.userId:null;}
function money(value){return new Intl.NumberFormat("pt-BR",{style:"currency",currency:"BRL"}).format(Number(value)||0);}
function localDate(){const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-");}
function safeCsv(value){let t=String(value??"");if(/^\s*[=+\-@]/.test(t))t="'"+t;return '"'+t.replace(/"/g,'""')+'"';}
function loadSales(){
  const key=salesKey();
  if(!key){salesState.items=[];renderSales();return;}
  try{const data=JSON.parse(localStorage.getItem(key)||"[]");salesState.items=Array.isArray(data)?data.filter(x=>x&&typeof x.id==="string"&&saleStatuses[x.status]&&Number.isFinite(Number(x.amount))&&Number.isFinite(Number(x.commission))):[];}
  catch{salesState.items=[];}
  renderSales();
}
function persistSales(){
  const key=salesKey();
  if(!key){$s("salesStatus").textContent="Entre na sua conta para registrar vendas.";return false;}
  try{localStorage.setItem(key,JSON.stringify(salesState.items));renderSales();return true;}
  catch{$s("salesStatus").textContent="Não foi possível salvar. Verifique o espaço disponível no navegador.";return false;}
}
function updateSalesProducts(){
  const ctx=salesContext(),products=ctx?.authenticated?ctx.products||[]:[];
  const select=$s("saleProduct"),selected=select.value;
  select.replaceChildren(new Option("Venda sem produto do catálogo",""));
  products.forEach(p=>select.add(new Option([p.name,p.plataform].filter(Boolean).join(" • "),String(p.id))));
  if(products.some(p=>String(p.id)===selected))select.value=selected;
}
function renderSales(){
  const list=$s("salesLedgerList");if(!list)return;
  const filter=$s("saleFilterStatus").value;
  const all=salesState.items.filter(x=>x.status!=="cancelled");
  const sum=status=>salesState.items.filter(x=>x.status===status).reduce((n,x)=>n+Number(x.commission||0),0);
  const gross=all.reduce((n,x)=>n+Number(x.amount||0),0);
  const totalCommission=all.reduce((n,x)=>n+Number(x.commission||0),0);
  $s("salesGrossTotal").textContent=money(gross);
  $s("salesCommissionTotal").textContent=money(totalCommission);
  $s("salesPendingTotal").textContent=money(sum("pending"));
  $s("salesApprovedTotal").textContent=money(sum("approved"));
  $s("salesPaidTotal").textContent=money(sum("paid"));
  $s("salesCount").textContent=String(all.length);
  $s("overviewSalesCommission").textContent=money(totalCommission);
  $s("overviewSalesPending").textContent=money(sum("pending"));
  $s("overviewSalesPaid").textContent=money(sum("paid"));
  list.replaceChildren();
  const visible=[...salesState.items].filter(x=>filter==="all"||x.status===filter).sort((a,b)=>(b.date||"").localeCompare(a.date||""));
  if(!visible.length){const empty=document.createElement("div");empty.className="product-empty";empty.textContent=salesState.items.length?"Nenhum registro neste filtro.":"Nenhuma venda registrada. Adicione sua primeira venda para acompanhar as comissões.";list.append(empty);return;}
  visible.forEach(item=>{
    const card=document.createElement("article");card.className="campaign-card";
    const head=document.createElement("div");head.className="campaign-card-head";
    const title=document.createElement("h3");title.textContent=item.productName||"Venda sem identificação";
    const chip=document.createElement("span");chip.className="campaign-chip";chip.textContent=saleStatuses[item.status];
    head.append(title,chip);
    const meta=document.createElement("p");meta.textContent=[item.platform||"Plataforma não informada",item.date?new Date(item.date+"T12:00:00").toLocaleDateString("pt-BR"):"Sem data",item.orderCode?"Pedido: "+item.orderCode:""].filter(Boolean).join(" • ");
    const details=document.createElement("p");details.textContent="Valor da venda: "+money(item.amount)+" • Comissão: "+money(item.commission);
    const actions=document.createElement("div");actions.className="campaign-card-actions";
    const status=document.createElement("select");status.setAttribute("aria-label","Situação da comissão");Object.entries(saleStatuses).forEach(([value,label])=>status.add(new Option(label,value)));status.value=item.status;
    status.addEventListener("change",()=>{item.status=status.value;persistSales();});
    const remove=document.createElement("button");remove.type="button";remove.textContent="Excluir";remove.addEventListener("click",()=>{if(confirm("Excluir este registro de venda?")){salesState.items=salesState.items.filter(x=>x.id!==item.id);persistSales();}});
    actions.append(status,remove);card.append(head,meta,details,actions);list.append(card);
  });
}
function saveSale(event){
  event.preventDefault();
  const ctx=salesContext();if(!ctx?.authenticated||!ctx.userId){$s("salesStatus").textContent="Entre na sua conta para registrar vendas.";return;}
  const amount=Number($s("saleAmount").value),commission=Number($s("saleCommission").value);
  if(!Number.isFinite(amount)||amount<=0){$s("salesStatus").textContent="Informe um valor de venda maior que zero.";return;}
  if(!Number.isFinite(commission)||commission<0){$s("salesStatus").textContent="Informe uma comissão válida, igual ou maior que zero.";return;}
  const date=$s("saleDate").value;
  if(!date||Number.isNaN(new Date(date+"T12:00:00").getTime())){$s("salesStatus").textContent="Informe uma data válida.";return;}
  const product=ctx.products?.find(p=>String(p.id)===$s("saleProduct").value);
  const item={id:crypto.randomUUID?.()||String(Date.now()),productId:product?.id||null,productName:($s("saleProductName").value.trim()||product?.name||"Venda avulsa").slice(0,120),platform:$s("salePlatform").value||product?.plataform||"",orderCode:$s("saleOrder").value.trim().slice(0,100),date,amount:Number(amount.toFixed(2)),commission:Number(commission.toFixed(2)),status:$s("saleStatus").value,createdAt:new Date().toISOString()};
  salesState.items.unshift(item);
  if(persistSales()){$s("salesEntryForm").reset();$s("saleDate").value=localDate();$s("saleStatus").value="pending";$s("salesStatus").textContent="Venda registrada neste dispositivo e vinculada à conta atual.";}
}
function exportSales(){
  if(!salesState.items.length){$s("salesStatus").textContent="Não há vendas para exportar.";return;}
  const rows=[["Data","Produto","Plataforma","Código do pedido","Valor da venda","Comissão","Situação"],...salesState.items.map(x=>[x.date,x.productName,x.platform,x.orderCode,x.amount,x.commission,saleStatuses[x.status]])];
  const csv="\uFEFF"+rows.map(row=>row.map(safeCsv).join(";")).join("\r\n");
  const url=URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8"})),a=document.createElement("a");a.href=url;a.download="kairvexia-vendas-e-comissoes.csv";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function initSales(){
  if(!$s("salesEntryForm"))return;
  $s("saleDate").value=localDate();
  $s("salesEntryForm").addEventListener("submit",saveSale);
  $s("saleProduct").addEventListener("change",()=>{
    const ctx=salesContext(),p=ctx?.products?.find(x=>String(x.id)===$s("saleProduct").value);
    if(p){$s("saleProductName").value=p.name||"";$s("salePlatform").value=p.plataform||"";}
  });
  $s("saleFilterStatus").addEventListener("change",renderSales);
  $s("exportSalesLedger").addEventListener("click",exportSales);
  document.querySelector('[data-section="vendas"]')?.addEventListener("click",()=>{updateSalesProducts();loadSales();});
  window.addEventListener("kairvexia:account-changed",()=>{salesState.items=[];$s("salesEntryForm").reset();$s("saleDate").value=localDate();updateSalesProducts();loadSales();$s("salesStatus").textContent="Conta alterada. Os registros foram isolados para a conta atual.";});
  window.addEventListener("kairvexia:products-updated",updateSalesProducts);
  window.addEventListener("storage",event=>{if(event.key===salesKey())loadSales();});
  updateSalesProducts();loadSales();
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",initSales,{once:true});else initSales();
