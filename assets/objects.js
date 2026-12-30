// What drifts behind the optimisation pages: surfaces, contour rings, polygons, falling balls and arrows, all in 3D.
(()=>{
 const surf=(K,f,n,c1,c2,z)=>{for(let i=0;i<n;i++)for(let j=0;j<n;j++){const h=2/n,x=i*h-1,y=j*h-1,m=f(x+h/2,y+h/2);if(z&&Math.hypot(x+h/2,y+h/2)>1.12)continue;K.F([[x,f(x,y),y],[x+h,f(x+h,y),y],[x+h,f(x+h,y+h),y+h],[x,f(x,y+h),y+h]],m<0?c1:c2,{w:.012})}};
 const ring=(K,r,y,w,e,s=1)=>{const q=[];for(let i=0;i<=24;i++){const a=i/24*K.TAU;q.push([r*Math.cos(a),y,r*s*Math.sin(a)])}K.P(q,w,e)};
 const O={
  bowl:{R:1.3,up:1,f(K){surf(K,(x,y)=>.75-1.05*(x*x+y*y)*.8,K.far?5:8,'org','blu',1);K.B([.5*Math.cos(K.t*.8),.5,.5*Math.sin(K.t*.8)],.15,'red')}},
  saddle:{R:1.3,up:1,f(K){surf(K,(x,y)=>.7*(y*y-x*x),K.far?5:8,'org','blu')}},
  rings:{R:1.2,f(K){[1.05,.76,.48,.22].forEach((r,i)=>ring(K,r,.12*i-.15,.07,['red','org','yel','grn'][i],.72));K.B([0,.3,0],.12,'blu')}},
  zig:{R:1.3,f(K){const q=[];for(let i=0;i<8;i++)q.push([(i%2?-1:1)*.62*.8**i,-1+i*.27,.2*Math.sin(i)]);K.P(q,.08,'org');q.forEach((a,i)=>K.B(a,i?.1:.17,i===7?'grn':'red'))}},
  poly:{R:1.25,f(K){const V=[[0,-1,0],[0,1,0],[1,0,0],[-1,0,0],[0,0,1],[0,0,-1]];for(const a of[0,1])for(const[b,c]of[[2,4],[4,3],[3,5],[5,2]])K.F([V[a],V[b],V[c]],a?'pur':'pur2',{line:'lin',w:.03});K.B(V[0],.13,'yel')}},
  tetra:{R:1.2,f(K){const V=[[0,-1,0],[.94,.33,0],[-.47,.33,.82],[-.47,.33,-.82]];for(const[a,b,c]of[[0,1,2],[0,2,3],[0,3,1],[1,2,3]])K.F([V[a],V[b],V[c]],'grn',{a:.86,line:'lin',w:.03});V.forEach(v=>K.B(v,.12,'yel'))}},
  arrow:{R:1.3,f(K){K.T([-1,0,0],[.55,0,0],.16,'red');for(let i=0;i<8;i++){const a=i/8*K.TAU,b=(i+1)/8*K.TAU;K.F([[1.1,0,0],[.5,.3*Math.cos(a),.3*Math.sin(a)],[.5,.3*Math.cos(b),.3*Math.sin(b)]],'red',{line:0})}}},
  tangent:{R:1.2,f(K){K.B([0,.15,0],.72,'blu');K.F([[-1,-.58,-1],[1,-.58,-1],[1,-.58,1],[-1,-.58,1]],'yel',{a:.75,w:.03});K.T([0,-.57,0],[0,-1.15,0],.08,'red');K.B([0,-1.15,0],.12,'red')}},
  tree:{R:1.25,up:1,f(K){const E=[[0,-1,0],[-.6,-.2,0],[.6,-.2,.1],[.2,.6,-.1],[1,.6,.1],[-.6,.6,.2]];for(const[a,b]of[[0,1],[0,2],[2,3],[2,4],[1,5]])K.T(E[a],E[b],.06,'lin2');E.forEach((e,i)=>K.B(e,i?.2:.25,['blu','org','blu','grn','red','yel'][i]))}},
  cube:{R:1.3,f(K){for(const x of[-.75,0,.75])for(const y of[-.75,0,.75])for(const z of[-.75,0,.75])if(!K.far||Math.abs(x)+Math.abs(y)+Math.abs(z)>1)K.B([x,y,z],(x+y+z)>1.4?.2:.12,(x+y+z)>1.4?'grn':'pur')}},
  cusp:{R:1.2,f(K){const a=[],b=[];for(let i=0;i<=14;i++){const x=i/14*1.4;a.push([x-.6,-.62*x**1.5,0]);b.push([x-.6,.62*x**1.5,0])}K.P(a,.08,'pur');K.P(b,.08,'pur');K.B([-.6,0,0],.17,'yel')}},
  lattice:{R:1.25,f(K){for(let i=-2;i<3;i++){K.T([i*.45,0,-.9],[i*.45,0,.9],.035,'lin2');K.T([-.9,0,i*.45],[.9,0,i*.45],.035,'lin2')}K.F([[-.9,-.02,-.9],[.7,-.02,-.6],[.5,-.02,.6],[-.6,-.02,.9]],'org',{a:.7});K.B([.45,-.1,.45],.15,'grn')}}
 };
 Sky.kinds(O,{0:'bowl arrow poly rings saddle tetra zig tangent cube cusp tree lattice bowl poly rings arrow saddle zig',1:'bowl saddle tangent rings bowl saddle arrow tangent rings bowl poly saddle',2:'arrow rings tangent zig arrow bowl rings tangent zig arrow',3:'zig bowl rings arrow zig tangent rings bowl zig',4:'rings tetra zig arrow rings tetra poly bowl rings',5:'cusp tangent rings arrow cusp bowl tangent rings cusp',6:'poly arrow tangent cusp poly tetra lattice poly arrow',7:'bowl poly cusp tangent bowl lattice zig poly bowl',8:'tree cube lattice tetra tree cube saddle lattice tree poly'},
 {dark:{bg:'#0b0f1b',blu:'#5b8fe8',org:'#f28455',red:'#f0607a',yel:'#f5c451',grn:'#4cc49a',pur:'#a98bf5',pur2:'#8464e0',lin:'#d9ccff',lin2:'#8f9cc0'},light:{bg:'#f3f5fb',blu:'#3f7fe0',org:'#ee7a44',red:'#e04a66',yel:'#f0b432',grn:'#2fae84',pur:'#9070ea',pur2:'#7450d4',lin:'#ffffff',lin2:'#7c88a8'}});
})();
