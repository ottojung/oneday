// A complete legal game, replayed from the standard starting position.
// Coordinates are unambiguous; the known finished position is checkmate.
export const GAME = 'e2e4 e7e5 g1f3 d7d6 d2d4 c8g4 d4e5 g4f3 d1f3 d6e5 f1c4 g8f6 f3b3 d8e7 b1c3 c7c6 c1g5 b7b5 c3b5 c6b5 c4b5 b8d7 e1c1 a8d8 d1d7 d8d7 h1d1 e7e6 b5d7 f6d7 b3b8 d7b8 d1d8'.split(' ');
const order='rnbqkbnr';
export const initialPieces=()=>['w','b'].flatMap(color=>[...order].flatMap((type,file)=>[
 {id:color+'-'+file+'-'+type,color,type,file,rank:color==='w'?0:7},
 {id:color+'-'+file+'-p',color,type:'p',file,rank:color==='w'?1:6}
]));
const square=s=>[s.charCodeAt(0)-97,Number(s[1])-1];
const pieceAt=(pieces,f,r)=>pieces.find(p=>p.file===f&&p.rank===r);
const opposite=c=>c==='w'?'b':'w';
function pattern(p,f,r,pieces,attack=false){
 const dx=f-p.file,dy=r-p.rank,ax=Math.abs(dx),ay=Math.abs(dy),d=p.color==='w'?1:-1;
 if(!ax&&!ay)return false;
 const t=pieceAt(pieces,f,r);
 if(p.type==='p'){
  if(attack)return ax===1&&dy===d;
  return (ax===1&&dy===d&&t&&t.color!==p.color)||(!ax&&!t&&(dy===d||(dy===2*d&&p.rank===(d===1?1:6)&&!pieceAt(pieces,f,p.rank+d))));
 }
 if(p.type==='n')return ax*ay===2;
 if(p.type==='k')return Math.max(ax,ay)===1;
 if(p.type==='b'&&ax!==ay||p.type==='r'&&ax!==0&&ay!==0||p.type==='q'&&ax!==ay&&ax!==0&&ay!==0)return false;
 const steps=Math.max(ax,ay);
 for(let i=1;i<steps;i++)if(pieceAt(pieces,p.file+dx/steps*i,p.rank+dy/steps*i))return false;
 return true;
}
export function inCheck(pieces,color){
 const king=pieces.find(p=>p.type==='k'&&p.color===color);
 return !king||pieces.some(p=>p.color!==color&&pattern(p,king.file,king.rank,pieces,true));
}
export function legalMove(pieces,move,color,moved=new Set()){
 const [f,r]=square(move.slice(0,2)),[tf,tr]=square(move.slice(2,4));
 const p=pieceAt(pieces,f,r),target=pieceAt(pieces,tf,tr);
 if(!p||p.color!==color||target?.color===color||target?.type==='k'||tf<0||tf>7||tr<0||tr>7)throw Error('Illegal move: '+move);
 const copy=pieces.filter(x=>x!==target).map(x=>({...x})),mover=copy.find(x=>x.id===p.id);
 let castle=null;
 if(p.type==='k'&&r===tr&&Math.abs(tf-f)===2){
  const rf=tf<f?0:7,rt=tf<f?3:5,rook=pieceAt(pieces,rf,r),dir=tf<f?-1:1;
  if(f!==4||r!==(color==='w'?0:7)||!rook||rook.type!=='r'||rook.color!==color||moved.has(p.id)||moved.has(rook.id)||inCheck(pieces,color))throw Error('Illegal castling: '+move);
  for(let i=f+dir;i!==rf;i+=dir)if(pieceAt(pieces,i,r))throw Error('Castling path blocked');
  const middle=pieces.map(x=>x.id===p.id?{...x,file:f+dir}:x);
  if(inCheck(middle,color))throw Error('Castling through check');
  copy.find(x=>x.id===rook.id).file=rt;castle={id:rook.id,from:[rf,r],to:[rt,r]};
 }else if(!pattern(p,tf,tr,pieces))throw Error('Illegal movement: '+move);
 mover.file=tf;mover.rank=tr;
 if(inCheck(copy,color))throw Error('King left in check: '+move);
 return {pieces:copy,id:p.id,from:[f,r],to:[tf,tr],capture:target?.id,castle,knight:p.type==='n'};
}
export function buildReplay(){
 let pieces=initialPieces();const moved=new Set(),frames=[];
 GAME.forEach((move,i)=>{
  const next=legalMove(pieces,move,i%2?'b':'w',moved);moved.add(next.id);if(next.castle)moved.add(next.castle.id);
  frames.push({...next,move,number:i+1});pieces=next.pieces;
 });
 if(!inCheck(pieces,'b'))throw Error('Final position is not check');
 for(const p of pieces.filter(x=>x.color==='b'))for(let f=0;f<8;f++)for(let r=0;r<8;r++){
  const coord=(f,r)=>String.fromCharCode(97+f)+(r+1);
  let legal=false;try{legalMove(pieces,coord(p.file,p.rank)+coord(f,r),'b',moved);legal=true}catch{}
  if(legal)throw Error('Final position is not mate');
 }
 return frames;
}
