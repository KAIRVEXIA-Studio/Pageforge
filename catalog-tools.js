/* Ferramentas CSV do catálogo. Importação em lote usa apenas a sessão autenticada atual. */
const $cat = id => document.getElementById(id);
const catalogCsvState = { rows: [], issues: [], fileName: "", generation: 0 };

function catalogContext(){
  try{return window.kairvexiaAIContext?.()||null;}catch{return null;}
}
function normalizeHeader(value){
  return String(value??"").replace(/^\uFEFF/,"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]/g,"");
}
function detectDelimiter(text){
  const first=text.split(/\r?\n/,1)[0]||"";
  let quoted=false,commas=0,semicolons=0;
  for(let i=0;i<first.length;i++){
    const ch=first[i];
    if(ch==='"'&&quoted&&first[i+1]==='"'){i++;continue;}
    if(ch==='"'){quoted=!quoted;continue;}
    if(!quoted&&ch===",")commas++;
    if(!quoted&&ch===";")semicolons++;
  }
  return semicolons>=commas?";":",";
}
function parseCsv(text,delimiter){
  const rows=[];let row=[],field="",quoted=false;
  for(let i=0;i<text.length;i++){
    const ch=text[i];
    if(ch==='"'){
      if(quoted&&text[i+1]==='"'){field+='"';i++;}
      else quoted=!quoted;
    }else if(!quoted&&ch===delimiter){
      row.push(field);field="";
    }else if(!quoted&&(ch==="\n"||ch==="\r")){
      row.push(field);field="";
      if(row.some(value=>String(value).trim()!==""))rows.push(row);
      row=[];
      if(ch==="\r"&&text[i+1]==="\n")i++;
    }else field+=ch;
  }
  row.push(field);
  if(row.some(value=>String(value).trim()!==""))rows.push(row);
  if(quoted)throw new Error("O CSV termina com aspas abertas. Confira o arquivo.");
  return rows;
}
function csvValue(row,index){return index===undefined?"":String(row[index]??"").trim();}
function safeHttpUrl(value,label){
  if(!value)return;
  try{
    const url=new URL(value);
    if(!["http:","https:"].includes(url.protocol))throw new Error();
  }catch{throw new Error(label+" precisa ser uma URL HTTP ou HTTPS válida.");}
}
function platformValue(value){
  const key=normalizeHeader(value);
  if(key==="mercadolivre"||key==="meli")return "Mercado Livre";
  if(key==="shopee")return "Shopee";
  if(key==="amazon")return "Amazon";
  if(key==="shein")return "SHEIN";
  return "Outra";
}
function rowKey(name,platform){
  return normalizeHeader(name)+"|"+normalizeHeader(platform);
}
function parseCatalogFile(text){
  const delimiter=detectDelimiter(text),table=parseCsv(text,delimiter);
  if(table.length<2)throw new Error("O CSV precisa ter cabeçalho e pelo menos uma linha de produto.");
  const headers=table[0].map(normalizeHeader);
  const find=aliases=>headers.findIndex(header=>aliases.includes(header));
  const columns={
    name:find(["nome","name","produto","product"]),
    platform:find(["plataforma","platform","plataform","loja","marketplace"]),
    category:find(["categoria","category"]),
    price:find(["preco","price","valor"]),
    image:find(["imagem","image","foto","imageurl"]),
    description:find(["descricao","description","detalhes"]),
    link:find(["link","linkafiliado","affiliateurl","urlafiliado","url"]),
    sales:find(["vendas","sales","unidades"])
  };
  if(columns.name<0)throw new Error("Não encontrei a coluna obrigatória de nome. Use o cabeçalho nome ou name.");
  const context=catalogContext();
  if(!context?.authenticated)throw new Error("Entre na sua conta antes de importar produtos.");
  const existing=new Set((context.products||[]).map(item=>rowKey(item.name,item.plataform)));
  const valid=[],issues=[];
  for(let index=1;index<table.length;index++){
    const row=table[index],line=index+1;
    try{
      const name=csvValue(row,columns.name);
      if(!name)throw new Error("nome vazio");
      if(name.length>180)throw new Error("nome acima de 180 caracteres");
      const platform=platformValue(csvValue(row,columns.platform));
      const key=rowKey(name,platform);
      if(existing.has(key))throw new Error("produto duplicado nesta conta");
      const image=csvValue(row,columns.image),link=csvValue(row,columns.link);
      safeHttpUrl(image,"Imagem");safeHttpUrl(link,"Link de afiliado");
      const salesRaw=csvValue(row,columns.sales),sales=salesRaw===""?0:Number(salesRaw);
      if(!Number.isInteger(sales)||sales<0)throw new Error("vendas deve ser um inteiro não negativo");
      const product={
        name,plataform:platform,
        category:csvValue(row,columns.category).slice(0,100),
        price:csvValue(row,columns.price).slice(0,50),
        image,link,
        description:csvValue(row,columns.description).slice(0,3000),
        sales
      };
      valid.push(product);existing.add(key);
    }catch(error){issues.push("Linha "+line+": "+error.message);}
  }
  if(valid.length>100)throw new Error("O arquivo contém mais de 100 produtos válidos. Divida em arquivos menores para importar com segurança.");
  return {valid,issues,total:table.length-1};
}
function renderCatalogPreview(){
  const preview=$cat("catalogImportPreview");
  preview.replaceChildren();
  const summary=document.createElement("p");
  summary.textContent=catalogCsvState.fileName+": "+catalogCsvState.rows.length+" produto(s) pronto(s) para importar; "+catalogCsvState.issues.length+" linha(s) ignorada(s).";
  preview.append(summary);
  if(catalogCsvState.rows.length){
    const sample=document.createElement("ul");
    catalogCsvState.rows.slice(0,5).forEach(product=>{
      const item=document.createElement("li");
      item.textContent=[product.name,product.plataform,product.price].filter(Boolean).join(" • ");
      sample.append(item);
    });
    preview.append(sample);
  }
  if(catalogCsvState.issues.length){
    const list=document.createElement("ul");
    catalogCsvState.issues.slice(0,8).forEach(issue=>{const item=document.createElement("li");item.textContent=issue;list.append(item);});
    if(catalogCsvState.issues.length>8){const item=document.createElement("li");item.textContent="Mais "+(catalogCsvState.issues.length-8)+" aviso(s).";list.append(item);}
    preview.append(list);
  }
  $cat("confirmCatalogImport").disabled=catalogCsvState.rows.length===0;
  $cat("confirmCatalogImport").textContent="Importar "+catalogCsvState.rows.length+" produto(s) válido(s)";
  $cat("cancelCatalogImport").disabled=!catalogCsvState.fileName;
}
async function handleCatalogFile(file){
  const generation=++catalogCsvState.generation;
  catalogCsvState.rows=[];catalogCsvState.issues=[];catalogCsvState.fileName=file?.name||"";
  if(!file){$cat("catalogImportPreview").textContent="Nenhum arquivo selecionado.";renderCatalogPreview();return;}
  if(file.size>1024*1024){
    catalogCsvState.issues=["Arquivo acima de 1 MB. Divida a planilha em arquivos menores."];
    renderCatalogPreview();return;
  }
  try{
    const text=await file.text();
    if(generation!==catalogCsvState.generation)return;
    const result=parseCatalogFile(text);
    catalogCsvState.rows=result.valid;
    catalogCsvState.issues=result.issues;
    if(result.total>100)catalogCsvState.issues.unshift("O arquivo tem mais de 100 linhas. Revise e divida antes de importar.");
    renderCatalogPreview();
    if(result.total>100)$cat("confirmCatalogImport").disabled=true;
  }catch(error){
    if(generation!==catalogCsvState.generation)return;
    catalogCsvState.issues=[error.message||"Não foi possível ler o CSV."];
    renderCatalogPreview();
    $cat("confirmCatalogImport").disabled=true;
  }
}
function safeExportCell(value){
  let text=String(value??"");
  if(/^\s*[=+\-@]/.test(text))text="'"+text;
  return '"'+text.replace(/"/g,'""')+'"';
}
function exportCatalog(){
  const context=catalogContext();
  if(!context?.authenticated){$cat("catalogImportPreview").textContent="Entre na sua conta para exportar o catálogo.";return;}
  const products=context.products||[];
  if(!products.length){$cat("catalogImportPreview").textContent="Não há produtos cadastrados para exportar.";return;}
  const rows=[
    ["nome","plataforma","categoria","preco","imagem","descricao","link","vendas"],
    ...products.map(item=>[item.name,item.plataform,item.category,item.price,item.image,item.description,item.link,item.sales])
  ];
  const csv="\uFEFF"+rows.map(row=>row.map(safeExportCell).join(";")).join("\r\n");
  const url=URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8"}));
  const link=document.createElement("a");link.href=url;link.download="kairvexia-catalogo.csv";link.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
  $cat("catalogImportPreview").textContent=products.length+" produto(s) exportado(s) para CSV.";
}
async function importCatalog(){
  const generation=catalogCsvState.generation;
  const rows=catalogCsvState.rows;
  if(!rows.length)return;
  const importer=window.kairvexiaBulkInsertProducts;
  if(typeof importer!=="function"){$cat("catalogImportPreview").textContent="A conexão do catálogo ainda não está pronta. Recarregue o painel e tente novamente.";return;}
  const button=$cat("confirmCatalogImport");button.disabled=true;button.textContent="Importando...";
  try{
    const result=await importer(rows);
    if(generation!==catalogCsvState.generation)return;
    if(!result?.ok)throw new Error(result?.error||"A importação não foi concluída.");
    catalogCsvState.rows=[];catalogCsvState.issues=[];catalogCsvState.fileName="";
    $cat("catalogCsvFile").value="";
    $cat("catalogImportPreview").textContent=result.count+" produto(s) importado(s) com sucesso. O catálogo foi atualizado.";
    button.textContent="Importar produtos válidos";
    $cat("cancelCatalogImport").disabled=true;
  }catch(error){
    if(generation!==catalogCsvState.generation)return;
    $cat("catalogImportPreview").textContent=error.message||"Falha ao importar o catálogo.";
    button.disabled=false;button.textContent="Tentar importar novamente";
  }
}
function cancelCatalogImport(){
  catalogCsvState.generation++;
  catalogCsvState.rows=[];catalogCsvState.issues=[];catalogCsvState.fileName="";
  $cat("catalogCsvFile").value="";
  $cat("catalogImportPreview").textContent="Importação cancelada.";
  $cat("confirmCatalogImport").disabled=true;
  $cat("confirmCatalogImport").textContent="Importar produtos válidos";
  $cat("cancelCatalogImport").disabled=true;
}
function initCatalogTools(){
  if(!$cat("catalogCsvFile"))return;
  $cat("catalogCsvFile").addEventListener("change",event=>handleCatalogFile(event.target.files?.[0]));
  $cat("exportCatalogCsv").addEventListener("click",exportCatalog);
  $cat("confirmCatalogImport").addEventListener("click",importCatalog);
  $cat("cancelCatalogImport").addEventListener("click",cancelCatalogImport);
  window.addEventListener("kairvexia:account-changed",()=>{cancelCatalogImport();$cat("catalogImportPreview").textContent="Conta alterada. Selecione novamente o arquivo para importar nesta conta.";});
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",initCatalogTools,{once:true});else initCatalogTools();

export { normalizeHeader, parseCsv, parseCatalogFile };
