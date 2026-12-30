import './styles.css';
import {createClient} from '@supabase/supabase-js';
import {createBackend} from './backend.js';
const box=document.querySelector('#app'),{VITE_SUPABASE_URL:u,VITE_SUPABASE_ANON_KEY:k}=import.meta.env;
async function open(sb,user){box.innerHTML='<p style="padding:40px">Opening your year…</p>';const{start}=await import('./app.js');start(createBackend(sb,user.id))}
async function boot(){if(!u||!k){box.textContent='Supabase is not configured. See README.md.';return}
  const sb=createClient(u,k),{data}=await sb.auth.getSession();if(data.session)return open(sb,data.session.user);
  box.innerHTML='<form class="login paper"><h1>Raychelle Kalekye’s 2027</h1><input name="email" type="email" placeholder="Email" aria-label="Email" autocomplete="username" required><input name="password" type="password" placeholder="Password" aria-label="Password" autocomplete="current-password" required><button class="btn">Sign in</button><p role="alert"></p></form>';
  box.firstChild.onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target),r=await sb.auth.signInWithPassword(Object.fromEntries(f));
    if(r.error)e.target.querySelector('p').textContent=r.error.message;else open(sb,r.data.user)}}
boot();
