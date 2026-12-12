// Aynı üç parçalı işareti derinlik boyunca kesitler halinde çiz.
(()=>{
    if(!document.body.classList.contains('home'))return;
    const canvas=document.getElementById('emblem'),ctx=canvas.getContext('2d');
    const reduced=matchMedia('(prefers-reduced-motion: reduce)');
    const parts=[
        [[-190,116],[-110,-116],[-30,-116],[-110,116]],
        [[-70,116],[10,-116],[90,-116],[10,116]],
        [[50,116],[120,-70],[200,116]]
    ];
    let mx=0,my=0,rx=0,ry=0,prior=-100,visible=true;
    const stage=canvas.parentElement;
    stage.onpointermove=e=>{
        const r=stage.getBoundingClientRect();
        mx=(e.clientX-r.left)/r.width-.5;my=(e.clientY-r.top)/r.height-.5;
    };
    stage.onpointerleave=()=>{mx=my=0};
    new IntersectionObserver(([entry])=>{visible=entry.isIntersecting}).observe(canvas);
    function frame(ms){
        if(!reduced.matches)requestAnimationFrame(frame);
        if(!visible||ms-prior<30)return;
        prior=ms;
        const t=ms/1000;
        rx+=(mx-rx)*.08;ry+=(my-ry)*.08;
        const yaw=-.34+Math.sin(t*.65)*.16+rx*.6,pitch=.23+Math.cos(t*.72)*.08+ry*.45;
        const dark=document.documentElement.dataset.theme==='dark';
        ctx.setTransform(2,0,0,2,540,430);
        ctx.clearRect(-270,-215,540,430);
        ctx.rotate(-.10+Math.sin(t*.45)*.035);
        ctx.lineJoin='round';
        const gloss=ctx.createLinearGradient(-120,-135,105,140);
        const offset=.05*Math.sin(t);
        const stops=dark?['#868cde','#fbfbff','#a7b1ff','#373798','#141656','#6c6ae4','#d5ddff']:['#4746b3','#aab9ff','#676be3','#32289a','#131343','#5c4ecc','#929aff'];
        [0,.19+offset,.31+offset,.52+offset,.74+offset,.88+offset,1].forEach((v,i)=>gloss.addColorStop(v,stops[i]));
        for(let i=0;i<3;i++){
            const bob=8*Math.sin(t*1.22+i*.88);
            function project(x,y,z){
                const u=x*Math.cos(yaw)+z*Math.sin(yaw),v=z*Math.cos(yaw)-x*Math.sin(yaw);
                const k=890/(890-v*Math.cos(pitch)-y*Math.sin(pitch));
                return [u*k,(y*Math.cos(pitch)-v*Math.sin(pitch))*k+bob];
            }
            for(let layer=0;layer<=32;layer++){
                const z=layer*2.75-44;
                ctx.beginPath();
                parts[i].forEach(([x,y],j)=>{
                    const point=project(x,y,z);
                    if(j)ctx.lineTo(...point);else ctx.moveTo(...point);
                });
                ctx.closePath();
                ctx.fillStyle=layer===32?gloss:'#131435';
                ctx.fill();
                ctx.lineWidth=layer===32?1.4:.8;
                ctx.strokeStyle=layer===32?'#e4e6ff':`hsla(245,95%,${54+27*Math.sin(layer*.22+t+i)}%,.95)`;
                ctx.stroke();
            }
            ctx.save();ctx.clip();
            const shine=ctx.createLinearGradient(-280+((t*82)%740),0,-170+((t*82)%740),-50);
            shine.addColorStop(0,'#fff0');shine.addColorStop(.5,'#ffffff38');shine.addColorStop(1,'#fff0');
            ctx.fillStyle=shine;ctx.fillRect(-270,-215,540,430);
            ctx.restore();
        }
    }
    frame(0);
})();
