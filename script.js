(function(){
  var list=document.getElementById('list'), othersList=document.getElementById('others-list'), status=document.getElementById('status');
  var btn=document.getElementById('post');
  var col=null, uid=null, local=[], posts=[];

  function fmt(t){try{return new Date(t).toLocaleString([], {dateStyle:'medium',timeStyle:'short'});}catch(e){return '';}}

  function isMine(d){return !col||(uid&&d.uid===uid);}
  function render(){
    renderInto(list,posts.filter(isMine),'You haven\u2019t posted anything yet.',true);
    renderInto(othersList,posts.filter(function(d){return !isMine(d);}),'No one else has posted yet. Check back soon.',false);
  }
  function renderInto(list,items,emptyMsg,mine){
    list.textContent='';
    if(!items.length){var p=document.createElement('p');p.className='note';p.textContent=emptyMsg;list.appendChild(p);return;}
    items.forEach(function(d){
      var c=document.createElement('div');c.className='card post';
      var h=document.createElement('h3');h.textContent=d.title;
      var b=document.createElement('p');b.textContent=d.body;
      var m=document.createElement('div');m.className='meta';
      var who=document.createElement('span');who.textContent=(d.name||'Anonymous')+' · '+fmt(d.createdAt);
      m.appendChild(who);
      if(mine){
        var x=document.createElement('button');x.className='link';x.textContent='Delete';
        x.onclick=function(){remove(d.id);};
        m.appendChild(x);
      }
      c.appendChild(h);c.appendChild(b);c.appendChild(m);list.appendChild(c);
    });
  }

  function remove(id){
    if(col){col.doc(id).delete().catch(function(){status.textContent='Could not delete that post.';});}
    else{local=local.filter(function(p){return p.id!==id;});posts=local;render();}
  }

  btn.onclick=function(){
    var title=document.getElementById('title').value.trim();
    var body=document.getElementById('body').value.trim();
    var name=document.getElementById('name').value.trim();
    if(!title||!body){status.textContent='Please add a title and a description.';return;}
    var id=(window.crypto&&crypto.randomUUID)?crypto.randomUUID():String(Date.now())+Math.random().toString(36).slice(2);
    var doc={id:id,title:title,body:body,name:name,uid:uid||'',createdAt:Date.now()};
    btn.disabled=true;status.textContent='';
    if(col){
      col.doc(id).set(doc).then(function(){clear();}).catch(function(){status.textContent='Could not post. You may need to be signed in.';}).then(function(){btn.disabled=false;});
    }else{
      local.unshift(doc);posts=local;render();clear();btn.disabled=false;
      status.textContent='Shared posting is unavailable here, so this post is only visible to you.';
    }
  };
  function clear(){document.getElementById('title').value='';document.getElementById('body').value='';status.textContent='';}

  var tabs=document.querySelectorAll('.tab');
  tabs.forEach(function(t){t.onclick=function(){
    tabs.forEach(function(o){var on=o===t;o.classList.toggle('active',on);o.setAttribute('aria-selected',String(on));});
    document.getElementById('tab-mine').hidden=t.dataset.tab!=='mine';
    document.getElementById('tab-others').hidden=t.dataset.tab!=='others';
    closeMenu();
  };});
  var burger=document.getElementById('burger'), menu=document.getElementById('menu');
  function closeMenu(){menu.hidden=true;burger.setAttribute('aria-expanded','false');}
  burger.onclick=function(e){e.stopPropagation();var open=menu.hidden;menu.hidden=!open;burger.setAttribute('aria-expanded',String(open));};
  document.addEventListener('click',function(e){if(!menu.contains(e.target))closeMenu();});

  render();

  var timer=setTimeout(function(){if(!col){status.textContent='Could not load shared posts. You can still write, but posts will stay on your device.';}},10000);

  (async function(){
    try{
      var db=await claude.use('db');
      var user=await claude.use('user');
      if(user){try{uid=await user.id();}catch(e){}}
      if(!db){return;}
      col=db.collection('problems');
      col.orderBy('createdAt','desc').limit(100).onSnapshot(function(snap){
        clearTimeout(timer);
        posts=snap.docs.map(function(s){var d=s.data();return {id:d.id||s.id,title:String(d.title||''),body:String(d.body||''),name:String(d.name||''),uid:d.uid,createdAt:d.createdAt};});
        render();
      },function(){clearTimeout(timer);status.textContent='Could not load posts.';});
    }catch(e){}
  })();
})();

