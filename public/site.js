/* Solien Besena site behaviour (ported from the single-page site, 2026-12).
   Loaded once per full page load, after the server-rendered HTML. */
var TREE=(function(){var el=document.getElementById('tree-data');try{return el?JSON.parse(el.textContent):{root:null}}catch(e){return {root:null}}})();
var I18N=(TREE&&TREE.ui)||{home:'Home',clickToExpand:'Click to expand',clickToCollapse:'Click to collapse'};
function esc(t){return String(t).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
// Loading screen
function hideLoading(){var l=document.getElementById('loading');if(l)setTimeout(function(){l.classList.add('hidden')},300);}
if(document.readyState==='complete')hideLoading();else window.addEventListener('load',hideLoading);

// Hamburger menu
(function(){
  var btn=document.querySelector('.hamburger');
  var menu=document.querySelector('.nav-links');
  if(btn&&menu){
    btn.addEventListener('click',function(){
      var open=menu.classList.toggle('open');
      btn.setAttribute('aria-expanded',open);
      menu.setAttribute('aria-hidden',!open);
    });
    menu.querySelectorAll('a').forEach(function(a){
      a.addEventListener('click',function(){menu.classList.remove('open');btn.setAttribute('aria-expanded','false');menu.setAttribute('aria-hidden','true')});
    });
  }
})();

// Back to top
(function(){
  var btn=document.getElementById('back-to-top');
  window.addEventListener('scroll',function(){
    var show=window.scrollY>400;
    btn.classList.toggle('visible',show);
    btn.setAttribute('aria-hidden',!show);
  });
  btn.addEventListener('click',function(){window.scrollTo({top:0,behavior:'smooth'})});
})();

// Breadcrumb update on scroll (only when section changes)
(function(){
  var bc=document.getElementById('breadcrumb');
  var sections=document.querySelectorAll('section[id]');
  var map={};
  sections.forEach(function(s){
    var h=s.querySelector('h2');
    if(h)map[s.id]=h.textContent.replace(/\s*\u2014.*$/,'').trim();
  });
  var ticking=false;
  var lastSection=I18N.home;
  window.addEventListener('scroll',function(){
    if(!ticking){
      requestAnimationFrame(function(){
        var current=I18N.home;
        sections.forEach(function(s){
          if(s.getBoundingClientRect().top<200&&map[s.id])current=map[s.id];
        });
        if(current!==lastSection){
          bc.textContent=current===I18N.home?I18N.home:I18N.home+' > '+current;
          lastSection=current;
        }
        ticking=false;
      });
      ticking=true;
    }
  });
})();

// Active nav link
(function(){
  var links=document.querySelectorAll('.nav-links a');
  var sections=document.querySelectorAll('section[id]');
  window.addEventListener('scroll',function(){
    var pos=window.scrollY+200;
    sections.forEach(function(s){
      var top=s.offsetTop,h=s.offsetHeight;
      if(pos>=top&&pos<top+h){
        links.forEach(function(l){l.classList.remove('active')});
        var a=document.querySelector('.nav-links a[href="#'+s.id+'"]');
        if(a)a.classList.add('active');
      }
    });
  });
})();

// Search
(function(){
  var input=document.getElementById('searchInput');
  var timer;
  input.addEventListener('input',function(){
    clearTimeout(timer);
    timer=setTimeout(function(){
      // Remove old highlights and unwrap wrapper spans
      document.querySelectorAll('mark.highlight').forEach(function(m){
        var p=m.parentNode;
        p.replaceChild(document.createTextNode(m.textContent),m);
        p.normalize();
      });
      // Unwrap any leftover wrapper spans from previous search
      document.querySelectorAll('#main span').forEach(function(s){
        if(!s.className&&!s.id&&s.parentNode&&s.getAttribute&&!s.getAttribute('class')&&!s.getAttribute('style')&&s.parentNode.tagName!=='SPAN'){
          var frag=document.createDocumentFragment();
          while(s.firstChild)frag.appendChild(s.firstChild);
          s.parentNode.replaceChild(frag,s);
        }
      });
      document.getElementById('main').normalize();
      var q=input.value.trim();
      if(q.length<2)return;
      var re=new RegExp('('+q.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+')','gi');
      var walker=document.createTreeWalker(document.getElementById('main'),NodeFilter.SHOW_TEXT);
      var nodes=[];
      while(walker.nextNode()){
        if(re.test(walker.currentNode.textContent))nodes.push(walker.currentNode);
        re.lastIndex=0;
      }
      nodes.forEach(function(n){
        // Open all ancestor <details> elements so match is visible
        var ancestor=n.parentNode;
        while(ancestor){
          if(ancestor.tagName==='DETAILS')ancestor.open=true;
          ancestor=ancestor.parentNode;
        }
        // Build the highlight from text nodes: page text is never parsed as HTML.
        var span=document.createElement('span');
        n.textContent.split(re).forEach(function(part,i){
          if(!part)return;
          if(i%2===1){var m=document.createElement('mark');m.className='highlight';m.textContent=part;span.appendChild(m);}
          else span.appendChild(document.createTextNode(part));
        });
        n.parentNode.replaceChild(span,n);
      });
      if(nodes.length>0){
        var first=document.querySelector('mark.highlight');
        if(first){
          setTimeout(function(){
            var rect=first.getBoundingClientRect();
            var scrollTop=window.pageYOffset+rect.top-130;
            window.scrollTo({top:scrollTop,behavior:'smooth'});
          },50);
        }
      }
    },300);
  });
})();

// Keyboard accessibility for details
document.querySelectorAll('details summary').forEach(function(s){
  s.setAttribute('tabindex','0');
  s.addEventListener('keydown',function(e){
    if(e.key==='Enter'||e.key===' '){e.preventDefault();s.click();}
  });
});

// ==================== TREE VIEW TOGGLE ====================
function showTreeView(view){
  var tv=document.getElementById('tree-text-view');
  var iv=document.getElementById('tree-interactive-view');
  var bt=document.getElementById('btn-text-view');
  var bi=document.getElementById('btn-interactive-view');
  if(view==='text'){
    tv.style.display='';iv.style.display='none';
    bt.classList.add('active');bi.classList.remove('active');
  }else{
    tv.style.display='none';iv.style.display='';
    bt.classList.remove('active');bi.classList.add('active');
    if(!window._treeInitialized){initInteractiveTree();window._treeInitialized=true;}
  }
}

// ==================== INTERACTIVE TREE ====================
(function(){
var treeData=null,canvas,ctx,nodes=[],edges=[];
var scale=1,offsetX=0,offsetY=0,dragging=false,dragStartX=0,dragStartY=0;
var highlightName='',animFrame=null;
var NODE_W=160,NODE_H=44,V_GAP=70,H_GAP=16;

// Color scheme
var C={
  patriarch:'#241c14',patriarchText:'#c9a86a',
  wife:'#9c7c3c',wifeText:'#241109',
  son:'#3c5273',daughter:'#8a4a26',
  grandchild:'#5f6d3c',
  nodeText:'#f7efdf',
  line:'#9c7c3c',lineSub:'#cdbfa3',
  marriage:'#a85f4a',
  highlight:'#b5622e',bg:'#f4ebdc'
};
// Marriage connections (cross-branch links)
var marriageLinks=[];

function buildTreeData(){
  // Tree data is rendered per language into <script id="tree-data" type="application/json">
  function hydrate(n,parent){
    var o={id:n.id,name:n.name,sub:n.sub||'',type:n.type,children:[],expanded:!n.collapsed};
    if(parent)o.parent=parent;
    (n.children||[]).forEach(function(c){o.children.push(hydrate(c,o));});
    return o;
  }
  marriageLinks=TREE.marriageLinks||[];
  return hydrate(TREE.root,null);
}

function getNodeColor(node){
  if(node.type==='patriarch')return C.patriarch;
  if(node.type==='wife')return C.wife;
  var depth=0,n=node;while(n.parent){depth++;n=n.parent;}
  if(depth<=2){return node.type==='son'?C.son:C.daughter;}
  return C.grandchild;
}

function getTextColor(node){
  if(node.type==='patriarch')return C.patriarchText;
  if(node.type==='wife')return C.wifeText;
  return C.nodeText;
}

function layoutTree(root){
  nodes=[];edges=[];
  var yCounter=0;

  function countLeaves(node){
    if(!node.children||node.children.length===0||node.expanded===false)return 1;
    var s=0;node.children.forEach(function(c){s+=countLeaves(c);});
    return Math.max(1,s);
  }

  function layout(node,depth,yStart){
    var leaves=countLeaves(node);
    var nodeH=(NODE_H+V_GAP)*leaves-V_GAP;
    var y=yStart+nodeH/2-NODE_H/2;
    var x=depth*(NODE_W+H_GAP*4+40);

    node._x=x;node._y=y;node._w=NODE_W;node._h=NODE_H;
    nodes.push(node);

    if(node.children&&node.children.length>0&&node.expanded!==false){
      var cy=yStart;
      node.children.forEach(function(child){
        var childLeaves=countLeaves(child);
        var childH=(NODE_H+V_GAP)*childLeaves-V_GAP;
        layout(child,depth+1,cy);
        edges.push({from:node,to:child});
        cy+=childH+V_GAP;
      });
    }
  }
  layout(root,0,0);
}

function drawTree(){
  if(!canvas||!ctx)return;
  var container=document.getElementById('interactive-tree-container');
  canvas.width=container.clientWidth;
  canvas.height=container.clientHeight;
  var w=canvas.width,h=canvas.height;

  ctx.save();
  ctx.fillStyle=C.bg;
  ctx.fillRect(0,0,w,h);
  ctx.translate(offsetX,offsetY);
  ctx.scale(scale,scale);

  // Draw parent-child edges (solid lines)
  edges.forEach(function(e){
    var fx=e.from._x+e.from._w;
    var fy=e.from._y+e.from._h/2;
    var tx=e.to._x;
    var ty=e.to._y+e.to._h/2;
    var midX=(fx+tx)/2;
    ctx.beginPath();
    ctx.moveTo(fx,fy);
    ctx.bezierCurveTo(midX,fy,midX,ty,tx,ty);
    ctx.strokeStyle=e.to.parent&&e.to.parent.type==='patriarch'?C.line:C.lineSub;
    ctx.lineWidth=e.to.parent&&e.to.parent.type==='patriarch'?2:1.2;
    ctx.stroke();
  });

  // Draw marriage connections (dotted lines)
  marriageLinks.forEach(function(ml){
    var fromNode=nodes.find(function(n){return n.id===ml.from;});
    var toNode=nodes.find(function(n){return n.id===ml.to;});
    if(fromNode&&toNode&&fromNode._x!==undefined&&toNode._x!==undefined){
      var fx=fromNode._x+fromNode._w/2;
      var fy=fromNode._y+fromNode._h;
      var tx=toNode._x+toNode._w/2;
      var ty=toNode._y+toNode._h;
      ctx.beginPath();
      ctx.setLineDash([4,4]);
      ctx.moveTo(fx,fy);
      var midY=Math.max(fy,ty)+30;
      ctx.bezierCurveTo(fx,midY,tx,midY,tx,ty);
      ctx.strokeStyle=C.marriage;
      ctx.lineWidth=1.5;
      ctx.stroke();
      ctx.setLineDash([]);
    }
  });

  // Draw nodes
  nodes.forEach(function(node){
    var x=node._x,y=node._y,w=node._w,h=node._h;
    var col=getNodeColor(node);
    var isHighlighted=highlightName&&(node.name.toLowerCase().indexOf(highlightName.toLowerCase())>=0||(node.sub&&node.sub.toLowerCase().indexOf(highlightName.toLowerCase())>=0));

    // Shadow
    ctx.fillStyle='rgba(36,28,20,.13)';
    roundRect(ctx,x+2,y+3,w,h,6,true,false);

    // Background
    ctx.fillStyle=isHighlighted?C.highlight:col;
    roundRect(ctx,x,y,w,h,6,true,false);

    if(isHighlighted){
      ctx.strokeStyle='#8a3b1e';ctx.lineWidth=3;
      roundRect(ctx,x,y,w,h,6,false,true);
    }

    // Text
    ctx.fillStyle=isHighlighted?'#fff':getTextColor(node);
    ctx.font='bold 10px "Segoe UI",Arial,sans-serif';
    ctx.textBaseline='top';
    var nameText=node.name;
    if(nameText.length>22)nameText=nameText.substring(0,20)+'...';
    ctx.fillText(nameText,x+6,y+6);

    if(node.sub){
      ctx.font='9px Georgia,serif';
      ctx.fillStyle=isHighlighted?'rgba(255,255,255,.8)':'rgba(255,255,255,.7)';
      if(node.type==='wife')ctx.fillStyle='rgba(36,28,20,.62)';
      var subText=node.sub;
      if(subText.length>26)subText=subText.substring(0,24)+'...';
      ctx.fillText(subText,x+6,y+22);
    }

    // Expand/collapse indicator
    if(node.children&&node.children.length>0){
      var indX=x+w-14,indY=y+h/2-6;
      ctx.fillStyle=node.expanded===false?'rgba(255,255,255,.4)':'rgba(255,255,255,.25)';
      if(node.type==='wife')ctx.fillStyle='rgba(36,28,20,.28)';
      ctx.beginPath();ctx.arc(indX+5,indY+5,7,0,Math.PI*2);ctx.fill();
      ctx.fillStyle=node.expanded===false?'#fff':'rgba(255,255,255,.8)';
      if(node.type==='wife')ctx.fillStyle='#241c14';
      ctx.font='bold 11px Arial';ctx.textBaseline='middle';
      ctx.fillText(node.expanded===false?'+':'-',indX+2,indY+6);
    }
  });

  ctx.restore();
}

function roundRect(ctx,x,y,w,h,r,fill,stroke){
  ctx.beginPath();
  ctx.moveTo(x+r,y);ctx.lineTo(x+w-r,y);ctx.quadraticCurveTo(x+w,y,x+w,y+r);
  ctx.lineTo(x+w,y+h-r);ctx.quadraticCurveTo(x+w,y+h,x+w-r,y+h);
  ctx.lineTo(x+r,y+h);ctx.quadraticCurveTo(x,y+h,x,y+h-r);
  ctx.lineTo(x,y+r);ctx.quadraticCurveTo(x,y,x+r,y);
  ctx.closePath();
  if(fill)ctx.fill();if(stroke)ctx.stroke();
}

function getMousePos(e){
  var rect=canvas.getBoundingClientRect();
  var x=(e.clientX-rect.left-offsetX)/scale;
  var y=(e.clientY-rect.top-offsetY)/scale;
  return{x:x,y:y};
}

function getTouchPos(e){
  var rect=canvas.getBoundingClientRect();
  var t=e.touches[0];
  return{clientX:t.clientX,clientY:t.clientY,x:(t.clientX-rect.left-offsetX)/scale,y:(t.clientY-rect.top-offsetY)/scale};
}

function findNodeAt(mx,my){
  for(var i=nodes.length-1;i>=0;i--){
    var n=nodes[i];
    if(mx>=n._x&&mx<=n._x+n._w&&my>=n._y&&my<=n._y+n._h)return n;
  }
  return null;
}

// People who appear in multiple branches (for cross-highlighting)
var intermarriedNames=['helen savisa sariman','theresa sukira sariman','peter sariman','kadio sariman','george michael sariman','joseph vincent sariman'];

function toggleNode(node){
  if(!node.children||node.children.length===0){
    // If clicking a leaf node, check if they're an intermarried person and highlight all
    var nameLower=node.name.toLowerCase()+(node.sub?' '+node.sub.toLowerCase():'');
    var matchedSpouse='';
    intermarriedNames.forEach(function(im){
      if(nameLower.indexOf(im)>=0||node.sub&&node.sub.toLowerCase().indexOf(im)>=0)matchedSpouse=im;
    });
    if(matchedSpouse){
      highlightName=matchedSpouse;
      drawTree();
    }
    return;
  }
  node.expanded=node.expanded===false?true:false;
  layoutTree(treeData);
  drawTree();
}

function expandToNode(node){
  var n=node;
  while(n.parent){
    n.parent.expanded=true;
    n=n.parent;
  }
}

window.zoomTree=function(factor){
  var cw=canvas.width/2,ch=canvas.height/2;
  var newScale=Math.max(0.15,Math.min(3,scale*factor));
  offsetX=cw-(cw-offsetX)*(newScale/scale);
  offsetY=ch-(ch-offsetY)*(newScale/scale);
  scale=newScale;
  drawTree();
};

function getViewportScale(){
  var container=document.getElementById('interactive-tree-container');
  var w=container?container.clientWidth:800;
  if(w<=480)return 0.38;
  if(w<=768)return 0.5;
  return 0.7;
}

function centerOnPatriarch(){
  if(!treeData||!canvas)return;
  var container=document.getElementById('interactive-tree-container');
  var cw=container.clientWidth/2,ch=container.clientHeight/2;
  offsetX=cw-treeData._x*scale-(NODE_W/2)*scale;
  offsetY=ch-treeData._y*scale-(NODE_H/2)*scale;
}

window.resetTreeView=function(){
  scale=getViewportScale();highlightName='';
  // Collapse all except top 2 levels
  function collapseBelow(node,depth){
    if(depth>=2&&node.children&&node.children.length>0)node.expanded=false;
    if(node.children)node.children.forEach(function(c){collapseBelow(c,depth+1);});
  }
  if(treeData){
    treeData.expanded=true;
    if(treeData.children)treeData.children.forEach(function(c){c.expanded=true;collapseBelow(c,1);});
    layoutTree(treeData);
  }
  centerOnPatriarch();
  drawTree();
};

window.searchTree=function(){
  var input=document.getElementById('treeSearchInput');
  var q=input.value.trim();
  if(q.length<2){highlightName='';drawTree();return;}
  highlightName=q;

  // Find and expand path to matching nodes
  function findAndExpand(node){
    var found=false;
    if(node.name.toLowerCase().indexOf(q.toLowerCase())>=0||(node.sub&&node.sub.toLowerCase().indexOf(q.toLowerCase())>=0))found=true;
    if(node.children){
      node.children.forEach(function(c){
        if(findAndExpand(c)){found=true;}
      });
    }
    if(found&&node.children&&node.children.length>0)node.expanded=true;
    return found;
  }
  findAndExpand(treeData);
  layoutTree(treeData);

  // Pan to first match
  var match=nodes.find(function(n){return n.name.toLowerCase().indexOf(q.toLowerCase())>=0||(n.sub&&n.sub.toLowerCase().indexOf(q.toLowerCase())>=0);});
  if(match){
    var cw=canvas.width/2,ch=canvas.height/2;
    offsetX=cw-match._x*scale-NODE_W/2*scale;
    offsetY=ch-match._y*scale-NODE_H/2*scale;
  }
  drawTree();
};

window.initInteractiveTree=function(){
  canvas=document.getElementById('treeCanvas');
  ctx=canvas.getContext('2d');
  treeData=buildTreeData();

  var container=document.getElementById('interactive-tree-container');
  canvas.width=container.clientWidth;
  canvas.height=container.clientHeight;

  // Initial layout — viewport-aware zoom and centering
  scale=getViewportScale();
  layoutTree(treeData);
  centerOnPatriarch();
  drawTree();

  // Show pinch hint on mobile
  if(container.clientWidth<=768){
    var hint=document.getElementById('tree-pinch-hint');
    if(hint){hint.style.display='block';setTimeout(function(){hint.style.opacity='0';setTimeout(function(){hint.style.display='none';},600);},3000);}
  }

  // Mouse events
  var dragStartClientX=0,dragStartClientY=0;
  canvas.addEventListener('mousedown',function(e){
    dragging=true;dragStartX=e.clientX-offsetX;dragStartY=e.clientY-offsetY;
    dragStartClientX=e.clientX;dragStartClientY=e.clientY;
    canvas.style.cursor='grabbing';
  });
  canvas.addEventListener('mousemove',function(e){
    if(dragging){
      offsetX=e.clientX-dragStartX;offsetY=e.clientY-dragStartY;
      drawTree();
    }
    // Tooltip on hover
    var pos=getMousePos(e);
    var hoverNode=findNodeAt(pos.x,pos.y);
    var tooltip=document.getElementById('tree-tooltip');
    if(tooltip){
      if(hoverNode){
        var tipText='<strong style="color:#c9a86a">'+esc(hoverNode.name)+'</strong>';
        if(hoverNode.sub)tipText+='<br><span style="opacity:.8">'+esc(hoverNode.sub)+'</span>';
        if(hoverNode.children&&hoverNode.children.length>0)tipText+='<br><span style="font-size:.75rem;opacity:.6">'+esc(hoverNode.expanded===false?I18N.clickToExpand:I18N.clickToCollapse)+'</span>';
        tooltip.innerHTML=tipText;
        tooltip.style.display='block';
        var container=document.getElementById('interactive-tree-container');
        var rect=container.getBoundingClientRect();
        tooltip.style.left=Math.min(e.clientX-rect.left+12,rect.width-290)+'px';
        tooltip.style.top=(e.clientY-rect.top+12)+'px';
      }else{
        tooltip.style.display='none';
      }
    }
  });
  canvas.addEventListener('mouseup',function(e){
    if(dragging){
      // Only toggle if it was a click (not a drag) - compare raw client coordinates
      if(Math.abs(e.clientX-dragStartClientX)<5&&Math.abs(e.clientY-dragStartClientY)<5){
        var pos=getMousePos(e);
        var node=findNodeAt(pos.x,pos.y);
        if(node)toggleNode(node);
      }
    }
    dragging=false;canvas.style.cursor='grab';
  });
  canvas.addEventListener('mouseleave',function(){
    var tooltip=document.getElementById('tree-tooltip');
    if(tooltip)tooltip.style.display='none';
  });
  // Wheel zoom
  canvas.addEventListener('wheel',function(e){
    e.preventDefault();
    var factor=e.deltaY<0?1.1:0.9;
    var rect=canvas.getBoundingClientRect();
    var mx=e.clientX-rect.left,my=e.clientY-rect.top;
    var newScale=Math.max(0.15,Math.min(3,scale*factor));
    offsetX=mx-(mx-offsetX)*(newScale/scale);
    offsetY=my-(my-offsetY)*(newScale/scale);
    scale=newScale;
    drawTree();
  },{passive:false});

  // Touch events for mobile
  var lastTouchDist=0;
  var touchStartClientX=0,touchStartClientY=0;
  canvas.addEventListener('touchstart',function(e){
    if(e.touches.length===1){
      dragging=true;
      dragStartX=e.touches[0].clientX-offsetX;
      dragStartY=e.touches[0].clientY-offsetY;
      touchStartClientX=e.touches[0].clientX;
      touchStartClientY=e.touches[0].clientY;
    }else if(e.touches.length===2){
      dragging=false;
      var dx=e.touches[0].clientX-e.touches[1].clientX;
      var dy=e.touches[0].clientY-e.touches[1].clientY;
      lastTouchDist=Math.sqrt(dx*dx+dy*dy);
    }
    e.preventDefault();
  },{passive:false});
  canvas.addEventListener('touchmove',function(e){
    if(e.touches.length===1&&dragging){
      offsetX=e.touches[0].clientX-dragStartX;
      offsetY=e.touches[0].clientY-dragStartY;
      drawTree();
    }else if(e.touches.length===2){
      var dx=e.touches[0].clientX-e.touches[1].clientX;
      var dy=e.touches[0].clientY-e.touches[1].clientY;
      var dist=Math.sqrt(dx*dx+dy*dy);
      if(lastTouchDist>0){
        var factor=dist/lastTouchDist;
        var rect=canvas.getBoundingClientRect();
        var mx=(e.touches[0].clientX+e.touches[1].clientX)/2-rect.left;
        var my=(e.touches[0].clientY+e.touches[1].clientY)/2-rect.top;
        var newScale=Math.max(0.15,Math.min(3,scale*factor));
        offsetX=mx-(mx-offsetX)*(newScale/scale);
        offsetY=my-(my-offsetY)*(newScale/scale);
        scale=newScale;
        drawTree();
      }
      lastTouchDist=dist;
    }
    e.preventDefault();
  },{passive:false});
  canvas.addEventListener('touchend',function(e){
    if(e.touches.length===0){
      if(dragging&&e.changedTouches.length===1){
        var t=e.changedTouches[0];
        if(Math.abs(t.clientX-touchStartClientX)<5&&Math.abs(t.clientY-touchStartClientY)<5){
          var rect=canvas.getBoundingClientRect();
          var mx=(t.clientX-rect.left-offsetX)/scale;
          var my=(t.clientY-rect.top-offsetY)/scale;
          var node=findNodeAt(mx,my);
          if(node)toggleNode(node);
        }
      }
      dragging=false;lastTouchDist=0;
    }
  });

  // Enter key in search
  document.getElementById('treeSearchInput').addEventListener('keydown',function(e){
    if(e.key==='Enter'){e.preventDefault();searchTree();}
  });

  // Resize handler
  window.addEventListener('resize',function(){
    if(document.getElementById('tree-interactive-view').style.display!=='none'){
      canvas.width=container.clientWidth;
      canvas.height=container.clientHeight;
      scale=getViewportScale();
      layoutTree(treeData);
      centerOnPatriarch();
      drawTree();
    }
  });
};
})();

// ==================== HASH NAVIGATION ====================
function navigateToHash(hash){
  if(!hash||hash==='#')return;
  var id=hash.replace(/^#/,'');
  var target=document.getElementById(id);
  if(!target)return;
  // Open all ancestor <details> elements
  var el=target.parentElement;
  while(el){
    if(el.tagName==='DETAILS')el.open=true;
    el=el.parentElement;
  }
  // If the target itself is a <details>, open it too
  if(target.tagName==='DETAILS')target.open=true;
  // Scroll to the target with offset for sticky header
  setTimeout(function(){
    var rect=target.getBoundingClientRect();
    var scrollTop=window.pageYOffset+rect.top-130;
    window.scrollTo({top:scrollTop,behavior:'smooth'});
    // Briefly highlight the target
    target.classList.add('hash-highlight');
    setTimeout(function(){target.classList.remove('hash-highlight');},2000);
  },50);
}

// Handle hash navigation on page load
if(window.location.hash)setTimeout(function(){navigateToHash(window.location.hash);},400);

// Handle hash changes
window.addEventListener('hashchange',function(){
  navigateToHash(window.location.hash);
});

// Event delegation for internal links
document.addEventListener('click',function(e){
  var link=e.target.closest('a[href^="#"]');
  if(!link)return;
  var hash=link.getAttribute('href');
  if(!hash||hash==='#')return;
  e.preventDefault();
  history.pushState(null,null,hash);
  navigateToHash(hash);
});

// ==================== COLLAPSE ALL ====================
function collapseAllDetails(){
  var treeSection=document.getElementById('tree-text-view');
  if(!treeSection)return;
  treeSection.querySelectorAll('details').forEach(function(d){d.open=false;});
}

// ==================== BUTTON ACTIONS (no inline handlers, CSP-friendly) ====================
document.addEventListener('click',function(e){
  var b=e.target.closest('[data-act]');
  if(!b)return;
  var fn={showTreeView:showTreeView,collapseAllDetails:collapseAllDetails,searchTree:window.searchTree,zoomTree:window.zoomTree,resetTreeView:window.resetTreeView}[b.getAttribute('data-act')];
  if(!fn)return;
  var a=b.getAttribute('data-arg');
  fn(a===null?undefined:(isNaN(a)?a:parseFloat(a)));
});
