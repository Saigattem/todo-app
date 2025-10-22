const LOCAL_KEY = 'todo_app_tasks_v1';
const API_URL = 'https://dummyjson.com/todos';
let tasks = [];
let filter = 'all';
let searchQuery = '';
let sortMode = 'created_desc';

const el = (id) => document.getElementById(id);
const saveToStorage = () => localStorage.setItem(LOCAL_KEY, JSON.stringify(tasks));
const loadFromStorage = () => {
  const raw = localStorage.getItem(LOCAL_KEY);
  if (!raw) return null;
  return JSON.parse(raw);
};
const uid = () => 't_' + Math.random().toString(36).slice(2,9);

function render() {
  const list = el('taskList');
  list.innerHTML = '';

  let shown = tasks.filter(t => {
    if (filter === 'active' && t.completed) return false;
    if (filter === 'completed' && !t.completed) return false;
    if (searchQuery && !t.text.toLowerCase().includes(searchQuery.toLowerCase())) return false;
    return true;
  });

  shown.sort((a,b)=>{
    if(sortMode==='created_desc') return b.createdAt-a.createdAt;
    if(sortMode==='created_asc') return a.createdAt-b.createdAt;
    if(sortMode==='alpha_asc') return a.text.localeCompare(b.text);
    if(sortMode==='alpha_desc') return b.text.localeCompare(a.text);
  });

  if(shown.length===0){
    const li = document.createElement('li');
    li.className='small';
    li.textContent='No tasks found.';
    list.appendChild(li);
  } else {
    shown.forEach(task=>{
      const li=document.createElement('li');
      li.className='task'+(task.completed?' completed':'');
      li.dataset.id=task.id;

      const left=document.createElement('div');
      left.className='task-left';

      const checkbox=document.createElement('input');
      checkbox.type='checkbox';
      checkbox.checked=task.completed;
      checkbox.addEventListener('change',()=>toggleComplete(task.id));
      left.appendChild(checkbox);

      const desc=document.createElement('div');
      desc.className='task-desc'+(task.completed?' completed':'');
      desc.textContent=task.text;
      desc.addEventListener('dblclick',()=>startEdit(task.id,desc));
      left.appendChild(desc);

      li.appendChild(left);

      const actions=document.createElement('div');
      actions.className='task-actions';

      const editBtn=document.createElement('button');
      editBtn.className='icon-btn';
      editBtn.innerHTML='✏️';
      editBtn.addEventListener('click',()=>startEdit(task.id,desc));
      actions.appendChild(editBtn);

      const delBtn=document.createElement('button');
      delBtn.className='icon-btn';
      delBtn.innerHTML='🗑️';
      delBtn.addEventListener('click',()=>deleteTask(task.id));
      actions.appendChild(delBtn);

      li.appendChild(actions);
      list.appendChild(li);
    });
  }

  updateInfo();
  document.querySelectorAll('.filter-btn').forEach(b=>{
    b.classList.toggle('active',b.dataset.filter===filter);
  });
}

function updateInfo(){
  const info=el('info');
  const total=tasks.length;
  const done=tasks.filter(t=>t.completed).length;
  const remaining=total-done;
  info.innerHTML=`<div class="stat">Total: ${total}</div>
  <div class="stat">Completed: ${done}</div>
  <div class="stat">Remaining: ${remaining}</div>`;
}

function addTask(){
  const input=el('taskInput');
  const text=input.value.trim();
  if(!text) return;
  const newTask={id:uid(),text,completed:false,createdAt:Date.now()};
  tasks.push(newTask);
  saveToStorage();
  input.value='';
  render();
}

function toggleComplete(id){
  const t=tasks.find(x=>x.id===id);
  if(!t) return;
  t.completed=!t.completed;
  saveToStorage();
  render();
}

function deleteTask(id){
  tasks=tasks.filter(t=>t.id!==id);
  saveToStorage();
  render();
}

function clearCompleted(){
  tasks=tasks.filter(t=>!t.completed);
  saveToStorage();
  render();
}

function startEdit(id,descElement){
  const task=tasks.find(t=>t.id===id);
  if(!task) return;
  const input=document.createElement('input');
  input.type='text';
  input.value=task.text;
  input.className='edit-input';
  descElement.replaceWith(input);
  input.focus();
  const save=()=>{
    const newText=input.value.trim();
    if(newText) task.text=newText;
    saveToStorage();
    render();
  };
  input.addEventListener('blur',save,{once:true});
  input.addEventListener('keydown',e=>{
    if(e.key==='Enter') input.blur();
    if(e.key==='Escape') render();
  });
}

async function fetchInitialTodos(){
  const loadingArea=el('loadingArea');
  const errorArea=el('errorArea');
  loadingArea.innerHTML='<div class="loading">Loading initial todos...</div>';
  errorArea.innerHTML='';
  try{
    const res=await fetch(API_URL+'?limit=10');
    if(!res.ok) throw new Error('Fetch failed: '+res.status);
    const data=await res.json();
    if(Array.isArray(data.todos)){
      const fetched=data.todos.map(item=>({
        id:'api_'+item.id,
        text:item.todo||item.text||'Untitled',
        completed:!!item.completed,
        createdAt:Date.now()-Math.floor(Math.random()*10000000)
      }));
      if(!tasks.length){
        tasks=fetched;
        saveToStorage();
      }
    }else throw new Error('Unexpected API shape');
  }catch(err){ errorArea.innerHTML=`<div class="error">Could not load todos: ${err.message}</div>`;}
  finally{ loadingArea.innerHTML=''; render();}
}

el('taskInput').addEventListener('keydown',e=>{if(e.key==='Enter') addTask();});
el('searchInput').addEventListener('input',e=>{searchQuery=e.target.value.trim(); render();});
el('sortSelect').addEventListener('change',e=>{sortMode=e.target.value; render();});
document.querySelectorAll('.filter-btn[data-filter]').forEach(btn=>btn.addEventListener('click',()=>{filter=btn.dataset.filter; render();}));

function init(){
  const stored=loadFromStorage();
  if(stored && Array.isArray(stored)){tasks=stored; render();}
  else {tasks=[]; render(); fetchInitialTodos();}
}
init();
