// Make a portable viewer from actual Playwright output. No network dependencies.
import { readFileSync, existsSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
const [, , prior, current, out] = process.argv
if (!prior || !current || !out)
  throw Error('Usage: node scripts/campus-gallery.mjs old-directory new-directory output.html')
const views = [
  ['court', '체육관', '단풍나무 코트와 철제 트러스, 아치창 너머로 하늘이 보입니다.'],
  [
    'class',
    '교실',
    '책상과 의자, 칠판, 시계, 커튼과 교탁을 배치했습니다. 방의 정면이 보이도록 이전 맵과 다른 방향에서 촬영했습니다.',
  ],
  [
    'hall',
    '복도',
    '사물함과 게시판 사이로 교실과 코트가 보입니다. 새 출입구에 맞춰 카메라 위치를 조정했습니다.',
  ],
  ['library', '도서관', '실내 통로에서 서가와 창가 열람석으로 이어집니다.'],
  ['cafe', '급식실', '배식대, 커피 머신과 식판이 놓인 식탁입니다.'],
  ['lounge', '휴게실', '독서 공간과 별도로 소파와 휴식용 테이블을 뒀습니다.'],
  ['stairs', '계단', '실내 계단 18단을 오르면 관람 통로입니다.'],
  [
    'bridge',
    '관람 통로',
    '바닥에서 3.3m 높이입니다. 이 화면은 테스트 카메라로 촬영했고 양방향 이동은 별도 물리 시험으로 확인했습니다.',
  ],
  ['atrium', '안내 로비', '안내데스크 쪽으로 시점을 돌렸습니다.'],
  ['arrival', '체육관 입구', '코트 양쪽에서 파란 팀과 빨간 팀의 구역을 구분할 수 있습니다.'],
  ['spawn', '기본 시점', '사격장 시작 위치입니다. 카메라 위치와 방향을 바꾸지 않았습니다.'],
  ['arcade', '골대와 관람석', '바스켓과 네트, 좌석과 트러스를 가까이에서 볼 수 있습니다.'],
  ['shadow', '창틀 그림자', '햇빛을 가리는 기둥과 창틀의 투영을 확인하기 위해 카메라 방향을 조정했습니다.'],
  ['window', '창밖 풍경', '커튼과 창틀 사이로 교정과 건물이 보입니다.'],
  ['clouds', '하늘과 구름', '창문 근처에서 위를 바라본 화면입니다.'],
  ['sky', '지붕과 하늘', '높은 창과 엇갈린 지붕 사이에서 들어오는 자연광입니다.'],
  ['sunset', '노을', '같은 교실 창에서 본 노을입니다.'],
  ['evening', '노을 코트', '낮은 각도의 조명으로 바뀐 체육관입니다.'],
  ['night', '야간', '달빛과 실내 조명을 함께 켠 체육관입니다.'],
  ['rain', '비', '실내에서 창밖의 비와 흐린 하늘을 확인할 수 있습니다.'],
  ['lobby', '메인 로비', '기존 캐릭터와 배경, 메뉴 구성을 유지했습니다.'],
]
function load(dir, key) {
  const path = join(dir, key + '.png')
  return existsSync(path) ? 'data:image/png;base64,' + readFileSync(path).toString('base64') : null
}
const items = views.map(([key, label, note]) => {
  const image = load(current, key)
  if (!image) throw Error('Missing ' + key)
  return { key, label, note, before: load(prior, key), image }
})
writeFileSync(
  out,
  `<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>CROSSLINE · 스카이 캠퍼스</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#0c1525;color:#f4f7ff;font:16px/1.55 system-ui,sans-serif}main{max-width:1320px;margin:auto;padding:20px 4vw}header,section{display:flex;align-items:center;justify-content:space-between;gap:12px}header{border-bottom:1px solid #344357;padding-bottom:12px}header b{font-size:23px;font-style:italic;font-weight:1000}span{color:#ffc338}small{color:#aec5dd;font-size:13px}h1{font-size:clamp(21px,3vw,32px);margin:13px 0}button{border:none;cursor:pointer;color:inherit;font:bold 14px system-ui;background:#1e3049;border-radius:4px;padding:9px 13px}button[aria-pressed=true]{background:#ffc338;color:#09152b}button:not(:disabled):hover{box-shadow:0 0 0 1px white inset}button:disabled{opacity:.35;cursor:auto}nav{display:flex;gap:6px;flex-wrap:wrap;margin-top:16px}.image{position:relative;line-height:0;display:block;max-width:100%;background:#182032}img{width:100%;aspect-ratio:16/9}p{margin:10px 0;font-size:15px;color:#dae7fa}footer{margin-top:18px;border-top:1px solid #344357;padding-top:13px}#a,#b{padding:8px 12px}section div{white-space:nowrap}@media(max-width:600px){main{padding:12px}header b{font-size:19px}button{font-size:13px;padding:8px}small{font-size:11px}}
</style>
<main>
<header><b>CROSS<span>LINE</span></b><small>SKY CAMPUS &nbsp; / &nbsp; 0.1.4</small></header>
<section><h1 id="scene"></h1><div><button id="a">이전</button> <button id="b">개선 후</button></div></section>
<div class="image"><img id="shot" alt=""></div>
<p id="note"></p><small>← → 장면 이동 &nbsp; · &nbsp; 스페이스바로 변경 전후 비교</small>
<nav aria-label="촬영 장면"></nav>
<footer><small>실제 Chromium WebGL 연습판 캡처입니다. 기본 시점과 메인 로비 외에는 로컬 테스트에서 카메라를 이동했습니다. 이전 빌드는 960×540, 개선판은 1152×648입니다. 화면은 브라우저 너비에 맞춰 표시됩니다. 확인용 정지 화면으로 실제 프레임 속도는 알 수 없습니다.</small></footer>
</main>
<script>
const items=${JSON.stringify(items)};
const nav=document.querySelector("nav"),el=id=>document.getElementById(id);
let current=0,old=false;
function show(i,before=false){
 current=(i+items.length)%items.length;
 const data=items[current]; old=!!(before&&data.before);
 el("scene").textContent=String(current+1).padStart(2,"0")+"  /  "+data.label;
 el("shot").src=old?data.before:data.image;
 el("shot").alt=data.label+(old?" 이전":" 개선 후");
 el("note").textContent=old?"0.1.3  ·  기존 스카이 캠퍼스":data.note;
 el("a").disabled=!data.before;
 el("a").setAttribute("aria-pressed",old);
 el("b").setAttribute("aria-pressed",!old);
 Array.from(nav.children).forEach((b,j)=>b.setAttribute("aria-pressed",current===j));
}
items.forEach((data,i)=>{const b=document.createElement("button");b.textContent=data.label;b.onclick=()=>show(i);nav.append(b)});
el("a").onclick=()=>show(current,true);
el("b").onclick=()=>show(current);
document.onkeydown=e=>{if(e.key==="ArrowLeft")show(current-1);if(e.key==="ArrowRight")show(current+1);if(e.code==="Space"){e.preventDefault();show(current,!old)}};
show(0)
</script></html>`,
)
console.log('Scenes', items.length, 'with comparisons', items.filter((i) => i.before).length)
