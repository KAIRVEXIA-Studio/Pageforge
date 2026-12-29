/* Simulador de comissão: cálculos estimados, sem consulta a dados externos.
   Cenários guardados localmente e separados pelo UID autenticado. */
const $r = id => document.getElementById(id);
const reportState = { scenarios: [], lastCalculation: null };

function reportContext(){
  try { return window.kairvexiaAIContext?.() || null; } catch { return null; }
}
function reportStorageKey(){
  const ctx=reportContext();
  return ctx?.authenticated && ctx.userId ? "kairvexiaReportScenarios:"+ctx.userId : null;
}
function parseCatalogPrice(value){
  if(typeof value==="number")return Number.isFinite(value)&&value>=0?value:null;
  let raw=String(value??"").trim().replace(/[^0-9,.-]/g,"");
  if(!raw)return null;
  if(raw.includes(","))raw=raw.replace(/\./g,"").replace(",",".");
  else if(/^\d{1,3}(?:\.\d{3})+$/.test(raw))raw=raw.replace(/\./g,"");
  const number=Number(raw);
  return Number.isFinite(number)&&number>=0?number:null;
}
function currency(value){
  return new Intl.NumberFormat("pt-BR",{style:"currency",currency:"BRL"}).format(Number.isFinite(value)?value:0);
}
function reportProducts(){
  const context=reportContext(),products=context?.authenticated?context.products||[]:[];
  const select=$r("reportProduct"),selected=select.value;
  select.replaceChildren(new Option("Escolher produto...", ""));
  products.forEach(product=>select.add(new Option(
    [product.name,product.plataform,product.price].filter(Boolean).join(" • "),
    String(product.id)
  )));
  if(products.some(product=>String(product.id)===selected))select.value=selected;
  return products;
}
function reportSelectedProduct(){
  const id=$r("reportProduct").value;
  return reportProducts().find(product=>String(product.id)===id)||null;
}
function readReportInputs(){
  const name=$r("reportProductName").value.trim();
  const price=Number($r("reportPrice").value);
  const rate=Number($r("reportRate").value);
  const sales=Number($r("reportSales").value);
  const target=Number($r("reportTarget").value);
  const periodDays=Number($r("reportPeriod").value);
  if(!name)throw new Error("Informe o nome da oferta ou escolha um produto.");
  if(!Number.isFinite(price)||price<=0)throw new Error("Informe um preço por venda maior que zero.");
  if(!Number.isFinite(rate)||rate<0||rate>100)throw new Error("A comissão deve ficar entre 0% e 100%.");
  if(!Number.isInteger(sales)||sales<0)throw new Error("Informe uma quantidade inteira de vendas, igual ou maior que zero.");
  if(!Number.isFinite(target)||target<0)throw new Error("A meta deve ser zero ou maior.");
  if(![7,30,90].includes(periodDays))throw new Error("Escolha um período válido.");
  const perSale=price*(rate/100);
  return {
    productId:$r("reportProduct").value||null,
    productName:name,
    price,rate,sales,target,periodDays,
    commissionPerSale:perSale,
    totalCommission:perSale*sales,
    grossRevenue:price*sales,
    salesForTarget:target===0?0:perSale>0?Math.ceil(target/perSale):null,
    createdAt:new Date().toISOString()
  };
}
function renderCalculation(result){
  $r("reportPerSale").textContent=currency(result.commissionPerSale);
  $r("reportTotalCommission").textContent=currency(result.totalCommission);
  $r("reportGrossRevenue").textContent=currency(result.grossRevenue);
  $r("reportSalesForTarget").textContent=result.salesForTarget===null?"N/A":new Intl.NumberFormat("pt-BR").format(result.salesForTarget);
}
function calculateReport(){
  try{
    const result=readReportInputs();
    reportState.lastCalculation=result;
    renderCalculation(result);
    $r("reportStatus").textContent="Estimativa calculada. Não representa vendas confirmadas nem considera taxas, devoluções ou regras específicas da plataforma.";
    return result;
  }catch(error){
    reportState.lastCalculation=null;
    $r("reportStatus").textContent=error.message;
    return null;
  }
}
function persistReportScenarios(){
  const key=reportStorageKey();
  if(!key){$r("reportStatus").textContent="Entre na sua conta para salvar cenários.";return false;}
  try{
    localStorage.setItem(key,JSON.stringify(reportState.scenarios));
    renderReportScenarios();
    return true;
  }catch{
    $r("reportStatus").textContent="Não foi possível salvar. Verifique o espaço disponível no navegador.";
    return false;
  }
}
function loadReportScenarios(){
  const key=reportStorageKey();
  if(!key){reportState.scenarios=[];renderReportScenarios();return;}
  try{
    const value=JSON.parse(localStorage.getItem(key)||"[]");
    reportState.scenarios=Array.isArray(value)?value.filter(item=>item&&typeof item.id==="string"):[];
  }catch{reportState.scenarios=[];}
  renderReportScenarios();
}
function renderReportScenarios(){
  const list=$r("reportScenarioList");list.replaceChildren();
  if(!reportState.scenarios.length){
    const empty=document.createElement("div");empty.className="product-empty";empty.textContent="Nenhum cenário salvo ainda.";list.append(empty);return;
  }
  [...reportState.scenarios].forEach(item=>{
    const card=document.createElement("article");card.className="campaign-card";
    const head=document.createElement("div");head.className="campaign-card-head";
    const title=document.createElement("h3");title.textContent=item.productName;
    const chip=document.createElement("span");chip.className="campaign-chip";chip.textContent=item.rate+"% de comissão";
    head.append(title,chip);
    const details=document.createElement("p");
    details.textContent=currency(item.price)+" por venda • "+item.sales+" vendas em "+item.periodDays+" dias • Comissão projetada: "+currency(item.totalCommission);
    const actions=document.createElement("div");actions.className="campaign-card-actions";
    const load=document.createElement("button");load.textContent="Carregar";load.addEventListener("click",()=>{
      $r("reportProduct").value=item.productId||"";
      $r("reportProductName").value=item.productName;
      $r("reportPrice").value=item.price;
      $r("reportRate").value=item.rate;
      $r("reportSales").value=item.sales;
      $r("reportTarget").value=item.target;
      $r("reportPeriod").value=item.periodDays||30;
      calculateReport();
      $r("reportStatus").textContent="Cenário carregado. Ajuste os valores e recalcule se necessário.";
    });
    const remove=document.createElement("button");remove.textContent="Excluir";remove.addEventListener("click",()=>{
      reportState.scenarios=reportState.scenarios.filter(entry=>entry.id!==item.id);persistReportScenarios();
    });
    actions.append(load,remove);card.append(head,details,actions);list.append(card);
  });
}
function saveReportScenario(){
  const result=calculateReport();if(!result)return;
  if(!reportStorageKey()){$r("reportStatus").textContent="Entre na sua conta para salvar cenários.";return;}
  reportState.scenarios.unshift({id:crypto.randomUUID?.()||String(Date.now()),...result});
  if(persistReportScenarios())$r("reportStatus").textContent="Cenário salvo neste navegador, separado pela sua conta.";
}
function csvCell(value){
  let text=String(value??"");
  if(/^\\s*[=+\\-@]/.test(text))text="'"+text;
  return '"'+text.replace(/"/g,'""')+'"';
}
function exportReportScenarios(){
  if(!reportState.scenarios.length){$r("reportStatus").textContent="Salve pelo menos um cenário antes de exportar.";return;}
  const rows=[
    ["Produto","Preço por venda","Comissão (%)","Vendas estimadas","Período (dias)","Comissão por venda","Comissão projetada","Faturamento bruto estimado","Meta de comissão","Vendas para meta","Criado em"],
    ...reportState.scenarios.map(item=>[
      item.productName,item.price,item.rate,item.sales,item.periodDays,item.commissionPerSale,item.totalCommission,
      item.grossRevenue,item.target,item.salesForTarget??"N/A",item.createdAt
    ])
  ];
  const csv="\uFEFF"+rows.map(row=>row.map(csvCell).join(";")).join("\r\n");
  const url=URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8"}));
  const link=document.createElement("a");link.href=url;link.download="kairvexia-cenarios-comissao.csv";link.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function initReports(){
  if(!$r("calculateCommission"))return;
  $r("reportProduct").addEventListener("change",()=>{
    const product=reportSelectedProduct();
    if(product){
      $r("reportProductName").value=product.name||"";
      const price=parseCatalogPrice(product.price);
      $r("reportPrice").value=price===null?"":price.toFixed(2);
    }
    calculateReport();
  });
  for(const id of ["reportProductName","reportPrice","reportRate","reportSales","reportTarget","reportPeriod"]){
    $r(id).addEventListener("input",calculateReport);
  }
  $r("calculateCommission").addEventListener("click",calculateReport);
  $r("saveReportScenario").addEventListener("click",saveReportScenario);
  $r("exportReportScenarios").addEventListener("click",exportReportScenarios);
  document.querySelector('[data-section="relatorios"]')?.addEventListener("click",()=>{
    reportProducts();loadReportScenarios();
  });
  $r("reportProduct").addEventListener("focus",reportProducts);
  window.addEventListener("kairvexia:account-changed",()=>{
    reportState.scenarios=[];
    reportState.lastCalculation=null;
    $r("reportProduct").value="";
    $r("reportProductName").value="";
    $r("reportPrice").value="";
    $r("reportRate").value="";
    $r("reportSales").value="";
    $r("reportTarget").value="";
    $r("reportPeriod").value="30";
    reportProducts();
    loadReportScenarios();
    renderCalculation({commissionPerSale:0,totalCommission:0,grossRevenue:0,salesForTarget:0});
    $r("reportStatus").textContent="Conta alterada. Os cenários e produtos foram atualizados para a conta atual.";
  });
  window.addEventListener("kairvexia:products-updated",reportProducts);
  loadReportScenarios();
  renderCalculation({commissionPerSale:0,totalCommission:0,grossRevenue:0,salesForTarget:0});
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",initReports,{once:true});else initReports();
