state.incomes=Array.isArray(state.incomes)?state.incomes:[];
localStorage.setItem('santosBudgetV1',JSON.stringify(state));

function incomeTotal(type=''){return state.incomes.filter(i=>!type||i.type===type).reduce((total,i)=>total+Number(i.value),0)}

function renderIncomes(){
  const total=incomeTotal();
  const expenses=sum(state.expenses.filter(e=>inStay(e.date)));
  const provisional=incomeTotal('Adicional provisório');
  const food=incomeTotal('Auxílio alimentação');
  $('#incomeSummary').innerHTML=`<article class="income-stat"><small>Total recebido</small><strong>${money(total)}</strong></article><article class="income-stat"><small>Adicional provisório</small><strong>${money(provisional)}</strong></article><article class="income-stat"><small>Auxílio alimentação</small><strong>${money(food)}</strong></article>`;
  const rows=[...state.incomes].sort((a,b)=>b.date.localeCompare(a.date));
  $('#incomeRows').innerHTML=rows.map(i=>`<tr class="${inStay(i.date)?'':'out-range'}" title="${inStay(i.date)?'':'Fora do período da estadia'}"><td>${dateBR(i.date)}${inStay(i.date)?'':' ⚠'}</td><td><span class="pill">${escapeHtml(i.type)}</span></td><td>${escapeHtml(i.notes)||'<span class="muted">—</span>'}</td><td class="amount">${money(i.value)}</td><td><div class="row-actions"><button type="button" class="action-edit" data-edit-income="${i.id}" aria-label="Editar receita">✎ <span>Editar</span></button><button type="button" class="action-delete" data-delete-income="${i.id}" aria-label="Excluir receita">⌫ <span>Excluir</span></button></div></td></tr>`).join('');
  $('#incomeEmpty').classList.toggle('hidden',rows.length>0);
  $$('[data-edit-income]').forEach(b=>b.onclick=()=>editIncome(b.dataset.editIncome));
  $$('[data-delete-income]').forEach(b=>b.onclick=()=>deleteIncome(b.dataset.deleteIncome));
  const kpis=$('#kpis');
  kpis.insertAdjacentHTML('beforeend',`<article class="kpi"><small>Total de receitas recebidas</small><strong>${money(total)}</strong></article><article class="kpi ${total-expenses<0?'':'primary'}"><small>Saldo receitas − despesas</small><strong>${money(total-expenses)}</strong></article>`);
}

function editIncome(id){
  const item=state.incomes.find(i=>String(i.id)===String(id)),form=$('#incomeForm');
  if(!item)return toast('Não foi possível localizar esta receita.');
  form.reset();form.querySelector('.form-error').textContent='';
  $('#incomeTitle').textContent='Editar receita recebida';
  form.elements.id.value=item.id;form.elements.date.value=item.date;form.elements.value.value=item.value;form.elements.type.value=item.type;form.elements.notes.value=item.notes||'';
  openModal('incomeModal');
}

function deleteIncome(id){
  const item=state.incomes.find(i=>String(i.id)===String(id));
  if(!item)return toast('Não foi possível localizar esta receita.');
  if(!confirm(`Tem certeza que deseja excluir a receita “${item.type}” no valor de ${money(item.value)}?\n\nEsta ação não poderá ser desfeita.`))return;
  state.incomes=state.incomes.filter(i=>String(i.id)!==String(id));save();toast('Receita excluída com sucesso.');
}

const baseRenderAll=renderAll;
renderAll=function(){baseRenderAll();renderIncomes()};

$$('[data-open="incomeModal"]').forEach(button=>button.addEventListener('click',()=>{
  const form=$('#incomeForm');
  form.reset();form.elements.id.value='';form.querySelector('.form-error').textContent='';form.elements.date.value=todayLocal();$('#incomeTitle').textContent='Adicionar receita recebida';
}));

$('#incomeForm').onsubmit=event=>{
  event.preventDefault();
  const form=event.target;
  form.querySelectorAll('.invalid').forEach(x=>x.classList.remove('invalid'));
  const item={id:form.elements.id.value||uid(),date:form.elements.date.value,value:Number(form.elements.value.value),type:form.elements.type.value,notes:form.elements.notes.value.trim()};
  let error='';
  if(!item.date){form.elements.date.classList.add('invalid');error='Informe a data do recebimento.'}
  if(!item.value||item.value<=0){form.elements.value.classList.add('invalid');error='Informe um valor maior que zero.'}
  const duplicate=state.incomes.find(i=>i.id!==item.id&&i.date===item.date&&i.type===item.type&&Number(i.value)===item.value);
  if(duplicate&&!confirm('Já existe uma receita igual nesta data. Deseja salvar mesmo assim?'))error='Possível lançamento duplicado não foi salvo.';
  form.querySelector('.form-error').textContent=error;
  if(error)return;
  const existing=state.incomes.some(i=>i.id===item.id);
  state.incomes=existing?state.incomes.map(i=>i.id===item.id?item:i):[...state.incomes,item];
  save();form.reset();form.elements.id.value='';$('#incomeTitle').textContent='Adicionar receita recebida';closeModal(form);
  toast(inStay(item.date)?'Receita salva com sucesso.':'Receita salva e destacada por estar fora do período.');
};

$('#incomeModal [data-close]').addEventListener('click',()=>{const form=$('#incomeForm');form.reset();form.elements.id.value='';$('#incomeTitle').textContent='Adicionar receita recebida'});
renderAll();
