// Optional top-20 submission. Results stay on the game screen even if the
// player skips the form, goes offline, or starts another round immediately.
function scoreEntry(host,gameId,link) {
  const board='../leaderboard.html?gameId='+encodeURIComponent(gameId);
  const rankUrl='/api/leaderboard/rank?gameId='+encodeURIComponent(gameId)+'&score=';
  let generation=0;
  const status=document.createElement('span');
  status.setAttribute('role','status');
  const form=document.createElement('form');
  form.setAttribute('aria-label','Post your score');
  const name=document.createElement('input');
  name.type='text';
  name.inputMode='text';
  name.autocomplete='off';
  name.spellcheck=false;
  name.maxLength=20;
  name.required=true;
  name.placeholder='Display name';
  name.setAttribute('aria-label','Public display name, 20 characters maximum');
  const send=document.createElement('button');
  send.type='submit';
  send.textContent='Post score';
  form.append(name,send);
  host.replaceChildren(status,form);
  host.classList.add('score-entry');
  for(const type of ['keydown','keyup','pointerdown','click','touchstart']){
    host.addEventListener(type,event=>event.stopPropagation());
  }
  function reset(){
    generation++;
    status.textContent='';
    host.hidden=form.hidden=true;
    send.disabled=false;
    name.disabled=false;
    name.value='';
    form.onsubmit=null;
    if(link)link.href=board;
  }
  reset();
  async function offer(value){
    reset();
    const guard=generation;
    const score=Math.max(0,Math.floor(value));
    if(!Number.isFinite(score)||location.protocol==='file:')return;
    let place;
    try{
      const response=await fetch(rankUrl+score,{headers:{Accept:'application/json'}});
      if(!response.ok)return;
      place=Number((await response.json()).rank);
    }catch{return;}
    if(guard!==generation||!Number.isInteger(place)||place<1||place>20)return;
    status.textContent='Top 20 · #'+place+' with '+score.toLocaleString();
    host.hidden=form.hidden=false;
    form.onsubmit=async event=>{
      event.preventDefault();
      if(send.disabled||generation!==guard)return;
      const label=name.value.replace(/[^\w \-'.!]/g,'').trim().slice(0,20);
      if(!label){
        status.textContent='Enter a name using letters or numbers.';
        name.focus();
        return;
      }
      name.disabled=send.disabled=true;
      status.textContent='Posting…';
      try{
        const response=await fetch('/api/leaderboard/submit',{
          method:'POST',headers:{'Content-Type':'application/json'},
          body:JSON.stringify({gameId,score,name:label})
        });
        if(!response.ok)throw Error();
        const data=await response.json();
        if(generation!==guard)return;
        if(data.ok!==true)throw Error();
        const rank=Number(data.rank);
        const placed=Number.isInteger(rank)&&rank>0&&rank<=20;
        if(link&&placed)link.href=board+'&highlightRank='+rank;
        form.hidden=true;
        status.textContent=placed?'Score posted · #'+rank:'Score sent · Outside the top 20';
      }catch{
        if(generation!==guard)return;
        status.textContent='Couldn’t post your score. Try again.';
        name.disabled=send.disabled=false;
      }
    };
  }
  return {offer,reset};
}
